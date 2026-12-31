import { Canvas, createPortal, useFrame, useThree } from "@react-three/fiber"
import { Fragment, Suspense, use, useEffect, useImperativeHandle, useLayoutEffect, useRef, useState, type FC, type Ref, type RefObject } from "react"
import { CylinderGeometry, MathUtils, Object3D, PerspectiveCamera, PlaneGeometry, Scene, Vector3, type Group, type Mesh } from "three"
import { setLoaded } from "../loading"
import { prepare, useThirtyFrames } from "./frames"
import { Machine } from "./lab/Machine"
import { INK, materials, ORANGE } from "./lab/materials"
import { fontReady, Part, plate, useDrawing, write } from "./lab/Part"
import { NEXT_TIP, TipBin, TipBox } from "./lab/Tips"
import { Carrier, CARRIER_TOP, DOCK, PIPETTE_TOP, PipetteTool, Tip, ToolHead, ToolStand, type CarrierHandle, type PipetteToolHandle } from "./lab/Tools"
import { TubeRack, type Transfer, type TubeRackHandle } from "./lab/TubeRack"
import { TubeRow, type TubeRowHandle } from "./lab/TubeRow"
import { vialAt, VialRack, type VialRackHandle } from "./lab/VialRack"

const { lerp, degToRad } = MathUtils
const v = (x: number, y: number, z: number) => new Vector3(x, y, z)
/** Eased progress of `t` between two moments. */
const ease = (t: number, from: number, to: number) => MathUtils.smoothstep(t, from, to)

/** Example samples, the same ones as in the task. */
const transfers: Transfer[] = [
  { tube: [2, 4], vial: 3, amount: 0.8 },
  { tube: [2, 5], vial: 1, amount: 1 },
  { tube: [3, 10], vial: 4, amount: 0.6 },
  { tube: [5, 12], vial: 2, amount: 0.9 },
]

/** Draws one moment of a skill, with `t` from 0 to 1. */
type SkillHandle = { play: (t: number) => void }
type SkillProps = { ref: Ref<SkillHandle> }

/** Puts the head on top of the tool it holds. */
function lock(head: Group, tool: Group, top: number) {
  head.position.copy(tool.position)
  head.position.y += top
  head.rotation.copy(tool.rotation)
}

const IN_BAY = v(-16.6, 9, -2.6), PULLED_OUT = v(-16.6, 10.8, 41), STAGED = v(-4, 0.3, 37)

function MoveRack({ ref }: SkillProps) {
  const rack = useRef<TubeRackHandle>(null!), tool = useRef<CarrierHandle>(null!), head = useRef<Group>(null!)
  useLayoutEffect(() => transfers.forEach((_, i) => rack.current.setLevel(i, 1)), [])
  useImperativeHandle(ref, () => ({
    play(t) {
      const { position, rotation } = rack.current.group, { group, open } = tool.current
      const come = 1 - ease(t, 0, 0.17), leave = ease(t, 0.88, 1)
      // It starts to turn as soon as it is clear of the machine, so the whole move is one curve.
      const out = ease(t, 0.18, 0.52), across = ease(t, 0.42, 0.78), down = ease(t, 0.62, 0.85)
      const height = lerp(IN_BAY.y, PULLED_OUT.y, out) + Math.sin(across * Math.PI) * 4
      position.lerpVectors(IN_BAY, PULLED_OUT, out).lerp(STAGED, across)
      position.y = lerp(height, STAGED.y, down)
      rotation.y = (across * Math.PI) / 2
      group.position.copy(position).add(v(0, 5.2 + leave * 16, come * 34))
      group.rotation.y = rotation.y
      open(12.6 - 1.2 * (ease(t, 0.16, 0.2) - ease(t, 0.85, 0.88)))
      lock(head.current, group, CARRIER_TOP)
    },
  }), [])
  return (
    <>
      <Machine position={[-26, 0, -6]} />
      <TubeRack small position={[-29.2, 9, -2.6]} />
      <TubeRack small ref={rack} transfers={transfers} />
      <Mat width={38} depth={17} position={[STAGED.x, 0, STAGED.z]} />
      <Carrier ref={tool} />
      <ToolHead ref={head} />
    </>
  )
}

