import { useMotionValueEvent, useReducedMotion, useScroll, useTransform } from "motion/react"
import * as m from "motion/react-m"
import { useRef, useState, type ReactNode } from "react"

/** Full-width band. Its slant eases and its words light up as you scroll. Use it once. */
export function OrangeBand({ label, statement, children }: { label: string; statement: string; children?: ReactNode }) {
  const still = useReducedMotion()
  const band = useRef<HTMLElement>(null)
  const line = useRef<HTMLParagraphElement>(null)
  const words = statement.split(" ")
  const [lit, setLit] = useState(0)

  const { scrollYProgress: passing } = useScroll({ target: band, offset: ["start end", "end start"] })
  const slant = useTransform(passing, [0, 0.6], ["7vw", "3vw"])
  const { scrollYProgress: reading } = useScroll({ target: line, offset: ["start 0.85", "start 0.3"] })
  useMotionValueEvent(reading, "change", (progress) => setLit(Math.round(progress * words.length)))

  return (
    <m.section ref={band} className="orange band" style={{ "--slant": still ? "4vw" : slant } as object}>
      <div className="content">
        <p className="label">{label}</p>
        <p ref={line} className="statement">
          {words.map((word, i) => <span key={i} className={still || i < lit ? "lit" : undefined}>{word} </span>)}
        </p>
        {children}
      </div>
    </m.section>
  )
}
