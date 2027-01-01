import type { ThreeElements } from "@react-three/fiber"
import { CylinderGeometry } from "three"
import { materials as m } from "./materials"
import { extrude, Part, roundRect } from "./Part"

const DEPTH = 43
const FRONT = DEPTH / 2

const wall = extrude(
  [[-FRONT, 0], [FRONT - 2, 0], [FRONT - 2, 3], [FRONT - 10, 9], [FRONT - 10, 52], [-FRONT, 52]], 1.8,
).rotateY(-Math.PI / 2)
const head = extrude(roundRect(28.6, 24.6, 0.8), 5.4)
const knob = new CylinderGeometry(0.8, 0.8, 1.4, 16).rotateX(Math.PI / 2)
const columnTop = new CylinderGeometry(0.9, 1.5, 1.6, 20)
const column = new CylinderGeometry(1.5, 1.5, 7.6, 20)
const columnTip = new CylinderGeometry(0.4, 0.8, 1.6, 14)

/** The purification machine from the demo, without logos. Its front faces +z. */
export function Machine(props: ThreeElements["group"]) {
  return (
    <group {...props}>
      {/* Base, tray, and the front lip that keeps the racks in */}
      <Part material={m.casing} box={[36, 8.6, DEPTH]} position={[0, 4.3, 0]} />
      <Part material={m.tray} box={[25.6, 0.5, DEPTH - 3]} position={[3.2, 8.7, 0.6]} />
      <Part material={m.tray} box={[0.6, 0.9, DEPTH - 6]} position={[3.2, 9.2, 0]} />
      <Part material={m.casing} box={[36, 1.1, 0.8]} position={[0, 9.1, FRONT - 0.4]} />
      <Part material={m.casing} box={[1.5, 2.6, 2.4]} position={[17.25, 9.8, FRONT - 1.2]} />
      <Part material={m.casing} box={[5, 2.6, 2.4]} position={[-15.5, 9.8, FRONT - 1.2]} />

      {/* Tower, side wall, back and top */}
      <Part material={m.dark} box={[7.6, 52, DEPTH - 10]} position={[-14.2, 34.6, -5]} />
      <Part material={m.dark} geometry={wall} position={[18, 8.6, 0]} />
      <Part material={m.darkest} box={[26, 52, 1.4]} position={[3.2, 34.6, -FRONT + 0.7]} />
      <Part material={m.dark} box={[26.4, 25, DEPTH - 12]} position={[3.1, 48.1, -5.4]} />
      <Part material={m.casing} box={[36.4, 3.4, DEPTH - 9]} position={[0, 62.3, -5.4]} />

      {/* Screen, tipped back a little */}
      <group position={[3.4, 48.6, FRONT - 10.6]} rotation-x={-0.07}>
        <Part material={m.casing} geometry={head} />
        <Part material={m.screen} box={[23.4, 17.4, 0.12]} position={[0, 1.6, 5.46]} />
        <Part material={m.button} box={[1.6, 1, 0.3]} position={[10.2, -9.8, 5.5]} />
        <Part material={m.dark} box={[1.3, 0.7, 0.2]} position={[-10.6, -9.8, 5.45]} />
      </group>

      {/* Arm, valve and column on the tower */}
      <Part material={m.darkest} box={[1.6, 48, 1]} position={[-14.6, 34.6, FRONT - 9.9]} />
      <Part material={m.dark} box={[5.6, 6, 9]} position={[-9.4, 30.6, FRONT - 6.6]} />
      <Part material={m.white} box={[5.2, 5.6, 0.3]} position={[-9.4, 30.6, FRONT - 1.95]} />
      <Part material={m.darkest} box={[3.2, 7, 2.6]} position={[-14.6, 25, FRONT - 8.4]} />
      <Part material={m.pale} geometry={knob} position={[-14.6, 22.8, FRONT - 6.6]} />
      <Part material={m.pale} geometry={knob} position={[-14.6, 25.4, FRONT - 6.6]} />
      <Part material={m.brass} geometry={columnTop} position={[-14.6, 20.6, FRONT - 7.6]} />
      <Part material={m.white} geometry={column} position={[-14.6, 16, FRONT - 7.6]} />
      <Part material={m.white} geometry={columnTip} position={[-14.6, 11.4, FRONT - 7.6]} />
    </group>
  )
}
