import { useEffect, useRef, useState } from "react"
import type { PartToMake } from "../hardwareList"
import type { Act } from "../scenes/model"
import type { Spot } from "../scenes/ModelScene"
import { IdeaDrawing } from "./IdeaDrawing"
import { PopUp } from "./PopUp"
import { Viewer } from "./Viewer"

const isSmall = () => matchMedia("(width <= 56.25rem)").matches
const isShort = () => matchMedia("(height <= 47rem)").matches

/** How long the camera flies before a movement starts, in milliseconds. */
const FLIGHT: Record<Act, number> = { rest: 0, guide: 750, draw: 950, pull: 950, swap: 1100 }

/** The notes stand on both sides of the model. Without them, it gets all of the width. */
function fit(width: number, sizes: boolean) {
  if (isSmall()) return { width: 0.84, height: 0.74, up: 0.06 }
  const across = sizes ? 0.84 : 1 - 680 / width
  return isShort() ? { width: across, height: 0.74, up: 0.14 } : { width: across, height: 0.8, up: 0.07 }
}

/** A part I'd make, with notes that point at it. Picking a note flies to what it is about. */
export function MakePopUp({ part, onClose }: { part: PartToMake; onClose: () => void }) {
  const { id, name, lead, optional, notes, room, tall, check, ideas } = part
  const [held, setHeld] = useState<number | null>(null), [hovered, setHovered] = useState<number | null>(null)
  const [sizes, setSizes] = useState(false), [act, setAct] = useState<Act>("rest")
  const buttons = useRef<HTMLElement[]>([]), wires = useRef<SVGGElement[]>([])

  const wanted = held === null ? "rest" : notes[held].act ?? "rest"
  // These movements need the whole part in view, and swapping has a picture of its own.
  const whole = wanted === "draw" || wanted === "pull", swapping = wanted === "swap"
  const marked = hovered ?? held
  const lit = swapping || (marked === held && whole) ? null : marked

  useEffect(() => {
    if (wanted === "rest") return
    const timer = setTimeout(() => setAct(wanted), FLIGHT[wanted])
    return () => {
      clearTimeout(timer)
      setAct("rest")
    }
  }, [held, wanted])

  const pick = (note: number | null) => {
    setHeld(note)
    if (note !== null) setSizes(false)
  }

  // This runs on every frame, so it writes to the page directly.
  const drawWires = (spots: Spot[]) => {
    const picture = wires.current[0]?.ownerSVGElement?.getBoundingClientRect()
    if (!picture) return
    spots.forEach(({ x, y }, i) => {
      const [line, dot, number] = wires.current[i].children, note = buttons.current[i].getBoundingClientRect()
      const fromX = (notes[i].side === "left" ? note.right + 10 : note.left - 10) - picture.left
      const fromY = note.top + (isShort() ? 22 : 31) - picture.top
      const length = Math.hypot(x - fromX, y - fromY) || 1
      const set = (shape: Element, values: Record<string, number>) => { for (const [key, value] of Object.entries(values)) shape.setAttribute(key, String(value)) }
      set(line, { x1: fromX, y1: fromY, x2: x - ((x - fromX) / length) * 5, y2: y - ((y - fromY) / length) * 5 })
      set(dot, { cx: x, cy: y })
      set(number, { x, y })
    })
  }

  const state = [held !== null && "near", swapping && "away", sizes && "sizing", tall && "tall"].filter(Boolean).join(" ")
  return (
    <PopUp
      label={name}
      className="make-popup"
      onClose={onClose}
      head={<div><h2>{name}{optional && <span className="method">{optional}</span>}</h2><p>{lead}</p></div>}
    >
      <div className={`make-stage ${state}`}>
        <Viewer
          id={swapping ? "swap" : id}
          name={name}
          sizes={sizes}
          onSizes={(on) => {
            setSizes(on)
            if (on) pick(null)
          }}
          onReset={() => pick(null)}
          pin={whole || swapping ? null : held}
          room={isSmall() ? 1 : room}
          whole={whole}
          lit={lit}
          act={act}
          fit={fit}
          onPins={drawWires}
        >
          <svg className="wires" aria-hidden="true">
            {notes.map(({ title }, i) => (
              <g key={title} ref={(wire) => { if (wire) wires.current[i] = wire }} data-on={i === marked || undefined}><line /><circle /><text dy="5">{i + 1}</text></g>
            ))}
          </svg>
        </Viewer>
        <div className="make-notes">
          {notes.map(({ title, text, side, row, watch }, i) => (
            <button
              key={title}
              ref={(button) => { if (button) buttons.current[i] = button }}
              type="button"
              className={side}
              style={{ gridRow: row }}
              aria-pressed={i === held}
              onClick={() => pick(i === held ? null : i)}
              onPointerEnter={(event) => { if (event.pointerType === "mouse") setHovered(i) }}
              onPointerLeave={() => setHovered(null)}
            >
              <span className="make-number" aria-hidden="true">{i + 1}</span>
              <b>{title}</b>
              {text}
              {watch && <em>{watch}</em>}
            </button>
          ))}
        </div>
      </div>
      <div className="make-foot">
        <section>
          <h3>I also considered</h3>
          <ul>
            {ideas.map(({ name, drawing, text, first }) => (
              <li key={name}><IdeaDrawing idea={drawing} /><div><b>{name}</b>{first ? <span className="method">{text}</span> : text}</div></li>
            ))}
          </ul>
        </section>
        <section className="make-check"><h3>{check[0]}</h3><p>{check[1]}</p></section>
      </div>
    </PopUp>
  )
}
