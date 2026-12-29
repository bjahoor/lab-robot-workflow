import { Reveal } from "../components/Reveal"
import { Section } from "../components/Section"

const styles = [
  { use: "Page title", className: "size-page" },
  { use: "Section title", className: "size-section" },
  { use: "Card title", className: "size-card" },
  { use: "Intro", className: "size-intro" },
  { use: "Reading text", className: "" },
  { use: "Small text", className: "size-small" },
  { use: "Label", className: "label" },
]

export function Type() {
  return (
    <Section id="type" title="Type" intro="Instrument Sans in three weights.">
      <dl className="type-list">
        {styles.map(({ use, className }) => (
          <Reveal key={use}>
            <dt>{use}</dt>
            <dd><span className={className}>Sample text</span></dd>
          </Reveal>
        ))}
      </dl>
    </Section>
  )
}
