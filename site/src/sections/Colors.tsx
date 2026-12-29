import { Reveal } from "../components/Reveal"
import { Section } from "../components/Section"

const colors = [
  { name: "Background", value: "#edeae6" },
  { name: "Panel", value: "#f5f3f0" },
  { name: "White", value: "#ffffff" },
  { name: "Orange", value: "#ff5a1f" },
  { name: "Ink", value: "#1d1f26", dark: true },
  { name: "Dark panel", value: "#2a2c33", dark: true },
  { name: "Dark field", value: "#3b3d45", dark: true },
  { name: "Orange mark", value: "22% orange", fill: "var(--mark)" },
]

export function Colors() {
  return (
    <Section id="colors" title="Colors" tint>
      <Reveal>
        <ul className="swatches">
          {colors.map(({ name, value, dark, fill }) => (
            <li key={name} className={dark ? "on-dark" : undefined} style={{ background: fill ?? value }}>
              <b>{name}</b>
              {value}
            </li>
          ))}
        </ul>
      </Reveal>
    </Section>
  )
}