function ChangeTool({ ref }: SkillProps) {
  const carrier = useRef<CarrierHandle>(null!), pipette = useRef<PipetteToolHandle>(null!), head = useRef<Group>(null!)
  useLayoutEffect(() => {
    carrier.current.open(9)
    pipette.current.set(0, false)
  }, [])
  useImperativeHandle(ref, () => ({
    play(t) {
      const come = (1 - ease(t, 0, 0.2)) * 20, away = ease(t, 0.68, 0.88) * 20
      const lift = ease(t, 0.26, 0.36) - ease(t, 0.52, 0.62)
      carrier.current.group.position.set(DOCK.carrier, DOCK.y - CARRIER_TOP, come)
      pipette.current.group.position.set(DOCK.pipette, DOCK.y - PIPETTE_TOP, away)
      head.current.position.set(lerp(DOCK.carrier, DOCK.pipette, ease(t, 0.36, 0.52)), DOCK.y + lift * 7, come + away)
    },
  }), [])
  return (
    <>
      <ToolStand />
      <Carrier ref={carrier} />
      <PipetteTool ref={pipette} />
      <ToolHead ref={head} />
    </>
  )
}

const BIN_X = -9, TIPS_X = 7.4, OVER_BIN = 13.5

function ChangeTip({ ref }: SkillProps) {
  const tool = useRef<PipetteToolHandle>(null!), head = useRef<Group>(null!), next = useRef<Mesh>(null!), used = useRef<Mesh>(null!)
  useImperativeHandle(ref, () => ({
    play(t) {
      const { group, set } = tool.current
      const over = ease(t, 0.28, 0.46), drop = ease(t, 0.12, 0.26), taken = t > 0.65
      group.position.set(
        lerp(BIN_X, TIPS_X + NEXT_TIP.x, over),
        lerp(OVER_BIN, NEXT_TIP.y, ease(t, 0.46, 0.62)) + ease(t, 0.68, 0.86) * (OVER_BIN - NEXT_TIP.y),
        over * NEXT_TIP.z,
      )
      set(0, taken || t < 0.12)
      next.current.visible = !taken
      used.current.visible = t >= 0.12 && t < 0.27
      used.current.position.y = OVER_BIN - drop * drop * 12.6
      lock(head.current, group, PIPETTE_TOP)
    },
  }), [])
  return (
    <>
      <TipBin position-x={BIN_X} />
      <TipBox next={next} position-x={TIPS_X} />
      <Tip ref={used} position-x={BIN_X} />
      <PipetteTool ref={tool} />
      <ToolHead ref={head} />
    </>
  )
}

function DrawLiquid({ ref }: SkillProps) {
  const row = useRef<TubeRowHandle>(null!), tool = useRef<PipetteToolHandle>(null!), head = useRef<Group>(null!)
  useImperativeHandle(ref, () => ({
    play(t) {
      const { group, set } = tool.current, drawn = ease(t, 0.38, 0.68)
      // The tip follows the liquid down as the tube empties.
      group.position.y = lerp(lerp(15.6, 8.6, ease(t, 0.06, 0.34)), 1.9, drawn) + ease(t, 0.72, 0.94) * 13.7
      row.current.setLevel(lerp(8, 0.5, drawn))
      set(drawn)
      lock(head.current, group, PIPETTE_TOP)
    },
  }), [])
  return (
    <>
      <TubeRow ref={row} />
      <PipetteTool ref={tool} />
      <ToolHead ref={head} />
    </>
  )
}

const stream = new CylinderGeometry(0.11, 0.11, 1, 10).translate(0, 0.5, 0)

