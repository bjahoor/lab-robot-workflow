import { useLoader } from "@react-three/fiber"
import { useImperativeHandle, useMemo, type Ref } from "react"
import { Euler, Group, MathUtils, Quaternion, SkinnedMesh, Vector3, type Object3D } from "three"
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js"
import { clone } from "three/addons/utils/SkeletonUtils.js"
import { materials } from "./materials"

const { degToRad, lerp } = MathUtils

/** Joint angles in degrees. Fingers go from index to little, and each one from knuckle to tip. */
type Pose = {
  fingers: number[][]
  /** The base of the thumb turns three ways. Its other two joints only bend. */
  thumb: [bend: number, sway: number, twist: number, middle: number, tip: number]
  spread: number
}

/** A way to hold something: where the hand goes, measured from the object, and how the fingers sit. */
type Grip = { position: Vector3; quaternion: Quaternion; back: Vector3; pose: Pose }

const relaxed: Pose = { fingers: [[14, 20, 12], [18, 24, 14], [22, 28, 16], [26, 32, 18]], thumb: [6, 0, 0, 8, 10], spread: 3 }

/** Roll -90 is thumb up for a right hand. Pitch lifts the fingertips. Yaw turns the hand to the left. */
const facing = (roll: number, pitch: number, yaw: number) =>
  new Quaternion().setFromEuler(new Euler(degToRad(pitch), degToRad(yaw), degToRad(roll), "YXZ"))

/** `palm` is the spot the palm rests on, and `gap` is how thick the hand is there. */
function grip(palm: [number, number, number], gap: number, quaternion: Quaternion, pose: Pose): Grip {
  const position = new Vector3(...palm).sub(new Vector3(0, -gap, -7.6).applyQuaternion(quaternion))
  return { position, quaternion, back: new Vector3(0, 2.5, 13).applyQuaternion(quaternion), pose }
}

const thumbOnBarrel: Pose = { fingers: [[34, 96, 61], [66, 94, 53], [52, 93, 53], [7, 96, 61]], thumb: [2, -14, -1, -10, 42], spread: 0 }
/** The pipette grip with the thumb pushing the plunger down. */
export const pressing: Pose = { ...thumbOnBarrel, thumb: [-8, -18, 1, 14, 42] }

export const grips = {
  rackHandle: grip([-0.4, 3.4, 16.6], 2.5, facing(-96, 0, -82), {
    fingers: [[4, 6, 45], [4, 38, 45], [5, 7, 45], [7, 30, 18]], thumb: [-15, -28, 16, 25, 42], spread: 1,
  }),
  rackEnd: grip([-0.2, 5.4, -16.5], 2.8, facing(88, 0, -98), {
    fingers: [[4, 6, 45], [6, 51, 45], [5, 7, 45], [7, 8, 5]], thumb: [-10, -23, -7, 24, 36], spread: 1,
  }),
  pipette: grip([0, 24.6, 0], 2.9, facing(-92, 14, 42), thumbOnBarrel),
  vials: grip([-8.7, 3.4, 2.4], 2.6, facing(80, -4, -8), {
    fingers: [[4, 64, 36], [9, 64, 36], [5, 7, 45], [15, 54, 31]], thumb: [0, -24, 12, 49, 42], spread: 1,
  }),
  // From behind, with the fingers pointing left and the thumb on the screen.
  tablet: grip([8.4, -1.5, 0], 2.7, new Quaternion(-0.5, 0.5, -0.5, 0.5), {
    fingers: [[3, 5, 4], [3, 5, 4], [2, 5, 3], [0, 4, 3]], thumb: [5, -2, 13, 29, 42], spread: 1,
  }),
}

const FINGERS = ["index-finger", "middle-finger", "ring-finger", "pinky-finger"]

/** Turns the loaded model into a hand with fingers that bend. Its position is the wrist. */
function buildHand(model: Object3D) {
  const group = new Group(), inner = new Group()
  // The model is in meters, and the bench is in centimeters.
  inner.scale.setScalar(100)
  inner.add(model)
  group.add(inner)
  group.updateMatrixWorld(true)

  // The model's joints are all separate. Link them into chains, so bending one moves the rest of the finger.
  const bone = (name: string) => inner.getObjectByName(name)!
  const wrist = bone("wrist")
  const thumb = ["thumb-metacarpal", "thumb-phalanx-proximal", "thumb-phalanx-distal"]
  const fingers = FINGERS.map((f) => [`${f}-phalanx-proximal`, `${f}-phalanx-intermediate`, `${f}-phalanx-distal`])
  const link = (names: string[]) => names.reduce((parent, name) => { parent.attach(bone(name)); return bone(name) }, wrist)
  link([...thumb, "thumb-tip"])
  fingers.forEach((names, f) => link([`${FINGERS[f]}-metacarpal`, ...names, `${FINGERS[f]}-tip`]))
  inner.attach(wrist)
  wrist.position.set(0, 0, 0)
  wrist.quaternion.identity()
  wrist.scale.setScalar(1)

  let skin!: SkinnedMesh
  model.traverse((object) => { if (object instanceof SkinnedMesh) skin = object })
  const depth = new SkinnedMesh(skin.geometry, materials.handDepth)
  depth.bind(skin.skeleton, skin.bindMatrix)
  skin.parent!.add(depth)
  skin.material = materials.hand
  depth.renderOrder = 5
  skin.renderOrder = 6
  skin.frustumCulled = depth.frustumCulled = false

  const joints = [thumb, ...fingers].map((names) => names.map((name) => ({ bone: bone(name), rest: bone(name).quaternion.clone() })))
  const mirror = bone("thumb-metacarpal").position.x > 0 ? -1 : 1
  const angles = new Euler(), turn = new Quaternion()
  const bend = (finger: number, joint: number, x: number, y = 0, z = 0) => {
    const { bone, rest } = joints[finger][joint]
    bone.quaternion.copy(rest).multiply(turn.setFromEuler(angles.set(degToRad(-x), degToRad(y * mirror), degToRad(z * mirror))))
  }

  /** Bends the fingers to a mix of two poses. */
  const pose = (a: Pose, b: Pose, amount: number) => {
    const [base, sway, twist, middle, tip] = a.thumb.map((angle, i) => lerp(angle, b.thumb[i], amount))
    bend(0, 0, base, sway, twist)
    bend(0, 1, middle)
    bend(0, 2, tip)
    const spread = lerp(a.spread, b.spread, amount)
    a.fingers.forEach((finger, f) => finger.forEach((angle, j) => {
      bend(f + 1, j, lerp(angle, b.fingers[f][j], amount), j ? 0 : (1.5 - f) * spread)
    }))
  }

  /** Puts the hand on an object. `away` from 0 to 1 moves it back and relaxes the fingers. */
  const hold = (object: Object3D, grip: Grip, away = 0) => {
    group.position.copy(grip.position).addScaledVector(grip.back, away).applyQuaternion(object.quaternion).add(object.position)
    group.quaternion.copy(object.quaternion).multiply(grip.quaternion)
    pose(grip.pose, relaxed, Math.min(1, away * 1.6))
  }

  return { group, pose, hold }
}

export type HandHandle = ReturnType<typeof buildHand>

/** A see-through hand. */
export function Hand({ ref, side }: { ref?: Ref<HandHandle>; side: "left" | "right" }) {
  const { scene } = useLoader(GLTFLoader, `${import.meta.env.BASE_URL}models/hand-${side}.glb`)
  const hand = useMemo(() => buildHand(clone(scene)), [scene])
  useImperativeHandle(ref, () => hand, [hand])
  return <primitive object={hand.group} />
}
