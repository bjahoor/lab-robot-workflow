import { useImperativeHandle, useLayoutEffect, useRef, type FC, type Ref } from "react"
import { CylinderGeometry, MathUtils, Vector3, type Group, type Mesh } from "three"
import { Machine } from "./lab/Machine"
import { materials } from "./lab/materials"
import { HANDOFF_Z, SECOND_RACK_X, Shelf, SHELF_Y, VIALS_X } from "./lab/Shelf"
import { Syringe, SYRINGE_COUNT, SYRINGE_GAP, SyringeBin, SyringeRack } from "./lab/Syringe"
import { PUMP_TOP, SyringePump, type PumpHandle } from "./lab/SyringePump"
import { DOCK, HOOK_BACK, HOOK_TOP, HookTool, ToolHead, ToolStand } from "./lab/Tools"
import { leanOf, TubeRack, tubeAt, type Transfer, type TubeRackHandle } from "./lab/TubeRack"
import { VIAL_DEPTH, VIAL_FLOOR, vialAt, VialTray, type VialTrayHandle } from "./lab/VialTray"

const { lerp } = MathUtils
const v = (x: number, y: number, z: number) => new Vector3(x, y, z)
/** Eased progress of `t` between two moments. */
const ease = (t: number, from: number, to: number) => MathUtils.smoothstep(t, from, to)

/** Example samples. The first one is being emptied. */
const transfers: Transfer[] = [
  { tube: [1, 9], vial: 3, amount: 0.9 },
  { tube: [2, 5], vial: 1, amount: 1 },
  { tube: [3, 10], vial: 4, amount: 0.6 },
  { tube: [5, 12], vial: 2, amount: 0.9 },
]
const NO_SAMPLES: Transfer[] = []

/** Draws one moment of a skill, with `t` from 0 to 1. */
export type SkillHandle = { play: (t: number) => void }
type SkillProps = { ref: Ref<SkillHandle> }

/** Puts the head on top of the tool it holds. */
function lock(head: Group, tool: Group, top: number, back = 0) {
  head.rotation.copy(tool.rotation)
  head.position.copy(v(0, top, back).applyEuler(tool.rotation)).add(tool.position)
}

/** Half the length of each rack, and the height of the slot under their handles. */
const RACK_HALF = 16.5, VIALS_HALF = 9.15, SLOT = 7.05
/** Where things stand on the shelf. They sit a hair above it. */
const ON_SHELF = 0.05, RACK_Z = 17.4, VIALS_Z = 10

/** The other rack from the machine, waiting in its own lane. */
const SecondRack = () => <TubeRack transfers={NO_SAMPLES} position={[SECOND_RACK_X, ON_SHELF, RACK_Z]} />

/** The lane in the machine, the height of its floor, where its front edge is, and where the rack sits. */
const LANE = -16.6, FLOOR = 8.95, EDGE = 15.1, SEAT = -2.6, SHELF_Z = 15.6

function MoveRack({ ref }: SkillProps) {
  const rack = useRef<TubeRackHandle>(null!), tool = useRef<Group>(null!), head = useRef<Group>(null!)
  useLayoutEffect(() => transfers.forEach((_, i) => rack.current.setLevel(i, 1)), [])
  useImperativeHandle(ref, () => ({
    play(t) {
      const { position, rotation } = rack.current.group, group = tool.current
      const z = lerp(SEAT, SHELF_Z + RACK_Z, ease(t, 0.36, 0.84)), up = ease(t, 0.24, 0.35), top = SHELF_Y + ON_SHELF
      // The back drags on the machine's floor while the bottom rests on the front edge. Past the balance point it lies flat on the shelf.
      const slope = Math.min(0.05, (top + 0.03 - FLOOR) / Math.max(EDGE - z + RACK_HALF, RACK_HALF)) * up
      const flat = ease(z, 15, 20), back = lerp(FLOOR, top, flat), front = lerp(FLOOR + slope * RACK_HALF * 2, top, flat)
      position.set(LANE, (back + front) / 2, z)
      rotation.x = -Math.atan2(front - back, RACK_HALF * 2)

      const come = 1 - ease(t, 0, 0.17), leave = ease(t, 0.9, 1)
      group.position.copy(v(0, SLOT, RACK_HALF).applyEuler(rotation)).add(position)
      group.position.y -= 0.28 * (1 - ease(t, 0.2, 0.25) + leave)
      group.position.z += come * 12 + leave * 3.4
      lock(head.current, group, HOOK_TOP, HOOK_BACK)
    },
  }), [])
  return (
    <>
      <Machine position={[-26, 0, -6]} />
      <TubeRack ref={rack} transfers={transfers} />
      <group position={[LANE, SHELF_Y, SHELF_Z]}>
        <Shelf />
        <SecondRack />
      </group>
      <HookTool ref={tool} />
      <ToolHead ref={head} />
    </>
  )
}

