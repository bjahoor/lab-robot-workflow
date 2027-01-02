import type { ThreeElements } from "@react-three/fiber"
import { materials as m } from "./materials"
import { extrude, lathe, Part, roundRect, type Point } from "./Part"

const block = extrude(roundRect(14.6, 10.4, 0.8), 13.2).rotateX(-Math.PI / 2)
const lid = extrude(roundRect(13.8, 9.6, 0.6), 0.5).rotateX(-Math.PI / 2)
const rim = lathe([[0.56, 13.5], [0.72, 13.7], [0.72, 16], [0.6, 16], [0.56, 14]], 18)
const spots = Array.from({ length: 24 }, (_, i): Point => [-5.25 + Math.floor(i / 4) * 2.1, 3.15 - (i % 4) * 2.1])

/** A tall box of clean tips, 150 mm long. */
export function TipBox(props: ThreeElements["group"]) {
  return (
    <group {...props}>
      <Part material={m.holder} geometry={block} />
      <Part material={m.pale} geometry={lid} position-y={13.2} />
      {spots.map(([x, z], i) => <Part key={i} material={m.white} geometry={rim} position={[x, 0, z]} />)}
    </group>
  )
}
