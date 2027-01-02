import type { ReactNode } from "react"
import { Reveal } from "./Reveal"

type Props = { id: string; question?: string; title: string; intro?: string; aside?: ReactNode; tint?: boolean; children?: ReactNode }

/** A light section with a title, and the question it answers above it. `tint` fills the frame with the panel color, and `aside` sits to the right of the intro. */
export function Section({ id, question, title, intro, aside, tint, children }: Props) {
  return (
    <section id={id} className={tint ? "section tint" : "section"}>
      <div className="content">
        <Reveal className={aside ? "section-head with-aside" : "section-head"}>
          {question && <p className="label">{question}</p>}
          <h2>{title}</h2>
          {intro && <p className="intro">{intro}</p>}
          {aside}
        </Reveal>
        {children}
      </div>
    </section>
  )
}
