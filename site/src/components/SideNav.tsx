/** Links with lines between them. The active one moves in behind an orange dash. */
export function SideNav({ items, active, onSelect }: { items: readonly string[]; active: number; onSelect: (index: number) => void }) {
  return (
    <ul className="side-nav">
      {items.map((item, i) => (
        <li key={item}>
          <button type="button" aria-current={i === active ? "true" : undefined} onClick={() => onSelect(i)}>{item}</button>
        </li>
      ))}
    </ul>
  )
}
