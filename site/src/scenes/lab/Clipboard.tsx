import type { ThreeElements } from "@react-three/fiber"
import { useImperativeHandle, useRef, type Ref } from "react"
import type { Group } from "three"
import { INK, materials as m, ORANGE } from "./materials"
import { extrude, Part, roundRect, useDrawing, write } from "./Part"
import type { Transfer } from "./TubeRack"

export type ClipboardHandle = {
  group: Group
  /** Ticks off the first `done` tubes and marks the `current` one. Use -1 for none. */
  show: (done: number, current: number) => void
}

const board = extrude(roundRect(14.6, 21.4, 0.6), 0.5)

type Props = Omit<ThreeElements["group"], "ref"> & { ref?: Ref<ClipboardHandle>; transfers: Transfer[] }

/** The machine's list on a clipboard. It says which tubes to empty, not where they go. */
export function Clipboard({ ref, transfers, ...props }: Props) {
  const group = useRef<Group>(null!)
  const paper = useDrawing(640, 920, (pen, done: number, current: number) => {
    pen.fillStyle = "#fff"
    pen.fillRect(0, 0, 640, 920)
    write(pen, "List", 48, 90, 96)
    write(pen, "Tubes to empty", 592, 98, 44, { color: "#6b6c70", align: "right", weight: 400 })
    pen.fillStyle = INK
    pen.fillRect(48, 152, 544, 4)
    transfers.forEach(({ tube }, i) => {
      const y = 250 + i * 170
      if (i === current) {
        pen.fillStyle = "#ffd3c2"
        pen.fillRect(24, y - 76, 592, 152)
      }
      pen.strokeStyle = INK
      pen.lineWidth = 8
      pen.strokeRect(56, y - 42, 84, 84)
      write(pen, `(${tube.join(", ")})`, 196, y + 4, 112, { color: i < done ? "#8b8b8d" : INK })
      if (i >= done) return
      pen.strokeStyle = ORANGE
      pen.lineWidth = 20
      pen.lineCap = pen.lineJoin = "round"
      pen.beginPath()
      pen.moveTo(68, y - 4)
      pen.lineTo(94, y + 26)
      pen.lineTo(152, y - 50)
      pen.stroke()
      pen.lineCap = "butt"
      pen.lineJoin = "miter"
    })
  })
  useImperativeHandle(ref, () => ({ group: group.current, show: paper.show }), [paper])

  return (
    <group ref={group} {...props}>
      <Part material={m.board} geometry={board} />
      <Part material={m.clip} box={[5.4, 1.7, 0.7]} position={[0, 9.9, 0.9]} />
      <Part material={m.clip} box={[2.4, 1.3, 0.5]} position={[0, 11, 0.8]} />
      <mesh position={[0, -0.7, 0.53]}>
        <planeGeometry args={[12.8, 18.4]} />
        <meshBasicMaterial map={paper.texture} />
      </mesh>
    </group>
  )
}
