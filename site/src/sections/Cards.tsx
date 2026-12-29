import { DotCards } from "../components/DotCards"
import { NumberCards } from "../components/NumberCards"
import { Reveal } from "../components/Reveal"
import { Section } from "../components/Section"

const text = "One or two short sentences of placeholder text go here."

const steps = [
  { label: "First", title: "Card title", text },
  { label: "Second", title: "Card title", text },
  { label: "Third", title: "Card title", text },
]
const topics = [
  { title: "First topic", text, link: "Read more", href: "#cards" },
  { title: "Second topic", text, link: "Read more", href: "#cards" },
]

export function Cards() {
  return (
    <Section id="cards" title="Cards">
      <div className="stack">
        <Reveal><DotCards cards={steps} /></Reveal>
        <Reveal><NumberCards cards={topics} /></Reveal>
      </div>
    </Section>
  )
}
