import { useInView, useReducedMotion } from "motion/react"
import { Fragment, useRef, type ReactNode } from "react"

type Props = { color: "orange" | "dark"; label: string; statement: string; children?: ReactNode }

/** A full-screen band between two sections, with the thought that leads from one to the next. Its words come in one after another, within a second of being seen. The orange one is slanted, so use it once. */
export function Band({ color, label, statement, children }: Props) {
  const still = useReducedMotion()
  const line = useRef<HTMLParagraphElement>(null)
  const seen = useInView(line, { once: true, margin: "0px 0px -12% 0px" })
  return (
    <div className={`band ${color}`}>
      <div className="content">
        <p className="label">{label}</p>
        <p ref={line} className={seen || still ? "statement seen" : "statement"}>
          {statement.split(" ").map((word, i) => (
            <Fragment key={i}><span style={{ transitionDelay: `${i * 0.03}s` }}>{word}</span> </Fragment>
          ))}
        </p>
        {children}
      </div>
    </div>
  )
}
