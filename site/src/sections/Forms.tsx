import { useState } from "react"
import { Reveal } from "../components/Reveal"
import { Section } from "../components/Section"
import { SideNav } from "../components/SideNav"

const topics = ["First topic", "Second topic", "Third topic", "Fourth topic"]

export function Forms() {
  const [active, setActive] = useState(1)
  return (
    <Section id="forms" title="Side navigation and forms">
      <div className="split">
        <Reveal><SideNav items={topics} active={active} onSelect={setActive} /></Reveal>
        <Reveal order={1}>
          <div className="form">
            <p className="label">{topics[active]}</p>
            <label>Short answer<input placeholder="Placeholder text" /></label>
            <label>Long answer<textarea rows={3} placeholder="Placeholder text" /></label>
          </div>
        </Reveal>
      </div>
    </Section>
  )
}
