import { Button } from "@astryxdesign/core/Button"
import { useReducedMotion } from "motion/react"
import { useEffect, useState } from "react"
import { Reveal } from "../components/Reveal"
import { RunRecord } from "../components/RunRecord"
import { TypedWord } from "../components/TypedWord"

const words = ["tube", "transfer", "vial"] as const

// Tubes are named by (row, column). Vials are filled in list order.
const transfers = [
  { tube: "(1, 3)", vial: "Vial 1" },
  { tube: "(1, 4)", vial: "Vial 2" },
  { tube: "(2, 2)", vial: "Vial 3" },
  { tube: "(2, 5)", vial: "Vial 4" },
  { tube: "(3, 1)", vial: "Vial 5" },
]

export function Opening() {
  const still = useReducedMotion()
  const [done, setDone] = useState(0)
  const [running, setRunning] = useState(false)
  const finished = done === transfers.length

  useEffect(() => {
    if (!running) return
    if (finished) {
      setRunning(false)
      return
    }
    const timer = setTimeout(() => setDone(done + 1), 1100)
    return () => clearTimeout(timer)
  }, [running, finished, done])

  function press() {
    if (running) return setRunning(false)
    if (still) return setDone(finished ? 0 : transfers.length)
    if (finished) setDone(0)
    setRunning(true)
  }

  const action = running ? "Pause" : finished ? (still ? "Reset" : "Run again") : done ? "Resume" : "Start run"

  return (
    <section className="opening">
      <div className="content opening-grid">
        <div className="opening-text">
          <Reveal>
            <h1>
              <span className="line">Every <TypedWord words={words} /></span>{" "}
              <span className="line">accounted for</span>
            </h1>
          </Reveal>
          <Reveal order={1}>
            <p className="intro">
              A robot system that takes the rack from a finished run, moves each listed sample into its own vial, and
              hands off the vials with a record of what went where.
            </p>
          </Reveal>
          <Reveal order={2} className="actions">
            <Button className="action-run" label={action} variant="primary" size="lg" onClick={press} />
            <Button label="See the skills" variant="secondary" size="lg" href="#skills" />
          </Reveal>
        </div>
        <Reveal order={3}>
          <RunRecord transfers={transfers} done={done} running={running} />
        </Reveal>
      </div>
    </section>
  )
}
