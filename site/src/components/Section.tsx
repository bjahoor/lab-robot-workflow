import type { ReactNode } from "react"
import { Reveal } from "./Reveal"

type Props = { id: string; title: string; intro?: string; tint?: boolean; children?: ReactNode }

/** A light section with a title. `tint` fills the frame with the panel color. */
export function Section({ id, title, intro, tint, children }: Props) {
  return (
    <section id={id} className={tint ? "section tint" : "section"}>
      <div className="content">
        <Reveal className="section-head">
          <h2>{title}</h2>
          {intro && <p className="intro">{intro}</p>}
        </Reveal>
        {children}
      </div>
    </section>
  )
}
