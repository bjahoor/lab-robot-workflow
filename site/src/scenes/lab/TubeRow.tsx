import type { ThreeElements } from "@react-three/fiber"
import { useImperativeHandle, useRef, type Ref } from "react"
import { CylinderGeometry, RingGeometry, type Mesh } from "three"
import { materials as m } from "./materials"
import { lathe, Part, plate, type Point } from "./Part"

export type TubeRowHandle = {
  /** Sets the height of the liquid in the middle tube. */
  setLevel: (height: number) => void
}

const TUBES = [-2, -1, 0, 1, 2].map((i) => i * 2.6)
const LEVELS = [4.2, 6.1, 8, 3.4, 5.3]
const BOTTOM = 1.3

const holes = TUBES.map((x): Point => [x, 0])
const top = plate(15.4, 5, 0.5, holes, 0.87), middle = plate(15.4, 5, 0.35, holes, 0.87), base = plate(15.4, 5, 0.7)
const glass = lathe([[0, 0], [0.45, 0.12], [0.72, 0.45], [0.8, 0.9], [0.8, 12.35], [0.88, 12.5]], 20)
const liquid = new CylinderGeometry(0.7, 0.56, 1, 16).translate(0, 0.5, 0)
const ring = new RingGeometry(0.88, 1.12, 32).rotateX(-Math.PI / 2)

/** One short row of the collection rack, open at the front so you can see the tip go in. */
export function TubeRow({ ref, ...props }: Omit<ThreeElements["group"], "ref"> & { ref?: Ref<TubeRowHandle> }) {
  const listed = useRef<Mesh>(null)
  useImperativeHandle(ref, () => ({
    setLevel(height) { listed.current!.scale.y = Math.max(0.01, height) },
  }), [])
  return (
    <group {...props}>
      <Part material={m.rack} geometry={top} position-y={9.6} />
      <Part material={m.rack} geometry={middle} position-y={5} />
      <Part material={m.rack} geometry={base} />
      <Part material={m.rack} box={[0.7, 9.6, 5]} position={[-7.35, 4.8, 0]} />
      <Part material={m.rack} box={[0.7, 9.6, 5]} position={[7.35, 4.8, 0]} />
      {TUBES.map((x, i) => (
        <group key={x} position={[x, BOTTOM, 0]}>
          <Part material={m.glass} geometry={glass} />
          <mesh ref={x ? undefined : listed} material={x ? m.pale : m.listed} geometry={liquid} position-y={0.25} scale-y={LEVELS[i]} />
        </group>
      ))}
      <mesh material={m.ring} geometry={ring} position-y={10.13} />
    </group>
  )
}
