import type { ThreeElements } from "@react-three/fiber"
import { useEffect, useImperativeHandle, useRef, type Ref } from "react"
import { CylinderGeometry, RingGeometry, type Group, type Mesh } from "three"
import { materials as m } from "./materials"
import { lathe, Part, plate, useDrawing, write } from "./Part"

export type VialRackHandle = {
  group: Group
  /** Fills a vial, from 0 to 1. Vials are counted from 1. */
  setLevel: (vial: number, level: number) => void
  setRing: (vial: number, on: boolean) => void
}

const VIALS = [1, 2, 3, 4]
/** Where a vial stands along the rack. */
export const vialAt = (vial: number) => (vial - 2.5) * 3.9

const base = plate(17.4, 5.6, 0.6)
const top = plate(17.4, 5.6, 0.5, VIALS.map((vial) => [vialAt(vial), 0]), 1.52)
const glass = lathe([
  [0, 0], [1.25, 0], [1.4, 0.2], [1.4, 7.4], [1.3, 7.9], [1.02, 8.3], [1.02, 8.5],
  [1.12, 8.6], [1.02, 8.75], [1.12, 8.95], [1.02, 9.1], [1.02, 9.5],
])
const liquid = new CylinderGeometry(1.24, 1.24, 1, 20).translate(0, 0.5, 0)
const ring = new RingGeometry(1.62, 1.95, 32).rotateX(-Math.PI / 2)

/** Four open vials in a numbered holder. */
export function VialRack({ ref, ...props }: Omit<ThreeElements["group"], "ref"> & { ref?: Ref<VialRackHandle> }) {
  const group = useRef<Group>(null!)
  const fills = useRef<Mesh[]>([]), rings = useRef<Mesh[]>([])
  const numbers = useDrawing(1392, 208, (pen) => {
    pen.fillStyle = "#fff"
    pen.fillRect(0, 0, 1392, 208)
    for (const vial of VIALS) write(pen, String(vial), 696 + vialAt(vial) * 80, 114, 190, { align: "center" })
  })
  useEffect(() => numbers.show(), [numbers])

  useImperativeHandle(ref, () => ({
    group: group.current,
    setLevel(vial, level) {
      fills.current[vial].visible = level > 0.01
      fills.current[vial].scale.y = Math.max(0.001, level * 5.9)
    },
    setRing(vial, on) { rings.current[vial].visible = on },
  }), [])

  return (
    <group ref={group} {...props}>
      <Part material={m.holder} geometry={base} />
      <Part material={m.holder} geometry={top} position-y={4.6} />
      <Part material={m.holder} box={[0.7, 4.2, 5.2]} position={[-8.35, 2.5, 0]} />
      <Part material={m.holder} box={[0.7, 4.2, 5.2]} position={[8.35, 2.5, 0]} />
      {VIALS.map((vial) => (
        <group key={vial} position-x={vialAt(vial)}>
          <Part material={m.glass} geometry={glass} position-y={0.62} />
          <mesh ref={(mesh) => { if (mesh) fills.current[vial] = mesh }} material={m.listed} geometry={liquid} position-y={0.75} visible={false} />
          <mesh ref={(mesh) => { if (mesh) rings.current[vial] = mesh }} material={m.ring} geometry={ring} position-y={5.14} visible={false} />
        </group>
      ))}
      <mesh position={[0, 0.95, 3.75]} rotation-x={-0.84}>
        <planeGeometry args={[17.4, 2.6]} />
        <meshBasicMaterial map={numbers.texture} />
      </mesh>
    </group>
  )
}
