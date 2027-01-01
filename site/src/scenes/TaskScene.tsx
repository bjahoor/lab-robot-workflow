import { Canvas, useFrame, useThree } from "@react-three/fiber"
import { Suspense, use, useEffect, useRef, useState, type Ref } from "react"
import { MathUtils, Object3D, PerspectiveCamera, PlaneGeometry, Vector3, type Group } from "three"
import { setLoaded } from "../loading"
import { prepare, usePace, useSteadyFrames } from "./frames"
import { Clipboard, type ClipboardHandle } from "./lab/Clipboard"
import { grips, Hand, pressing, type HandHandle } from "./lab/Hand"
import { Machine } from "./lab/Machine"
import { handFade, materials, ORANGE } from "./lab/materials"
import { fontReady, Part, plate, useDrawing, write } from "./lab/Part"
import { Pipette, type PipetteHandle } from "./lab/Pipette"
import { Tablet, type TabletHandle } from "./lab/Tablet"
import { tubeAt, TubeRack, type Transfer, type TubeRackHandle } from "./lab/TubeRack"
import { vialAt, VialRack, type VialRackHandle } from "./lab/VialRack"

const { clamp, damp, lerp } = MathUtils
const v = (x: number, y: number, z: number) => new Vector3(x, y, z)
/** Eased progress of `t` between two moments. */
const ease = (t: number, from: number, to: number) => MathUtils.smoothstep(t, from, to)

/** Example samples. The list gives the tubes, and we assign the vials. */
const transfers: Transfer[] = [
  { tube: [2, 4], vial: 3, amount: 0.8 },
  { tube: [2, 5], vial: 1, amount: 1 },
  { tube: [3, 10], vial: 4, amount: 0.6 },
  { tube: [5, 12], vial: 2, amount: 0.9 },
]
const ALL = transfers.length

// Where things stand on the bench, in centimeters.
const IN_BAY = v(-16.6, 9, -2.6), PULLED_OUT = v(-16.6, 10.2, 40), STAGED = v(22, 0.3, 12)
const VIALS = v(22, 0, 34), VIALS_HANDED = v(17, 0.3, 69)
const TABLET = v(47, 5.2, 38), TABLET_HANDED = v(40, 5.4, 70)
const PIPETTE_AWAY = v(50, 24, 20)
/** How high the pipette travels, so it clears the tubes. */
const TRAVEL = 16.5
const TILT = -1.08

type Lab = {
  rack: TubeRackHandle
  vials: VialRackHandle
  pipette: PipetteHandle
  clipboard: ClipboardHandle
  tablet: TabletHandle
  handoff: Group
  left: HandHandle
  right: HandHandle
}

/** Shows the first `done` transfers as finished. */
function setDone(lab: Lab, done: number) {
  transfers.forEach(({ vial, amount }, i) => {
    lab.rack.setLevel(i, i < done ? 0.06 : 1)
    lab.vials.setLevel(vial, i < done ? amount : 0)
    lab.vials.setRing(vial, false)
  })
}

/** Updates the list and the record. Call it once per frame, because every change redraws both pictures. */
function showLists({ clipboard, tablet }: Lab, done: number, current = -1, marked = -1) {
  clipboard.show(done, current)
  tablet.show(done, current, marked)
}

/** Things a stage doesn't need stay hidden, then grow in when it starts. */
function setSize(group: Group, size: number) {
  group.visible = size > 0.01
  group.scale.setScalar(Math.max(0.01, size))
}

// Each stage is drawn from `t`, which goes from 0 to 1.

function moveRack(t: number, lab: Lab) {
  const { rack, left, right } = lab
  setDone(lab, 0)
  showLists(lab, 0)
  const out = ease(t, 0.2, 0.46), across = ease(t, 0.46, 0.76), down = ease(t, 0.72, 0.86)
  const { position, rotation } = rack.group
  position.lerpVectors(IN_BAY, PULLED_OUT, out)
  if (across > 0) {
    position.lerpVectors(PULLED_OUT, STAGED, across)
    const lift = Math.sin((Math.min(1, across * 1.6) * Math.PI) / 2)
    position.y = lerp(lerp(PULLED_OUT.y, 19, lift), STAGED.y, down)
  }
  rotation.y = (across * Math.PI) / 2

  const reach = ease(t, 0.02, 0.17), join = ease(t, 0.36, 0.5), away = ease(t, 0.87, 0.98)
  right.hold(rack.group, grips.rackHandle, 1 - reach + away)
  left.hold(rack.group, grips.rackEnd, 1 - join + away)
  right.group.visible = true
  left.group.visible = join > 0.01
}

