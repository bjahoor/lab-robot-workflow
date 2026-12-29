import { useInView } from "motion/react"
import { useRef } from "react"

/** A phrase whose orange tint fills in word by word when scrolled into view. */
export function Marked({ children }: { children: string }) {
  const ref = useRef<HTMLSpanElement>(null)
  const seen = useInView(ref, { amount: 1 })
  return (
    <span ref={ref} className={seen ? "marked seen" : "marked"}>
      {children.split(" ").map((word, i, words) => (
        <span key={i} style={{ transitionDelay: `${i * 0.09}s` }}>{word}{i < words.length - 1 && " "}</span>
      ))}
    </span>
  )
}
