import { useThree } from "@react-three/fiber"
import { useEffect, useSyncExternalStore } from "react"
import type { Camera, Object3D, Scene, WebGLRenderer } from "three"

/** The most pixels drawn per point, from sharpest to softest. */
const SHARPNESS = [2, 1.5, 1]
/** After the softest, the 3D holds a steady 30 frames a second. */
const STEADY = SHARPNESS.length
const STEP = 1000 / 30

// Every scene shares these, because they describe the computer. The level only goes up, so the picture never flickers between two.
let level = 0
/** Frames a second the screen can show when no 3D is drawn. */
let screenRate = 0
const listeners = new Set<() => void>()

const subscribe = (listener: () => void) => {
  listeners.add(listener)
  return () => { listeners.delete(listener) }
}
const useLevel = () => useSyncExternalStore(subscribe, () => level)

function drawLess() {
  // Skips a sharpness that this screen doesn't reach anyway.
  do level++
  while (level < STEADY && SHARPNESS[level] >= window.devicePixelRatio)
  for (const listener of listeners) listener()
}

/** Calls back with the frames a second, over and over. A long gap, like a hidden tab, starts the count again. */
function countFrames(milliseconds: number, onRate: (rate: number) => void) {
  let last = -Infinity, start = 0, count = 0
  const tick = (now: number) => {
    frame = requestAnimationFrame(tick)
    const gap = now - last
    last = now
    if (gap > 1000) {
      start = now
      count = 0
      return
    }
    count++
    if (now - start < milliseconds) return
    onRate((count * 1000) / (now - start))
    start = now
    count = 0
  }
  let frame = requestAnimationFrame(tick)
  return () => cancelAnimationFrame(frame)
}

/**
 * Draws one frame each time the screen refreshes. A computer that can't keep up drops frames, and the movement stays on time.
 * If that goes on for a few seconds, the picture gets a little softer, and in the end holds a steady 30.
 */
export function usePace({ ready, running, still }: { ready: boolean; running: boolean; still: boolean }) {
  const level = useLevel()
  const moving = ready && running && !still
  useEffect(() => {
    if (!ready || still || level === STEADY) return
    if (!moving) return countFrames(500, (rate) => { screenRate = Math.max(screenRate, rate) })
    let slow = 0
    return countFrames(2000, (rate) => {
      // Some screens are slow by choice, for example to save battery. Drawing less wouldn't help those.
      slow = rate < Math.min(45, (screenRate || 60) * 0.75) ? slow + 1 : 0
      if (slow < 2) return
      slow = 0
      drawLess()
    })
  }, [ready, moving, still, level])
  return {
    dpr: [1, SHARPNESS[Math.min(level, STEADY - 1)]] as [number, number],
    frameloop: !ready || !running ? "never" as const : still ? "demand" as const : level === STEADY ? "never" as const : "always" as const,
  }
}

/** Keeps a steady 30 frames a second on computers that need it. */
export function useSteadyFrames(running: boolean) {
  const advance = useThree((state) => state.advance)
  const steady = useLevel() === STEADY && running
  useEffect(() => {
    if (!steady) return
    let last = 0
    const tick = (now: number) => {
      frame = requestAnimationFrame(tick)
      if (now - last < STEP - 1) return
      // Counting from the last step keeps the pace even on every screen.
      last = Math.max(last + STEP, now - STEP)
      // Draws right away, in seconds. Asking the library for a frame would wait for the next one.
      advance(now / 1000)
    }
    let frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [steady, advance])
}

/** Does the slow first drawing ahead of time. It draws everything once, even what is hidden or out of view. */
export async function prepare(gl: WebGLRenderer, scene: Scene, camera: Camera) {
  await gl.compileAsync(scene, camera)
  const hidden: Object3D[] = [], culled: Object3D[] = []
  scene.traverse((object) => {
    if (!object.visible) hidden.push(object)
    if (object.frustumCulled) culled.push(object)
  })
  for (const object of hidden) object.visible = true
  for (const object of culled) object.frustumCulled = false
  gl.render(scene, camera)
  for (const object of hidden) object.visible = false
  for (const object of culled) object.frustumCulled = true
  // Lets the loading screen move between scenes.
  await new Promise((next) => setTimeout(next, 30))
}
