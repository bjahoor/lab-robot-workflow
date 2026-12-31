export function Arrow({ to }: { to?: "up" }) {
  return (
    <svg className={to ? `arrow ${to}` : "arrow"} viewBox="0 0 16 14" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <path d="M0 7h14M8 1l6 6-6 6" />
    </svg>
  )
}
