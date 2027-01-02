import type { ThreeElements } from "@react-three/fiber"
import { useFrame } from "@react-three/fiber"
import { useImperativeHandle, useLayoutEffect, useRef, useState, type FC, type Ref } from "react"
import { CylinderGeometry, MathUtils, MeshLambertMaterial, Vector3, type Group, type Mesh } from "three"
import { Arm, type ArmHandle } from "./lab/Arm"
import { PoleCamera, WristCamera } from "./lab/Camera"
import { GRAB_TOP, GrabTool, type GrabHandle } from "./lab/GrabTool"
import { LiquidHandler, type LiquidHandlerHandle } from "./lab/LiquidHandler"
import { Machine } from "./lab/Machine"
import { materials as m } from "./lab/materials"
import { extrude, Part, roundRect } from "./lab/Part"
import { FORK_TIP_Y, FORK_TOP, RackFork } from "./lab/RackFork"
import { WALL_Z } from "./lab/RackHandle"
import { SECOND_RACK_X, Shelf, SHELF_Y, VIALS_X } from "./lab/Shelf"
import { SLIDING_VIAL_FLOOR, SlidingVialRack, type SlidingVialRackHandle } from "./lab/SlidingVialRack"
import { SYRINGE_COUNT, SYRINGE_GAP, SyringeBin, SyringeRack } from "./lab/Syringe"
import { PUMP_TOP, SyringePump, type PumpHandle } from "./lab/SyringePump"
import { TipBox } from "./lab/Tips"
import { ARM_HALF, ArmHalf, TOOL_HALF, ToolHalf } from "./lab/ToolChanger"
import { DOCK, ToolStand } from "./lab/Tools"
import { TubeRack, tubeAt, type Transfer, type TubeRackHandle } from "./lab/TubeRack"
import { VIAL_DEPTH, vialAt } from "./lab/VialTray"
import { size, type ItemProps, type Model } from "./model"

const { lerp, smoothstep } = MathUtils
const v = (x: number, y: number, z: number) => new Vector3(x, y, z)

type Key = [t: number, x: number, y: number, z: number]
/** Moves from point to point, resting at each. */
function along(keys: Key[], t: number) {
  const [[, x, y, z]] = keys, p = v(x, y, z)
  for (let i = 1; i < keys.length; i++) {
    const [end, x, y, z] = keys[i]
    p.lerp(v(x, y, z), smoothstep(t, keys[i - 1][0], end))
  }
  return p
}

/** Shows one moment of a run, from 0 to 1. */
type SetupHandle = { play: (t: number) => void }
type SetupProps = { ref: Ref<SetupHandle> }

const transfers: Transfer[] = [
  { tube: [1, 9], vial: 3, amount: 0.9 },
  { tube: [2, 5], vial: 1, amount: 1 },
  { tube: [3, 10], vial: 4, amount: 0.6 },
  { tube: [5, 12], vial: 2, amount: 0.9 },
]
const noTransfers: Transfer[] = []

const MACHINE = v(-26, 0, -6), LANE = -16.6, SECOND_LANE = LANE + SECOND_RACK_X
/** Inside the machine: the height of its floor, where that floor ends, and where a rack sits. */
const MACHINE_FLOOR = 8.95, MACHINE_EDGE = 15.1, SEAT = -2.6
const SHELF_Z = 15.6, ON_SHELF = SHELF_Y + 0.05, HALF_RACK = 16.5
const RACK = v(LANE, ON_SHELF, SHELF_Z + 17.4), VIALS = v(LANE + VIALS_X, ON_SHELF, SHELF_Z + 10)
const STAND = v(31, 0, -14), STAND_HEIGHT = 41
/** How high a needle has to be to clear the tubes. */
const CLEAR = 16
/** The tool changer sits between a tool and the arm. */
const toFlange = (top: Vector3) => top.clone().add(v(0, TOOL_HALF + ARM_HALF, 0))
const above = (p: Vector3, height: number) => p.clone().add(v(0, height, 0))

