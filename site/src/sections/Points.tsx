import { NumberedPoints } from "../components/NumberedPoints"

const text = "One or two short sentences of placeholder text explain this point."

const points = [
  { title: "First point", text },
  { title: "Second point", text },
  { title: "Third point", text },
]

export function Points() {
  return <NumberedPoints id="points" points={points} />
}
