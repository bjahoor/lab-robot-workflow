import type { ThreeElements } from "@react-three/fiber"
import { CylinderGeometry } from "three"
import { materials as m } from "./materials"
import { extrude, Part, roundRect } from "./Part"

const disc = (radius: number, height: number, segments = 40) => new CylinderGeometry(radius, radius, height, segments).translate(0, height / 2, 0)
const back = extrude(roundRect(4.2, 4.2, 0.7), 1.36), seam = extrude(roundRect(4.1, 4.1, 0.65), 0.1)
const front = extrude(roundRect(4.2, 4.2, 0.7), 0.86), face = extrude(roundRect(3.9, 3.9, 0.55), 0.05)
const lens = disc(0.5, 0.06).rotateX(Math.PI / 2), pupil = disc(0.28, 0.08).rotateX(Math.PI / 2), cable = disc(0.28, 3.4, 16).rotateZ(Math.PI / 2)

/** A RealSense D405: 42 x 42 x 23 mm, with two lenses 18 mm apart. It looks along +z. */
export function Camera(props: ThreeElements["group"]) {
  return (
    <group {...props}>
      <Part material={m.pale} geometry={back} />
      <Part material={m.darkest} geometry={seam} position-z={1.35} />
      <Part material={m.pale} geometry={front} position-z={1.42} />
      <Part material={m.darkest} geometry={face} position-z={2.25} />
      {[-0.9, 0.9].map((x) => (
        <group key={x} position={[x, 0, 2.3]}>
          <Part material={m.black} geometry={lens} />
          <Part material={m.screen} geometry={pupil} />
        </group>
      ))}
      <Part material={m.holder} box={[1, 1.3, 0.8]} position={[-2.5, 0, 0.75]} />
      <Part material={m.darkest} geometry={cable} position={[-2.9, 0, 0.75]} />
    </group>
  )
}

/** On the arm's side of the tool changer, so it never moves between tools. It hangs down beside them, to see what they touch. */
export function WristCamera() {
  return (
    <>
      <Part material={m.casing} box={[3, 0.5, 8.4]} position={[0, 3.9, 6]} />
      <Part material={m.casing} box={[3, 9.6, 0.5]} position={[0, -0.7, 10.2]} />
      <Camera position={[0, -5.2, 9.2]} rotation-x={Math.PI / 2 + 0.48} />
    </>
  )
}

const pole = disc(0.9, 1), foot = disc(6, 1)

/** On a pole at the corner of the bench, where the arm never reaches, looking down at the racks. */
export function PoleCamera({ height, ...props }: ThreeElements["group"] & { height: number }) {
  return (
    <group {...props}>
      <Part material={m.holder} geometry={foot} />
      <Part material={m.holder} geometry={pole} scale={[1, height, 1]} />
      <Camera position-y={height} rotation-order="YXZ" rotation-x={0.92} />
    </group>
  )
}
