import { useThree } from "@react-three/fiber"
import { useEffect } from "react"
import type { Camera, Object3D, Scene, WebGLRenderer } from "three"

const STEP = 1000 / 30

/** Draws the scene 30 times a second while it is running. */
export function useThirtyFrames(running: boolean) {
  const invalidate = useThree((state) => state.invalidate)
  useEffect(() => {
    if (!running) return
    let last = 0
    const tick = (now: number) => {
      frame = requestAnimationFrame(tick)
      if (now - last < STEP - 1) return
      // Counting from the last step keeps the pace even on every screen.
      last = Math.max(last + STEP, now - STEP)
      invalidate()
    }
    let frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [running, invalidate])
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
