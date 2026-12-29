import { Badge } from "@astryxdesign/core/Badge"
import { AnimatePresence } from "motion/react"
import * as m from "motion/react-m"

export type Transfer = { tube: string; vial: string }

const tone = { Done: "success", Running: "orange", Queued: "neutral" } as const

/** Example record: which tube went into which vial, filled in as the run moves on. */
export function RunRecord({ transfers, done, running }: { transfers: readonly Transfer[]; done: number; running: boolean }) {
  const started = running || done > 0
  return (
    <div className="record">
      <div className="record-head">
        <p className="label">Example record</p>
        <p className="record-count" role="status">{done} of {transfers.length}<span className="sr-only"> done</span></p>
      </div>
      <div className="record-track" aria-hidden="true">
        <m.span initial={false} animate={{ scaleX: done / transfers.length }} transition={{ duration: 0.45 }} />
      </div>
      <ol>
        {transfers.map(({ tube, vial }, i) => {
          const status = i < done ? "Done" : i === done && started ? "Running" : "Queued"
          return (
            <li key={tube}>
              <div>
                <b>Tube {tube}</b>
                <small>{vial}</small>
              </div>
              <AnimatePresence mode="wait" initial={false}>
                <m.span
                  key={status}
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.12 }}
                >
                  <Badge label={status} variant={tone[status]} />
                </m.span>
              </AnimatePresence>
            </li>
          )
        })}
      </ol>
    </div>
  )
}
