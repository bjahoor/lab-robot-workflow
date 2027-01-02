import { useReducedMotion } from "motion/react"
import { useRef, useState, type KeyboardEvent } from "react"
import { PICK, setups, type Setup } from "../hardwareList"
import { picture } from "../pictures"
import { PopUp } from "./PopUp"
import { Viewer } from "./Viewer"

const LAST = setups.length - 1

const area = ({ bench: [width, depth] }: Setup) => (width * depth) / 10000
const highestPrice = Math.max(...setups.map(({ price }) => price)), biggestBench = Math.max(...setups.map(area))

const isSmall = () => matchMedia("(width <= 56.25rem)").matches
/** The bench comes a little closer on big screens, and steps back for its sizes. */
const fit = (_: number, sizes: boolean) => (sizes || isSmall() ? { width: 0.84, height: 0.86 } : { width: 0.99, height: 1.01 })

/** One setup at work in 3D, with what it costs. The names at the top switch between the three. */
export function SetupPopUp({ first, onClose }: { first: number; onClose: () => void }) {
  const [at, setAt] = useState(first), [ready, setReady] = useState<number | null>(null)
  const [playing, setPlaying] = useState(true), [sizes, setSizes] = useState(false)
  const names = useRef<HTMLButtonElement[]>([]), strip = useRef<HTMLDivElement>(null)
  const still = useReducedMotion() ?? false
  const { id, name, verdict, why, lanes, now } = setups[at]

  const go = (to: number) => {
    if (to < 0 || to > LAST) return
    setAt(to)
    setReady(null)
    setSizes(false)
  }
  const onKeyDown = (event: KeyboardEvent) => {
    const to = at + ({ ArrowLeft: -1, ArrowRight: 1 }[event.key] ?? 0)
    if (to === at || to < 0 || to > LAST) return
    go(to)
    names.current[to].focus()
  }

  // This runs on every frame, so it writes to the page directly.
  const showProgress = (t: number) => {
    const steps = now(t)
    strip.current?.querySelectorAll("ol").forEach((lane, i) => {
      for (const [j, step] of [...lane.children].entries()) step.toggleAttribute("data-on", j === steps[i])
    })
  }

  return (
    <PopUp
      label="Three ways I could set it up"
      className="setup-popup"
      onClose={onClose}
      head={
        <>
          <div className="setup-names" role="tablist" aria-label="Setups" onKeyDown={onKeyDown}>
            {setups.map(({ name }, i) => (
              <button
                key={name}
                ref={(button) => { if (button) names.current[i] = button }}
                type="button"
                role="tab"
                id={`setup-tab-${i}`}
                aria-selected={i === at}
                aria-controls="setup-panel"
                tabIndex={i === at ? 0 : -1}
                onClick={() => go(i)}
              >
                {name}{i === PICK && <span className="sr-only">, my pick</span>}
              </button>
            ))}
          </div>
          <button type="button" className="setup-step" aria-label="Previous setup" aria-disabled={at === 0} onClick={() => go(at - 1)}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg></button>
          <button type="button" className="setup-step" aria-label="Next setup" aria-disabled={at === LAST} onClick={() => go(at + 1)}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7" /></svg></button>
        </>
      }
    >
      <div id="setup-panel" className="setup-body" role="tabpanel" aria-labelledby={`setup-tab-${at}`}>
        <section className="setup-say">
          <span className={at === PICK ? "method ink" : "method"}>{at === PICK ? "My pick" : "I’d pass on this"}</span>
          <h2>{verdict}</h2>
          <p>{why}</p>
          <table>
            <thead><tr><th scope="col"><span className="sr-only">Setup</span></th><th scope="col">Robots cost</th><th scope="col">Bench size</th></tr></thead>
            <tbody>
              {setups.map((setup, i) => (
                <tr key={setup.id} aria-current={i === at || undefined}>
                  <th scope="row">{setup.short}</th>
                  <td>{setup.atLeast && "From "}${setup.price.toLocaleString("en-US")}<i style={{ width: `${(setup.price / highestPrice) * 100}%` }} /></td>
                  <td>{area(setup).toFixed(1)} m²<i style={{ width: `${(area(setup) / biggestBench) * 100}%` }} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
        <Viewer
          id={id}
          name={name}
          sizes={sizes}
          onSizes={setSizes}
          playing={playing}
          onPlay={setPlaying}
          fit={fit}
          onProgress={showProgress}
          onReady={() => setReady(at)}
        >
          <img key={id} className="viewer-poster" data-gone={ready === at} src={picture(`setup-${at + 1}-still`)} alt="" />
        </Viewer>
        <section className="setup-run">
          <p><b>One run</b><span>Not to scale</span></p>
          <div ref={strip} key={id}>
            {lanes.map(({ who, steps }) => (
              <div key={who} className="setup-lane">
                <b>{who}</b>
                <ol>{steps.map(([step, share], i) => <li key={i} className={step ? undefined : "waits"} style={{ flexGrow: share }}>{step || "Waits"}</li>)}</ol>
              </div>
            ))}
          </div>
          {still && <span className="sr-only">Nothing moves, because reduced motion is on.</span>}
        </section>
      </div>
    </PopUp>
  )
}