/** The pump is tall, so the stand is too. */
const STAND_HEIGHT = 41

function ChangeTool({ ref }: SkillProps) {
  const hook = useRef<Group>(null!), pump = useRef<PumpHandle>(null!), head = useRef<Group>(null!)
  useLayoutEffect(() => pump.current.hold(false), [])
  useImperativeHandle(ref, () => ({
    play(t) {
      const come = (1 - ease(t, 0, 0.2)) * 20, away = ease(t, 0.72, 0.94) * 20
      const lift = ease(t, 0.27, 0.37) - ease(t, 0.53, 0.65)
      hook.current.position.set(DOCK.hook, STAND_HEIGHT - HOOK_TOP, come - HOOK_BACK)
      pump.current.group.position.set(DOCK.liquid, STAND_HEIGHT - PUMP_TOP, away)
      head.current.position.set(lerp(DOCK.hook, DOCK.liquid, ease(t, 0.37, 0.53)), STAND_HEIGHT + lift * 7, come + away)
    },
  }), [])
  return (
    <>
      <ToolStand height={STAND_HEIGHT} />
      <HookTool ref={hook} />
      <SyringePump ref={pump} />
      <ToolHead ref={head} />
    </>
  )
}

/** Where the needle is while the tool stands at the bin and at the rack of clean syringes. */
const BIN_X = -14, FIRST_X = -1, SWAP_Y = 15
/** How far the tool backs off, so a syringe can leave its clips or come into them. */
const BACK_OFF = 6.5

function ChangeSyringe({ ref }: SkillProps) {
  const tool = useRef<PumpHandle>(null!), head = useRef<Group>(null!), used = useRef<Group>(null!), fresh = useRef<Group>(null!)
  useImperativeHandle(ref, () => ({
    play(t) {
      const { group, hold } = tool.current, dropped = t > 0.13, loaded = t > 0.66
      const back = ease(t, 0.13, 0.25) - ease(t, 0.47, 0.62) + ease(t, 0.7, 0.8), fall = MathUtils.clamp((t - 0.2) / 0.1, 0, 1)
      group.position.set(lerp(BIN_X, FIRST_X, ease(t, 0.26, 0.46)), SWAP_Y + ease(t, 0.84, 1) * 3, -BACK_OFF * back)
      hold(!dropped || loaded)
      used.current.visible = dropped
      used.current.position.set(BIN_X, SWAP_Y - 14.4 * fall * fall, 0)
      fresh.current.visible = !loaded
      lock(head.current, group, PUMP_TOP)
    },
  }), [])
  return (
    <>
      <SyringeBin position-x={BIN_X} />
      <SyringeRack first={fresh} position-x={FIRST_X + ((SYRINGE_COUNT - 1) / 2) * SYRINGE_GAP} />
      <group ref={used}><Syringe /></group>
      <SyringePump ref={tool} />
      <ToolHead ref={head} />
    </>
  )
}

const TUBE = tubeAt(...transfers[0].tube), lean = leanOf(TUBE)
/** How full the tube is before and after. The syringe empties it in one go. */
const BEFORE = 1, AFTER = 0.03
/** How far the plunger is pulled once the tube is empty. */
const FULL = 0.9

