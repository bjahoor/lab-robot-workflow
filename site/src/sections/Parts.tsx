import { Button } from "@astryxdesign/core/Button"
import { Arrow } from "../components/Arrow"
import { Frame } from "../components/Frame"
import { Marked } from "../components/Marked"
import { Reveal } from "../components/Reveal"
import { Section } from "../components/Section"
import { StatusTag } from "../components/StatusTag"

export function Parts() {
  return (
    <Section id="parts" title="Buttons and small parts" tint>
      <div className="split">
        <Reveal className="stack">
          <div className="actions">
            <Button label="Primary" variant="primary" size="lg" endContent={<Arrow />} />
            <Button label="Secondary" variant="secondary" size="lg" />
            <Button label="Small" variant="primary" size="md" />
            <Button label="Disabled" variant="primary" size="lg" isDisabled />
          </div>
          <div className="actions">
            <StatusTag status="Done" />
            <StatusTag status="Running" />
            <StatusTag status="Queued" />
            <StatusTag status="Stopped" />
          </div>
          <p className="label">Small label</p>
          <p>A line of placeholder text with a <Marked>marked phrase inside</Marked> and a <a className="text-link" href="#parts">text link</a>.</p>
        </Reveal>
        <Reveal order={1}>
          <Frame caption="Caption goes here">
            <p className="frame-empty">Picture or video goes here</p>
          </Frame>
        </Reveal>
      </div>
    </Section>
  )
}
