import type { ThreeElements } from "@react-three/fiber"
import type { Ref } from "react"
import type { Mesh } from "three"
import { materials as m } from "./materials"
import { extrude, lathe, Part, roundRect, type Point } from "./Part"

const block = extrude(roundRect(14.6, 10.4, 0.8), 7.6).rotateX(-Math.PI / 2)
const lid = extrude(roundRect(13.8, 9.6, 0.6), 0.5).rotateX(-Math.PI / 2)
const rim = lathe([[0.3, 7.9], [0.62, 8.1], [0.62, 10.1], [0.44, 10.1], [0.44, 8.4]], 16)
const spots = Array.from({ length: 24 }, (_, i): Point => [-5.25 + Math.floor(i / 4) * 2.1, 3.15 - (i % 4) * 2.1])

/** Where the next clean tip stands in its box. */
export const NEXT_TIP = { x: spots[0][0], y: 0.9, z: spots[0][1] }

/** A box of clean tips. `next` is the one that gets taken. */
export function TipBox({ next, ...props }: ThreeElements["group"] & { next?: Ref<Mesh> }) {
  return (
    <group {...props}>
      <Part material={m.holder} geometry={block} />
      <Part material={m.pale} geometry={lid} position-y={7.6} />
      {spots.map(([x, z], i) => <Part key={i} ref={i ? undefined : next} material={m.white} geometry={rim} position={[x, 0, z]} />)}
    </group>
  )
}

/** An open bin for used tips. */
export function TipBin(props: ThreeElements["group"]) {
  return (
    <group {...props}>
      <Part material={m.black} box={[9.4, 0.6, 9.4]} position={[0, 0.3, 0]} />
      {[-4.45, 4.45].map((side) => (
        <group key={side}>
          <Part material={m.black} box={[9.4, 10, 0.5]} position={[0, 5, side]} />
          <Part material={m.black} box={[0.5, 10, 9.4]} position={[side, 5, 0]} />
        </group>
      ))}
    </group>
  )
}