function DrawLiquid({ ref }: SkillProps) {
  const rack = useRef<TubeRackHandle>(null!), tool = useRef<PumpHandle>(null!), head = useRef<Group>(null!)
  useLayoutEffect(() => transfers.forEach((_, i) => { if (i) rack.current.setLevel(i, 1) }), [])
  useImperativeHandle(ref, () => ({
    play(t) {
      const { group, set } = tool.current, drawn = ease(t, 0.46, 0.72), full = lerp(BEFORE, AFTER, drawn)
      // How far the needle is from the tube's bottom, along the tube. It stays just under the surface as the tube empties.
      const along = lerp(lerp(16.5, full * transfers[0].amount * 10.6 - 0.35, ease(t, 0.22, 0.45)), 16.5, ease(t, 0.76, 0.97))
      const tip = v(0, Math.max(0.35, along), 0).applyQuaternion(lean), seek = 1 - ease(t, 0, 0.19)
      rack.current.setLevel(0, full)
      group.position.set(TUBE[0] + tip.x - seek * 4, 1.3 + tip.y + seek * 1.5, RACK_Z + TUBE[1] + tip.z + seek * 13)
      group.quaternion.identity().slerp(lean, 1 - ease(along, 12.5, 16))
      set(drawn * FULL)
      lock(head.current, group, PUMP_TOP)
    },
  }), [])
  return (
    <group position-y={SHELF_Y}>
      <Shelf />
      <SecondRack />
      <TubeRack ref={rack} transfers={transfers} position={[0, ON_SHELF, RACK_Z]} />
      <SyringePump ref={tool} />
      <ToolHead ref={head} />
    </group>
  )
}

const stream = new CylinderGeometry(0.1, 0.1, 1, 10).translate(0, 0.5, 0)
/** Needle heights: clear of everything, and just inside a vial. */
const CLEAR = 15.6, MOUTH = 8.27

function ReleaseLiquid({ ref }: SkillProps) {
  const rack = useRef<TubeRackHandle>(null!), vials = useRef<VialTrayHandle>(null!), tool = useRef<PumpHandle>(null!)
  const head = useRef<Group>(null!), pour = useRef<Mesh>(null!)
  const [{ vial }, finished] = transfers
  useLayoutEffect(() => {
    transfers.forEach((_, i) => rack.current.setLevel(i, i ? 1 : AFTER))
    vials.current.setLevel(finished.vial, 0.9)
    vials.current.setRing(vial, true)
  }, [vial, finished])
  useImperativeHandle(ref, () => ({
    play(t) {
      const { group, set } = tool.current, over = ease(t, 0.04, 0.3), out = ease(t, 0.44, 0.74)
      const z = VIALS_Z + vialAt(vial), full = lerp(0, 0.67, out), surface = ON_SHELF + VIAL_FLOOR + full * VIAL_DEPTH
      group.position.set(
        lerp(TUBE[0], VIALS_X, over),
        lerp(CLEAR, MOUTH, ease(t, 0.26, 0.42)) + ease(t, 0.78, 0.97) * (CLEAR - MOUTH),
        lerp(RACK_Z + TUBE[1], z, over),
      )
      set((1 - out) * FULL)
      vials.current.setLevel(vial, full)
      pour.current.visible = out > 0.01 && out < 0.99
      pour.current.position.set(VIALS_X, surface, z)
      pour.current.scale.y = Math.max(0.01, group.position.y - surface)
      lock(head.current, group, PUMP_TOP)
    },
  }), [vial])
  return (
    <group position-y={SHELF_Y}>
      <Shelf handoff />
      <SecondRack />
      <TubeRack ref={rack} transfers={transfers} position={[0, ON_SHELF, RACK_Z]} />
      <VialTray ref={vials} position={[VIALS_X, ON_SHELF, VIALS_Z]} />
      <mesh ref={pour} material={materials.listed} geometry={stream} />
      <SyringePump ref={tool} />
      <ToolHead ref={head} />
    </group>
  )
}

