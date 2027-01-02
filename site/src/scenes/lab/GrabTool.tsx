import { useImperativeHandle, useRef, type Ref } from "react"
import { CylinderGeometry, MathUtils, type Group } from "three"
import { materials as m } from "./materials"
import { Part } from "./Part"
import { ToolHalf } from "./ToolChanger"

/** From the bottom of the rack up to where the tool changer goes. */
export const GRAB_TOP = 24

export type GrabHandle = {
  group: Group
  /** Closes the fingers, from 0 to 1. */
  grip: (closed: number) => void
}

const collar = new CylinderGeometry(2.3, 2.3, 2.4, 28).translate(0, 1.2, 0)

/** Two long fingers that hold a rack by its sides, to lift it. Its position is the bottom of the rack. */
export function GrabTool({ ref }: { ref: Ref<GrabHandle> }) {
  const group = useRef<Group>(null!), fingers = useRef<Group[]>([])
  useImperativeHandle(ref, () => ({
    group: group.current,
    grip(closed) { fingers.current.forEach((finger, i) => { finger.position.x = (i ? 1 : -1) * MathUtils.lerp(7.6, 6.05, closed) }) },
  }), [])
  return (
    <group ref={group}>
      {[0.9, -0.9].map((inward, i) => (
        <group key={inward} ref={(finger) => { if (finger) fingers.current[i] = finger }}>
          <Part material={m.black} box={[0.6, 14.5, 9]} position-y={11.4} />
          <Part material={m.black} box={[2, 1.2, 5]} position={[inward, 18.6, 0]} />
        </group>
      ))}
      <Part material={m.white} box={[17, 3, 5.4]} position-y={20.4} />
      <Part material={m.pale} geometry={collar} position-y={21.6} />
      <group position-y={GRAB_TOP}><ToolHalf /></group>
    </group>
  )
}
