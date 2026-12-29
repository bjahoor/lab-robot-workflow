import { AnimatePresence } from "motion/react"
import * as m from "motion/react-m"
import { StatusTag, type Status } from "./StatusTag"

export type RecordItem = { name: string; detail: string; status: Status }

/** A titled list of things with a status, and a line that fills as they finish. `show` limits which rows appear. */
export function Record({ title, items, show }: { title: string; items: RecordItem[]; show?: Status }) {
  const done = items.filter(({ status }) => status === "Done").length
  const rows = show ? items.filter(({ status }) => status === show) : items
  return (
    <div className="record">
      <div className="record-head">
        <p className="label">{title}</p>
        <p className="record-count" role="status">{done} of {items.length}<span className="sr-only"> done</span></p>
      </div>
      <div className="record-track" aria-hidden="true">
        <m.span initial={false} animate={{ scaleX: done / items.length }} transition={{ duration: 0.45 }} />
      </div>
      <ul className="record-rows">
        <AnimatePresence initial={false}>
          {rows.map(({ name, detail, status }, i) => (
            <m.li
              key={name}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0, transition: { duration: 0.5, delay: i * 0.06 } }}
              exit={{ opacity: 0, transition: { duration: 0 } }}
            >
              <div>
                <b>{name}</b>
                <small>{detail}</small>
              </div>
              <AnimatePresence mode="wait" initial={false}>
                <m.span
                  key={status}
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.12 }}
                >
                  <StatusTag status={status} />
                </m.span>
              </AnimatePresence>
            </m.li>
          ))}
        </AnimatePresence>
      </ul>
      {rows.length === 0 && <p className="record-empty">Nothing here right now.</p>}
    </div>
  )
}