function ReleaseLiquid({ ref }: SkillProps) {
  const vials = useRef<VialRackHandle>(null!), tool = useRef<PipetteToolHandle>(null!), head = useRef<Group>(null!), pour = useRef<Mesh>(null!)
  const [{ vial, amount }, finished] = transfers
  useLayoutEffect(() => {
    vials.current.setRing(vial, true)
    vials.current.setLevel(finished.vial, finished.amount)
  }, [vial, finished])
  useImperativeHandle(ref, () => ({
    play(t) {
      const { group, set } = tool.current, released = ease(t, 0.36, 0.7), level = 0.75 + released * amount * 5.9
      group.position.set(vialAt(vial), lerp(14, 8.2, ease(t, 0.06, 0.3)) + ease(t, 0.76, 0.96) * 5.8, 0)
      set(1 - released)
      vials.current.setLevel(vial, released * amount)
      pour.current.visible = released > 0.01 && released < 0.99
      pour.current.position.set(vialAt(vial), level, 0)
      pour.current.scale.y = Math.max(0.01, group.position.y - level)
      lock(head.current, group, PIPETTE_TOP)
    },
  }), [vial, amount])
  return (
    <>
      <VialRack ref={vials} />
      <mesh ref={pour} material={materials.listed} geometry={stream} />
      <PipetteTool ref={tool} />
      <ToolHead ref={head} />
    </>
  )
}

function HandOff({ ref }: SkillProps) {
  const vials = useRef<VialRackHandle>(null!), tool = useRef<CarrierHandle>(null!), head = useRef<Group>(null!)
  useLayoutEffect(() => transfers.forEach(({ vial, amount }) => vials.current.setLevel(vial, amount)), [])
  useImperativeHandle(ref, () => ({
    play(t) {
      const { position } = vials.current.group, { group, open } = tool.current, go = ease(t, 0.24, 0.72)
      position.set(lerp(-4.5, 4.5, go), 0.3 * go + Math.sin(go * Math.PI) * 6, lerp(-10, 10, go))
      group.position.copy(position)
      group.position.y += 0.9 + (1 - ease(t, 0, 0.16) + ease(t, 0.8, 1)) * 15
      group.rotation.y = Math.PI / 2
      open(7.2 - 1.6 * (ease(t, 0.17, 0.22) - ease(t, 0.75, 0.8)))
      lock(head.current, group, CARRIER_TOP)
    },
  }), [])
  return (
    <>
      <VialRack ref={vials} />
      <Mat width={24} depth={14} word="Handoff" position={[4.5, 0, 11.4]} />
      <Carrier ref={tool} />
      <ToolHead ref={head} />
    </>
  )
}

/** A marked spot on the bench. */
function Mat({ width, depth, word, position }: { width: number; depth: number; word?: string; position: [number, number, number] }) {
  const [shape] = useState(() => ({ mat: plate(width, depth, 0.25), top: new PlaneGeometry(width, depth).rotateX(-Math.PI / 2) }))
  const sign = useDrawing(width * 40, depth * 40, (pen) => {
    pen.strokeStyle = ORANGE
    pen.lineWidth = 13
    pen.strokeRect(30, 30, width * 40 - 60, depth * 40 - 60)
    if (word) write(pen, word, width * 20, depth * 40 - 105, 92, { align: "center", color: INK })
  })
  useEffect(() => sign.show(), [sign])
  return (
    <group position={position}>
      <Part material={materials.mat} geometry={shape.mat} />
      <mesh geometry={shape.top} position-y={0.28}>
        <meshBasicMaterial map={sign.texture} transparent polygonOffset polygonOffsetFactor={-2} />
      </mesh>
    </group>
  )
}

type SkillScene = {
  Skill: FC<SkillProps>
  seconds: number
  /** Goes straight into the next skill, without a rest. */
  chained?: boolean
  /** Rests longer before the next one. 1 is the end of the movement. */
  end?: number
  /** The moment to show while it waits. */
  poster: number
  /** What the picture has to fit, in centimeters, and the side it is seen from. */
  view: { target: Vector3; size: [width: number, height: number]; from: Vector3 }
  /** How far shadows reach. */
  reach?: number
}

