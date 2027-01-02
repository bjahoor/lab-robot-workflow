import type { ThreeElements } from "@react-three/fiber"
import type { Ref } from "react"
import { CylinderGeometry, type Group } from "three"
import { materials as m } from "./materials"
import { Part, plate } from "./Part"
import { fromSide } from "./RackHandle"

type GroupProps<Handle> = Omit<ThreeElements["group"], "ref"> & { ref?: Ref<Handle> }

const cylinder = (top: number, bottom: number, height: number) =>
  new CylinderGeometry(top, bottom, height, 28).translate(0, height / 2, 0)

const lock = cylinder(2.7, 2.7, 1.3), neck = cylinder(1.9, 1.9, 1.2), fade = cylinder(1.5, 1.7, 3.6)
const collar = cylinder(2.3, 2.3, 1.2)

/** The part every tool locks onto. It turns to glass above, because the robot is only picked in the Hardware section. */
export function ToolHead({ ref, ...props }: GroupProps<Group>) {
  return (
    <group ref={ref} {...props}>
      <Part material={m.dark} geometry={lock} />
      <Part material={m.pale} geometry={neck} position-y={1.3} />
      <Part material={m.glass} geometry={fade} position-y={2.5} />
    </group>
  )
}

/** Where the head locks onto the hook, measured from its origin: how far up, and how far back. */
export const HOOK_TOP = 21, HOOK_BACK = 6.4

/** Drawn from the side, as [out from the rack, up]. It goes under the handle, turns up behind it, and runs up to the head. */
const hook = fromSide([
  [-1.35, -0.42], [HOOK_BACK + 0.2, -0.42], [HOOK_BACK + 0.9, 0.3], [HOOK_BACK + 0.9, HOOK_TOP - 1.2],
  [HOOK_BACK - 0.9, HOOK_TOP - 1.2], [HOOK_BACK - 0.9, 0.9], [HOOK_BACK - 1.8, 0], [-1.02, 0], [-1.02, 0.5], [-1.35, 0.5],
], 4.2)

/** The carrying tool: a plain hook for the handle of a rack. Its origin is the mouth of the slot under that handle. */
export function HookTool({ ref, ...props }: GroupProps<Group>) {
  return (
    <group ref={ref} {...props}>
      <Part material={m.holder} geometry={hook} />
      <Part material={m.pale} geometry={collar} position={[0, HOOK_TOP - 1.2, HOOK_BACK]} />
    </group>
  )
}

/** Where each tool hangs on the stand. */
export const DOCK = { y: 35, hook: -8.5, liquid: 8.5 }
const foot = plate(36, 13, 0.8)

/** The stand where the tool that isn't in use waits. */
export function ToolStand({ height = DOCK.y, ...props }: ThreeElements["group"] & { height?: number }) {
  const rail = height - 1.9
  return (
    <group {...props}>
      <Part material={m.holder} geometry={foot} position-z={-3} />
      {[-16.6, 0, 16.6].map((x) => <Part key={x} material={m.holder} box={[1.3, height, 1.3]} position={[x, height / 2, -6]} />)}
      <Part material={m.holder} box={[34.5, 1.6, 1.3]} position={[0, rail, -6]} />
      {[DOCK.hook, DOCK.liquid].flatMap((x) => [x - 2.9, x + 2.9]).map((x) => (
        <Part key={x} material={m.holder} box={[0.8, 0.7, 8.4]} position={[x, rail, -1.8]} />
      ))}
    </group>
  )
}
