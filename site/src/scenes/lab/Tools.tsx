import type { ThreeElements } from "@react-three/fiber"
import { useImperativeHandle, useRef, type Ref } from "react"
import { CylinderGeometry, MathUtils, type Group, type Mesh } from "three"
import { materials as m } from "./materials"
import { extrude, lathe, Part, plate, roundRect } from "./Part"

type GroupProps<Handle> = Omit<ThreeElements["group"], "ref"> & { ref?: Ref<Handle> }

const cylinder = (top: number, bottom: number, height: number) =>
  new CylinderGeometry(top, bottom, height, 28).translate(0, height / 2, 0)
/** A block with rounded corners, standing on the bench. */
const block = (w: number, d: number, height: number, radius: number) =>
  extrude(roundRect(w, d, radius), height).rotateX(-Math.PI / 2)

const lock = cylinder(2.7, 2.7, 1.3), neck = cylinder(1.9, 1.9, 1.2), fade = cylinder(1.5, 1.7, 3.6)
const collar = cylinder(2.3, 2.3, 1.2)

/** The part every tool locks onto. It turns to glass above, because no robot is chosen yet. */
export function ToolHead({ ref, ...props }: GroupProps<Group>) {
  return (
    <group ref={ref} {...props}>
      <Part material={m.dark} geometry={lock} />
      <Part material={m.pale} geometry={neck} position-y={1.3} />
      <Part material={m.glass} geometry={fade} position-y={2.5} />
    </group>
  )
}

/** Where the head locks onto each tool, measured from the tool's origin: how far up, and how far back. */
export const HOOK_TOP = 21, HOOK_BACK = 6.4, PIPETTE_TOP = 33.6

export type HookHandle = {
  group: Group
  /** Presses the thumb onto the handle, from 0 to 1. */
  pinch: (closed: number) => void
}

const riser = block(3.6, 2.8, 11, 0.7), jaw = block(5.4, 3.4, 7.4, 0.6), stem = cylinder(1.7, 1.7, 2)
/** The slope of a rack's handle. */
const slope = Math.atan2(0.8, 2.3)

/** The carrying tool: a hook for the front handle of a rack. Its origin is the mouth of the slot under that handle. */
export function HookTool({ ref, ...props }: GroupProps<HookHandle>) {
  const group = useRef<Group>(null!), thumb = useRef<Group>(null!)
  useImperativeHandle(ref, () => ({
    group: group.current,
    pinch(closed) { thumb.current.position.y = MathUtils.lerp(1.5, 0, closed) },
  }), [])
  return (
    <group ref={group} {...props}>
      {/* The finger goes into the slot and turns up behind the front panel */}
      <Part material={m.black} box={[4.6, 0.42, 6.6]} position={[0, -0.22, 1.9]} />
      <Part material={m.black} box={[4.6, 0.55, 0.34]} position={[0, 0.2, -1.2]} />
      {/* The thumb presses on top of the handle */}
      <group ref={thumb}>
        <group position={[0, 1.42, 1.2]} rotation-x={slope}><Part material={m.black} box={[4.6, 0.42, 2.5]} position-y={0.28} /></group>
        <Part material={m.black} box={[4.6, 0.6, 3.6]} position={[0, 1.72, 3.9]} />
      </group>
      <Part material={m.white} geometry={jaw} position={[0, -0.9, HOOK_BACK]} />
      <Part material={m.white} geometry={riser} position={[0, 6.4, HOOK_BACK]} />
      <Part material={m.pale} box={[5, 2.2, 0.3]} position={[0, 4.4, HOOK_BACK + 1.72]} />
      <Part material={m.pale} geometry={collar} position={[0, HOOK_TOP - 1.2, HOOK_BACK]} />
      <Part material={m.white} geometry={stem} position={[0, HOOK_TOP - 2.9, HOOK_BACK]} />
    </group>
  )
}

export type PipetteToolHandle = {
  group: Group
  /** `full` is the liquid in the tip, from 0 to 1. */
  set: (full: number, hasTip?: boolean) => void
}

const tip = lathe([[0.09, 0], [0.15, 0.5], [0.36, 6], [0.56, 11.6], [0.66, 12.4], [0.7, 15]], 20)
const liquid = lathe([[0, 0], [0.08, 0.03], [0.13, 0.6], [0.34, 6], [0.5, 10.6], [0, 10.62]], 16)
const nozzle = lathe([[0, 13.6], [0.56, 13.6], [0.6, 17], [1.1, 18.4], [1.1, 19.6]])
const body = block(4.4, 3.8, 12.8, 0.8), eye = cylinder(0.55, 0.55, 0.3)

/** A loose 5 mL pipette tip, 150 mm long, standing on its point. */
export function Tip(props: ThreeElements["mesh"]) {
  return <Part material={m.glass} geometry={tip} {...props} />
}

/** The pipette tool. Its position is the point of the tip. */
export function PipetteTool({ ref, ...props }: GroupProps<PipetteToolHandle>) {
  const group = useRef<Group>(null!), end = useRef<Group>(null!), drop = useRef<Mesh>(null!)
  useImperativeHandle(ref, () => ({
    group: group.current,
    set(full, hasTip = true) {
      end.current.visible = hasTip
      drop.current.visible = full > 0.01
      drop.current.scale.y = Math.max(0.01, full)
    },
  }), [])
  return (
    <group ref={group} {...props}>
      <group ref={end}>
        <Tip />
        <mesh ref={drop} material={m.listed} geometry={liquid} visible={false} />
      </group>
      <Part material={m.pale} geometry={nozzle} />
      <Part material={m.white} geometry={body} position-y={19.6} />
      <Part material={m.black} box={[1.9, 6, 0.2]} position={[0, 26.4, 1.96]} />
      {/* The camera that finds the opening of each tube */}
      <Part material={m.black} box={[2.6, 1.8, 2]} position={[0, 20.6, 2.9]} />
      <Part material={m.screen} geometry={eye} position={[0, 19.5, 2.9]} />
      <Part material={m.pale} geometry={collar} position-y={PIPETTE_TOP - 1.2} />
    </group>
  )
}

/** Where each tool hangs on the stand. */
export const DOCK = { y: 35, hook: -8.5, pipette: 8.5 }
const foot = plate(36, 13, 0.8)

/** The stand where the tool that isn't in use waits. */
export function ToolStand(props: ThreeElements["group"]) {
  const rail = DOCK.y - 1.9
  return (
    <group {...props}>
      <Part material={m.holder} geometry={foot} position-z={-3} />
      {[-16.6, 0, 16.6].map((x) => <Part key={x} material={m.holder} box={[1.3, DOCK.y, 1.3]} position={[x, DOCK.y / 2, -6]} />)}
      <Part material={m.holder} box={[34.5, 1.6, 1.3]} position={[0, rail, -6]} />
      {[DOCK.hook, DOCK.pipette].flatMap((x) => [x - 2.9, x + 2.9]).map((x) => (
        <Part key={x} material={m.holder} box={[0.8, 0.7, 8.4]} position={[x, rail, -1.8]} />
      ))}
    </group>
  )
}
