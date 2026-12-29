import { useReducedMotion } from "motion/react"
import { useEffect, useState } from "react"

/** One word that deletes itself and types the next. Screen readers get the first word only. */
export function TypedWord({ words }: { words: readonly string[] }) {
  const still = useReducedMotion()
  const [text, setText] = useState(words[0])

  useEffect(() => {
    if (still) {
      setText(words[0])
      return
    }
    let word = 0
    let length = words[0].length
    let deleting = true
    let timer = window.setTimeout(step, 3800)

    function step() {
      length += deleting ? -1 : 1
      setText(words[word].slice(0, length))
      let wait = deleting ? 26 : 55
      if (length === 0) {
        word = (word + 1) % words.length
        deleting = false
        wait = 380
      } else if (!deleting && length === words[word].length) {
        deleting = true
        wait = 3200
      }
      timer = window.setTimeout(step, wait)
    }
    return () => clearTimeout(timer)
  }, [still, words])

  return (
    <>
      <span className="sr-only">{words[0]}</span>
      <span aria-hidden="true">
        {text}
        <span className="caret" />
      </span>
    </>
  )
}