/** In the same order as the skills on the page. */
const skills: SkillScene[] = [
  { Skill: MoveRack, seconds: 2.4, poster: 0.5, reach: 66, view: { target: v(-14, 17, 18), size: [66, 70], from: v(52, 62, 130) } },
  { Skill: ChangeTool, seconds: 2.4, poster: 0.42, view: { target: v(1.2, 19.5, 0), size: [53, 48], from: v(30, 26, 100) } },
  { Skill: ChangeTip, seconds: 1.6, chained: true, poster: 0.86, view: { target: v(0.3, 20, 0), size: [34, 46], from: v(30, 42, 100) } },
  { Skill: DrawLiquid, seconds: 1.6, chained: true, poster: 0.56, view: { target: v(0, 17, 0), size: [22, 38], from: v(22, 23, 100) } },
  { Skill: ReleaseLiquid, seconds: 1.6, poster: 0.55, view: { target: v(0.4, 16, 0.6), size: [23, 38], from: v(22, 27, 100) } },
  { Skill: HandOff, seconds: 2, end: 1.4, poster: 0.5, view: { target: v(0.5, 9.5, 2), size: [35, 36], from: v(26, 54, 100) } },
]

type Props = {
  /** The picture of each skill, in order. They are all the same size. */
  pictures: RefObject<HTMLCanvasElement[]>
  /** Which skill is playing. The others wait. */
  active: number
  /** Plays it from end to start. */
  backwards: boolean
  /** Goes up by one each time a skill starts. */
  turn: number
  /** Off screen, the scene stops drawing. */
  running: boolean
  /** Shows one still moment per skill instead of moving. */
  still: boolean
  /** Replays the skill instead of asking for the next one. */
  loop: boolean
  onProgress: (t: number) => void
  onDone: () => void
}

/** The scene waits until its slow first drawing is done. */
type Ready = { ready: boolean; onReady: () => void }

/** All six skills. They are drawn one at a time on a hidden canvas as big as one picture, then copied to their own. */
export default function SkillsScene(props: Props) {
  const [ready, setReady] = useState(false)
  useEffect(() => setLoaded("skills", 0.2), [])
  return (
    <Canvas
      flat
      shadows="percentage"
      dpr={[1, 2]}
      frameloop={props.running && ready ? "demand" : "never"}
      // Ignores that a running box is a little bigger.
      resize={{ offsetSize: true }}
      style={{ position: "absolute", inset: 0, visibility: "hidden" }}
    >
      <Suspense fallback={null}>
        <Skills {...props} ready={ready} onReady={() => setReady(true)} />
      </Suspense>
    </Canvas>
  )
}

const FIELD_OF_VIEW = 20
/** A little past 1, so a skill rests for a moment before the next one starts. */
const END = 1.06
/** Going backwards is faster, because it has been seen before. */
const BACKWARDS_SPEED = 1.5
/** Seconds to fade between a waiting picture and a moving one. */
const FADE = 0.3

const newPicture = () => document.createElement("canvas")

/** Empties a picture and gives back its pen. Setting the size also resets the pen. */
function clear(picture: HTMLCanvasElement, width: number, height: number) {
  picture.width = width
  picture.height = height
  return picture.getContext("2d")!
}

