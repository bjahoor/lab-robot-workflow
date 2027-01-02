import type { ThreeElements } from "@react-three/fiber"
import { useImperativeHandle, useLayoutEffect, useRef, type Ref } from "react"
import { CylinderGeometry, Euler, Matrix4, Quaternion, RingGeometry, Vector3, type Group, type InstancedMesh } from "three"
import { materials as m } from "./materials"
import { extrude, lathe, Part, plate, type Point } from "./Part"
import { RackHandle } from "./RackHandle"

/** One line of work: which tube to empty, which vial it is assigned to, and how full it is from 0 to 1. */
export type Transfer = { tube: [row: number, column: number]; vial: number; amount: number }

export type TubeRackHandle = {
  group: Group
  /** Sets how much of a listed tube is left, from 0 to 1. */
  setLevel: (transfer: number, left: number) => void
}

const ROWS = 5, COLUMNS = 15, PITCH = 2.1
const WIDTH = 11.4, LENGTH = 33, HEIGHT = 10.6
const TUBE_BOTTOM = 1.3

/** Where a tube stands in the rack, as [x, z]. */
export const tubeAt = (row: number, column: number): Point => [(3 - row) * PITCH, (column - 8) * PITCH]

const tubes = Array.from({ length: ROWS * COLUMNS }, (_, i) => ({ row: Math.floor(i / COLUMNS) + 1, column: (i % COLUMNS) + 1 }))
const holes = tubes.map(({ row, column }) => tubeAt(row, column))

const top = plate(WIDTH, LENGTH, 0.5, holes, 0.96)
const middle = plate(WIDTH - 0.8, LENGTH - 1, 0.35, holes, 0.96)
const glass = lathe([[0, 0], [0.45, 0.12], [0.72, 0.45], [0.8, 0.9], [0.8, 12.35], [0.88, 12.5]], 16)
const liquid = new CylinderGeometry(0.66, 0.5, 1, 14).translate(0, 0.5, 0)
const base = plate(WIDTH, LENGTH, 0.7)
const lip = extrude([[0, 0], [2.3, -0.8], [2.3, -1.25], [0, -0.9]], 8.4).rotateY(-Math.PI / 2).translate(4.2, 0, 0)
/** The rack's real handle, sized from a video. My own handle clips around it. */
const shortLip = extrude([[0, 0], [1.3, -0.55], [1.3, -0.8], [0, -0.35]], 8.4).rotateY(-Math.PI / 2).translate(4.2, 0, 0)
const half = LENGTH / 2, wall = HEIGHT - 0.5, open = half - 1.6
const side = extrude(
  [[-half, 0], [half, 0], [half, wall], [-half, wall]], 0.35,
  [[-open, 1.2], [-open, 7.6], [-open + 1.5, 9.1], [open - 1.5, 9.1], [open, 7.6], [open, 1.2]],
).rotateY(Math.PI / 2)

const ring = new RingGeometry(0.88, 1.1, 24).rotateX(-Math.PI / 2)

const matrix = new Matrix4(), spot = new Vector3(), size = new Vector3()
/** Tubes stand loose, so each leans a little. */
export const leanOf = ([x, z]: Point) =>
  new Quaternion().setFromEuler(new Euler(Math.sin(x * 3.1 + z * 1.7) * 0.012, 0, Math.cos(x * 2.3 - z * 2.9) * 0.012))
const fill = ([x, z]: Point, height: number) =>
  matrix.compose(spot.set(x, TUBE_BOTTOM + 0.25, z), leanOf([x, z]), size.set(1, Math.max(0.0001, height), 1))

type Props = Omit<ThreeElements["group"], "ref"> & {
  ref?: Ref<TubeRackHandle>
  transfers?: Transfer[]
  /** Adds the handle I'd make, so a fork can move the rack. */
  clipOn?: boolean
}

/** The collection rack: 5 rows of 15 tubes, 16 x 125 mm. The handle is at +z. Without `transfers` it is empty. */
export function TubeRack({ ref, transfers, clipOn, ...props }: Props) {
  const group = useRef<Group>(null!)
  const listed = useRef<InstancedMesh>(null!)

  useImperativeHandle(ref, () => ({
    group: group.current,
    setLevel(i, left) {
      const { tube, amount } = transfers![i]
      listed.current.setMatrixAt(i, fill(tubeAt(...tube), left * amount * 10.6))
      listed.current.instanceMatrix.needsUpdate = true
    },
  }), [transfers])

  return (
    <group ref={group} {...props}>
      <Part material={m.rack} geometry={top} position-y={HEIGHT - 0.5} />
      <Part material={m.rack} geometry={middle} position-y={5.2} />
      <Part material={m.rack} geometry={base} />
      <Part material={m.rack} box={[WIDTH, wall, clipOn ? 0.4 : 0.7]} position={[0, wall / 2, half - (clipOn ? 0.2 : 0.35)]} />
      <Part material={m.rack} box={[WIDTH, wall, 0.7]} position={[0, wall / 2, 0.35 - half]} />
      <Part material={m.rack} geometry={side} position-x={WIDTH / 2 - 0.35} />
      <Part material={m.rack} geometry={side} position-x={-WIDTH / 2} />
      <Part material={m.rack} geometry={clipOn ? shortLip : lip} position={[0, 8.7, half]} />
      {clipOn && <RackHandle clip position-z={half} />}
      {/* The slot under the handle, where a hook goes in */}
      <Part material={m.darkest} box={[8.4, 1.15, 0.06]} position={[0, 7.1, half + 0.01]} />
      <Part material={m.label} box={[7.6, 0.9, 0.08]} position={[0, 9.55, half + 0.04]} />
      {transfers && (
        <>
          <Tubes transfers={transfers} />
          <instancedMesh ref={listed} args={[liquid, m.listed, transfers.length]} frustumCulled={false} />
        </>
      )}
    </group>
  )
}

/** The glass, the liquid nobody asked for, and a ring around each listed tube so it is easy to find. */
function Tubes({ transfers }: { transfers: Transfer[] }) {
  const shells = useRef<InstancedMesh>(null!), others = useRef<InstancedMesh>(null!), rings = useRef<InstancedMesh>(null!)

  useLayoutEffect(() => {
    tubes.forEach(({ row, column }, i) => {
      const [x, z] = holes[i]
      const isListed = transfers.some(({ tube }) => tube[0] === row && tube[1] === column)
      const height = 3.2 + 3.4 * Math.abs(Math.sin(row * 2.7 + column * 1.3))
      shells.current.setMatrixAt(i, matrix.compose(spot.set(x, TUBE_BOTTOM, z), leanOf([x, z]), size.set(1, 1, 1)))
      others.current.setMatrixAt(i, fill(holes[i], isListed ? 0 : height))
    })
    transfers.forEach(({ tube }, i) => {
      const [x, z] = tubeAt(...tube)
      rings.current.setMatrixAt(i, matrix.makeTranslation(x, HEIGHT + 0.03, z))
    })
    for (const { current } of [shells, others, rings]) current.instanceMatrix.needsUpdate = true
  }, [transfers])

  return (
    <>
      <instancedMesh ref={shells} args={[glass, m.glass, tubes.length]} frustumCulled={false} renderOrder={4} />
      <instancedMesh ref={others} args={[liquid, m.pale, tubes.length]} frustumCulled={false} />
      <instancedMesh ref={rings} args={[ring, m.ring, transfers.length]} frustumCulled={false} />
    </>
  )
}
