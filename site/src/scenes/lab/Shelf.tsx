import type { ThreeElements } from "@react-three/fiber"
import { useEffect } from "react"
import { INK, materials as m, ORANGE } from "./materials"
import { Part, useDrawing, write } from "./Part"

/** The height of the shelf, and how deep it is. */
export const SHELF_Y = 9.65, SHELF_DEPTH = 38
/** The middle of the other two lanes. The first tube rack runs at 0. */
export const SECOND_RACK_X = -12.6, VIALS_X = 11.2
/** How far back from the front edge the middle of the handoff spot is. */
const HANDOFF = 7.6
export const HANDOFF_Z = SHELF_DEPTH - HANDOFF

const WIDTH = 35.6, MIDDLE = -1.7
const rails = [SECOND_RACK_X - 6.25, -6.3, 6.25, VIALS_X - 3.45, VIALS_X + 3.45]
/** Two slippery strips under each rack. They wear instead of the rack, and can be replaced. */
const strips = [[SECOND_RACK_X, 4], [0, 4], [VIALS_X, 1.9]].flatMap(([lane, apart]) => [lane - apart, lane + apart])
const legs = [[-18.4, 2.4], [15.2, 2.4], [-18.4, SHELF_DEPTH - 2], [15.2, SHELF_DEPTH - 2]]

/** The staging area, level with the machine's floor, so racks slide and never have to be carried. It has two lanes for the machine's racks and one for the vials. Its top is y = 0 and its back edge is z = 0. */
export function Shelf({ handoff = false, darkStrips = false, ...props }: ThreeElements["group"] & { handoff?: boolean; darkStrips?: boolean }) {
  const sign = useDrawing(420, 840, (pen) => {
    pen.strokeStyle = ORANGE
    pen.lineWidth = 16
    pen.strokeRect(22, 22, 376, 796)
    pen.translate(210, 420)
    pen.rotate(-Math.PI / 2)
    write(pen, "Handoff", 0, 0, 130, { align: "center", color: INK })
    pen.resetTransform()
  })
  useEffect(() => sign.show(), [sign])
  return (
    <group {...props}>
      <Part material={m.mat} box={[WIDTH, 0.9, SHELF_DEPTH]} position={[MIDDLE, -0.45, SHELF_DEPTH / 2 + 0.1]} />
      {legs.map(([x, z]) => <Part key={`${x} ${z}`} userData={{ feature: "height" }} material={m.holder} box={[1.3, SHELF_Y - 0.9, 1.3]} position={[x, -0.9 - (SHELF_Y - 0.9) / 2, z]} />)}
      {/* Rails keep each rack in its lane */}
      {rails.map((x) => <Part key={x} userData={{ feature: "rails" }} material={m.pale} box={[0.55, 0.9, SHELF_DEPTH - 1]} position={[x, 0.45, SHELF_DEPTH / 2 + 0.1]} />)}
      {strips.map((x) => <Part key={x} userData={{ feature: "strips" }} material={darkStrips ? m.darkest : m.white} castShadow={false} box={[0.8, 0.1, SHELF_DEPTH - 1]} position={[x, -0.01, SHELF_DEPTH / 2 + 0.1]} />)}
      {handoff && (
        <mesh position={[VIALS_X, 0.03, HANDOFF_Z]} rotation-x={-Math.PI / 2}>
          <planeGeometry args={[6.3, 14]} />
          <meshBasicMaterial map={sign.texture} transparent polygonOffset polygonOffsetFactor={-2} />
        </mesh>
      )}
    </group>
  )
}
