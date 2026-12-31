import type { ThreeElements } from "@react-three/fiber"
import { useImperativeHandle, useRef, type Ref } from "react"
import { CylinderGeometry, type Group, type Mesh } from "three"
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

/** How far a tool's top is above its origin. */
export const CARRIER_TOP = 13.2, PIPETTE_TOP = 27.6

export type CarrierHandle = {
  group: Group
  /** Sets the gap between the two fingers. */
  open: (width: number) => void
}

const beam = block(15.4, 4.6, 2.4, 1)

/** The carrying tool: two flat fingers that hold a rack by its long sides. */
export function Carrier({ ref, ...props }: GroupProps<CarrierHandle>) {
  const group = useRef<Group>(null!), left = useRef<Group>(null!), right = useRef<Group>(null!)
  useImperativeHandle(ref, () => ({
    group: group.current,
    open(width) {
      left.current.position.x = -width / 2
      right.current.position.x = width / 2
    },
  }), [])
  return (
    <group ref={group} {...props}>
      <Part material={m.pale} geometry={collar} position-y={CARRIER_TOP - 1.2} />
      <Part material={m.white} geometry={beam} position-y={CARRIER_TOP - 3.6} />
      <group ref={left}><Part material={m.black} box={[0.7, 10.4, 3]} position={[-0.36, 4.6, 0]} /></group>
      <group ref={right}><Part material={m.black} box={[0.7, 10.4, 3]} position={[0.36, 4.6, 0]} /></group>
    </group>
  )
}

export type PipetteToolHandle = {
  group: Group
  /** `full` is the liquid in the tip, from 0 to 1. */
  set: (full: number, hasTip?: boolean) => void
}

const tip = lathe([[0.1, 0], [0.16, 0.4], [0.42, 7], [0.5, 8.6], [0.52, 9.2]], 18)
const liquid = lathe([[0, 0], [0.09, 0.02], [0.13, 0.5], [0.36, 7], [0, 7.02]], 14)
const nozzle = lathe([[0, 8.4], [0.36, 8.4], [0.42, 13], [0.9, 14.2], [0.9, 15.2]])
const body = block(4.2, 3.6, 11.2, 0.8)

/** A loose pipette tip, standing on its point. */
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
      <Part material={m.white} geometry={body} position-y={15.2} />
      <Part material={m.black} box={[1.9, 5.4, 0.2]} position={[0, 21.4, 1.86]} />
      <Part material={m.pale} geometry={collar} position-y={PIPETTE_TOP - 1.2} />
    </group>
  )
}

/** Where each tool hangs on the stand. */
export const DOCK = { y: 29, carrier: -8.5, pipette: 8.5 }
const foot = plate(36, 13, 0.8)

/** The stand where the tool that isn't in use waits. */
export function ToolStand(props: ThreeElements["group"]) {
  const rail = DOCK.y - 1.9
  return (
    <group {...props}>
      <Part material={m.holder} geometry={foot} position-z={-3} />
      {[-16.6, 0, 16.6].map((x) => <Part key={x} material={m.holder} box={[1.3, DOCK.y, 1.3]} position={[x, DOCK.y / 2, -6]} />)}
      <Part material={m.holder} box={[34.5, 1.6, 1.3]} position={[0, rail, -6]} />
      {[DOCK.carrier, DOCK.pipette].flatMap((x) => [x - 2.9, x + 2.9]).map((x) => (
        <Part key={x} material={m.holder} box={[0.8, 0.7, 8.4]} position={[x, rail, -1.8]} />
      ))}
    </group>
  )
}
