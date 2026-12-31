import type { ThreeElements } from "@react-three/fiber"
import { useImperativeHandle, useRef, type Ref } from "react"
import type { Group } from "three"
import { INK, materials as m, ORANGE } from "./materials"
import { extrude, Part, roundRect, useDrawing, write } from "./Part"
import type { Transfer } from "./TubeRack"

export type TabletHandle = {
  group: Group
  /** Lights up the first `done` lines, outlines the `current` one and fills the `marked` one. Use -1 for none. */
  show: (done: number, current: number, marked: number) => void
}

const body = extrude(roundRect(16.8, 20.8, 0.9), 0.8)

type Props = Omit<ThreeElements["group"], "ref"> & { ref?: Ref<TabletHandle>; transfers: Transfer[] }

/** Our record on a tablet. It opens with the vial assigned to each tube, and a line lights up once that transfer is done. */
export function Tablet({ ref, transfers, ...props }: Props) {
  const group = useRef<Group>(null!)
  const screen = useDrawing(640, 800, (pen, done: number, current: number, marked: number) => {
    pen.fillStyle = "#262932"
    pen.fillRect(0, 0, 640, 800)
    write(pen, "Record", 44, 80, 88, { color: "#f5f3f0" })
    write(pen, `${done} of ${transfers.length} done`, 596, 86, 46, { color: "#a9abb1", align: "right", weight: 400 })
    pen.fillStyle = "#4a4d57"
    pen.fillRect(44, 146, 552, 4)
    transfers.forEach(({ tube, vial }, i) => {
      const y = 236 + i * 156
      if (i === marked) {
        pen.fillStyle = ORANGE
        pen.fillRect(20, y - 70, 600, 140)
      }
      if (i === current) {
        pen.strokeStyle = ORANGE
        pen.lineWidth = 6
        pen.strokeRect(20, y - 67, 600, 134)
      }
      const color = i === marked ? INK : i < done ? "#f5f3f0" : "#888b95"
      write(pen, `(${tube.join(", ")})`, 44, y + 4, 82, { color })
      write(pen, "→", 330, y, 76, { color: i < done && i !== marked ? ORANGE : color, align: "center" })
      write(pen, `Vial ${vial}`, 598, y + 4, 82, { color, align: "right" })
    })
  })
  useImperativeHandle(ref, () => ({ group: group.current, show: screen.show }), [screen])

  return (
    <group ref={group} {...props}>
      <Part material={m.black} geometry={body} />
      <mesh position-z={0.84}>
        <planeGeometry args={[15.4, 19.25]} />
        <meshBasicMaterial map={screen.texture} />
      </mesh>
    </group>
  )
}
