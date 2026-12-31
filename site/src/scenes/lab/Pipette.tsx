import type { ThreeElements } from "@react-three/fiber"
import { useImperativeHandle, useRef, type Ref } from "react"
import { CylinderGeometry, type Group, type Mesh } from "three"
import { materials as m } from "./materials"
import { lathe, Part } from "./Part"

export type PipetteHandle = {
  group: Group
  /** `full` is the liquid in the tip and `press` is how far down the plunger is, both from 0 to 1. */
  set: (full: number, press: number) => void
}

const tip = lathe([[0.1, 0], [0.16, 0.4], [0.42, 7], [0.5, 8.6], [0.52, 9.2]], 18)
const liquid = lathe([[0, 0], [0.09, 0.02], [0.13, 0.5], [0.36, 7], [0, 7.02]], 14)
const shaft = lathe([[0.36, 8.4], [0.42, 12.5], [0.75, 13.6], [0.95, 17]], 20)
const handle = lathe([[0.95, 17], [1.25, 18], [1.45, 24], [1.55, 28], [1.35, 29], [0.6, 29.1]], 24)
const rod = new CylinderGeometry(0.34, 0.34, 2.2, 14)
const button = new CylinderGeometry(0.85, 0.85, 0.6, 20)

/** A one-channel pipette. Its position is the point of the tip. */
export function Pipette({ ref, ...props }: Omit<ThreeElements["group"], "ref"> & { ref?: Ref<PipetteHandle> }) {
  const group = useRef<Group>(null!), drop = useRef<Mesh>(null!), plunger = useRef<Group>(null!)

  useImperativeHandle(ref, () => ({
    group: group.current,
    set(full, press) {
      drop.current.visible = full > 0.01
      drop.current.scale.y = Math.max(0.01, full)
      plunger.current.position.y = -1.1 * press
    },
  }), [])

  return (
    <group ref={group} {...props}>
      <Part material={m.glass} geometry={tip} />
      <mesh ref={drop} material={m.listed} geometry={liquid} />
      <Part material={m.white} geometry={shaft} />
      <Part material={m.white} geometry={handle} />
      <Part material={m.black} box={[1.1, 3.4, 0.3]} position={[0, 25.4, 1.42]} />
      <Part material={m.white} box={[1.2, 0.7, 3.4]} position={[0, 28.2, -2.1]} />
      <group ref={plunger}>
        <Part material={m.pale} geometry={rod} position-y={29.6} />
        <Part material={m.brass} geometry={button} position-y={30.7} />
      </group>
    </group>
  )
}
