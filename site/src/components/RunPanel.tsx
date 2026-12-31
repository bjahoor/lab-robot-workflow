import type { ReactNode } from "react"
import { StatusTag, type Status } from "./StatusTag"

export type Stage = { verb: string; what: string; status: Status }

/** A framed picture of the robot at work, with the stages of the run below it. */
export function RunPanel({ stages, children }: { stages: readonly Stage[]; children: ReactNode }) {
  return (
    <div className="run">
      {children}
      <ol>
        {stages.map(({ verb, what, status }) => (
          <li key={verb}>
            <p><b>{verb}</b> {what}</p>
            <StatusTag status={status} />
          </li>
        ))}
      </ol>
      <i /><i /><i /><i />
    </div>
  )
}
