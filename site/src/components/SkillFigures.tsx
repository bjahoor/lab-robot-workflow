import { useReducedMotion } from "motion/react"
import type { ReactNode } from "react"

const INK = "#1d1f26", ORANGE = "#ff5a1f", GREY = "#3f4148", PALE = "#c9c4bc", PANEL = "#f5f3f0"
const DRAWS = 3, HANDS_OFF = 5

type Point = [x: number, y: number]
const path = (points: Point[]) => `M${points.map((point) => point.join(" ")).join("L")}`

/** Random numbers that are the same every time. */
function random(seed: number) {
  let x = seed * 7919 + 13
  return () => (x = (x * 16807) % 2147483647) / 2147483647
}

/** The frame around a small drawing. Without a drawing it only holds the space. */
export function Figure({ label, children }: { label?: string; children?: ReactNode }) {
  return <svg className="figure" viewBox="0 0 190 120" role={label && "img"} aria-label={label}>{children}</svg>
}

const Box = ({ x, y, w, h, fill = GREY }: { x: number; y: number; w: number; h: number; fill?: string }) =>
  <rect x={x} y={y} width={w} height={h} rx="3" fill={fill} />

const Spots = ({ at }: { at: Point[] }) => at.map(([x, y], i) => <rect key={i} x={x - 3.5} y={y - 3.5} width="7" height="7" fill={INK} />)

/** A dot that travels along a path. */
function Traveler({ along, seconds }: { along: string; seconds: number }) {
  if (useReducedMotion()) return null
  return <circle r="5" fill={ORANGE}><animateMotion dur={`${seconds}s`} repeatCount="indefinite" calcMode="linear" path={along} /></circle>
}

const Ground = () => <path d="M8 104H182" stroke={PALE} strokeWidth="3" />
const Goal = ({ x, y }: { x: number; y: number }) =>
  <rect x={x} y={y} width="46" height="22" rx="2" fill="none" stroke={INK} strokeWidth="1.5" strokeDasharray="4 4" />
const Rack = ({ x, y }: { x: number; y: number }) => (
  <>
    <Box x={x} y={y} w={40} h={20} />
    {[0, 1, 2, 3].map((i) => <path key={i} d={`M${x + 6 + i * 8} ${y + 4}v12`} stroke={i === 1 ? ORANGE : "#fff"} strokeWidth="4" strokeLinecap="round" />)}
  </>
)
const Table = ({ x, w }: { x: number; w: number }) => (
  <>
    <Box x={x} y={92} w={w} h={5} fill={PALE} />
    <Box x={x + 8} y={97} w={5} h={7} />
    <Box x={x + w - 15} y={97} w={5} h={7} />
  </>
)
function Vial({ x, full, color }: { x: number; full: number; color: string }) {
  const height = 44 * full
  return (
    <>
      <path d={`M${x} 52v41a3 3 0 0 0 3 3h8a3 3 0 0 0 3-3v-41`} fill="#fff" stroke={INK} strokeWidth="1.5" />
      {full > 0 && <path d={`M${x + 1} ${96 - height}v${height - 3}a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2v${3 - height}z`} fill={color} />}
    </>
  )
}

/** What stands on the bench in each skill. Draw liquid has its own drawing. */
const benches: Record<number, ReactNode> = {
  0: <><Box x={8} y={16} w={58} h={88} fill={INK} /><Box x={14} y={22} w={46} h={26} fill="#555862" /><Box x={14} y={62} w={52} h={34} fill="#4a4c55" /><Table x={66} w={112} /><Rack x={20} y={70} /><Goal x={126} y={69} /></>,
  1: (
    <>
      {[50, 140].map((x) => <g key={x}><Box x={x - 22} y={72} w={44} h={6} /><Box x={x - 3} y={78} w={6} h={26} /></g>)}
      <path d="M34 70V58h32v12" fill="none" stroke={PALE} strokeWidth="5" />
      <Box x={134} y={46} w={12} h={24} fill={PALE} /><path d="M137 78h6l-2 16h-2z" fill={PALE} />
    </>
  ),
  2: (
    <>
      <path d="M24 62h44l-4 42H28z" fill={INK} />
      <Box x={102} y={60} w={74} h={4} />{[104, 170].map((x) => <Box key={x} x={x} y={64} w={4} h={40} />)}
      {[126, 139, 152, 164].map((x, i) => <g key={x}><path d={`M${x} 78v18`} stroke={INK} strokeWidth="1.5" /><Box x={x - 3.5} y={54} w={7} h={25} fill={i ? "#8b8d95" : ORANGE} /></g>)}
    </>
  ),
  4: (
    <>
      <Box x={22} y={84} w={146} h={20} />
      {[34, 70, 106, 142].map((x, i) => <Vial key={x} x={x} full={i < 2 ? 0.55 : 0} color="#8b8d95" />)}
      <rect x="101" y="47" width="24" height="54" rx="4" fill="none" stroke={ORANGE} strokeWidth="2" />
    </>
  ),
  5: <><Table x={10} w={170} /><Rack x={16} y={71} /><Goal x={126} y={69} /></>,
}

