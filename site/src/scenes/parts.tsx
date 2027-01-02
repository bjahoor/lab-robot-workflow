import { useFrame } from "@react-three/fiber"
import { useLayoutEffect, useRef } from "react"
import { CylinderGeometry, DoubleSide, MeshLambertMaterial, Vector3, type Group, type Mesh } from "three"
import { Arm, type ArmHandle } from "./lab/Arm"
import { Camera } from "./lab/Camera"
import { FunnelPlate, funnelWidth } from "./lab/FunnelPlate"
import { materials as m } from "./lab/materials"
import { lathe, Part } from "./lab/Part"
import { FORK_TIP_Y, RackFork } from "./lab/RackFork"
import { fromSide, RackHandle, WALL_Z } from "./lab/RackHandle"
import { Shelf, SHELF_Y, VIALS_X } from "./lab/Shelf"
import { SlidingVialRack, type SlidingVialRackHandle } from "./lab/SlidingVialRack"
import { Syringe, SYRINGE_COUNT, SYRINGE_GAP, SyringeBin, SyringeRack } from "./lab/Syringe"
import { SyringePump, type PumpHandle } from "./lab/SyringePump"
import { ArmHalf, ToolHalf } from "./lab/ToolChanger"
import { TubeRack, type Transfer, type TubeRackHandle } from "./lab/TubeRack"
import { pin, size, type Act, type ItemProps, type Model, type ModelId } from "./model"

const v = (x: number, y: number, z: number) => new Vector3(x, y, z)

/** How far along a movement is, from 0 to 1, easing in and out. */
function during(t: number, from: number, to: number) {
  const x = Math.min(1, Math.max(0, (t - from) / (to - from)))
  return x * x * (3 - 2 * x)
}

/** Runs on every frame with the seconds since `name` began, or 0 while it isn't happening. Draws again until `length` has passed. */
function useAct(name: Act, length: number, { act, still }: ItemProps, play: (t: number, on: boolean) => void) {
  const t = useRef(0)
  useFrame(({ invalidate }, delta) => {
    const on = act === name
    t.current = !on ? 0 : still ? length : Math.min(length, t.current + Math.min(0.05, delta))
    play(t.current, on)
    if (on && t.current < length) invalidate()
  })
}

const transfers: Transfer[] = [
  { tube: [1, 12], vial: 3, amount: 0.9 },
  { tube: [2, 8], vial: 1, amount: 1 },
  { tube: [3, 14], vial: 4, amount: 0.7 },
  { tube: [1, 5], vial: 2, amount: 0.9 },
]
const fillTubes = (rack: TubeRackHandle | null) => { if (rack) transfers.forEach((_, i) => rack.setLevel(i, 1)) }
const fillVials = (rack: SlidingVialRackHandle | null) => { if (rack) [0.9, 0.75, 0.6, 0.45].forEach((level, i) => rack.setLevel(i + 1, level)) }

function ArmAlone() {
  const arm = useRef<ArmHandle>(null!)
  useLayoutEffect(() => arm.current.reach(v(48, 30, 12)), [])
  return <Arm ref={arm} />
}

const tube = lathe([[0, 0], [0.45, 0.12], [0.72, 0.45], [0.8, 0.9], [0.8, 12.35], [0.88, 12.5]], 24)
const tubeLiquid = new CylinderGeometry(0.66, 0.6, 1, 20).translate(0, 0.5, 0)
const PUMP_Y = 11.6

/** The pump over one full tube. Drawing empties the whole tube. */
function PumpOverTube(props: ItemProps) {
  const pump = useRef<PumpHandle>(null!), liquid = useRef<Mesh>(null!)
  useAct("draw", 3.3, props, (t) => {
    const full = during(t, 0.5, 3.1)
    pump.current.set(full)
    pump.current.group.position.y = PUMP_Y - 11.3 * full
    liquid.current.visible = full < 0.99
    liquid.current.scale.y = Math.max(0.01, (1 - full) * 11)
    props.shift.set(0, -11.3 * full, 0)
  })
  return (
    <>
      <SyringePump ref={pump} position-y={PUMP_Y} />
      <mesh material={m.glass} geometry={tube} renderOrder={4} />
      <mesh ref={liquid} material={m.listed} geometry={tubeLiquid} position-y={0.25} />
    </>
  )
}

