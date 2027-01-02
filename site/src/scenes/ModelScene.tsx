import { Canvas, useFrame, useThree } from "@react-three/fiber"
import { Suspense, use, useEffect, useImperativeHandle, useLayoutEffect, useMemo, useRef, useState, type Ref, type RefObject } from "react"
import { DoubleSide, MathUtils, Mesh, Object3D, Plane, PlaneGeometry, Vector3, type Group, type Material, type PerspectiveCamera } from "three"
import { LineMaterial } from "three/addons/lines/LineMaterial.js"
import { LineSegments2 } from "three/addons/lines/LineSegments2.js"
import { LineSegmentsGeometry } from "three/addons/lines/LineSegmentsGeometry.js"
import { usePace, useSteadyFrames } from "./frames"
import { plastic } from "./lab/FunnelPlate"
import { materials as m, ORANGE } from "./lab/materials"
import { fontReady } from "./lab/Part"
import type { Act, Model, ModelId, Size } from "./model"
import { partModels } from "./parts"
import { setupModels } from "./setups"
import { createView, type Fit, type View } from "./view"

export { armReady } from "./lab/Arm"

const models: Record<ModelId, Model> = { ...setupModels, ...partModels }

export type ModelSceneHandle = Pick<View, "zoom" | "turn"> & { reset: () => void }
export type Spot = { x: number; y: number }

export type ModelSceneProps = {
  ref?: Ref<ModelSceneHandle>
  id: ModelId
  /** Shows the sizes that matter. */
  sizes: boolean
  /** The pin to fly to, and how much to show around it. 1 is a close-up. */
  pin?: number | null
  room?: number
  /** Shows all of a long model, not just the end that does the work. */
  whole?: boolean
  /** The pin whose part turns orange. */
  lit?: number | null
  act?: Act
  playing?: boolean
  still: boolean
  /** How much of the picture to fill, for a picture of this width. */
  fit: (width: number, sizes: boolean) => Fit
  onProgress?: (t: number) => void
  /** Called with where every pin is, each time the picture changes. */
  onPins?: (spots: Spot[]) => void
  /** Called when the first picture is on screen. */
  onReady?: () => void
}

/** One model that can be turned and zoomed. */
export default function ModelScene(props: ModelSceneProps) {
  const { id, playing = false, still, sizes } = props
  const [ready, setReady] = useState<ModelId | null>(null)
  const labels = useRef<HTMLElement[]>([])
  const pace = usePace({ ready: ready === id, running: playing, still })
  // A model that isn't playing is only drawn when something changes.
  const moving = playing && !still && ready === id
  return (
    <>
      <Canvas
        flat
        shadows="percentage"
        dpr={pace.dpr}
        frameloop={moving ? pace.frameloop : "demand"}
        camera={{ fov: 24 }}
        gl={{ localClippingEnabled: true }}
        style={{ position: "absolute", inset: 0 }}
      >
        <Suspense>
          <Scene key={id} {...props} labels={labels} moving={moving} onReady={() => {
            setReady(id)
            props.onReady?.()
          }} />
        </Suspense>
      </Canvas>
      {sizes && (
        <div className="viewer-labels">
          {models[id].sizes.map(({ name, text }, i) => (
            <span key={`${id} ${i}`} ref={(label) => { if (label) labels.current[i] = label }}>{name} <b>{text}</b></span>
          ))}
        </div>
      )}
    </>
  )
}

const ground = new PlaneGeometry(1600, 1600).rotateX(-Math.PI / 2)
/** What a lit part is made of. */
const hot = m.listed.clone()
hot.side = DoubleSide
/** Cuts the funnel plate open along a row of funnels. */
const cut = [new Plane(new Vector3(-1, 0, 0), 4.2)]

type SceneProps = ModelSceneProps & { labels: RefObject<HTMLElement[]>; moving: boolean }

