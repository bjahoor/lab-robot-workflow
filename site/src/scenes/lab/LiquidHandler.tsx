import { useImperativeHandle, useRef, type Ref } from "react"
import type { Group, Mesh, Vector3 } from "three"
import { materials as m } from "./materials"
import { lathe, Part } from "./Part"

const WIDTH = 87, DEPTH = 69, HEIGHT = 84, DECK = 9.65, POST = 4.4
const tip = lathe([[0.05, 0], [0.1, 0.6], [0.3, 6], [0.38, 9.4]], 14), drop = lathe([[0, 0], [0.08, 0.5], [0.28, 6], [0, 6]], 12)
const xs = [-1, 1].map((side) => (side * (WIDTH - POST)) / 2), zs = [-1, 1].map((side) => (side * (DEPTH - POST)) / 2)

export type LiquidHandlerHandle = {
  /** Puts the point of the tip somewhere, and fills it from 0 to 1. */
  move: (point: Vector3, full: number) => void
}

/** A ready-made liquid handler with an open front, 87 x 69 x 84 cm. `x` and `z` are the middle of its deck. */
export function LiquidHandler({ ref, x, z }: { ref: Ref<LiquidHandlerHandle>; x: number; z: number }) {
  const beam = useRef<Group>(null!), head = useRef<Group>(null!), pen = useRef<Group>(null!), held = useRef<Mesh>(null!)
  useImperativeHandle(ref, () => ({
    move(point, full) {
      beam.current.position.z = point.z
      head.current.position.x = point.x
      pen.current.position.y = point.y
      held.current.visible = full > 0.02
      held.current.scale.y = Math.max(0.01, full)
    },
  }), [])
  return (
    <>
      <group position={[x, 0, z]}>
        <Part material={m.white} box={[WIDTH, DECK - 1, DEPTH]} position-y={(DECK - 1) / 2} />
        <Part material={m.dark} box={[WIDTH - 6, 1, DEPTH - 4]} position-y={DECK - 0.5} />
        {xs.flatMap((px) => zs.map((pz) => <Part key={`${px} ${pz}`} material={m.white} box={[POST, HEIGHT, POST]} position={[px, HEIGHT / 2, pz]} />))}
        {zs.map((pz) => <Part key={pz} material={m.white} box={[WIDTH, 9, POST]} position={[0, HEIGHT - 4.5, pz]} />)}
        {xs.map((px) => <Part key={px} material={m.white} box={[POST, 9, DEPTH]} position={[px, HEIGHT - 4.5, 0]} />)}
        {[1 - WIDTH / 2, WIDTH / 2 - 1].map((px) => <Part key={px} material={m.glass} box={[0.4, HEIGHT - 18, DEPTH - POST * 2]} position={[px, HEIGHT / 2, 0]} />)}
        <Part material={m.pale} box={[WIDTH - 8, HEIGHT - 18, 0.6]} position={[0, HEIGHT / 2, 1 - DEPTH / 2]} />
        <Part material={m.screen} box={[15, 7, 0.3]} position={[13 - WIDTH / 2, HEIGHT - 4.6, DEPTH / 2 + 0.1]} />
      </group>
      <group ref={beam}>
        <Part material={m.holder} box={[WIDTH - 9, 6, 4.5]} position={[x, 68, -6]} />
        <group ref={head}>
          <Part material={m.casing} box={[9, 17, 5]} position={[0, 67, -2.4]} />
          <group ref={pen}>
            <Part material={m.white} box={[5, 24, 5]} position-y={27.4} />
            <Part material={m.pale} box={[1.4, 7, 1.4]} position-y={12.4} />
            <Part material={m.glass} geometry={tip} />
            <mesh ref={held} material={m.listed} geometry={drop} />
          </group>
        </group>
      </group>
    </>
  )
}