/** The front of the machine's rack, see-through, so the handle around it is easy to see. */
const ghost = new MeshLambertMaterial({ color: "#8d9096", side: DoubleSide, transparent: true, opacity: 0.5, depthWrite: false })
const lip = fromSide([[0, 0], [1.3, -0.55], [1.3, -0.8], [0, -0.35]], 8.4)
const FORK_AWAY = v(0, FORK_TIP_Y + 6.5, WALL_Z + 0.55)

/** The fork comes down a little off, centers itself, pulls the rack out and pushes it back. */
function ForkAndHandle(props: ItemProps) {
  const fork = useRef<Group>(null!), rack = useRef<Group>(null!)
  useAct("pull", 5.9, props, (t) => {
    const y = FORK_AWAY.y - 6.5 * (during(t, 0.2, 1.3) - during(t, 4.8, 5.7)), z = 7 * (during(t, 1.6, 2.8) - during(t, 3.3, 4.5))
    // The tapered mouth slides along the wall until the fork is centered.
    const off = t > 1.3 ? 0 : 0.55 * Math.min(1, Math.max(0, (y - 8.4) / 1.3))
    fork.current.position.set(0, y, WALL_Z + z + off)
    rack.current.position.z = z
    props.shift.copy(fork.current.position).sub(FORK_AWAY)
  })
  return (
    <>
      <group ref={rack}>
        <RackHandle clip />
        <Part material={ghost} castShadow={false} box={[11.4, 6.5, 0.4]} position={[0, 3.25, -0.2]} />
        <Part material={ghost} castShadow={false} box={[11.4, 2.45, 0.4]} position={[0, 8.9, -0.2]} />
        {[-4.95, 4.95].map((x) => <Part key={x} material={ghost} castShadow={false} box={[1.5, 1.15, 0.4]} position={[x, 7.1, -0.2]} />)}
        <Part material={ghost} castShadow={false} geometry={lip} position-y={8.7} />
      </group>
      <RackFork ref={fork} position={FORK_AWAY} />
    </>
  )
}

const SWAP_X = -5, SWAP_Y = 15, BIN_X = -13, FIRST_X = 14 - ((SYRINGE_COUNT - 1) / 2) * SYRINGE_GAP

/** A used syringe out and a fresh one in, with only the arm moving. */
function SyringeSwap(props: ItemProps) {
  const pump = useRef<PumpHandle>(null!), used = useRef<Group>(null!), fresh = useRef<Group>(null!)
  useAct("swap", 7.2, props, (t) => {
    const x = SWAP_X + (BIN_X - SWAP_X) * during(t, 0.3, 1.3) + (FIRST_X - BIN_X) * during(t, 2.9, 4.1) + (SWAP_X - FIRST_X) * during(t, 6, 7)
    const back = during(t, 1.7, 2.5) - during(t, 4.3, 5) + during(t, 5.3, 6) - during(t, 6.4, 7)
    const dropped = t > 1.7, loaded = t > 5
    pump.current.group.position.set(x, SWAP_Y, -6.5 * back)
    pump.current.hold(!dropped || loaded)
    used.current.visible = dropped
    used.current.position.set(BIN_X, SWAP_Y - 14.4 * Math.min(1, Math.max(0, (t - 2.2) / 0.35)) ** 2, 0)
    fresh.current.visible = !loaded
  })
  return (
    <>
      <SyringePump ref={pump} position={[SWAP_X, SWAP_Y, 0]} />
      <SyringeBin position-x={BIN_X} />
      <group ref={used} visible={false}><Syringe /></group>
      <SyringeRack first={fresh} position-x={FIRST_X + ((SYRINGE_COUNT - 1) / 2) * SYRINGE_GAP} />
    </>
  )
}