function Scene({ ref, id, sizes, pin = null, room = 1, whole = false, lit = null, act = "rest", playing = false, still, fit, onProgress, onPins, onReady, labels, moving }: SceneProps) {
  use(fontReady)
  const model = models[id], { Item, pins = [], reach, floor = 0 } = model
  const { gl, size, invalidate } = useThree(), camera = useThree((state) => state.camera) as PerspectiveCamera
  const object = useRef<Group>(null!), view = useRef<View>(null!), [target] = useState(() => new Object3D()), [shift] = useState(() => new Vector3())
  useSteadyFrames(moving)

  const look = { pin, room, whole, sizes, fit: fit(size.width, sizes) }
  const latest = useRef(look)
  useLayoutEffect(() => { latest.current = look })

  useLayoutEffect(() => {
    view.current = createView(camera, gl.domElement, object.current, model, still, invalidate)
    view.current.go(latest.current, true)
    return () => view.current.dispose()
  }, [camera, gl, model, still, invalidate])
  const first = useRef(true)
  useEffect(() => {
    if (!first.current) view.current.go(latest.current, false)
    first.current = false
  }, [pin, whole, sizes])
  useEffect(() => { if (!view.current.moved) view.current.go(latest.current, true) }, [size])
  useEffect(() => { invalidate() }, [act, playing, invalidate])
  useImperativeHandle(ref, () => ({
    zoom: (by) => view.current.zoom(by),
    turn: (x, y) => view.current.turn(x, y),
    reset: () => view.current.go(latest.current, false),
  }), [])

  // Two frames later, the first picture is on screen.
  const ready = useRef(onReady)
  useEffect(() => {
    let frame = requestAnimationFrame(() => { frame = requestAnimationFrame(() => ready.current?.()) })
    return () => cancelAnimationFrame(frame)
  }, [])

  // Turns one part orange, and everything else that was orange gray, so only that part stands out.
  useLayoutEffect(() => {
    if (lit === null) return
    const { feature, cut: open } = pins[lit], before = new Map<Mesh, Material | Material[]>()
    object.current.traverse((mesh) => {
      if (!(mesh instanceof Mesh)) return
      const isLit = mesh.userData.feature === feature
      if (!isLit && mesh.material !== m.listed) return
      before.set(mesh, mesh.material)
      mesh.material = isLit ? hot : m.pale
    })
    if (open) hot.clippingPlanes = plastic.clippingPlanes = cut
    invalidate()
    return () => {
      for (const [mesh, material] of before) mesh.material = material
      hot.clippingPlanes = plastic.clippingPlanes = null
      invalidate()
    }
  }, [lit, pins, invalidate])

  useFrame((_, delta) => {
    view.current.update(delta)
    onPins?.(pins.map(({ at, moves }) => view.current.place(moves ? at.clone().add(shift) : at)))
    if (sizes) placeLabels(labels.current, model.sizes, view.current, size.width)
  })

  return (
    <>
      <hemisphereLight args={["#ffffff", "#cfc8be", 2.1]} />
      <primitive object={target} />
      <directionalLight
        color="#fff6ec"
        intensity={2.1}
        position={[reach * -0.5, reach * 1.6, reach * 0.75]}
        target={target}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-radius={4}
        shadow-bias={-0.0006}
        shadow-normalBias={reach / 1400}
      >
        <orthographicCamera attach="shadow-camera" args={[-reach, reach, reach, -reach, 0.1, reach * 4]} />
      </directionalLight>
      {floor !== null && <mesh geometry={ground} position-y={floor} receiveShadow><shadowMaterial opacity={0.13} /></mesh>}
      <group ref={object}><Item act={act} still={still} playing={playing} onProgress={onProgress} shift={shift} /></group>
      {sizes && <SizeLines sizes={model.sizes} />}
    </>
  )
}

/** Puts each label in the middle of its line. One that would cover another moves down below it. */
function placeLabels(labels: HTMLElement[], sizes: Size[], view: View, width: number) {
  const placed: { x: number; y: number; w: number; h: number }[] = []
  sizes.forEach(({ a, b, off }, i) => {
    const label = labels[i]
    if (!label) return
    const { offsetWidth: w, offsetHeight: h } = label, spot = view.place(a.clone().add(b).multiplyScalar(0.5).add(off))
    const x = MathUtils.clamp(spot.x, w / 2 + 4, width - w / 2 - 4)
    let y = spot.y
    for (let tries = 0; tries < 6; tries++) {
      const hit = placed.find((other) => Math.abs(other.x - x) < (other.w + w) / 2 + 3 && Math.abs(other.y - y) < (other.h + h) / 2 + 2)
      if (!hit) break
      y = hit.y + (hit.h + h) / 2 + 3
    }
    placed.push({ x, y, w, h })
    label.style.translate = `calc(${x}px - 50%) calc(${y}px - 50%)`
  })
}

/** A line for each size with a short tick at both ends, and thin lines back to the thing measured. */
function SizeLines({ sizes }: { sizes: Size[] }) {
  const lines = useMemo(() => {
    const main: number[] = [], thin: number[] = []
    for (const { a, b, off } of sizes) {
      const from = a.clone().add(off), to = b.clone().add(off)
      const tick = (off.length() ? off.clone() : new Vector3(0, 1, 0)).setLength(Math.min(a.distanceTo(b) * 0.06, 1.6))
      main.push(...from, ...to)
      for (const end of [from, to]) main.push(...end.clone().add(tick), ...end.clone().sub(tick))
      if (off.length()) thin.push(...a, ...from, ...b, ...to)
    }
    return ([[thin, 1, 0.45], [main, 2, 1]] as const).filter(([points]) => points.length).map(([points, linewidth, opacity]) => {
      const line = new LineSegments2(new LineSegmentsGeometry().setPositions(points), new LineMaterial({ color: ORANGE, linewidth, opacity, transparent: true, depthTest: false }))
      return Object.assign(line, { renderOrder: 20, frustumCulled: false })
    })
  }, [sizes])
  useEffect(() => () => {
    for (const line of lines) {
      line.geometry.dispose()
      line.material.dispose()
    }
  }, [lines])
  return lines.map((line, i) => <primitive key={i} object={line} />)
}