const wood = new MeshLambertMaterial({ color: "#c9c7c3" })
function Bench({ x: [left, right], z: [back, front] }: { x: [number, number]; z: [number, number] }) {
  const [top] = useState(() => extrude(roundRect(right - left, front - back, 3), 3.2).rotateX(-Math.PI / 2))
  return <Part material={wood} geometry={top} position={[(left + right) / 2, -3.25, (back + front) / 2]} />
}

/** The arm's half of the tool changer. Each tool carries the other half. */
function ArmEnd({ camera = true, ...props }: ThreeElements["group"] & { camera?: boolean }) {
  return <group {...props}><group position-y={TOOL_HALF}><ArmHalf />{camera && <WristCamera />}</group></group>
}

/** Where a used syringe comes off and a fresh one goes on. Both open toward the arm. */
function SyringeStation() {
  return (
    <group position={[47, 0, 13]}>
      <SyringeRack rotation-y={Math.PI / 2} />
      <SyringeBin position-z={(SYRINGE_COUNT * SYRINGE_GAP) / 2 + 9} rotation-y={Math.PI / 2} />
    </group>
  )
}

/** Pulls a rack out of the machine and along its lane, with the fork over its handle. */
function pullRack(rack: Group, fork: Group, lane: number, t: number, start: number, end: number) {
  const during = (from: number, to: number) => smoothstep(t, lerp(start, end, from), lerp(start, end, to))
  const z = lerp(SEAT, RACK.z, during(0.3, 0.84)), onShelf = smoothstep(z, 15, 20)
  // The front rises onto the shelf first, so the rack tips back a little until it is all the way on.
  const slope = Math.min(0.05, (ON_SHELF + 0.03 - MACHINE_FLOOR) / Math.max(MACHINE_EDGE - z + HALF_RACK, HALF_RACK)) * during(0.22, 0.31)
  const back = lerp(MACHINE_FLOOR, ON_SHELF, onShelf), front = lerp(MACHINE_FLOOR + slope * HALF_RACK * 2, ON_SHELF, onShelf)
  rack.position.set(lane, (back + front) / 2, z)
  rack.rotation.x = -Math.atan2(front - back, HALF_RACK * 2)
  fork.position.copy(v(0, FORK_TIP_Y, HALF_RACK + WALL_Z).applyEuler(rack.rotation)).add(rack.position)
  fork.position.y += (1 - during(0, 0.14) + during(0.9, 1)) * 9
}

const stream = new CylinderGeometry(0.12, 0.12, 1, 10).translate(0, 0.5, 0)

/** When each part of a transfer happens: reach the tube, go in, draw, lift, cross over, go down, pour, and leave. */
type Timing = { above: number; in: number; drawn: number; out: number; across: [number, number]; down: [number, number]; pour: [number, number] }
/** The syringe empties the whole tube in one go. */
const inOneGo: Timing = { above: 0.18, in: 0.28, drawn: 0.5, out: 0.6, across: [0.59, 0.7], down: [0.69, 0.75], pour: [0.75, 0.9] }
/** The liquid handler takes many small draws, and this is one of them. */
const oneOfMany: Timing = { above: 0.2, in: 0.34, drawn: 0.46, out: 0.56, across: [0.55, 0.68], down: [0.67, 0.74], pour: [0.74, 0.88] }

type Wet = { rack: TubeRackHandle; vials: SlidingVialRackHandle; pour: Mesh; rackAt: Vector3; vialsAt: Vector3; clear: number; timing: Timing }

