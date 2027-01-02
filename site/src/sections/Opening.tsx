import { Reveal } from "../components/Reveal"
import { RobotDrawing } from "../components/RobotDrawing"
import { RunPanel, type Stage } from "../components/RunPanel"

const tags = ["Design", "Strategy", "Walkthrough"]

const stages: Stage[] = [
  { verb: "Move", what: "the rack", status: "Done" },
  { verb: "Pipette", what: "the samples", status: "Running" },
  { verb: "Log", what: "every transfer", status: "Queued" },
]

export function Opening() {
  return (
    <section className="opening">
      <div className="content opening-grid">
        <div className="opening-text">
          <Reveal>
            <ul className="tags">
              {tags.map((tag) => <li key={tag}>{tag}</li>)}
            </ul>
            <h1>Automating lab work with robot learning</h1>
          </Reveal>
          <Reveal order={1}>
            <p className="intro">
              This page is a design exercise for a robot that automates sample transfer after purification. Doing it by
              hand is slow, repetitive and error-prone. Can a robot take it on?
            </p>
            <p className="answer">One arm, six skills. Scripts run most of it, and AI helps with the three hardest.</p>
          </Reveal>
        </div>
        <Reveal order={2}>
          <RunPanel stages={stages}><RobotDrawing /></RunPanel>
        </Reveal>
      </div>
    </section>
  )
}
