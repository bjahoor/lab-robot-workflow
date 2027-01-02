import type { Feed } from "../senseList"

export const feeds: Feed[] = ["scripted", "learned", "checks"]

export const feedNames: Record<Feed, string> = { scripted: "Scripted", learned: "Learned", checks: "Skill checks" }

const looks: Record<Feed, string> = { scripted: "method", learned: "method learned", checks: "method ink checks" }

/** What an input feeds, as a tag. With `onPick` it is a button that lights up the inputs that feed it. */
export function FeedTag({ feed, off, on, onPick, onPoint }: { feed: Feed; off?: boolean; on?: boolean; onPick?: () => void; onPoint?: (over: boolean) => void }) {
  const inside = <>{feed === "checks" && <svg viewBox="0 0 12 12" aria-hidden="true"><path d="M1.5 6.5 4.5 9.5 10.5 2.5" /></svg>}{feedNames[feed]}</>
  if (!onPick) return <span className={looks[feed]}>{inside}</span>
  return (
    <button
      type="button"
      className={looks[feed]}
      aria-pressed={on}
      data-off={off || undefined}
      onClick={onPick}
      onPointerEnter={(event) => { if (event.pointerType === "mouse") onPoint?.(true) }}
      onPointerLeave={() => onPoint?.(false)}
    >
      {inside}
    </button>
  )
}