/** Moves liquid from one tube to its vial. Gives back where the point is, and how full the tool is. */
function transfer({ rack, vials, pour, rackAt, vialsAt, clear, timing }: Wet, i: number, t: number, start: number, end: number, from: Vector3) {
  const during = (a: number, b: number) => smoothstep(t, lerp(start, end, a), lerp(start, end, b))
  const { tube, vial, amount } = transfers[i], [x, z] = tubeAt(...tube), whole = timing === inOneGo
  const drawn = during(timing.in, timing.drawn), poured = during(...timing.pour)
  const left = lerp(1, whole ? 0 : 0.64, drawn), level = whole ? 0.62 * amount * poured : lerp(0.35, 0.62, poured)
  const top = rackAt.y + clear, overTube = v(rackAt.x + x, top, rackAt.z + z), vialZ = vialsAt.z + vialAt(vial), overVial = v(vialsAt.x, top, vialZ)

  const point = from.clone().lerp(overTube, during(0, timing.above))
  // Follows the liquid down as it drops.
  point.y = lerp(point.y, rackAt.y + 1.5 + Math.max(0.15, left * amount * 10.6 - 0.6), during(timing.above, timing.in))
  point.lerp(overTube, during(timing.drawn, timing.out)).lerp(overVial, during(...timing.across))
  point.lerp(v(vialsAt.x, vialsAt.y + 8.3, vialZ), during(...timing.down)).lerp(overVial, during(timing.pour[1] + 0.01, 1))

  rack.setLevel(i, left)
  vials.setLevel(vial, level)
  if (poured > 0.01 && poured < 0.99) {
    const surface = vialsAt.y + SLIDING_VIAL_FLOOR + level * VIAL_DEPTH
    pour.visible = true
    pour.position.set(vialsAt.x, surface, vialZ)
    pour.scale.y = Math.max(0.01, point.y - surface)
  }
  return { point, full: (drawn - poured) * (whole ? amount : 0.96) }
}

function fillAll(rack: TubeRackHandle, vials: SlidingVialRackHandle, level = 0) {
  transfers.forEach(({ vial }, i) => {
    rack.setLevel(i, 1)
    vials.setLevel(vial, level)
  })
}

function OneArm({ ref }: SetupProps) {
  const arm = useRef<ArmHandle>(null!), end = useRef<Group>(null!), fork = useRef<Group>(null!), pump = useRef<PumpHandle>(null!)
  const rack = useRef<TubeRackHandle>(null!), vials = useRef<SlidingVialRackHandle>(null!), pour = useRef<Mesh>(null!)
  useLayoutEffect(() => fillAll(rack.current, vials.current), [])
  useImperativeHandle(ref, () => ({
    play(t) {
      const forkDock = v(STAND.x + DOCK.hook, STAND_HEIGHT - FORK_TOP, STAND.z), pumpDock = v(STAND.x + DOCK.liquid, STAND_HEIGHT - PUMP_TOP, STAND.z)
      pour.current.visible = false
      pullRack(rack.current.group, fork.current, LANE, t, 0, 0.32)
      // Takes the fork back to the stand, and comes back with the pump.
      fork.current.position
        .lerp(forkDock.clone().add(v(-4, 6, 26)), smoothstep(t, 0.315, 0.4))
        .lerp(forkDock.clone().add(v(0, 0, 15)), smoothstep(t, 0.385, 0.425))
        .lerp(forkDock, smoothstep(t, 0.42, 0.46))
      const start = along([[0.54, ...pumpDock.toArray()], [0.58, pumpDock.x, pumpDock.y, pumpDock.z + 16], [0.63, 8, SHELF_Y + CLEAR + 3, 26]], t)
      const wet = { rack: rack.current, vials: vials.current, pour: pour.current, rackAt: RACK, vialsAt: VIALS, clear: CLEAR, timing: inOneGo }
      const { point, full } = transfer(wet, 0, t, 0.6, 1, start)
      pump.current.group.position.copy(point)
      pump.current.set(full)

      const lifted = smoothstep(t, 0.47, 0.49) - smoothstep(t, 0.52, 0.54)
      if (t < 0.47) end.current.position.copy(above(fork.current.position, FORK_TOP))
      else if (t < 0.54) end.current.position.set(STAND.x + lerp(DOCK.hook, DOCK.liquid, smoothstep(t, 0.49, 0.52)), STAND_HEIGHT + lifted * 7, STAND.z)
      else end.current.position.copy(above(point, PUMP_TOP))
      arm.current.reach(toFlange(end.current.position))
    },
  }), [])
  return (
    <>
      <Bench x={[-48, 54]} z={[-31, 60]} />
      <Machine position={MACHINE} />
      <Shelf darkStrips position={[LANE, SHELF_Y, SHELF_Z]} />
      <TubeRack clipOn transfers={noTransfers} position={[SECOND_LANE, MACHINE_FLOOR, SEAT]} />
      <TubeRack ref={rack} clipOn transfers={transfers} />
      <SlidingVialRack ref={vials} position={VIALS} />
      <ToolStand height={STAND_HEIGHT} position={STAND} />
      <SyringeStation />
      <PoleCamera height={62} position={[-41.5, 0, 53.5]} rotation-y={2.31} />
      <RackFork ref={fork}><ToolHalf /></RackFork>
      <SyringePump ref={pump}><ToolHalf /></SyringePump>
      <ArmEnd ref={end} />
      <Arm ref={arm} x={24} z={36} />
      <mesh ref={pour} material={m.listed} geometry={stream} />
    </>
  )
}

