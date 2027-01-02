import { Canvas, createPortal, useFrame, useThree } from "@react-three/fiber"
import { Fragment, Suspense, use, useEffect, useRef, useState, type RefObject } from "react"
import { MathUtils, Object3D, PerspectiveCamera, PlaneGeometry, Scene } from "three"
import { setLoaded } from "../loading"
import { prepare, usePace, useSteadyFrames } from "./frames"
import { fontReady } from "./lab/Part"
import { skills, type SkillHandle } from "./skills"

const { degToRad } = MathUtils

/** The skill playing in the pop-up. `turn` goes up each time it jumps to `start`, a moment from 0 to 1. Without one it starts at the beginning. */
export type PopUp = { skill: number; turn: number; start?: number }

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
  /** While a pop-up is open, only its bigger picture plays. */
  popUp: PopUp | null
  popUpPicture: RefObject<HTMLCanvasElement | null>
  onPopUpProgress: (t: number) => void
}

/** The scene waits until its slow first drawing is done. */
type Ready = { ready: boolean; onReady: () => void }

/** All six skills. They are drawn one at a time on a hidden canvas, then copied to their own picture. */
export default function SkillsScene(props: Props) {
  const [ready, setReady] = useState(false)
  const { dpr, frameloop } = usePace({ ...props, running: props.running || !!props.popUp, ready })
  useEffect(() => setLoaded("skills", 0.2), [])
  return (
    <Canvas
      flat
      shadows="percentage"
      dpr={dpr}
      frameloop={frameloop}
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
const END = 1.06, POPUP_END = 1.14
/** Going backwards is faster, because it has been seen before. */
const BACKWARDS_SPEED = 1.5
/** Seconds to fade between a waiting picture and a moving one. */
const FADE = 0.3

const newPicture = () => document.createElement("canvas")

/** Empties a picture and gives back its pen. */
function clear(picture: HTMLCanvasElement, width: number, height: number) {
  const pen = picture.getContext("2d")!
  // Setting the size makes a whole new picture, which is too much work on every frame.
  if (picture.width !== width || picture.height !== height) Object.assign(picture, { width, height })
  else pen.clearRect(0, 0, width, height)
  return pen
}

function Skills({ pictures, active, backwards, turn, running, still, loop, onProgress, onDone, popUp, popUpPicture, onPopUpProgress, ready, onReady }: Props & Ready) {
  use(fontReady)
  const [scenes] = useState(() => skills.map(() => new Scene()))
  const [camera] = useState(() => new PerspectiveCamera(FIELD_OF_VIEW, 1, 1, 1500))
  const handles = useRef<SkillHandle[]>([])
  const clock = useRef({ t: 0, turn }), popUpClock = useRef({ t: 0, turn: 0 })
  const [films] = useState(() => skills.map(() => ({ poster: newPicture(), live: newPicture(), shown: 0, ready: false })))
  const { gl, size, viewport, advance, invalidate } = useThree()
  useSteadyFrames((running || !!popUp) && ready && !still)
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

  // The graphics card can reset, for example after sleep. That empties every picture, so they start over.
  useEffect(() => {
    const canvas = gl.domElement
    const startOver = () => {
      // Chrome can only copy from this canvas again once its size changes. The next drawing sets the right size.
      canvas.width = canvas.height = 1
      for (const film of films) film.ready = false
      invalidate()
    }
    canvas.addEventListener("webglcontextrestored", startOver)
    return () => canvas.removeEventListener("webglcontextrestored", startOver)
  }, [gl, films, invalidate])

  // With reduced motion nothing is drawn until something changes.
  useEffect(() => { invalidate() }, [popUp, invalidate])

  // The 1 means this draws the picture itself.
  useFrame(({ gl }, delta) => {
    /** Draws one moment of a skill and keeps a copy, as big as `width` by `height`. */
    const draw = (i: number, moment: number, view: "box" | "popup", copy: HTMLCanvasElement, width: number, height: number) => {
      const canvas = gl.domElement, { target, size, from } = skills[i][view], aspect = width / height
      if (canvas.width !== Math.floor(width * viewport.dpr) || canvas.height !== Math.floor(height * viewport.dpr)) gl.setDrawingBufferSize(width, height, viewport.dpr)
      handles.current[i].play(moment)
      camera.aspect = aspect
      camera.position.copy(from).setLength(Math.max(size[1], size[0] / aspect) / 2 / Math.tan(degToRad(FIELD_OF_VIEW / 2))).add(target)
      camera.lookAt(target)
      camera.updateProjectionMatrix()
      gl.render(scenes[i], camera)
      clear(copy, canvas.width, canvas.height).drawImage(canvas, 0, 0)
    }

    const big = popUpPicture.current
    if (popUp && big?.clientWidth && big.clientHeight) {
      const now = popUpClock.current, { slowSeconds, poster } = skills[popUp.skill]
      if (now.turn !== popUp.turn) Object.assign(now, { turn: popUp.turn, t: popUp.start ?? (still ? poster : 0) })
      else if (!still) now.t += Math.min(0.1, delta) / slowSeconds
      if (now.t >= POPUP_END) now.t = 0
      const t = Math.min(1, now.t)
      draw(popUp.skill, t, "popup", big, big.clientWidth, big.clientHeight)
      onPopUpProgress(t)
      return
    }

    const { width, height } = size
    if (!width || !height) return
    const now = clock.current, { seconds, chained } = skills[active], end = chained && !loop ? 1 : skills[active].end ?? END
    if (now.turn !== turn) Object.assign(now, { turn, t: 0 })
    else if (!still) now.t += (Math.min(0.1, delta) / seconds) * (backwards ? BACKWARDS_SPEED : 1)
    if (now.t >= end && loop) now.t = 0
    const t = Math.min(1, now.t)
    films.forEach((film, i) => {
      const playing = i === active && !still, shown = film.shown
      const isNew = !film.ready
      if (isNew) draw(i, skills[i].poster, "box", film.poster, width, height)
      film.ready = true
      if (playing) draw(i, backwards ? 1 - t : t, "box", film.live, width, height)
      film.shown = still ? 0 : MathUtils.clamp(shown + (playing ? delta : -delta) / FADE, 0, 1)
      if (!playing && !isNew && film.shown === shown) return

      // Fades between the waiting picture and the moving one, so nothing jumps.
      const pen = clear(pictures.current[i], film.poster.width, film.poster.height)
      pen.save()
      pen.globalCompositeOperation = "lighter"
      pen.globalAlpha = 1 - film.shown
      pen.drawImage(film.poster, 0, 0)
      pen.globalAlpha = film.shown
      if (film.shown) pen.drawImage(film.live, 0, 0)
      pen.restore()
    })
    onProgress(still ? 0 : t)
    if (now.t >= end) onDone()
  }, 1)

  return skills.map(({ Skill, reach }, i) => (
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
      <primitive object={target} position={[0, 0, 14]} />
      <directionalLight
        color="#fff6ec"
        intensity={2.1}
        position={[-34, 120, 60]}
        target={target}
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-radius={5}
        shadow-bias={-0.0006}
        shadow-normalBias={0.06}
      >
        <orthographicCamera attach="shadow-camera" args={[-reach, reach, reach, -reach, 10, 260]} />
      </directionalLight>
      <mesh geometry={floor} receiveShadow>
        <shadowMaterial opacity={0.13} />
      </mesh>
    </>
  )
}
