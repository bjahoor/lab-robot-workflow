import { Arrow } from "./Arrow"

export type Row = { title: string; detail: string }

/** Rows you can pick from. The picked row keeps its dot filled. */
export function RowList({ rows, picked, onPick }: { rows: readonly Row[]; picked: number; onPick: (index: number) => void }) {
  return (
    <ul className="rows">
      {rows.map(({ title, detail }, i) => (
        <li key={title}>
          <button type="button" aria-pressed={i === picked} onClick={() => onPick(i)}>
            <i />
            <span>{title} <span>· {detail}</span></span>
            <Arrow />
          </button>
        </li>
      ))}
    </ul>
  )
}