function Skills({ pictures, active, backwards, turn, running, still, loop, onProgress, onDone, ready, onReady }: Props & Ready) {
  use(fontReady)
  const [scenes] = useState(() => skills.map(() => new Scene()))
  const [camera] = useState(() => new PerspectiveCamera(FIELD_OF_VIEW, 1, 1, 1500))
  const handles = useRef<SkillHandle[]>([])
  const clock = useRef({ t: 0, turn })
  const [films] = useState(() => skills.map(() => ({ poster: newPicture(), live: newPicture(), shown: 0, ready: false })))
  const { gl, size, viewport, advance, invalidate } = useThree()
  useThirtyFrames(running && ready && !still)
  useEffect(() => {
    const prepareAll = async () => {
      for (const [i, scene] of scenes.entries()) {
        await prepare(gl, scene, camera)
        setLoaded("skills", 0.2 + (0.7 * (i + 1)) / scenes.length)
      }
      advance(0)
    }
    prepareAll().finally(() => {
      setLoaded("skills", 1)
      onReady()
    })
  }, [gl, scenes, camera, advance])

  // A waiting picture is drawn once, and again after a new size.
  useEffect(() => {
    for (const film of films) film.ready = false
    invalidate()
  }, [films, size, viewport.dpr, invalidate])

  // The 1 means this draws the picture itself.
  useFrame(({ gl }, delta) => {
    const now = clock.current, { seconds, chained } = skills[active], end = chained && !loop ? 1 : skills[active].end ?? END
    if (now.turn !== turn) Object.assign(now, { turn, t: 0 })
    else if (!still) now.t += (Math.min(0.1, delta) / seconds) * (backwards ? BACKWARDS_SPEED : 1)
    if (now.t >= end && loop) now.t = 0
    const t = Math.min(1, now.t)

    const { width, height } = gl.domElement, aspect = width / height
    if (!width || !height) return
    /** Draws one moment of a skill and keeps a copy. */
    const draw = (i: number, moment: number, copy: HTMLCanvasElement) => {
      const { view } = skills[i], tall = Math.max(view.size[1], view.size[0] / aspect)
      handles.current[i].play(moment)
      camera.aspect = aspect
      camera.position.copy(view.from).setLength(tall / 2 / Math.tan(degToRad(FIELD_OF_VIEW / 2))).add(view.target)
      camera.lookAt(view.target)
      camera.updateProjectionMatrix()
      gl.render(scenes[i], camera)
      clear(copy, width, height).drawImage(gl.domElement, 0, 0)
    }
    films.forEach((film, i) => {
      const playing = i === active && !still, shown = film.shown
      const isNew = !film.ready
      if (isNew) draw(i, skills[i].poster, film.poster)
      film.ready = true
      if (playing) draw(i, backwards ? 1 - t : t, film.live)
      film.shown = still ? 0 : MathUtils.clamp(shown + (playing ? delta : -delta) / FADE, 0, 1)
      if (!playing && !isNew && film.shown === shown) return

      // Fades between the waiting picture and the moving one, so nothing jumps.
      const pen = clear(pictures.current[i], width, height)
      pen.globalCompositeOperation = "lighter"
      pen.globalAlpha = 1 - film.shown
      pen.drawImage(film.poster, 0, 0)
      pen.globalAlpha = film.shown
      if (film.shown) pen.drawImage(film.live, 0, 0)
    })
    onProgress(still ? 0 : t)
    if (now.t >= end) onDone()
  }, 1)

  return skills.map(({ Skill, reach = 40 }, i) => (
    <Fragment key={i}>
      {createPortal(
        <>
          <Lights reach={reach} />
          <Skill ref={(handle) => { if (handle) handles.current[i] = handle }} />
        </>,
        scenes[i],
      )}
    </Fragment>
  ))
}

const floor = new PlaneGeometry(900, 900).rotateX(-Math.PI / 2)

function Lights({ reach }: { reach: number }) {
  const [target] = useState(() => new Object3D())
  return (
    <>
      <hemisphereLight args={["#ffffff", "#cfc8be", 2.1]} />
      <primitive object={target} position={[0, 0, 6]} />
      <directionalLight
        color="#fff6ec"
        intensity={2.1}
        position={[-34, 120, 52]}
        target={target}
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-radius={5}
        shadow-bias={-0.0006}
        shadow-normalBias={0.06}
      >
        <orthographicCamera attach="shadow-camera" args={[-reach, reach, reach, -reach, 10, 240]} />
      </directionalLight>
      <mesh geometry={floor} receiveShadow>
        <shadowMaterial opacity={0.13} />
      </mesh>
    </>
  )
}