/** When each transfer starts and ends. The first ones are slower, so they are easy to follow. */
const turns = [[0.06, 0.35], [0.35, 0.6], [0.6, 0.8], [0.8, 0.97]]

const overTube = ({ tube }: Transfer) => {
  const [x, z] = tubeAt(...tube)
  return v(STAGED.x + z, TRAVEL, STAGED.z - x)
}
const overVial = ({ vial }: Transfer) => v(VIALS.x + vialAt(vial), TRAVEL, VIALS.z)

function transferSamples(t: number, lab: Lab) {
  const { rack, vials, pipette, left, right } = lab
  const done = turns.filter(([, end]) => t >= end).length
  const before = done ? overVial(transfers[done - 1]) : PIPETTE_AWAY
  const { position } = pipette.group
  setDone(lab, done)

  let press = 0
  if (done === ALL) {
    position.lerpVectors(before, PIPETTE_AWAY, ease(t, 0.97, 1))
    pipette.set(0, 0)
    showLists(lab, ALL)
  } else {
    const transfer = transfers[done], [start, end] = turns[done]
    const u = clamp((t - start) / (end - start), 0, 1)
    const go = ease(u, 0.05, 0.2), carry = ease(u, 0.56, 0.74)
    const inTube = ease(u, 0.2, 0.32) - ease(u, 0.46, 0.56), inVial = ease(u, 0.72, 0.8) - ease(u, 0.92, 1)
    const draw = ease(u, 0.32, 0.46), pour = ease(u, 0.8, 0.92)
    position.lerpVectors(before, overTube(transfer), go).lerp(overVial(transfer), carry)
    position.y -= inTube * 13.6 + inVial * 8.6
    press = Math.max(ease(u, 0.1, 0.3) - draw, pour - ease(u, 0.94, 1))
    pipette.set(draw - pour, press)
    rack.setLevel(done, 1 - 0.94 * draw)
    vials.setLevel(transfer.vial, pour * transfer.amount)
    vials.setRing(transfer.vial, go > 0.3)

    // The list leads. A tube is marked first, then the pipette goes to it.
    const current = t > 0.02 ? done : -1
    if (pour > 0.98) showLists(lab, done + 1, -1, done)
    else showLists(lab, done, current)
  }
  right.hold(pipette.group, grips.pipette)
  right.pose(grips.pipette.pose, pressing, press)
  right.group.visible = true
  left.group.visible = false
}

function handOff(t: number, lab: Lab) {
  const { vials, tablet, left, right } = lab
  setDone(lab, ALL)
  // The vials go in one hand and the record in the other. The list stays behind.
  const reach = ease(t, 0.01, 0.15), slide = ease(t, 0.16, 0.5), away = ease(t, 0.52, 0.65)
  const lift = Math.sin(slide * Math.PI) * 5
  vials.group.position.lerpVectors(VIALS, VIALS_HANDED, slide).y += lift
  tablet.group.position.lerpVectors(TABLET, TABLET_HANDED, slide).y += lift
  left.hold(vials.group, grips.vials, 1 - reach + away)
  right.hold(tablet.group, grips.tablet, 1 - reach + away)
  const seen = reach * (1 - away)
  handFade.value = Math.min(1, seen * 1.2)
  left.group.visible = right.group.visible = seen > 0.01

  // Then each line of the record lights up with its vial.
  const line = Math.floor(((t - 0.66) / 0.3) * ALL)
  const lit = line >= 0 && line < ALL
  showLists(lab, ALL, -1, lit ? line : -1)
  if (!lit) return
  vials.setRing(transfers[line].vial, true)
}

type SceneStage = {
  seconds: number
  /** The moment to show when motion is turned off. */
  poster: number
  play: (t: number, lab: Lab) => void
  camera: { target: Vector3; from: Vector3; fov: number }
  /** Places the page can point at. */
  spots: Record<string, (lab: Lab) => Vector3>
}

