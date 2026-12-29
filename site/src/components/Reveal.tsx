import { useReducedMotion } from "motion/react"
import * as m from "motion/react-m"
import type { ReactNode } from "react"

/** Rises 14px and fades in when scrolled into view. `order` staggers neighbors. */
export function Reveal({ order = 0, className, children }: { order?: number; className?: string; children: ReactNode }) {
  const still = useReducedMotion()
  return (
    <m.div
      className={className}
      initial={still ? false : { opacity: 0, y: 14 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ amount: 0.08 }}
      transition={{ delay: order * 0.08 }}
    >
      {children}
    </m.div>
  )
}
