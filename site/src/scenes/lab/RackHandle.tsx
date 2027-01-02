import type { ThreeElements } from "@react-three/fiber"
import { CylinderGeometry } from "three"
import { materials as m } from "./materials"
import { extrude, Part, type Point } from "./Part"

/** Drawn from the side, as [out from the rack, up], and `width` wide. */
export const fromSide = (outline: Point[], width: number) => extrude(outline, width).rotateY(-Math.PI / 2).translate(width / 2, 0, 0)

/** How far the middle of the handle's wall is from the front of the rack. */
export const WALL_Z = 4.45

const wall = fromSide([[1.75, 5.7], [4.75, 5.7], [4.75, 9.6], [4.6, 9.75], [4.3, 9.75], [4.15, 9.6], [4.15, 6.1], [2.15, 6.1], [2.15, 7.5], [1.75, 7.5]], 7)
const cheek = fromSide([[1.75, 5.7], [4.75, 5.7], [4.75, 8.4], [1.75, 8.4]], 0.4)
const join = fromSide([[0, 5.7], [1.76, 5.7], [1.76, 7.5], [0, 7.5]], 5)
const clipBelow = fromSide([[-0.75, 7.4], [2.15, 7.4], [2.15, 8.92], [1.45, 8.92], [1.45, 7.7], [-0.45, 7.7], [-0.45, 8.5], [-0.75, 8.5]], 7)
const clipAbove = fromSide([[0.05, 8.97], [2.15, 8.97], [2.15, 9.3], [0.05, 9.3]], 7)
const screw = new CylinderGeometry(0.22, 0.22, 0.06, 40).translate(0, 0.03, 0)

/**
 * The handle both racks share: one flat wall for the fork to drop over, and a cheek at each end so it can't slide off.
 * Its position is the bottom of the rack's front. `clip` wraps it around the handle the machine's rack already has.
 */
export function RackHandle({ clip = false, ...props }: ThreeElements["group"] & { clip?: boolean }) {
  return (
    <group {...props}>
      <Part userData={{ feature: "wall" }} material={m.white} geometry={wall} />
      {[-3.7, 3.7].map((x) => <Part key={x} userData={{ feature: "wall" }} material={m.white} geometry={cheek} position-x={x} />)}
      {clip ? (
        <>
          {/* The lower half hooks through the rack's slot and up behind its front. The upper half covers the lip and screws on */}
          <Part userData={{ feature: "clip" }} material={m.white} geometry={clipBelow} />
          <Part userData={{ feature: "clip" }} material={m.white} geometry={clipAbove} />
          {[-2.6, 2.6].map((x) => <Part key={x} material={m.darkest} geometry={screw} position={[x, 9.3, 1.8]} />)}
        </>
      ) : <Part material={m.white} geometry={join} />}
    </group>
  )
}