const tabletCorner = ({ tablet }: Lab) => tablet.group.localToWorld(v(8.2, 10.2, 1))

const stages: SceneStage[] = [
  {
    seconds: 4,
    poster: 0.44,
    play: moveRack,
    camera: { target: v(-1, 27, 6), from: v(62, 74, 142), fov: 31 },
    spots: {
      machine: () => v(-16, 58, 16),
      rack: ({ rack }) => rack.group.localToWorld(v(3, 14, 2)),
      staging: () => v(22, 0.4, 13),
    },
  },
  {
    seconds: 7,
    poster: 0.435,
    play: transferSamples,
    camera: { target: v(21, 15, 24), from: v(36, 72, 140), fov: 30.5 },
    spots: {
      list: ({ clipboard }) => clipboard.group.localToWorld(v(-7, 10.4, 1)),
      pipette: ({ pipette }) => pipette.group.localToWorld(v(-1.4, 27, 0.6)),
      vials: ({ vials }) => vials.group.localToWorld(v(5.9, 9.8, 0)),
      record: tabletCorner,
    },
  },
  {
    seconds: 5,
    poster: 0.78,
    play: handOff,
    camera: { target: v(22, 2, 50), from: v(30, 78, 154), fov: 32 },
    spots: {
      vials: ({ vials }) => vials.group.localToWorld(v(-5.9, 10, 0)),
      handoff: () => v(4.6, 0.4, 82),
      record: tabletCorner,
    },
  },
]

type Props = {
  stage: number
  /** Off screen, the scene stops drawing. */
  running: boolean
  /** Shows one still moment per stage instead of moving. */
  still: boolean
  /** Replays the stage instead of asking for the next one. */
  loop: boolean
  onProgress: (t: number) => void
  onDone: () => void
  /** Says where a spot is in the picture, in fractions of its width and height. */
  onPlace: (spot: string, x: number, y: number) => void
}

/** The scene waits until its slow first drawing is done. */
type Ready = { ready: boolean; onReady: () => void }

/** The task done by hand on one bench. The camera glides from stage to stage. */
export default function TaskScene(props: Props) {
  const [ready, setReady] = useState(false)
  const { dpr, frameloop } = usePace({ ...props, ready })
  useEffect(() => setLoaded("task", 0.3), [])
  return (
    <Canvas
      flat
      shadows="percentage"
      dpr={dpr}
      frameloop={frameloop}
      camera={{ near: 1, far: 900 }}
      style={{ pointerEvents: "none" }}
    >
      <Suspense fallback={null}>
        <Bench {...props} ready={ready} onReady={() => setReady(true)} />
      </Suspense>
    </Canvas>
  )
}

const stagingMat = plate(38, 16, 0.25)
const handoffMat = plate(50, 24, 0.25)
const floor = new PlaneGeometry(900, 900).rotateX(-Math.PI / 2)
const marking = new PlaneGeometry(50, 24).rotateX(-Math.PI / 2)

