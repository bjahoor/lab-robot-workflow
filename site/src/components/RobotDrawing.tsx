// Stands in until the 3D scene is ready.

const tubes = [
  { level: 96 },
  { level: 14, listed: true },
  { level: 48, listed: true },
  { level: 90 },
  { level: 100, listed: true },
  { level: 84 },
]
const vials = [42, 20, 0, 0]

function Tube({ x, level, listed }: { x: number; level: number; listed?: boolean }) {
  return (
    <>
      <path className={listed ? "listed" : "liquid"} d={`M${x - 10} ${330 - level}V320a10 10 0 0 0 20 0V${330 - level}Z`} />
      <path className="glass" d={`M${x - 10} 186V320a10 10 0 0 0 20 0V186`} />
      <path className="rim" d={`M${x - 13} 186H${x + 13}`} />
    </>
  )
}

function Vial({ x, level }: { x: number; level: number }) {
  return (
    <>
      <rect className="listed" x={x - 14} y={348 - level} width="28" height={level} />
      <path
        className="glass"
        d={`M${x - 9} 284V294Q${x - 15} 297 ${x - 15} 304V345Q${x - 15} 349 ${x - 11} 349H${x + 11}Q${x + 15} 349 ${x + 15} 345V304Q${x + 15} 297 ${x + 9} 294V284`}
      />
      <path className="rim" d={`M${x - 12} 284H${x + 12}`} />
    </>
  )
}

/** A robot arm pipetting from a rack of test tubes into open vials. */
export function RobotDrawing() {
  return (
    <svg
      className="robot"
      viewBox="0 0 480 372"
      role="img"
      aria-label="A robot arm with a pipette fills a row of open vials from a rack of test tubes"
    >
      <path className="glass" d="M16 350H464" />
      <path className="rail" d="M30 232H258M30 312H258" />
      {tubes.map((tube, i) => <Tube key={i} x={54 + i * 36} {...tube} />)}
      <path className="post" d="M30 206V350M258 206V350" />
      {vials.map((level, i) => <Vial key={i} x={318 + i * 42} level={level} />)}

      <path className="arm" strokeWidth="42" d="M92 -20L214 62" />
      <path className="arm" strokeWidth="30" d="M214 62L360 84" />
      <path className="shine" strokeWidth="5" d="M100 -28L222 48" />
      <path className="shine" strokeWidth="4" d="M232 56L350 74" />
      <circle className="ink" cx="214" cy="62" r="27" />
      <circle className="paper" cx="214" cy="62" r="12" />
      <circle className="listed" cx="214" cy="62" r="5" />
      <circle className="ink" cx="360" cy="84" r="20" />
      <circle className="paper" cx="360" cy="84" r="7" />

      <rect className="glass paper" x="349" y="96" width="22" height="92" rx="4" />
      <rect className="glass" x="354" y="136" width="12" height="16" rx="1" />
      <path className="ink" d="M340 112H380V130H340Z" />
      <path className="glass paper" d="M353 188H367L362 262H358Z" />
      <path className="listed" d="M356.4 238H363.6L362 262H358ZM360 268q5 7 0 11q-5 -4 0 -11Z" />
    </svg>
  )
}
