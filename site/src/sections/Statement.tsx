import { Button } from "@astryxdesign/core/Button"
import { Band } from "../components/Band"

export function Statement() {
  return (
    <Band color="orange" label="Orange band" statement="One big statement goes here. Its words come in one after another.">
      <Button className="on-orange" label="Back to top" variant="primary" size="lg" href="#main" />
    </Band>
  )
}
