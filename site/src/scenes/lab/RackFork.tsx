import type { ThreeElements } from "@react-three/fiber"
import { CylinderGeometry } from "three"
import { materials as m } from "./materials"
import { extrude, Part } from "./Part"
import { fromSide } from "./RackHandle"

/** From the tips up to where the tool changer goes, and the height the tips stop at on a rack. */
export const FORK_TOP = 16.3, FORK_TIP_Y = 6.3

const prongs = [-1, 1].map((side) => fromSide([[side * 1.15, 0.15], [side, 0], [side * 0.4, 1.4], [side * 0.4, 3.8], [side * 1.15, 3.8]], 6))
const bridge = fromSide([[-1.15, 3.7], [1.15, 3.7], [1.15, 5], [0.9, 5.4], [-0.9, 5.4], [-1.15, 5]], 6)
const neck = extrude([[-2.8, 5.3], [2.8, 5.3], [1.3, 8.2], [1.3, 13], [2.6, 14.95], [-2.6, 14.95], [-1.3, 13], [-1.3, 8.2]], 1.6).translate(0, 0, -0.8)
const mount = new CylinderGeometry(3.75, 3.75, 1.4, 40).translate(0, 0.7, 0)

/** The rack tool: an upside-down U with a tapered mouth. Nothing on it moves. Its position is the middle of the mouth, at the tips. */
export function RackFork({ children, ...props }: ThreeElements["group"]) {
  return (
    <group {...props}>
      {prongs.map((prong, i) => <Part key={i} userData={{ feature: "mouth" }} material={m.holder} geometry={prong} />)}
      <Part userData={{ feature: "mouth" }} material={m.holder} geometry={bridge} />
      <Part userData={{ feature: "neck" }} material={m.black} geometry={neck} />
      <Part material={m.tray} geometry={mount} position-y={14.9} />
      <group position-y={FORK_TOP}>{children}</group>
    </group>
  )
}