/** The fixed spots a script goes through. */
const routes: Record<number, Point[]> = {
  0: [[60, 80], [60, 74], [150, 74]],
  1: [[50, 24], [50, 60], [50, 24], [140, 24], [140, 40]],
  2: [[46, 24], [46, 52], [46, 24], [126, 24], [126, 50]],
  4: [[22, 24], [113, 24], [113, 58]],
  5: [[56, 80], [150, 80]],
}

const Tube = ({ tilt }: { tilt: number }) => (
  <g transform={`rotate(${tilt} 95 110)`}>
    <path d="M80 34V94a15 15 0 0 0 30 0V34" fill="#fff" stroke={INK} strokeWidth="2.4" />
    <path d="M81.5 66V94a13.5 13.5 0 0 0 27 0V66Z" fill={ORANGE} opacity=".32" />
  </g>
)

/** The script's part is dotted, the policy's part is orange, and the ring is where one hands over to the other. */
function Policy({ lead, demos, way, from, seconds }: { lead: string; demos: string[]; way: string; from: Point; seconds: number }) {
  return (
    <>
      <path d={lead} fill="none" stroke={INK} strokeWidth="2.4" strokeLinecap="round" strokeDasharray="1 6" />
      {demos.map((demo, i) => <path key={i} className="figure-demo" style={{ animationDelay: `${i * 0.1}s` }} d={demo} />)}
      <path className="figure-way" d={way} />
      <circle cx={from[0]} cy={from[1]} r="6" fill={PANEL} stroke={ORANGE} strokeWidth="2.4" />
      <Traveler along={way} seconds={seconds} />
    </>
  )
}

/** How a skill is built: fixed spots, or a policy that learned from many demos. */
export function BuildFigure({ skill, learned }: { skill: number; learned: boolean }) {
  if (skill === DRAWS && learned) {
    return (
      <Figure label="The script moves above the tube, then the policy guides the needle into it as it leans">
        <Tube tilt={20} />
        <Policy
          lead="M22 12H112"
          demos={[0, 1, 2, 3, 4, 5].map((n) => `M124 12C${114 + n * 5} 26 ${117 + n * 3} 32 ${116 + n * 1.5} 42L${100 + n * 1.3} 92`)}
          way="M124 12C128 24 125 32 121 42L103 92"
          from={[124, 12]}
          seconds={3}
        />
      </Figure>
    )
  }
  if (skill === DRAWS) {
    return (
      <Figure label="A straight path down the middle of the tube">
        <Tube tilt={0} />
        <path className="figure-way dotted" d="M95 8V92" />
        <Spots at={[[95, 8], [95, 92]]} />
        <Traveler along="M95 8V92V8" seconds={3} />
      </Figure>
    )
  }
  if (learned) {
    const next = random(skill + 3)
    const curve = (x: number, y: number) => `M112 44C${100 + x * 0.5} ${52 + y * 0.5} ${84 + x * 0.5} ${64 + y * 0.5} 60 80${skill === HANDS_OFF ? "H150" : ""}`
    return (
      <Figure label={`The script moves to the handle, then the policy hooks it${skill === HANDS_OFF ? " and slides it to the goal" : ""}`}>
        <Ground />{benches[skill]}
        <Policy
          lead="M176 20L118 41"
          demos={Array.from({ length: 7 }, () => curve(next() * 34 - 17, next() * 40 - 20))}
          way={curve(0, 0)}
          from={[112, 44]}
          seconds={2.6}
        />
      </Figure>
    )
  }
  const route = routes[skill]
  return (
    <Figure label="A path through fixed spots">
      <Ground />{benches[skill]}
      <path className="figure-way dotted" d={path(route)} />
      <Spots at={route} />
      <Traveler along={path(route)} seconds={3.6} />
    </Figure>
  )
}

