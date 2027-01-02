import type { ThreeElements } from "@react-three/fiber"
import { useEffect, useImperativeHandle, useRef, type Ref } from "react"
import type { Group, Mesh } from "three"
import { materials as m } from "./materials"
import { Part, plate, useDrawing, write, type Point } from "./Part"
import { RackHandle } from "./RackHandle"
import { VIAL_DEPTH, vialAt, vialGlass, vialLiquid, VIALS } from "./VialTray"

export type SlidingVialRackHandle = {
  group: Group
  /** Fills a vial, from 0 to 1. Vials are counted from 1. */
  setLevel: (vial: number, level: number) => void
}

/** The height of the floor inside a vial. */
export const SLIDING_VIAL_FLOOR = 0.47

const spots = VIALS.map((vial): Point => [0, vialAt(vial)])
const base = plate(6, 17.6, 0.32), pockets = plate(6, 17.6, 0.3, spots, 1.45, 20), top = plate(6, 17.6, 0.5, spots, 1.45, 20)

/** The vial rack I'd make: four open vials, open sides, and the same handle as the tube rack. The handle is at +z. */
export function SlidingVialRack({ ref, ...props }: Omit<ThreeElements["group"], "ref"> & { ref?: Ref<SlidingVialRackHandle> }) {
  const group = useRef<Group>(null!), fills = useRef<Mesh[]>([])
  const numbers = useDrawing(1408, 110, (pen) => {
    pen.fillStyle = "#fff"
    pen.fillRect(0, 0, 1408, 110)
    for (const vial of VIALS) write(pen, String(vial), 704 - vialAt(vial) * 80, 59, 104, { align: "center" })
  })
  useEffect(() => numbers.show(), [numbers])

  useImperativeHandle(ref, () => ({
    group: group.current,
    setLevel(vial, level) {
      fills.current[vial].visible = level > 0.01
      fills.current[vial].scale.y = Math.max(0.001, level * VIAL_DEPTH)
    },
  }), [])

  return (
    <group ref={group} {...props}>
      <Part material={m.holder} geometry={base} />
      <Part userData={{ feature: "pockets" }} material={m.holder} geometry={pockets} position-y={0.31} />
      <Part material={m.holder} geometry={top} position-y={4.6} />
      <Part material={m.holder} box={[6, 4.4, 0.7]} position={[0, 2.5, -8.45]} />
      <Part material={m.holder} box={[0.5, 0.8, 17.6]} position={[2.76, 0.4, 0]} />
      <Part material={m.holder} box={[6, 9, 0.7]} position={[0, 4.5, 8.8]} />
      <RackHandle position-z={9.15} />
      <mesh position={[2.28, 5.12, 0]} rotation={[-Math.PI / 2, 0, Math.PI / 2]}>
        <planeGeometry args={[17.4, 1.36]} />
        <meshBasicMaterial map={numbers.texture} />
      </mesh>
      {VIALS.map((vial) => (
        <group key={vial} position-z={vialAt(vial)}>
          <mesh material={m.vial} geometry={vialGlass} position-y={0.34} renderOrder={5} />
          <mesh
            ref={(mesh) => { if (mesh) fills.current[vial] = mesh }}
            userData={{ feature: "liquid" }}
            material={m.listed}
            geometry={vialLiquid}
            position-y={SLIDING_VIAL_FLOOR}
            visible={false}
          />
        </group>
      ))}
    </group>
  )
}
