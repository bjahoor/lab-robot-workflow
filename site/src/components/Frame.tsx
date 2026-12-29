import type { ReactNode } from "react"

/** A picture or video with a thin border and a dot on each corner. */
export function Frame({ caption, children }: { caption: string; children: ReactNode }) {
  return (
    <figure className="frame">
      <div className="frame-box">{children}<i /><i /><i /><i /></div>
      <figcaption>{caption}</figcaption>
    </figure>
  )
}