function Bench({ stage, running, still, loop, onProgress, onDone, onPlace, ready, onReady }: Props & Ready) {
  use(fontReady)
  const refs = {
    rack: useRef<TubeRackHandle>(null!),
    vials: useRef<VialRackHandle>(null!),
    pipette: useRef<PipetteHandle>(null!),
    clipboard: useRef<ClipboardHandle>(null!),
    tablet: useRef<TabletHandle>(null!),
    handoff: useRef<Group>(null!),
    left: useRef<HandHandle>(null!),
    right: useRef<HandHandle>(null!),
  }
  const clock = useRef({ stage, t: 0, view: stage })
  const { gl, scene, camera, advance, invalidate } = useThree()
  useSteadyFrames(running && ready && !still)
  useEffect(() => {
    setLoaded("task", 0.5)
    prepare(gl, scene, camera).then(() => advance(0)).finally(() => {
      setLoaded("task", 1)
      onReady()
    })
  }, [gl, scene, camera, advance])
  // When still, draw once more after any change, so an opened note is placed too.
  useEffect(() => invalidate())

  useFrame(({ camera, scene }, delta) => {
    const now = clock.current, step = Math.min(0.1, delta)
    const { seconds, poster, play, spots } = stages[stage]
    if (now.stage !== stage) Object.assign(now, { stage, t: 0 })
    else if (!still) now.t += step / seconds
    if (now.t >= 1.05 && loop) now.t = 0
    now.view = still ? stage : damp(now.view, stage, 7, step)

    const lab: Lab = {
      rack: refs.rack.current, vials: refs.vials.current, pipette: refs.pipette.current, clipboard: refs.clipboard.current,
      tablet: refs.tablet.current, handoff: refs.handoff.current, left: refs.left.current, right: refs.right.current,
    }
    const t = still ? poster : Math.min(1, now.t)

    // Start from the usual setup, then let the stage change what it needs.
    const arrive = stage === 0 ? 0 : stage === 1 ? ease(t, 0, 0.03) : 1
    for (const { group } of [lab.vials, lab.clipboard, lab.tablet]) setSize(group, arrive)
    setSize(lab.handoff, stage === 2 ? ease(t, 0, 0.06) : 0)
    lab.rack.group.position.copy(STAGED)
    lab.rack.group.rotation.y = Math.PI / 2
    lab.vials.group.position.copy(VIALS)
    lab.tablet.group.position.copy(TABLET)
    lab.pipette.group.visible = stage === 1
    handFade.value = 1
    play(t, lab)

    const a = stages[Math.floor(now.view)].camera, b = stages[Math.ceil(now.view)].camera, mix = now.view % 1
    if (camera instanceof PerspectiveCamera) camera.fov = lerp(a.fov, b.fov, mix)
    camera.position.lerpVectors(a.from, b.from, mix)
    camera.lookAt(v(0, 0, 0).lerpVectors(a.target, b.target, mix))
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()

    scene.updateMatrixWorld()
    for (const [name, find] of Object.entries(spots)) {
      const { x, y } = find(lab).project(camera)
      onPlace(name, (x + 1) / 2, (1 - y) / 2)
    }
    onProgress(still ? 1 : t)
    if (now.t >= 1.05) onDone()
  })

  return (
    <>
      <Lights />
      <mesh geometry={floor} receiveShadow>
        <shadowMaterial opacity={0.13} />
      </mesh>
      <Part material={materials.mat} geometry={stagingMat} position={[STAGED.x, 0, STAGED.z]} />
      <HandoffSpot ref={refs.handoff} />
      <Machine position={[-26, 0, -6]} />
      <TubeRack position={[-29.2, 9, -2.6]} />
      <TubeRack ref={refs.rack} transfers={transfers} />
      <VialRack ref={refs.vials} />
      <Pipette ref={refs.pipette} />
      <Clipboard ref={refs.clipboard} transfers={transfers} position={[-3, 5.3, 41]} rotation-x={TILT} />
      <Tablet ref={refs.tablet} transfers={transfers} rotation-x={TILT} />
      <Hand ref={refs.left} side="left" />
      <Hand ref={refs.right} side="right" />
    </>
  )
}

/** A marked place for finished work, away from the rest. */
function HandoffSpot({ ref }: { ref: Ref<Group> }) {
  const sign = useDrawing(1500, 720, (pen) => {
    pen.strokeStyle = ORANGE
    pen.lineWidth = 11
    pen.strokeRect(34, 34, 1432, 652)
    write(pen, "Handoff", 420, 622, 76, { align: "center" })
  })
  useEffect(() => sign.show(), [sign])
  return (
    <group ref={ref} position={[28, 0, 71.4]}>
      <Part material={materials.mat} geometry={handoffMat} />
      <mesh geometry={marking} position-y={0.29}>
        <meshBasicMaterial map={sign.texture} transparent polygonOffset polygonOffsetFactor={-2} />
      </mesh>
    </group>
  )
}

function Lights() {
  const [target] = useState(() => new Object3D())
  return (
    <>
      <hemisphereLight args={["#ffffff", "#cfc8be", 2.1]} />
      <primitive object={target} position={[4, 0, 16]} />
      <directionalLight
        color="#fff6ec"
        intensity={2.1}
        position={[-34, 120, 52]}
        target={target}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-radius={5}
        shadow-bias={-0.0006}
        shadow-normalBias={0.06}
      >
        <orthographicCamera attach="shadow-camera" args={[-72, 72, 72, -72, 10, 220]} />
      </directionalLight>
    </>
  )
}
