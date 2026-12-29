import { Button } from "@astryxdesign/core/Button"
import { useReducedMotion } from "motion/react"
import { useEffect, useState } from "react"
import { FilterPills } from "../components/FilterPills"
import { Record, type RecordItem } from "../components/Record"
import { Reveal } from "../components/Reveal"
import { RowList } from "../components/RowList"
import { Section } from "../components/Section"

const rows = [
  { title: "First row", detail: "Detail" },
  { title: "Second row", detail: "Detail" },
  { title: "Third row", detail: "Detail" },
]
const filters = ["All", "Done", "Running", "Queued"] as const

// Made-up data. Tubes are named by (row, column).
const tubes = ["(1, 3)", "(1, 4)", "(2, 2)", "(2, 5)", "(3, 1)"]

export function Lists() {
  const still = useReducedMotion()
  const [picked, setPicked] = useState(0)
  const [filter, setFilter] = useState<(typeof filters)[number]>("All")
  const [done, setDone] = useState(0)
  const [running, setRunning] = useState(false)
  const finished = done === tubes.length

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
    if (still) return setDone(finished ? 0 : tubes.length)
    if (finished) setDone(0)
    setRunning(true)
  }

  const action = running ? "Pause" : finished ? (still ? "Reset" : "Run again") : done ? "Resume" : "Start run"
  const items = tubes.map((tube, i): RecordItem => ({
    name: `Tube ${tube}`,
    detail: `Vial ${i + 1}`,
    status: i < done ? "Done" : i === done && (running || done > 0) ? "Running" : "Queued",
  }))

  return (
    <Section id="lists" title="Lists and records" intro="Pick a row, filter the record, or start the example run." tint>
      <div className="split">
        <Reveal><RowList rows={rows} picked={picked} onPick={setPicked} /></Reveal>
        <Reveal order={1} className="stack tight">
          <FilterPills label="Filter by status" options={filters} value={filter} onChange={setFilter} />
          <Record title="Example record" items={items} show={filter === "All" ? undefined : filter} />
          <div className="actions">
            <Button className="action-run" label={action} variant="primary" size="lg" onClick={press} />
          </div>
        </Reveal>
      </div>
    </Section>
  )
}
