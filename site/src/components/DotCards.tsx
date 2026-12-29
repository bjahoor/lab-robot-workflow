import { useInView } from "motion/react"
import { useRef } from "react"

export type DotCard = { label: string; title: string; text: string }

const columns = 4

/** Joined cards. Each card's dots fill one more row than the last, when scrolled into view. */
export function DotCards({ cards }: { cards: readonly DotCard[] }) {
  const ref = useRef<HTMLDivElement>(null)
  const seen = useInView(ref, { amount: 0.3 })
  return (
    <div ref={ref} className={seen ? "dot-cards seen" : "dot-cards"}>
      {cards.map(({ label, title, text }, card) => (
        <article key={label}>
          <svg viewBox={`0 0 74 ${cards.length * 20 - 6}`} aria-hidden="true">
            {Array.from({ length: cards.length * columns }, (_, i) => {
              const row = Math.floor(i / columns)
              const column = i % columns
              return (
                <circle
                  key={i}
                  className={row <= card ? "lit" : undefined}
                  style={{ transitionDelay: `${0.35 + column * 0.16}s` }}
                  cx={7 + column * 20}
                  cy={7 + row * 20}
                  r={7}
                />
              )
            })}
          </svg>
          <p className="label plain">{label}</p>
          <h3>{title}</h3>
          <p className="card-text">{text}</p>
        </article>
      ))}
    </div>
  )
}
