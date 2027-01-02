import type { ThreeElements } from "@react-three/fiber"
import { useEffect, useImperativeHandle, useRef, type Ref } from "react"
import { CylinderGeometry, RingGeometry, type Group, type Mesh } from "three"
import { materials as m } from "./materials"
import { extrude, lathe, Part, plate, useDrawing, write, type Point } from "./Part"

export type VialTrayHandle = {
  group: Group
  /** Fills a vial, from 0 to 1. Vials are counted from 1. */
  setLevel: (vial: number, level: number) => void
  setRing: (vial: number, on: boolean) => void
}

export const VIALS = [1, 2, 3, 4]
/** Where a vial stands along the tray. */
export const vialAt = (vial: number) => (vial - 2.5) * 3.9
/** How full a vial can get, in centimeters, and the height of its floor. */
export const VIAL_DEPTH = 6.4, VIAL_FLOOR = 0.75

const base = plate(6, 17.6, 0.6), top = plate(6, 17.6, 0.5, VIALS.map((vial): Point => [0, vialAt(vial)]), 1.52)
export const vialGlass = lathe([
  [0, 0], [1.25, 0], [1.4, 0.2], [1.4, 7.4], [1.3, 7.9], [1.02, 8.3], [1.02, 8.5],
  [1.12, 8.6], [1.02, 8.75], [1.12, 8.95], [1.02, 9.1], [1.02, 9.5],
])
export const vialLiquid = new CylinderGeometry(1.24, 1.24, 1, 22).translate(0, 0.5, 0)
const ring = new RingGeometry(1.6, 1.95, 32).rotateX(-Math.PI / 2)
const handle = extrude([[0, 0], [2.3, -0.8], [2.3, -1.25], [0, -0.9]], 5.2).rotateY(-Math.PI / 2).translate(2.6, 0, 0)

/** Four open vials in a tray with the same front handle as the tube rack, so one hook moves both. The handle is at +z. */
export function VialTray({ ref, ...props }: Omit<ThreeElements["group"], "ref"> & { ref?: Ref<VialTrayHandle> }) {
  const group = useRef<Group>(null!)
  const fills = useRef<Mesh[]>([]), rings = useRef<Mesh[]>([])
  const numbers = useDrawing(1408, 176, (pen) => {
    pen.fillStyle = "#fff"
    pen.fillRect(0, 0, 1408, 176)
    // Seen from the side, the front is on the left.
    for (const vial of VIALS) write(pen, String(vial), 704 - vialAt(vial) * 80, 94, 150, { align: "center" })
  })
  useEffect(() => numbers.show(), [numbers])

  useImperativeHandle(ref, () => ({
    group: group.current,
    setLevel(vial, level) {
      fills.current[vial].visible = level > 0.01
      fills.current[vial].scale.y = Math.max(0.001, level * VIAL_DEPTH)
    },
    setRing(vial, on) { rings.current[vial].visible = on },
  }), [])

  return (
    <group ref={group} {...props}>
      <Part material={m.holder} geometry={base} />
      <Part material={m.holder} geometry={top} position-y={4.6} />
      <Part material={m.holder} box={[6, 4.4, 0.7]} position={[0, 2.5, -8.45]} />
      <Part material={m.holder} box={[0.5, 2.6, 17.6]} position={[2.76, 1.3, 0]} />
      {/* The front, with the slot under the handle */}
      <Part material={m.holder} box={[6, 9, 0.7]} position={[0, 4.5, 8.8]} />
      <Part material={m.darkest} box={[5, 1.15, 0.06]} position={[0, 7.1, 9.16]} />
      <Part material={m.holder} geometry={handle} position={[0, 8.7, 9.15]} />
      <mesh position={[3.04, 1.5, 0]} rotation-y={Math.PI / 2}>
        <planeGeometry args={[17.4, 2.2]} />
        <meshBasicMaterial map={numbers.texture} />
      </mesh>
      {VIALS.map((vial) => (
        <group key={vial} position-z={vialAt(vial)}>
          <mesh material={m.vial} geometry={vialGlass} position-y={0.62} renderOrder={5} />
          <mesh ref={(mesh) => { if (mesh) fills.current[vial] = mesh }} material={m.listed} geometry={vialLiquid} position-y={VIAL_FLOOR} visible={false} />
          <mesh ref={(mesh) => { if (mesh) rings.current[vial] = mesh }} material={m.ring} geometry={ring} position-y={5.14} visible={false} />
        </group>
      ))}
    </group>
  )
}
