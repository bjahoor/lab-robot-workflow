import { useEffect, useRef, useState } from "react"

export type Point = { title: string; text: string }

/** Dark section. A big number glides to the active point and rolls over to match it. */
export function NumberedPoints({ id, points }: { id: string; points: readonly Point[] }) {
  const list = useRef<HTMLOListElement>(null)
  const [active, setActive] = useState(0)
  const [top, setTop] = useState(0)

  useEffect(() => {
    const items = [...list.current!.children]
    const observer = new IntersectionObserver(
      (entries) => {
        for (const { target, isIntersecting } of entries) if (isIntersecting) setActive(items.indexOf(target))
      },
      { rootMargin: "-42% 0px -57% 0px" },
    )
    for (const item of items) observer.observe(item)
    return () => observer.disconnect()
  }, [points])

  useEffect(() => {
    const observer = new ResizeObserver(() => {
      const title = list.current!.children[active].querySelector("h2")!
      setTop(title.getBoundingClientRect().top - list.current!.getBoundingClientRect().top)
    })
    observer.observe(list.current!)
    return () => observer.disconnect()
  }, [active])

  return (
    <section id={id} className="dark points">
      <div className="content">
        <div className="points-count" style={{ translate: `0 ${top}px` }} aria-hidden="true">
          {points.map((_, i) => <span key={i} style={{ translate: `0 ${active * -100}%` }}>{i + 1}</span>)}
        </div>
        <ol ref={list}>
          {points.map(({ title, text }, i) => (
            <li key={title} className={i === active ? "active" : undefined}>
              <h2>{title}</h2>
              <p className="intro">{text}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}
