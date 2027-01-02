import { useReducedMotion } from "motion/react"
import { lazy, Suspense, useRef, type ReactNode, type Ref } from "react"
import type { ModelSceneHandle, ModelSceneProps } from "../scenes/ModelScene"
import { SceneBoundary } from "./SceneBoundary"

const ModelScene = lazy(() => import("../scenes/ModelScene"))

const icons = { plus: "M12 5v14M5 12h14", minus: "M5 12h14", pause: "M8 5v14M16 5v14", play: "M7 5l12 7-12 7Z" }
const ViewerIcon = ({ name }: { name: keyof typeof icons }) => <svg viewBox="0 0 24 24" aria-hidden="true"><path d={icons[name]} /></svg>

type Props = Omit<ModelSceneProps, "ref" | "still"> & {
  ref?: Ref<ModelSceneHandle>
  /** What the model is, for people who can't see it. */
  name: string
  onSizes: (on: boolean) => void
  /** Adds a play button. */
  onPlay?: (on: boolean) => void
  /** Called before the view goes back to where it started. */
  onReset?: () => void
  /** Covers the model until it is ready. */
  children?: ReactNode
}

/** A 3D model to turn and zoom, with its buttons. */
export function Viewer({ name, onSizes, onPlay, onReset, children, ...scene }: Props) {
  const view = useRef<ModelSceneHandle>(null), still = useReducedMotion() ?? false
  const { sizes, playing } = scene
  const reset = () => {
    onReset?.()
    view.current?.reset()
  }
  const keys: Record<string, () => void> = {
    ArrowLeft: () => view.current?.turn(-0.15, 0),
    ArrowRight: () => view.current?.turn(0.15, 0),
    ArrowUp: () => view.current?.turn(0, -0.12),
    ArrowDown: () => view.current?.turn(0, 0.12),
    "+": () => view.current?.zoom(0.85),
    "=": () => view.current?.zoom(0.85),
    "-": () => view.current?.zoom(1.18),
    "0": reset,
  }
  return (
    <div className="viewer">
      <div
        className="viewer-picture"
        role="group"
        tabIndex={0}
        aria-label={`3D model of ${name}. Arrow keys turn it, plus and minus zoom, zero resets.`}
        onKeyDown={(event) => {
          if (!keys[event.key]) return
          event.preventDefault()
          keys[event.key]()
        }}
      >
        <SceneBoundary scene="hardware">
          <Suspense><ModelScene ref={view} {...scene} still={still} /></Suspense>
        </SceneBoundary>
        {children}
      </div>
      <div className="viewer-bar">
        {onPlay && !still && (
          <button type="button" aria-label={playing ? "Pause" : "Play"} onClick={() => onPlay(!playing)}><ViewerIcon name={playing ? "pause" : "play"} /></button>
        )}
        <button type="button" className="viewer-sizes" aria-pressed={sizes} onClick={() => onSizes(!sizes)}>Sizes</button>
        <button type="button" aria-label="Zoom in" onClick={() => view.current?.zoom(0.8)}><ViewerIcon name="plus" /></button>
        <button type="button" aria-label="Zoom out" onClick={() => view.current?.zoom(1.25)}><ViewerIcon name="minus" /></button>
        <button type="button" onClick={reset}>Reset</button>
      </div>
    </div>
  )
}
