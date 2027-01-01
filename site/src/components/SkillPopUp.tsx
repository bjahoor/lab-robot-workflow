import { useEffect, useImperativeHandle, useRef, useState, type Ref, type RefObject } from "react"
import { skills } from "../skillList"
import { Scripted } from "./Method"
import { BuildFigure, DataFigure, Figure, ReadyFigure } from "./SkillFigures"

const LAST = skills.length - 1
/** Every version of the pop-up, so the box can be as tall as the tallest one. */
const versions = skills.flatMap(({ learned }, skill) => (learned ? [false, true] : [false]).map((learned) => ({ skill, learned })))

/** What makes a version the one on screen. The others only hold space. */
type Live = {
  picture: RefObject<HTMLCanvasElement | null>
  steps: RefObject<HTMLElement[]>
  onRoute: (learned: boolean) => void
  onStep: (start: number) => void
}

function Version({ skill, learned, live }: { skill: number; learned: boolean; live?: Live }) {
  const { scripted, learned: policy, why, steps, ready, never } = skills[skill], route = learned ? policy! : scripted
  const shown = `${skill} ${learned}`
  return (
    <div className={live ? "popup-body" : "popup-body holder"} aria-hidden={!live || undefined} inert={!live}>
      <div className="popup-route">
        {policy ? (
          <>
            <div className="switch" role="group" aria-label="How it's done">
              <button type="button" aria-pressed={!learned} onClick={() => live?.onRoute(false)}>Scripted</button>
              <button type="button" className="learned" aria-pressed={learned} onClick={() => live?.onRoute(true)}>Learned</button>
            </div>
            <p className="small">{learned ? policy.why : "Two ways to do it. Switch to compare."}</p>
          </>
        ) : <><Scripted /><p className="small">{why}</p></>}
      </div>
      <div className="popup-stage">
        <canvas ref={live?.picture} />
        <div className="popup-steps">
          {steps.map(([step], i) => {
            const byPolicy = learned && policy!.policySteps.includes(i)
            return (
              <button
                key={i}
                ref={(button) => { if (button && live) live.steps.current[i] = button }}
                type="button"
                className={byPolicy ? "by-policy" : undefined}
                onClick={() => live?.onStep(i ? steps[i - 1][1] + 0.001 : 0)}
              >
                <i />
                <em>{byPolicy ? "Policy" : "Script"}</em>
                <span><b>{i + 1}</b> {step}</span>
              </button>
            )
          })}
        </div>
      </div>
      <div className="popup-facts">
        <section>
          {live ? <BuildFigure key={shown} skill={skill} learned={learned} /> : <Figure />}
          <div>
            <h3>How we’d build it</h3>
            <p>{route.build}</p>
            {learned && <p className="small"><b>Starts</b> {policy!.starts}. <b>Ends</b> when {policy!.ends}.</p>}
            {route.note && <p className="small">{route.note}</p>}
          </div>
        </section>
        <section>
          {live ? <DataFigure key={shown} skill={skill} learned={learned} /> : <Figure />}
          <div>
            <h3>What data it needs</h3>
            <p>{route.data}</p>
            {!learned && <p className="small">No training data.</p>}
          </div>
        </section>
        <section>
          {live ? <ReadyFigure key={skill} /> : <Figure />}
          <div>
            <h3>How we know it’s ready</h3>
            <p>{ready}</p>
            <p className="small">At least 499 out of 500 runs succeed.{policy && " The same test for both routes."}</p>
            <p className="small"><b>Never allowed:</b> {never}.</p>
          </div>
        </section>
      </div>
    </div>
  )
}

const SCROLL_KEYS = ["ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End"]

/** Shows how far the picture has played, from 0 to 1. */
export type SkillPopUpHandle = { showProgress: (t: number) => void }

type Props = {
  ref: Ref<SkillPopUpHandle>
  skill: number
  /** Where the 3D picture gets drawn. */
  picture: RefObject<HTMLCanvasElement | null>
  onSkill: (skill: number) => void
  /** Jumps to a moment of the movement, from 0 to 1. */
  onStep: (start: number) => void
  onClose: () => void
}

/** How one skill works, over the page. It opens when it is added, and the arrows beside it go to the other skills. */
export function SkillPopUp({ ref, skill, picture, onSkill, onStep, onClose }: Props) {
  const dialog = useRef<HTMLDialogElement>(null!), sheet = useRef<HTMLDivElement>(null!), steps = useRef<HTMLElement[]>([])
  const [learned, setLearned] = useState(false)
  const { title, steps: moments } = skills[skill]

  useImperativeHandle(ref, () => ({
    // This runs on every frame, so it writes to the page directly.
    showProgress(t) {
      steps.current.forEach((button, i) => {
        const start = i ? moments[i - 1][1] : 0, end = moments[i][1]
        button.querySelector("i")!.style.scale = `${Math.min(1, Math.max(0, (t - start) / (end - start)))} 1`
        button.toggleAttribute("data-on", t >= start && (t < end || end === 1))
      })
    },
  }), [moments])

  useEffect(() => {
    const box = dialog.current
    if (!box.open) box.showModal()
    // The page behind stays still. Only the pop-up itself scrolls, when it doesn't fit.
    const hold = (event: Event) => {
      const fits = sheet.current.scrollHeight <= sheet.current.clientHeight
      if (fits || !sheet.current.contains(event.target as Node)) event.preventDefault()
    }
    const holdKeys = (event: KeyboardEvent) => { if (SCROLL_KEYS.includes(event.key)) hold(event) }
    box.addEventListener("wheel", hold, { passive: false })
    box.addEventListener("touchmove", hold, { passive: false })
    box.addEventListener("keydown", holdKeys)
    return () => {
      box.removeEventListener("wheel", hold)
      box.removeEventListener("touchmove", hold)
      box.removeEventListener("keydown", holdKeys)
    }
  }, [])

  const go = (by: number) => {
    const next = skill + by
    if (next < 0 || next > LAST) return
    setLearned(false)
    sheet.current.scrollTop = 0
    onSkill(next)
  }

  return (
    <dialog
      ref={dialog}
      className="popup"
      aria-labelledby="popup-title"
      onClose={onClose}
      onClick={(event) => { if (event.target === dialog.current) dialog.current.close() }}
      onKeyDown={(event) => {
        if (event.key === "ArrowLeft") go(-1)
        if (event.key === "ArrowRight") go(1)
      }}
    >
      <div ref={sheet} className="popup-sheet">
        <div className="popup-head">
          <h2 id="popup-title" aria-live="polite"><span>{skill + 1}</span> {title}</h2>
          <button type="button" aria-label="Close" onClick={() => dialog.current.close()}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14M19 5 5 19" /></svg></button>
        </div>
        <div className="popup-versions">
          <Version skill={skill} learned={learned} live={{ picture, steps, onRoute: setLearned, onStep }} />
          {versions.map((version) => <Version key={`${version.skill} ${version.learned}`} {...version} />)}
        </div>
      </div>
      <button type="button" className="popup-arrow back" aria-label="Previous skill" aria-disabled={skill === 0} onClick={() => go(-1)}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12H5m6-6-6 6 6 6" /></svg></button>
      <button type="button" className="popup-arrow next" aria-label="Next skill" aria-disabled={skill === LAST} onClick={() => go(1)}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14m-6-6 6 6-6 6" /></svg></button>
    </dialog>
  )
}