function TwoArms({ ref }: SetupProps) {
  const arms = useRef<ArmHandle[]>([]), ends = useRef<Group[]>([]), fork = useRef<Group>(null!), pump = useRef<PumpHandle>(null!)
  const rack = useRef<TubeRackHandle>(null!), next = useRef<TubeRackHandle>(null!), vials = useRef<SlidingVialRackHandle>(null!), pour = useRef<Mesh>(null!)
  useLayoutEffect(() => fillAll(rack.current, vials.current), [])
  useImperativeHandle(ref, () => ({
    play(t) {
      pour.current.visible = false
      pullRack(next.current.group, fork.current, SECOND_LANE, t, 0.02, 0.8)
      const wet = { rack: rack.current, vials: vials.current, pour: pour.current, rackAt: RACK, vialsAt: VIALS, clear: CLEAR, timing: inOneGo }
      const first = transfer(wet, 0, t, 0, 0.5, v(0, SHELF_Y + CLEAR + 2, 32)), second = transfer(wet, 1, t, 0.5, 1, first.point)
      const { point, full } = t < 0.5 ? first : second
      pump.current.group.position.copy(point)
      pump.current.set(full)
      const tops = [above(fork.current.position, FORK_TOP), above(point, PUMP_TOP)]
      tops.forEach((top, i) => {
        ends.current[i].position.copy(top)
        arms.current[i].reach(toFlange(top))
      })
    },
  }), [])
  return (
    <>
      <Bench x={[-84, 46]} z={[-31, 60]} />
      <Machine position={MACHINE} />
      <Shelf darkStrips position={[LANE, SHELF_Y, SHELF_Z]} />
      <TubeRack ref={next} clipOn transfers={noTransfers} />
      <TubeRack ref={rack} clipOn transfers={transfers} position={RACK} />
      <SlidingVialRack ref={vials} position={VIALS} />
      <RackFork ref={fork}><ToolHalf /></RackFork>
      <SyringePump ref={pump}><ToolHalf /></SyringePump>
      {[-68, 24].map((x, i) => (
        <group key={x}>
          <ArmEnd ref={(end) => { if (end) ends.current[i] = end }} />
          <Arm ref={(arm) => { if (arm) arms.current[i] = arm }} x={x} z={36} />
        </group>
      ))}
      <mesh ref={pour} material={m.listed} geometry={stream} />
    </>
  )
}

const DECK_RACK = v(48, ON_SHELF, 19), DECK_VIALS = v(68, ON_SHELF, 17)

