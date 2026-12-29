import { Badge } from "@astryxdesign/core/Badge"

export type Status = "Done" | "Running" | "Queued" | "Stopped"

const tone = { Done: "success", Running: "orange", Queued: "neutral", Stopped: "error" } as const

export function StatusTag({ status }: { status: Status }) {
  return <Badge label={status} variant={tone[status]} icon={status === "Stopped" ? <span className="tag-dot" /> : undefined} />
}