function HandOff({ ref }: SkillProps) {
  const rack = useRef<TubeRackHandle>(null!), vials = useRef<VialTrayHandle>(null!), tool = useRef<Group>(null!), head = useRef<Group>(null!)
  useLayoutEffect(() => {
    transfers.forEach((_, i) => rack.current.setLevel(i, AFTER));
    [0.9, 0.8, 0.67, 0.55].forEach((level, i) => vials.current.setLevel(i + 1, level))
  }, [])
  useImperativeHandle(ref, () => ({
    play(t) {
      const { position } = vials.current.group, group = tool.current
      const come = 1 - ease(t, 0, 0.2), leave = ease(t, 0.86, 1)
      // It slides along its lane and is never lifted, because the vials are open.
      position.set(VIALS_X, ON_SHELF, lerp(VIALS_Z, HANDOFF_Z, ease(t, 0.38, 0.8)))
      group.position.copy(position)
      group.position.y += SLOT - 0.28 * (1 - ease(t, 0.3, 0.36) + leave)
      group.position.z += VIALS_HALF + come * 11 + leave * 5
      lock(head.current, group, HOOK_TOP, HOOK_BACK)
    },
  }), [])
  return (
    <group position-y={SHELF_Y}>
      <Shelf handoff />
      <SecondRack />
      <TubeRack ref={rack} transfers={transfers} position={[0, ON_SHELF, RACK_Z]} />
      <VialTray ref={vials} />
      <HookTool ref={tool} />
      <ToolHead ref={head} />
    </group>
  )
}

/** What a picture has to fit, in centimeters, and the side it is seen from. */
type View = { target: Vector3; size: [width: number, height: number]; from: Vector3 }

type SkillScene = {
  Skill: FC<SkillProps>
  /** How long it takes in its box, and in the pop-up, where there is time to look. */
  seconds: number
  slowSeconds: number
  /** Goes straight into the next skill, without a rest. */
  chained?: boolean
  /** Rests longer before the next one. 1 is the end of the movement. */
  end?: number
  /** The moment to show while it waits. */
  poster: number
  /** The view in its box, which is tall, and in the pop-up, which is wide. */
  box: View
  popup: View
  /** How far shadows reach. */
  reach: number
}

/** In the same order as the skills on the page. */
export const skills: SkillScene[] = [
  {
    Skill: MoveRack, seconds: 2.8, slowSeconds: 5.5, poster: 0.6, reach: 66,
    box: { target: v(-17, 19, 24), size: [62, 70], from: v(80, 50, 110) },
    popup: { target: v(-19, 16.5, 28), size: [0, 76], from: v(104, 46, 62) },
  },
  {
    Skill: ChangeTool, seconds: 2.6, slowSeconds: 5, poster: 0.45, reach: 50,
    box: { target: v(0.5, 23, 0), size: [44, 54], from: v(46, 24, 90) },
    popup: { target: v(0.5, 24, 0), size: [0, 57], from: v(46, 24, 90) },
  },
  {
    Skill: ChangeSyringe, seconds: 2, slowSeconds: 4.5, chained: true, poster: 0.86, reach: 50,
    box: { target: v(-5, 28, 0), size: [38, 62], from: v(30, 42, 100) },
    popup: { target: v(-1, 32, 0), size: [0, 72], from: v(30, 42, 100) },
  },
  {
    Skill: DrawLiquid, seconds: 2, slowSeconds: 4.5, chained: true, poster: 0.6, reach: 50,
    box: { target: v(5, 24, 19), size: [25, 34], from: v(100, 32, 30) },
    popup: { target: v(4, 22.5, 18.8), size: [0, 31.5], from: v(100, 32, 30) },
  },
  {
    Skill: ReleaseLiquid, seconds: 2, slowSeconds: 4.5, poster: 0.6, reach: 50,
    box: { target: v(6, 21.5, 15), size: [36, 42], from: v(88, 48, 62) },
    popup: { target: v(5, 23.5, 15.5), size: [0, 46], from: v(88, 48, 62) },
  },
  {
    Skill: HandOff, seconds: 2.4, slowSeconds: 5, end: 1.4, poster: 0.6, reach: 50,
    box: { target: v(5, 17, 24), size: [42, 50], from: v(92, 50, 62) },
    popup: { target: v(2.5, 17, 23.5), size: [0, 63], from: v(92, 50, 62) },
  },
]
