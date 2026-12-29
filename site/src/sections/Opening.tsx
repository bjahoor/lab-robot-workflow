import { Button } from "@astryxdesign/core/Button"
import { Record, type RecordItem } from "../components/Record"
import { Reveal } from "../components/Reveal"
import { TypedWord } from "../components/TypedWord"

const words = ["Project", "Skills", "Full run", "Failures", "Choices"] as const

const progress: RecordItem[] = [
  { name: "Design", detail: "Colors, type, elements and motion", status: "Done" },
  { name: "Skills", detail: "Coming soon", status: "Queued" },
  { name: "Full run", detail: "Coming soon", status: "Queued" },
  { name: "Failures", detail: "Coming soon", status: "Queued" },
  { name: "Choices", detail: "Coming soon", status: "Queued" },
]

export function Opening() {
  return (
    <section className="opening">
      <div className="content opening-grid">
        <div className="opening-text">
          <Reveal>
            <h1>
              <span className="line"><TypedWord words={words} /></span>{" "}
              <span className="line">coming soon</span>
            </h1>
          </Reveal>
          <Reveal order={1}>
            <p className="intro">
              This page will show how a robot can move every listed sample from its collection tube into its own vial.
              Until then, everything below is a placeholder that shows how the page will look and move.
            </p>
          </Reveal>
          <Reveal order={2} className="actions">
            <Button label="See the elements" variant="primary" size="lg" href="#colors" />
          </Reveal>
        </div>
        <Reveal order={3}>
          <Record title="Page progress" items={progress} />
        </Reveal>
      </div>
    </section>
  )
}
