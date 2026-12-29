import { Button } from "@astryxdesign/core/Button"
import { OrangeBand } from "../components/OrangeBand"

export function Statement() {
  return (
    <OrangeBand label="Orange band" statement="One big statement goes here. Each word lights up as you scroll past it.">
      <Button className="on-orange" label="Back to top" variant="primary" size="lg" href="#main" />
    </OrangeBand>
  )
}
