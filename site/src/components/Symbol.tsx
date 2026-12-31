/** The page's symbol: a robot gripper holding a capped vial. The browser tab icon in index.html is a simpler drawing of just the vial. */
export function Symbol() {
  return (
    <svg className="symbol" viewBox="6.35 1 19.3 26" aria-hidden="true">
      <path className="symbol-liquid" d="M12.1 14.6h7.8v7.6a3.9 3.9 0 0 1-7.8 0z" />
      <path strokeWidth="1.8" d="M12.1 11V22.2a3.9 3.9 0 0 0 7.8 0V11" />
      <rect className="symbol-cap" x="10.7" y="7.55" width="10.6" height="3.75" rx="0.9" />
      <path strokeWidth="3.25" d="M16 4.625v-2M7.975 14V4.625h16.05V14" />
    </svg>
  )
}
