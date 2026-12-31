import { useInView, useReducedMotion } from "motion/react"
import { lazy, Suspense, useRef, useState, type PointerEvent } from "react"
import { Reveal } from "../components/Reveal"
import { SceneBoundary } from "../components/SceneBoundary"
import { Section } from "../components/Section"

const SkillsScene = lazy(() => import("../scenes/SkillsScene"))

/** `check` is what must be true before the next skill starts. */
type Skill = { title: string; check: string; learned?: boolean }

const skills: Skill[] = [
  { title: "Move the rack", check: "Rack sits flat in the staging area", learned: true },
  { title: "Change the tool", check: "New tool is locked on" },
  { title: "Change the tip", check: "Clean tip is on" },
  { title: "Draw liquid", check: "Right amount in the tip", learned: true },
  { title: "Release liquid", check: "Right amount in the right vial" },
  { title: "Hand off the vials", check: "Rack sits flat in the handoff spot", learned: true },
]

/** The order of one run. The tool is changed twice, and the second time plays backwards. */
const run = [0, 1, 2, 3, 4, 1, 5]
const CHANGE_BACK = 5

/** Long enough to ignore a mouse that is only passing by. */
const HOVER_DELAY = 90

const isMouse = (event: PointerEvent) => event.pointerType === "mouse"

const Scripted = () => <span className="method">Scripted</span>
const Learned = () => <span className="method learned">Learned</span>

export function Breakdown() {
  // `turn` goes up each time a skill starts, so picking the same one again replays it.
  const [{ step, turn, finished }, setNow] = useState({ step: 0, turn: 0, finished: false })
  const [resting, setResting] = useState(false)
  const row = useRef<HTMLDivElement>(null)
  const pictures = useRef<HTMLCanvasElement[]>([])
  const bars = useRef<HTMLElement[]>([])
  const hover = useRef(0)
  const seen = useInView(row)
  const still = useReducedMotion() ?? false
  const active = run[step]

  const play = (step: number) => setNow(({ turn }) => ({ step, turn: turn + 1, finished: false }))
  const choose = (skill: number) => { if (skill !== active) play(run.indexOf(skill)) }

  const isDone = (skill: number) => still || (skill === active ? finished : run.slice(0, step).includes(skill))

  // This runs on every frame, so it writes to the page directly. Only the check waits for React.
  const showProgress = (t: number) => {
    bars.current.forEach((bar, i) => { bar.style.scale = `${i === active ? t : 0} 1` })
    if (t >= 1 !== finished) setNow((now) => ({ ...now, finished: t >= 1 }))
  }

  return (
    <Section
      id="breakdown"
      title="The task, split into six skills"
      intro="I split the job wherever the robot can stop and check its work."
      aside={
        <dl className="method-key">
          <div><dt><Scripted /></dt><dd>Rules we write</dd></div>
          <div><dt><Learned /></dt><dd>A trained model</dd></div>
        </dl>
      }
    >
      <Reveal>
        <div className="skills-flow" aria-hidden="true"><p className="flow-loop" data-on={still || (step > 1 && step < CHANGE_BACK)}><span>For every tube</span></p></div>
        <p className="skills-note">3, 4 and 5 repeat for every tube. After the last one, change back to the carrying tool (2), then hand off (6).</p>
        <div ref={row} className="skills">
          <ol>
            {skills.map(({ title, check, learned }, i) => (
              <li
                key={title}
                aria-current={i === active && !still ? "step" : undefined}
                data-done={isDone(i)}
                onPointerEnter={(event) => {
                  if (!isMouse(event)) return
                  hover.current = window.setTimeout(() => { setResting(true); choose(i) }, HOVER_DELAY)
                }}
                onPointerLeave={() => { clearTimeout(hover.current); setResting(false) }}
              >
                <div className="skill-picture"><canvas ref={(picture) => { if (picture) pictures.current[i] = picture }} /></div>
                <span className="skill-track"><span ref={(bar) => { if (bar) bars.current[i] = bar }} /></span>
                <div className="skill-text">
                  <h3><span>{i + 1}</span><button type="button" onClick={() => choose(i)}>{title}</button></h3>
                  <p className="methods"><Scripted />{learned && <> <Learned /></>}</p>
                  <p className="skill-check">
                    <svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="7.25" /><path d="M4.6 8.3 7 10.7l4.5-5" pathLength="1" /></svg>
                    {check}
                  </p>
                </div>
              </li>
            ))}
          </ol>
          <div className="skill-picture hidden-scene">
            <SceneBoundary scene="skills">
              <Suspense>
                <SkillsScene
                  pictures={pictures}
                  active={active}
                  backwards={step === CHANGE_BACK}
                  turn={turn}
                  running={seen}
                  still={still}
                  loop={resting}
                  onProgress={showProgress}
                  onDone={() => play((step + 1) % run.length)}
                />
              </Suspense>
            </SceneBoundary>
          </div>
        </div>
        <div className="skills-flow below" aria-hidden="true">
          <p className="flow-back" data-on={still || step === CHANGE_BACK}><span>After the last tube</span></p>
          <p className="flow-on" data-on={still || step > CHANGE_BACK}><span>With the carrying tool</span></p>
        </div>
      </Reveal>
    </Section>
  )
}