const along = (count: number, place: (i: number) => Point) => Array.from({ length: count }, (_, i) => place(i))
/** The spots to measure in each skill, seen from above. The first one shows how it's measured. */
const maps: Point[][] = [
  [[44, 40], [138, 74]],
  [[56, 52], [134, 52]],
  [[46, 58], ...along(4, (i): Point => [92 + i * 20, 58])],
  along(5, (i) => [36 + i * 29, 58]),
  along(4, (i) => [42 + i * 35, 58]),
  [[44, 74], [142, 40]],
]

/** What a skill needs: measured spots, or many demos that each look a little different. */
export function DataFigure({ skill, learned }: { skill: number; learned: boolean }) {
  if (!learned) {
    const spots = maps[skill], [x, y] = spots[0]
    return (
      <Figure label="Measured positions on the bench">
        <rect x="14" y="14" width="162" height="92" rx="3" fill="#fff" stroke={INK} strokeWidth="1.5" />
        {spots.map(([a, b], i) => {
          const size = i && spots.length > 9 ? 3 : 7
          return <path key={i} className="figure-item" style={{ animationDelay: `${Math.min(i * 0.08, 1)}s` }} d={`M${a - size} ${b}h${size * 2}M${a} ${b - size}v${size * 2}`} stroke={i ? INK : ORANGE} strokeWidth={size > 3 ? 2 : 1.5} />
        })}
        <path d={`M15 ${y}H${x - 10}M${x} 15V${y - 10}`} stroke={ORANGE} strokeWidth="1.5" strokeDasharray="3 3" />
        <text x={(15 + x) / 2 - 4} y={y + 14}>x</text>
        <text x={x + 5} y={(15 + y) / 2 + 1}>y</text>
      </Figure>
    )
  }
  const next = random(skill + 5), tubes = skill === DRAWS, height = tubes ? 15 : 11
  return (
    <Figure label={skill === HANDS_OFF ? "Demos from skill 1, plus some new ones" : "Many demos, each a little different"}>
      {Array.from({ length: 100 }, (_, i) => {
        const full = tubes ? 0.2 + next() * 0.7 : [1, 0.5, 0.5, 1, 0.25][Math.floor(next() * 5)], tilt = tubes ? Math.round(next() * 36 - 18) : 0
        // The last row of the handoff is new, and the rest comes from skill 1.
        const reused = skill === HANDS_OFF && i < 80
        return (
          <g key={i} className="figure-item" style={{ animationDelay: `${Math.floor(i / 5) * 0.04}s` }}>
            <g transform={`translate(${10 + (i % 20) * 8.7} ${10 + Math.floor(i / 20) * 20.8}) rotate(${tilt} 2.5 8)`}>
              <rect width="5" height={height} rx="1.5" fill="#fff" stroke={INK} strokeWidth=".8" />
              <rect y={height * (1 - full)} width="5" height={height * full} rx="1.5" fill={reused ? "#a5a5a8" : ORANGE} />
            </g>
          </g>
        )
      })}
    </Figure>
  )
}

const RUNS = 500, MISS = 337
const runAt = (i: number): Point => [15 + (i % 25) * 6.68, 9 + Math.floor(i / 25) * 5.37]
const runs = along(RUNS, runAt).filter((_, i) => i !== MISS).map(([x, y]) => `M${x} ${y}h0`).join("")

/** 500 runs, with the one miss I'd allow. */
export function ReadyFigure() {
  const [x, y] = runAt(MISS)
  return (
    <Figure label="500 runs, shown as dots, with one miss">
      <path className="figure-runs" d={runs} stroke={INK} strokeWidth="3.6" strokeLinecap="round" />
      <circle className="figure-miss" cx={x} cy={y} r="4.6" fill={PANEL} stroke={ORANGE} strokeWidth="2.2" />
    </Figure>
  )
}
