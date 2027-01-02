import type { FC } from "react"
import { Vector3 } from "three"

/** Everything that can be opened in 3D. */
export type ModelId =
  | "oneArm" | "twoArms" | "armAndHandler"
  | "arm" | "changer" | "camera"
  | "fork" | "pump" | "shelf" | "vialRack" | "funnel" | "swap"

/** What a model can be told to do. */
export type Act = "rest" | "draw" | "pull" | "guide" | "swap"

export type ItemProps = {
  act: Act
  /** With reduced motion on, every movement jumps to its end. */
  still: boolean
  /** A setup does its job in a loop until it is paused. */
  playing: boolean
  onProgress?: (t: number) => void
  /** Write here how far a moving tool is from its resting place, so the notes follow it. */
  shift: Vector3
}

type Point = [x: number, y: number, z: number]
const at = (point: Point) => new Vector3(...point)

/** A size drawn on a model: from `a` to `b`, with the line moved out by `off`. All in centimeters. */
export type Size = { name: string; a: Vector3; b: Vector3; off: Vector3; text: string }

/** `mm` is for when the drawing is not to scale, and `round` is for a width across a circle. */
export function size(name: string, a: Point, b: Point, off: Point, { mm, round }: { mm?: number; round?: boolean } = {}): Size {
  const length = mm ?? Math.round(at(a).distanceTo(at(b)) * 10)
  return { name, a: at(a), b: at(b), off: at(off), text: `${round ? "⌀ " : ""}${length.toLocaleString("en-US")} mm` }
}

/** Something to point at: the meshes with this `feature`, the spot a note's line ends at, and where to look from to see `span` centimeters around it. */
export type Pin = { feature: string; at: Vector3; from: Vector3; span: number; moves: boolean; cut: boolean }

/** `moves` is for a pin on a tool that moves, and `cut` opens the model up to show what is inside. */
export const pin = (feature: string, spot: Point, from: Point, span: number, { moves = false, cut = false } = {}): Pin =>
  ({ feature, at: at(spot), from: at(from), span, moves, cut })

export type Model = {
  Item: FC<ItemProps>
  /** The direction to look from. */
  from: Vector3
  /** How far its shadow can fall. */
  reach: number
  sizes: Size[]
  pins?: Pin[]
  /** Two corners around the part that does the work. A long model opens on that end. */
  near?: [Point, Point]
  /** The height of the floor, or null for something that floats. */
  floor?: number | null
}