function ArmAndHandler({ ref }: SetupProps) {
  const arm = useRef<ArmHandle>(null!), end = useRef<Group>(null!), grab = useRef<GrabHandle>(null!), handler = useRef<LiquidHandlerHandle>(null!)
  const rack = useRef<TubeRackHandle>(null!), vials = useRef<SlidingVialRackHandle>(null!), pour = useRef<Mesh>(null!)
  useLayoutEffect(() => fillAll(rack.current, vials.current, 0.35), [])
  useImperativeHandle(ref, () => ({
    play(t) {
      pour.current.visible = false
      const held = along([
        [0.09, ...RACK.toArray()], [0.17, LANE, 24, RACK.z], [0.25, -4, 25, 48], [0.32, 16, 25, 53],
        [0.39, 46, 25, 56], [0.47, DECK_RACK.x, 25, DECK_RACK.z], [0.53, ...DECK_RACK.toArray()],
      ], t)
      rack.current.group.position.copy(held)
      const fingers = above(held, (1 - smoothstep(t, 0, 0.06)) * 17 + smoothstep(t, 0.56, 0.62) * 18)
      fingers.lerp(v(30, 30, 52), smoothstep(t, 0.61, 0.71))
      grab.current.group.position.copy(fingers)
      grab.current.grip(smoothstep(t, 0.06, 0.09) - smoothstep(t, 0.53, 0.56))
      end.current.position.copy(above(fingers, GRAB_TOP))
      arm.current.reach(toFlange(end.current.position))

      // The handler does its own pipetting, one small draw after another.
      const wet = { rack: rack.current, vials: vials.current, pour: pour.current, rackAt: DECK_RACK, vialsAt: DECK_VIALS, clear: 17, timing: oneOfMany }
      const first = transfer(wet, 0, t, 0.62, 0.81, v(78, ON_SHELF + 20, -12)), second = transfer(wet, 1, t, 0.81, 1, first.point)
      const { point, full } = t < 0.81 ? first : second
      handler.current.move(point, full)
    },
  }), [])
  return (
    <>
      <Bench x={[-48, 114]} z={[-34, 100]} />
      <Machine position={MACHINE} />
      <Shelf darkStrips position={[LANE, SHELF_Y, SHELF_Z]} />
      <TubeRack clipOn transfers={noTransfers} position={[SECOND_LANE, MACHINE_FLOOR, SEAT]} />
      <TubeRack ref={rack} transfers={transfers} />
      <LiquidHandler ref={handler} x={66} z={4} />
      <SlidingVialRack ref={vials} position={DECK_VIALS} />
      <TipBox position={[88, SHELF_Y, 16]} />
      <GrabTool ref={grab} />
      <ArmEnd ref={end} camera={false} />
      <Arm ref={arm} x={12} z={80} />
      <mesh ref={pour} material={m.listed} geometry={stream} />
    </>
  )
}

/** Seconds for one run, and a little past its end, so it rests for a moment before it starts again. */
const RUN = 15, END = 1.06

/** Plays a setup in a loop. `poster` is the moment shown while nothing moves. */
function looped(Setup: FC<SetupProps>, poster: number): FC<ItemProps> {
  return function Looped({ playing, still, onProgress }) {
    const setup = useRef<SetupHandle>(null!), t = useRef(still ? poster : 0)
    useLayoutEffect(() => setup.current.play(t.current), [])
    useFrame(({ invalidate }, delta) => {
      if (playing && !still) {
        t.current += Math.min(0.1, delta) / RUN
        if (t.current > END) t.current = 0
        invalidate()
      }
      const now = Math.min(1, t.current)
      setup.current.play(now)
      onProgress?.(now)
    })
    return <Setup ref={setup} />
  }
}

const from = v(46, 62, 100), floor = -3.3

export const setupModels: Record<"oneArm" | "twoArms" | "armAndHandler", Model> = {
  oneArm: {
    Item: looped(OneArm, 0.18), from, floor, reach: 126,
    sizes: [
      size("Bench", [-48, 0, 60], [54, 0, 60], [0, 0, 8]),
      size("Bench", [54, 0, -31], [54, 0, 60], [8, 0, 0]),
      size("Arm reach", [24, 0, 36], [-61.5, 0, 36], [0, 0, 0]),
    ],
  },
  twoArms: {
    Item: looped(TwoArms, 0.57), from, floor, reach: 150,
    sizes: [size("Bench", [-84, 0, 60], [46, 0, 60], [0, 0, 8]), size("Bench", [46, 0, -31], [46, 0, 60], [8, 0, 0])],
  },
  armAndHandler: {
    Item: looped(ArmAndHandler, 0.43), from, floor, reach: 184,
    sizes: [
      size("Bench", [-48, 0, 100], [114, 0, 100], [0, 0, 8]),
      size("Liquid handler", [22.5, 84, 38.5], [109.5, 84, 38.5], [0, 7, 0]),
      size("Tall", [109.5, 0, 38.5], [109.5, 84, 38.5], [7, 0, 0]),
    ],
  },
}
