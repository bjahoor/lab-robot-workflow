import type { ReactNode } from "react"
import type { Idea } from "../hardwareList"

/** What each line stands for: the idea itself, a loose line, glass, liquid, a rack, folded steel, a magnet, or the tip it works with. */
type Tone = "idea" | "line" | "glass" | "liquid" | "rack" | "steel" | "magnet" | "tip"
const Shape = ({ tone, d }: { tone: Tone; d: string }) => <path className={tone} d={d} />

const box = (x: number, y: number, w: number, h: number) => `M${x} ${y}h${w}v${h}h${-w}z`

/** A rack's front, cut through the middle, with its handle and the slot below it. */
const RackFront = () => <Shape tone="rack" d={`${box(50, 2, 10, 44)}${box(50, 60, 10, 40)}M14 92h36v8H14zM60 24l14 6v4l-14-5z`} />

const Tube = () => (
  <>
    <Shape tone="glass" d="M66 50h28M69 50v50q0 3 3 3h16q3 0 3-3v-50" />
    <Shape tone="liquid" d={box(70.5, 66, 19, 35)} />
  </>
)

/** A rack on the shelf, seen from its front. */
const Rack = ({ y }: { y: number }) => (
  <>
    <Shape tone="glass" d={[50, 64, 78, 92].map((x) => `M${x} ${y + 30}v-40h9v40`).join("")} />
    <Shape tone="rack" d={box(44, y, 66, 30)} />
  </>
)
const table = `M14 82h132v8H14zM22 90h6v12h-6zM132 90h6v12h-6z${box(34, 70, 5, 12)}${box(115, 70, 5, 12)}`

/** Vials in a row, seen from the side. */
const Vials = ({ at, y, w = 18, h = 58 }: { at: number[]; y: number; w?: number; h?: number }) => at.map((x) => (
  <g key={x}>
    <Shape tone="glass" d={`M${x + 3} ${y}h${w - 6}v9l3 5v${h - 16}q0 2-2 2h${4 - w}q-2 0-2-2v${16 - h}l3-5z`} />
    <Shape tone="liquid" d={box(x + 1.5, y + h * 0.5, w - 3, h * 0.5 - 1.5)} />
  </g>
))
const four = [26, 52, 78, 104]

const Tubes = () => <Shape tone="glass" d={[34, 67, 100].map((x) => `M${x} 48h24M${x + 2} 48v56M${x + 22} 48v56`).join("")} />
/** A tip that comes down a little off center. */
const Tip = ({ x }: { x: number }) => <Shape tone="tip" d={`M${x - 7} 0h14l-5 42h-4z`} />

const drawings: Record<Idea, ReactNode> = {
  handPipette: <><Tube /><Shape tone="idea" d="M70 2h20v26h-4l-4 50h-4l-4-50h-4z" /><Shape tone="line" d="M108 20c16 0 16 20 2 20l5-5M110 40l5 5M108 56c16 0 16 20 2 20l5-5M110 76l5 5" /></>,
  heldPipette: <><Tube /><Shape tone="idea" d="M40 2h24v10h-8v26H46V12h-6zM120 2H96v10h8v26h10V12h6z" /><Shape tone="tip" d="M73 6h16l6 22-10 50h-4L77 28z" /><Shape tone="line" d="M100 46l8 6M104 40l8 6" /></>,
  separatePump: <><Tube /><Shape tone="idea" d="M108 54h42v46h-42z" /><Shape tone="line" d="M129 54V22q0-14-16-14H96q-16 0-16 16v72M118 66h22M118 76h22" /></>,
  gripper: <><RackFront /><Shape tone="idea" d="M92 8h42v48h-42zM62 17h30v6H62zM62 37h30v6H62z" /><Shape tone="line" d="M101 8V1h24v7" /></>,
  hook: <><RackFront /><Shape tone="idea" d="M42 41h6v9h44V26h7v24h14V1h24v61h-26v-6H42z" /></>,
  magnet: <><RackFront /><Shape tone="idea" d={`M113 1h24v90h-24z${box(90, 70, 23, 9)}${box(65, 62, 25, 26)}`} /><Shape tone="magnet" d={box(60, 62, 5, 26)} /></>,
  bareTray: <><Rack y={52} /><Shape tone="idea" d={table} /><Shape tone="line" d="M52 79l4 4M64 79l4 4M76 79l4 4M88 79l4 4M100 79l4 4" /></>,
  rollers: <><g transform="rotate(-4 77 70)"><Rack y={40} /></g><Shape tone="idea" d={`M14 90h132v6H14z${[22, 40, 58, 76, 94, 112, 130].map((x) => `M${x} 82a7 7 0 1 0 14 0a7 7 0 1 0-14 0z`).join("")}`} /></>,
  belt: <><Rack y={41} /><Shape tone="idea" d="M24 72h112a10 10 0 0 1 0 20H24a10 10 0 0 1 0-20z" /><Shape tone="line" d="M20 82a4 4 0 1 0 8 0a4 4 0 1 0-8 0zM132 82a4 4 0 1 0 8 0a4 4 0 1 0-8 0M60 97h36l-6-4M96 97l-6 4" /></>,
  foldedSteel: <><Vials at={four} y={30} /><Shape tone="steel" d="M16 54h114v36H12" /><Shape tone="line" d="M130 54v-20l20 5" /></>,
  metalBlock: <><Vials at={four} y={20} /><Shape tone="idea" d="M14 44h122v49H14zM136 46l18 5v5l-18-2z" /></>,
  readyRack: <><Vials at={[14, 32, 50, 68, 86, 104]} y={30} w={14} h={56} /><Shape tone="idea" d="M8 52h116v5H8zM8 57h5v31h111V57h5v36H8z" /><Shape tone="line" d="M129 50l20 6v5l-20-3" /></>,
  cameraOnly: <><Tubes /><Tip x={79} /><Shape tone="idea" d="M112 2h32v17h-32zM116 19h24v5h-24z" /><Shape tone="line" d="M118 25L71 47M138 25L89 47" /></>,
  grid: <><Tubes /><Tip x={84} /><Shape tone="idea" d="M14 64h20v6H14zM60 64h7v6h-7zM93 64h7v6h-7zM126 64h20v6h-20z" /></>,
  spring: <><Tubes /><Shape tone="tip" d="M77 18h14l-5 28h-4z" /><Shape tone="idea" d="M70 0h28v4H70z" /><Shape tone="line" d="M78 5l12 3-12 3 12 3-12 3" /></>,
}

/** A small drawing of another way to do it, seen from the side. */
export const IdeaDrawing = ({ idea }: { idea: Idea }) => <svg className="idea-drawing" viewBox="0 0 160 104" aria-hidden="true">{drawings[idea]}</svg>
