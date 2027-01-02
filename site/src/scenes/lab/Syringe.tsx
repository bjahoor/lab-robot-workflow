import type { ThreeElements } from "@react-three/fiber"
import { useImperativeHandle, useRef, type Ref } from "react"
import { CylinderGeometry, type Group, type Mesh } from "three"
import { materials as m } from "./materials"
import { extrude, lathe, Part, roundRect, type Point } from "./Part"

const disc = (radius: number, height: number, segments = 40) => new CylinderGeometry(radius, radius, height, segments).translate(0, height / 2, 0)
/** Drawn from above, as [x, z], and `height` tall. */
export const fromAbove = (outline: Point[], height: number) => extrude(outline.map(([x, z]): Point => [x, -z]), height).rotateX(-Math.PI / 2)

/** How far the plunger moves to draw a full tube. */
export const PLUNGER_TRAVEL = 6.2

const needle = disc(0.105, 15.2, 12), hub = lathe([[0.12, 14.4], [0.34, 14.6], [0.42, 16.1], [0.3, 16.4]], 20)
const barrel = lathe([[0.3, 15.9], [0.3, 16.5], [1.04, 17], [1.1, 17.1], [1.1, 26], [1, 26]], 30)
const rim = extrude(roundRect(4, 2.2, 0.9), 0.28).rotateX(-Math.PI / 2)
const liquid = disc(0.97, 1, 24), stopper = disc(0.98, 0.7, 24), head = disc(1.15, 0.3, 24)

export type SyringeHandle = {
  /** Pulls the plunger, from 0 to 1. */
  set: (full: number) => void
}

/** A throwaway 20 mL syringe with a long blunt needle. Its position is the needle's point. */
export function Syringe({ ref, ...props }: Omit<ThreeElements["group"], "ref"> & { ref?: Ref<SyringeHandle> }) {
  const plunger = useRef<Group>(null!), drawn = useRef<Mesh>(null!)
  useImperativeHandle(ref, () => ({
    set(full) {
      plunger.current.position.y = full * PLUNGER_TRAVEL
      drawn.current.visible = full > 0.01
      drawn.current.scale.y = Math.max(0.01, full * PLUNGER_TRAVEL)
    },
  }), [])
  return (
    <group {...props}>
      <Part userData={{ feature: "needle" }} material={m.clip} geometry={needle} />
      <Part userData={{ feature: "needle" }} material={m.listed} geometry={hub} />
      <mesh ref={drawn} material={m.listed} geometry={liquid} position-y={17.05} visible={false} />
      <group ref={plunger}>
        <Part material={m.white} geometry={stopper} position-y={17.05} />
        <Part material={m.white} box={[1.3, 9.6, 0.22]} position-y={22.5} />
        <Part material={m.white} box={[0.22, 9.6, 1.3]} position-y={22.5} />
        <Part material={m.white} geometry={head} position-y={27.2} />
      </group>
      <Part material={m.glass} geometry={barrel} />
      <Part userData={{ feature: "syringe" }} material={m.vial} geometry={barrel} />
      <Part userData={{ feature: "syringe" }} material={m.white} geometry={rim} position-y={25.9} />
    </group>
  )
}

/** How far apart the fresh syringes hang, and how many there are. */
export const SYRINGE_GAP = 6.4, SYRINGE_COUNT = 4
const WIDTH = SYRINGE_COUNT * SYRINGE_GAP
const hangAt = (i: number) => (i - (SYRINGE_COUNT - 1) / 2) * SYRINGE_GAP
const notches = Array.from({ length: SYRINGE_COUNT }, (_, i) => hangAt(i)).flatMap((x): Point[] => [
  [x - 0.85, -1.6], [x - 0.5, -0.8], [x - 0.5, 0.2], [x, 0.5], [x + 0.5, 0.2], [x + 0.5, -0.8], [x + 0.85, -1.6],
])
const ledge = fromAbove([[WIDTH / 2, -1.6], [WIDTH / 2, 2.4], [-WIDTH / 2, 2.4], [-WIDTH / 2, -1.6], ...notches], 0.5)

/** Fresh syringes in an open frame. Each hangs by its shoulder in a notch that is open at the back, where the tool comes from. */
export function SyringeRack({ first, ...props }: ThreeElements["group"] & { first?: Ref<Group> }) {
  return (
    <group {...props}>
      <Part material={m.holder} geometry={ledge} position-y={31} />
      <Part material={m.holder} box={[WIDTH, 1.6, 0.6]} position={[0, 36.9, 1.42]} />
      {[-1, 1].map((side) => (
        <group key={side} position-x={side * (WIDTH / 2 - 0.4)}>
          <Part material={m.holder} box={[0.8, 37.7, 0.8]} position={[0, 18.85, 1.9]} />
          <Part material={m.holder} box={[0.8, 0.8, 9]} position={[0, 0.4, 0]} />
        </group>
      ))}
      <Part material={m.holder} box={[WIDTH, 0.8, 0.8]} position={[0, 0.4, 1.9]} />
      {Array.from({ length: SYRINGE_COUNT }, (_, i) => (
        <group key={i} ref={i ? undefined : first} position={[hangAt(i), 15, 0]}><Syringe /></group>
      ))}
    </group>
  )
}

const binWalls = [[0, -4.1, 9, 0.3], [0, 4.1, 9, 0.3], [-4.4, 0, 0.3, 8.4], [4.4, 0, 0.3, 8.4]]

/** The bar that slides in behind a used syringe and holds it back while the tool pulls away, over a bin. */
export function SyringeBin(props: ThreeElements["group"]) {
  return (
    <group {...props}>
      <Part material={m.listed} box={[7.4, 2.4, 0.62]} position={[-1.9, 36.9, -1.5]} />
      <Part material={m.holder} box={[1.2, 38.1, 1.2]} position={[-6, 19.05, -1.5]} />
      {binWalls.map(([x, z, width, depth], i) => <Part key={i} material={m.casing} box={[width, 13, depth]} position={[x + 0.2, 6.5, z + 0.5]} />)}
      <Part material={m.casing} box={[9, 0.3, 8.4]} position={[0.2, 0.15, 0.5]} />
    </group>
  )
}
