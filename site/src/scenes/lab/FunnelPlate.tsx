import { useLayoutEffect, useRef } from "react"
import { Matrix4, type InstancedMesh } from "three"
import { materials as m } from "./materials"
import { lathe, Part, plate, type Point } from "./Part"
import { tubeAt } from "./TubeRack"

const spots = Array.from({ length: 75 }, (_, i): Point => tubeAt(Math.floor(i / 15) + 1, (i % 15) + 1))
const sheet = plate(11.4, 33, 0.4, spots, 0.98, 16)
const mouth = lathe([[0.975, 1.5], [0.62, 0.1], [0.72, 0.1], [0.976, 1.47], [0.975, 1.5]], 28)
const neck = lathe([[0.62, 0.1], [0.62, -0.5], [0.7, -0.5], [0.72, 0.1]], 28)

/** The plate's own plastic, so the picture can cut it open. */
export const plastic = m.white.clone()

/** How wide a funnel is inside at a height, measured from the middle. Past its ends there is nothing to touch. */
export const funnelWidth = (y: number) => (y > 1.5 || y <= -0.5 ? Infinity : y > 0.1 ? 0.62 + ((y - 0.1) / 1.4) * 0.38 : 0.62)

/** A plate with one funnel for each tube in the rack. */
export function FunnelPlate() {
  const mouths = useRef<InstancedMesh>(null!), necks = useRef<InstancedMesh>(null!)
  useLayoutEffect(() => {
    for (const { current } of [mouths, necks]) {
      spots.forEach(([x, z], i) => current.setMatrixAt(i, new Matrix4().makeTranslation(x, 0, z)))
      current.instanceMatrix.needsUpdate = true
    }
  }, [])
  return (
    <>
      <Part userData={{ feature: "sheet" }} material={plastic} geometry={sheet} position-y={1.1} />
      <instancedMesh ref={mouths} userData={{ feature: "funnelMouth" }} args={[mouth, plastic, spots.length]} castShadow receiveShadow />
      <instancedMesh ref={necks} userData={{ feature: "funnelNeck" }} args={[neck, plastic, spots.length]} castShadow receiveShadow />
      {[-5.5, 5.5].map((x) => <Part key={x} material={plastic} box={[0.4, 1.8, 33]} position={[x, 0.3, 0]} />)}
      {[-16.3, 16.3].map((z) => <Part key={z} material={plastic} box={[11.4, 1.8, 0.4]} position={[0, 0.3, z]} />)}
    </>
  )
}
