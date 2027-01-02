import type { ThreeElements } from "@react-three/fiber"
import { useState } from "react"
import { CanvasTexture, ExtrudeGeometry, LatheGeometry, Path, Shape, SRGBColorSpace, Vector2 } from "three"
import { INK, materials } from "./materials"

export type Point = [x: number, y: number]

/** One piece of an object. Give it a `box` size or a `geometry`. */
export function Part({ box, ...mesh }: ThreeElements["mesh"] & { box?: [number, number, number] }) {
  const glass = mesh.material === materials.glass
  return (
    <mesh castShadow={!glass} receiveShadow={!glass} renderOrder={glass ? 4 : 0} {...mesh}>
      {box && <boxGeometry args={box} />}
    </mesh>
  )
}

const points = (list: Point[]) => list.map(([x, y]) => new Vector2(x, y))

/** A flat outline, with an optional window cut out, pulled out to a thickness. */
export function extrude(outline: Point[] | Shape, depth: number, window?: Point[], curveSegments = 9) {
  const shape = outline instanceof Shape ? outline : new Shape(points(outline))
  if (window) shape.holes.push(new Path(points(window)))
  return new ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments })
}

export function roundRect(w: number, h: number, r: number) {
  const x = w / 2, y = h / 2
  return new Shape()
    .moveTo(-x + r, -y).lineTo(x - r, -y).quadraticCurveTo(x, -y, x, -y + r)
    .lineTo(x, y - r).quadraticCurveTo(x, y, x - r, y)
    .lineTo(-x + r, y).quadraticCurveTo(-x, y, -x, y - r)
    .lineTo(-x, -y + r).quadraticCurveTo(-x, -y, -x + r, -y) as Shape
}

/** A flat plate lying on the bench, with round holes. */
export function plate(w: number, d: number, thickness: number, holes: Point[] = [], radius = 0, curveSegments = 9) {
  const shape = roundRect(w, d, 0.5)
  for (const [x, z] of holes) shape.holes.push(new Path().absarc(x, -z, radius, 0, Math.PI * 2, true) as Path)
  return extrude(shape, thickness, undefined, curveSegments).rotateX(-Math.PI / 2)
}

/** A round shape, spun from its side profile. */
export const lathe = (profile: Point[], segments = 22) => new LatheGeometry(points(profile), segments)

type Pen = CanvasRenderingContext2D

/** A picture drawn in code, for signs and screens. `show` redraws it only when something changed. */
export function useDrawing<State extends number[]>(width: number, height: number, draw: (pen: Pen, ...state: State) => void) {
  const [drawing] = useState(() => {
    const canvas = Object.assign(document.createElement("canvas"), { width, height })
    const texture = new CanvasTexture(canvas)
    texture.colorSpace = SRGBColorSpace
    texture.anisotropy = 4
    const pen = canvas.getContext("2d")!
    let drawn: State | undefined
    const redraw = () => {
      if (!drawn) return
      draw(pen, ...drawn)
      texture.needsUpdate = true
    }
    // The graphics card can reset, for example after sleep. That empties the drawing.
    canvas.addEventListener("contextrestored", redraw)
    return {
      texture,
      show(...state: State) {
        if (state.join() === drawn?.join()) return
        drawn = state
        redraw()
      },
    }
  })
  return drawing
}

type TextOptions = { color?: string; align?: CanvasTextAlign; weight?: number }

export function write(pen: Pen, text: string, x: number, y: number, size: number, { color = INK, align = "left", weight = 500 }: TextOptions = {}) {
  pen.font = `${weight} ${size}px "Instrument Sans", Arial, sans-serif`
  pen.fillStyle = color
  pen.textAlign = align
  pen.textBaseline = "middle"
  pen.fillText(text, x, y)
}

/** Drawings need the font before they start. If it fails to load, they use the backup font. */
export const fontReady = document.fonts.load('500 40px "Instrument Sans"').catch(() => [])
