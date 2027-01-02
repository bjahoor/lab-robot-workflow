import type { ThreeElements } from "@react-three/fiber"
import { useImperativeHandle, useRef, type Ref } from "react"
import { CylinderGeometry, type Group } from "three"
import { materials as m } from "./materials"
import { extrude, Part, roundRect, type Point } from "./Part"
import { fromAbove, PLUNGER_TRAVEL, Syringe, type SyringeHandle } from "./Syringe"

/** From the needle's point up to where the tool changer goes. */
export const PUMP_TOP = 38

/** A ring that is open at the front (+z), with lips that guide the syringe in. */
function openRing(inner: number, outer: number, open: number) {
  const arc = (radius: number, from: number, to: number) => Array.from({ length: 25 }, (_, i): Point => {
    const angle = from + ((to - from) * i) / 24
    return [Math.sin(angle) * radius, Math.cos(angle) * radius]
  })
  const x = Math.sin(open) * inner + 0.55, z = Math.cos(open) * inner + 0.75, end = Math.PI * 2 - open
  return [...arc(outer, open, end), [-x, z] as Point, ...arc(inner, end, open), [x, z] as Point]
}
/** A plate with a slot that is open at the front. */
const slotted = (width: number, slot: number, back: number, front: number) => fromAbove([
  [-width / 2, back], [width / 2, back], [width / 2, front], [slot / 2, front],
  [slot / 2, -slot / 2], [-slot / 2, -slot / 2], [-slot / 2, front], [-width / 2, front],
], 0.35)

const clip = fromAbove(openRing(1.11, 1.6, 0.85), 1), rimStop = slotted(4.4, 1.7, -2.3, 1.1), puller = slotted(3, 1.7, -2.6, 1.1)
const cap = extrude(roundRect(4.8, 5.6, 0.6), 0.6).rotateX(-Math.PI / 2), mount = new CylinderGeometry(3.75, 3.75, 1.4, 40).translate(0, 0.7, 0)

export type PumpHandle = {
  group: Group
  /** Shows or hides the syringe in the clips. */
  hold: (on: boolean) => void
  /** Pulls the plunger, from 0 to 1. */
  set: (full: number) => void
}

/** The liquid tool: a motor that pulls the plunger of a throwaway syringe. Its position is the needle's point. */
export function SyringePump({ ref, children, ...props }: Omit<ThreeElements["group"], "ref"> & { ref?: Ref<PumpHandle> }) {
  const group = useRef<Group>(null!), syringe = useRef<SyringeHandle>(null!), held = useRef<Group>(null!), pusher = useRef<Group>(null!)
  useImperativeHandle(ref, () => ({
    group: group.current,
    hold(on) { held.current.visible = on },
    set(full) {
      syringe.current.set(full)
      pusher.current.position.y = full * PLUNGER_TRAVEL
    },
  }), [])
  return (
    <group ref={group} {...props}>
      <group ref={held}><Syringe ref={syringe} /></group>
      {/* Two clips around the barrel. The syringe's rim sits in the gap above the top one, so it can't move up or down */}
      {[18.4, 24.8].map((y) => (
        <group key={y} position-y={y}>
          <Part userData={{ feature: "clips" }} material={m.black} geometry={clip} />
          <Part userData={{ feature: "clips" }} material={m.black} box={[1.6, 1, 0.9]} position={[0, 0.5, -1.75]} />
        </group>
      ))}
      <Part userData={{ feature: "clips" }} material={m.black} geometry={rimStop} position-y={26.25} />
      <Part material={m.casing} box={[3, 19.4, 0.5]} position={[0, 27.2, -2.3]} />
      <Part userData={{ feature: "motor" }} material={m.holder} box={[2.2, 15.5, 1.7]} position={[0, 27, -3.4]} />
      <Part userData={{ feature: "motor" }} material={m.casing} box={[2.5, 3.2, 2.5]} position={[0, 34.6, -3.8]} />
      {/* The pusher holds the plunger's head from both sides, so it can pull and push */}
      <group ref={pusher}>
        <Part userData={{ feature: "motor" }} material={m.tray} geometry={puller} position-y={26.75} />
        <Part userData={{ feature: "motor" }} material={m.tray} box={[3, 0.5, 3.7]} position={[0, 27.8, -0.75]} />
        <Part userData={{ feature: "motor" }} material={m.tray} box={[3, 1.3, 0.5]} position={[0, 27.4, -2.75]} />
      </group>
      <Part material={m.black} geometry={cap} position={[0, 36.05, -0.9]} />
      <Part material={m.tray} geometry={mount} position-y={36.6} />
      <group position-y={PUMP_TOP}>{children}</group>
    </group>
  )
}