const needle = new CylinderGeometry(0.105, 0.105, 15, 14).translate(0, 7.5, 0)
const GUIDED_X = 4.2, GUIDED_Z = 10.5, GUIDED_FROM = 3.4

/** How far off the middle a needle can be when its point is at this height. */
function roomAt(point: number) {
  let room = 0.8
  for (let y = Math.max(-0.5, point); y <= 1.5; y += 0.05) room = Math.min(room, funnelWidth(y) - 0.105)
  return room
}

/** The plate over a full rack. A needle comes down 8 mm off and gets steered into its tube. */
function FunnelsOverRack(props: ItemProps) {
  const guided = useRef<Group>(null!)
  useAct("guide", 2.1, props, (t, on) => {
    const y = GUIDED_FROM - 5.6 * during(t, 0, 2)
    guided.current.visible = on
    guided.current.position.set(GUIDED_X, y, GUIDED_Z + roomAt(y))
  })
  return (
    <>
      <TubeRack ref={fillTubes} transfers={transfers} />
      <group position-y={18}>
        <FunnelPlate />
        <group ref={guided} visible={false}><Part material={m.screen} geometry={needle} castShadow={false} /></group>
      </group>
    </>
  )
}

/** The parts of the setup I'd pick, with the sizes that matter drawn on them. */
export const partModels: Record<Exclude<ModelId, "oneArm" | "twoArms" | "armAndHandler">, Model> = {
  arm: { Item: ArmAlone, from: v(30, 30, 100), reach: 110, sizes: [size("Reach", [0, 0, 0], [85.5, 0, 0], [0, 0, 22])] },
  changer: {
    Item: () => <><ToolHalf /><group position-y={6.6}><ArmHalf /></group></>,
    from: v(-46, 40, 100), reach: 20,
    sizes: [
      size("Across", [-3.15, 0, 0], [3.15, 0, 0], [0, 0, 5.4], { round: true }),
      size("Locked together", [3.9, 3.2, 1.7], [3.9, 10.82, 1.7], [3.4, 0, 0], { mm: 76 }),
    ],
  },
  camera: {
    Item: () => <Camera position-y={2.1} />,
    from: v(46, 30, 100), reach: 16,
    sizes: [size("Wide", [-2.1, 4.2, 2.3], [2.1, 4.2, 2.3], [0, 1.1, 0]), size("Tall", [2.1, 0, 2.3], [2.1, 4.2, 2.3], [1.1, 0, 0])],
  },
  fork: {
    Item: ForkAndHandle, from: v(100, 30, 42), reach: 30, floor: null,
    sizes: [
      size("Fork tall", [3, 12.8, 5], [3, 29.1, 5], [4, 0, 0]),
      size("Fork wide", [-3, 12.8, 6.15], [3, 12.8, 6.15], [0, 0, 3]),
      size("Handle sticks out", [3.9, 5.7, 0], [3.9, 5.7, 4.75], [2, 0, 0]),
    ],
    pins: [
      pin("mouth", [3, 14.2, 5.6], [100, 14, 42], 13, { moves: true }),
      pin("neck", [1.3, 23, 5.2], [100, 30, 42], 22, { moves: true }),
      pin("wall", [3.5, 9.7, 4.45], [90, 60, 70], 13),
      pin("clip", [3.5, 8.2, 1.8], [100, 44, 50], 13),
    ],
  },
  pump: {
    Item: PumpOverTube, from: v(62, 20, 100), reach: 50, near: [[-4.6, 24, -5], [4.6, 50, 4]],
    sizes: [
      size("Whole tool", [3.8, 11.6, 0], [3.8, 49.6, 0], [5, 0, 0]),
      size("Needle", [0.2, 11.6, 0], [0.2, 26.8, 0], [3.6, 0, 0], { mm: 152 }),
      size("Syringe across", [-1.1, 29, 1.1], [1.1, 29, 1.1], [0, 0, 3], { round: true }),
      size("Tube", [-0.8, 0, 0], [-0.8, 12.5, 0], [-3.4, 0, 0]),
    ],
    pins: [
      pin("syringe", [1.05, 33, 0.4], [62, 20, 100], 16, { moves: true }),
      pin("needle", [0, 22, 0.1], [62, 20, 100], 26, { moves: true }),
      pin("clips", [1.3, 30.5, 1], [62, 30, 100], 18, { moves: true }),
      pin("motor", [1.25, 46, -3.6], [100, 24, -30], 26, { moves: true }),
    ],
  },
  // Not a part of its own: what the syringe pump shows while it swaps a syringe.
  swap: { Item: SyringeSwap, from: v(30, 42, 100), reach: 50, sizes: [] },
  shelf: {
    Item: () => (
      <group position-y={SHELF_Y}>
        <Shelf handoff darkStrips />
        <TubeRack ref={fillTubes} clipOn transfers={transfers} position={[0, 0.05, 17.4]} />
        <SlidingVialRack ref={fillVials} position={[VIALS_X, 0.05, 10]} />
      </group>
    ),
    from: v(80, 62, 90), reach: 60,
    sizes: [
      size("Wide", [-19.5, 9.65, 38.1], [16.1, 9.65, 38.1], [0, 0, 6]),
      size("Deep", [16.1, 9.65, 0.1], [16.1, 9.65, 38.1], [6, 0, 0]),
      size("High", [16.1, 0, 38.1], [16.1, 9.65, 38.1], [6, 0, 0]),
      size("Tube lane", [-18.575, 10.5, 30], [-6.575, 10.5, 30], [0, 0, 0]),
    ],
    pins: [
      pin("strips", [-8.6, 9.75, 34], [10, 62, 90], 22),
      pin("rails", [-18.85, 10.55, 30], [-50, 62, 90], 24),
      pin("height", [15.85, 6, 2.4], [90, 26, 80], 34),
      pin("handoff", [VIALS_X + 3, 9.7, 36.6], [60, 80, 70], 24),
    ],
  },
  vialRack: {
    Item: () => <SlidingVialRack ref={fillVials} />, from: v(100, 62, 62), reach: 30,
    sizes: [
      size("Long, with handle", [3, 0, -8.8], [3, 0, 13.9], [3.4, 0, 0]),
      size("Wide", [-3, 0, 9.15], [3, 0, 9.15], [0, 0, 5.4]),
      size("High", [-3, 0, 9.15], [-3, 9, 9.15], [-3.4, 0, 0]),
      size("Vial spacing", [0, 9.84, -5.85], [0, 9.84, -1.95], [0, 2, 0]),
    ],
    pins: [
      pin("wall", [1.3, 9.6, 13.6], [70, 50, 100], 15),
      pin("liquid", [1.4, 2.9, -1.95], [100, 22, 14], 15),
      pin("pockets", [2.3, 0.62, 5.85], [100, 50, 10], 13),
      pin("numbers", [2.3, 5.14, -7.6], [70, 90, -10], 15),
    ],
  },
  funnel: {
    Item: FunnelsOverRack, from: v(100, 46, 62), reach: 50,
    sizes: [
      size("Long", [5.7, 19.5, -16.5], [5.7, 19.5, 16.5], [3.5, 0, 0]),
      size("Wide", [-5.7, 19.5, 16.5], [5.7, 19.5, 16.5], [0, 0, 3.5]),
      size("Between tubes", [-4.2, 19.5, -14.7], [-4.2, 19.5, -12.6], [0, 3, 0]),
    ],
    pins: [
      pin("funnelMouth", [4.2, 19.3, 10.5], [100, 34, 26], 8, { cut: true }),
      pin("funnelNeck", [4.2, 17.8, 10.5], [100, 12, 18], 7, { cut: true }),
      pin("sheet", [0, 19.5, -10.5], [70, 100, 30], 40),
      pin("tubes", [4.2, 12.8, -8.4], [100, 40, 40], 36),
    ],
  },
}
