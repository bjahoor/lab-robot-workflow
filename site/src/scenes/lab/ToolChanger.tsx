import { BoxGeometry, CylinderGeometry, type Material } from "three"
import { materials as m } from "./materials"
import { extrude, lathe, Part } from "./Part"

/** An ATI QC-7 with its plates. This is how tall each half is. Both stand on y = 0. */
export const TOOL_HALF = 3.26, ARM_HALF = 4.36

const disc = (radius: number, height: number, segments = 48) => new CylinderGeometry(radius, radius, height, segments).translate(0, height / 2, 0)
/** A block with its corners cut off. */
function body(height: number) {
  const x = 2.275, z = 2.725, cut = 1.05
  return extrude([[cut - x, -z], [x - cut, -z], [x, cut - z], [x, z - cut], [x - cut, z], [cut - x, z], [-x, z - cut], [-x, cut - z]], height).rotateX(-Math.PI / 2)
}
const armBody = body(2.84), toolBody = body(1.71), armPlate = disc(3.11, 1.52), toolPlate = disc(3.15, 1.55)
const nose = disc(1.18, 1.25), ball = new CylinderGeometry(0.24, 0.24, 0.16, 14).rotateX(Math.PI / 2), well = disc(1.25, 0.03)
const pin = lathe([[0, 0.57], [0.16, 0.5], [0.28, 0.25], [0.28, 0]], 16), hole = disc(0.3, 0.03), bolt = disc(0.27, 0.04, 16)
const port = disc(0.5, 0.05, 20).rotateX(Math.PI / 2).scale(0.72, 0.72, 1), block = new BoxGeometry(3.28, 1.5, 3.35)
const plug = new CylinderGeometry(0.62, 0.62, 0.5, 20).rotateZ(Math.PI / 2), wire = disc(0.13, 2.4, 10).rotateZ(Math.PI / 2)
const pins = [[1.3, 1.7], [-1.3, -1.7]]

/** The air ports on both sides, and the block that carries the wires across. */
function Ports({ y, material }: { y: number; material: Material }) {
  return (
    <>
      {[[1, [-0.8, 0, 0.8]], [-1, [-0.43, 0.43]]].flatMap(([side, spots]) => (spots as number[]).map((x) => (
        <Part key={`${side} ${x}`} material={material} geometry={port} position={[x, y, (side as number) * 2.73]} />
      )))}
      <Part material={m.holder} geometry={block} position={[3.9, y, 0]} />
      <Part material={m.pale} geometry={plug} position={[5.7, y, 0]} />
    </>
  )
}

/** The half on each tool: a hole for the lock, and two pins that line it up. */
export function ToolHalf() {
  return (
    <>
      <Part material={m.holder} geometry={toolPlate} />
      <Part material={m.pale} geometry={toolBody} position-y={1.55} />
      <Part material={m.darkest} geometry={well} position-y={TOOL_HALF} />
      {pins.map(([x, z]) => <Part key={x} material={m.tray} geometry={pin} position={[x, TOOL_HALF, z]} />)}
      <Ports y={2.4} material={m.darkest} />
    </>
  )
}

/** The half on the arm: a steel nose whose balls push out to lock. */
export function ArmHalf() {
  return (
    <>
      <Part material={m.tray} geometry={nose} position-y={-1.25} />
      {[0.5, 2.6, 4.7].map((angle) => <group key={angle} rotation-y={angle}><Part material={m.clip} geometry={ball} position={[0, -0.72, 1.14]} /></group>)}
      <Part material={m.pale} geometry={armBody} />
      <Part material={m.holder} geometry={armPlate} position-y={2.84} />
      {[0.785, 2.356, 3.927, 5.498].map((angle) => <Part key={angle} material={m.darkest} geometry={bolt} position={[Math.cos(angle) * 2.5, ARM_HALF, Math.sin(angle) * 2.5]} />)}
      {pins.map(([x, z]) => <Part key={x} material={m.darkest} geometry={hole} position={[x, -0.02, z]} />)}
      <Ports y={1.3} material={m.darkest} />
      {[-0.5, 0.5].map((z) => <Part key={z} material={m.darkest} geometry={wire} position={[-3.4, 1.5, z]} />)}
    </>
  )
}
