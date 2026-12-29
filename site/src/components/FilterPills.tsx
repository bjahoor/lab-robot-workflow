type Props<T extends string> = { label: string; options: readonly T[]; value: T; onChange: (value: T) => void }

export function FilterPills<T extends string>({ label, options, value, onChange }: Props<T>) {
  return (
    <div className="pills" role="group" aria-label={label}>
      {options.map((option) => (
        <button key={option} type="button" aria-pressed={option === value} onClick={() => onChange(option)}>
          {option}
        </button>
      ))}
    </div>
  )
}
