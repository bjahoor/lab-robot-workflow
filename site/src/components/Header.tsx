import { AnimatePresence, useScroll } from "motion/react"
import * as m from "motion/react-m"
import { useEffect, useRef, useState } from "react"

// Raise this with each update to the page.
const version = "0"

type SectionLink = { id: string; label: string }

function useCurrentSection(links: SectionLink[]) {
  const [current, setCurrent] = useState("")
  useEffect(() => {
    const seen = new Set<string>()
    const observer = new IntersectionObserver(
      (entries) => {
        for (const { target, isIntersecting } of entries) {
          if (isIntersecting) seen.add(target.id)
          else seen.delete(target.id)
        }
        setCurrent(links.findLast(({ id }) => seen.has(id))?.id ?? "")
      },
      { rootMargin: "-40% 0px -59% 0px" },
    )
    for (const { id } of links) {
      const section = document.getElementById(id)
      if (section) observer.observe(section)
    }
    return () => observer.disconnect()
  }, [links])
  return current
}

export function Header({ links }: { links: SectionLink[] }) {
  const { scrollYProgress } = useScroll()
  const current = useCurrentSection(links)
  const [open, setOpen] = useState(false)
  const toggle = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!open) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return
      setOpen(false)
      toggle.current?.focus()
    }
    const wide = matchMedia("(width > 72rem)")
    const onWide = () => wide.matches && setOpen(false)
    document.addEventListener("keydown", onKey)
    wide.addEventListener("change", onWide)
    return () => {
      document.removeEventListener("keydown", onKey)
      wide.removeEventListener("change", onWide)
    }
  }, [open])

  const items = links.map(({ id, label }) => (
    <a key={id} href={`#${id}`} aria-current={id === current ? "location" : undefined} onClick={() => setOpen(false)}>
      {label}
    </a>
  ))

  return (
    <header className="header">
      <div className="header-bar">
        <a className="header-name" href="#top">Robotic Sample Transfer Workflow</a>
        <nav className="header-links" aria-label="Sections">{items}</nav>
        <span className="header-version" aria-label={`Version ${version}`} role="note">v{version}</span>
        <button
          ref={toggle}
          className="menu-toggle"
          aria-expanded={open}
          aria-controls="menu"
          aria-label={open ? "Close menu" : "Open menu"}
          onClick={() => setOpen(!open)}
        >
          {Array.from({ length: 9 }, (_, i) => <span key={i} />)}
        </button>
      </div>
      <AnimatePresence>
        {open && (
          <m.nav
            id="menu"
            className="menu"
            aria-label="Sections"
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2 }}
          >
            {items}
          </m.nav>
        )}
      </AnimatePresence>
      <m.span className="header-progress" style={{ scaleX: scrollYProgress }} aria-hidden="true" />
    </header>
  )
}
