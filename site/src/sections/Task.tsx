import { useInView, useReducedMotion } from "motion/react"
import { Component, lazy, Suspense, useRef, useState, type PointerEvent, type ReactNode } from "react"
import { Reveal } from "../components/Reveal"
import { Section } from "../components/Section"

const TaskScene = lazy(() => import("../scenes/TaskScene"))

type Dot = { spot: string; title: string; text: string }
type Stage = { title: string; text: string; dots: Dot[] }

const stages: Stage[] = [
  {
    title: "Move the rack",
    text: "Lift the rack out of the machine and set it down without breaking a tube.",
    dots: [
      { spot: "machine", title: "The machine", text: "A CombiFlash. It separates a mixture and collects it in tubes, a little in each." },
      { spot: "rack", title: "The rack", text: "Holds up to 75 thin glass tubes, in 5 rows of 15." },
      { spot: "staging", title: "Staging area", text: "A clear spot to work in." },
    ],
  },
  {
    title: "Transfer the samples",
    text: "The machine lists which tubes to empty. Assign each one a vial, then move the liquid with a pipette.",
    dots: [
      { spot: "list", title: "The list", text: "From the machine: what to do. (2, 4) means row 2, column 4. Those tubes are orange here. These are examples." },
      { spot: "pipette", title: "Pipette", text: "Draws up liquid, then lets it out somewhere else." },
      { spot: "vials", title: "Vials", text: "The list doesn’t say where samples go, so we assign each tube its own vial before starting. Nothing mixes." },
      { spot: "record", title: "The record", text: "From us: the vial we assigned to each tube. A line lights up once that transfer is done." },
    ],
  },
  {
    title: "Hand off",
    text: "Move the filled vials to a separate spot, left open, with a record of what went where.",
    dots: [
      { spot: "vials", title: "Open vials", text: "Handed over with the caps left off." },
      { spot: "handoff", title: "Handoff spot", text: "Away from the work, so finished vials are easy to find." },
      { spot: "record", title: "The record", text: "Goes with the vials, so everyone knows what is in each one. The list stays behind." },
    ],
  },
]

/** Long enough to ignore a mouse that is only passing by. */
const HOVER_DELAY = 90

const isMouse = (event: PointerEvent) => event.pointerType === "mouse"

export function Task() {
  const [stage, setStage] = useState(0)
  const [open, setOpen] = useState<string | null>(null)
  const [resting, setResting] = useState(false)
  const frame = useRef<HTMLDivElement>(null)
  const note = useRef<HTMLDivElement>(null)
  const dots = useRef(new Map<string, HTMLButtonElement>())
  const bars = useRef<HTMLElement[]>([])
  const hover = useRef(0)
  const near = useInView(frame, { once: true, margin: "600px" })
  const seen = useInView(frame)
  const still = useReducedMotion() ?? false
  const { title, text, dots: spots } = stages[stage]
  const opened = spots.find(({ spot }) => spot === open)

  const choose = (next: number) => {
    setStage(next)
    setOpen(null)
  }

  // These run on every frame, so they write to the page directly.
  const showProgress = (t: number) => bars.current.forEach((bar, i) => { bar.style.scale = `${i === stage ? t : 0} 1` })
  const place = (spot: string, x: number, y: number) => {
    const dot = dots.current.get(spot), box = frame.current
    if (!dot || !box) return
    const { clientWidth: w, clientHeight: h } = box
    const left = Math.min(w - 18, Math.max(18, x * w)), top = Math.min(h - 18, Math.max(18, y * h))
    dot.style.translate = `${left}px ${top}px`
    dot.style.visibility = "visible"
    if (spot !== open || !note.current) return
    const { offsetWidth, offsetHeight } = note.current
    const above = top - offsetHeight - 20
    note.current.style.translate = `${Math.min(w - offsetWidth - 8, Math.max(8, left - offsetWidth / 2))}px ${above > 4 ? above : top + 20}px`
    note.current.style.visibility = "visible"
  }

  return (
    <Section
      id="task"
      title="The task"
      intro="A machine has just split a chemical mixture into a rack of glass tubes. The useful ones need to go into vials. The job has three stages."
      tint
    >
      <Reveal className="stages">
        <div ref={frame} className="run stage-scene" onClick={() => setOpen(null)}>
          <div className="stage-picture" role="img" aria-label={`${title}. ${text}`}>
            <SceneBoundary>
              <Suspense>
                {near && (
                  <TaskScene
                    stage={stage}
                    running={seen}
                    still={still}
                    loop={resting || open !== null}
                    onProgress={showProgress}
                    onDone={() => choose((stage + 1) % stages.length)}
                    onPlace={place}
                  />
                )}
              </Suspense>
            </SceneBoundary>
          </div>
          {spots.map(({ spot, title }) => (
            <button
              key={`${stage}-${spot}`}
              ref={(dot) => {
                if (!dot) return
                dots.current.set(spot, dot)
                return () => { if (dots.current.get(spot) === dot) dots.current.delete(spot) }
              }}
              type="button"
              className="stage-dot"
              aria-label={title}
              aria-describedby={spot === open ? "stage-note" : undefined}
              onPointerEnter={(event) => isMouse(event) && setOpen(spot)}
              onPointerLeave={(event) => isMouse(event) && setOpen(null)}
              onFocus={() => setOpen(spot)}
              onBlur={() => setOpen(null)}
              onClick={(event) => { event.stopPropagation(); setOpen(spot) }}
              onKeyDown={({ key }) => key === "Escape" && setOpen(null)}
            />
          ))}
          {opened && (
            <div key={`${stage}-${open}`} ref={note} id="stage-note" role="tooltip" className="stage-note">
              <b>{opened.title}</b>{opened.text}
            </div>
          )}
          <i /><i /><i /><i />
        </div>
        <ol className="stage-list">
          {stages.map(({ title, text }, i) => (
            <li
              key={title}
              aria-current={i === stage ? "step" : undefined}
              onPointerEnter={(event) => {
                if (!isMouse(event)) return
                hover.current = window.setTimeout(() => { setResting(true); choose(i) }, HOVER_DELAY)
              }}
              onPointerLeave={() => { clearTimeout(hover.current); setResting(false) }}
            >
              <p className="label">Stage {i + 1}</p>
              <h3><button type="button" onClick={() => choose(i)}>{title}</button></h3>
              <p className="card-text">{text}</p>
              <span className="stage-track"><span ref={(bar) => { if (bar) bars.current[i] = bar }} /></span>
            </li>
          ))}
        </ol>
      </Reveal>
    </Section>
  )
}

/** If the 3D scene can't run, its frame stays empty and the rest of the page still works. */
class SceneBoundary extends Component<{ children: ReactNode }> {
  state = { failed: false }
  static getDerivedStateFromError = () => ({ failed: true })
  render() { return this.state.failed ? null : this.props.children }
}
