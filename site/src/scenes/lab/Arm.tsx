import { use, useImperativeHandle, useMemo, type Ref } from "react"
import { Group, MathUtils, Matrix4, Mesh, type MeshStandardMaterial, type Object3D, type Vector3 } from "three"
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js"
import { toCreasedNormals } from "three/addons/utils/BufferGeometryUtils.js"
import { materials as m } from "./materials"

/** The maker's model, loaded once and shared by every arm. */
export const armReady = new GLTFLoader().loadAsync(`${import.meta.env.BASE_URL}models/arm.glb`).then(({ scene }) => scene)

/** The maker's joint table, in centimeters: how far along x, how far along z, and a quarter turn either way. */
const JOINTS = [[0, 33.3, 0], [0, 0, -1], [0, 31.6, 1], [8.25, 0, 1], [-8.25, 38.4, -1], [0, 0, 1], [8.8, 0, 1]]
const SHOULDER = 33.3, WRIST = 8.8, FLANGE = 10.7
/** The elbow sits 8.25 cm off the straight line, so both halves of the arm are a little longer and tilted. */
const UPPER = Math.hypot(31.6, 8.25), LOWER = Math.hypot(38.4, 8.25)
const UPPER_TILT = Math.atan2(8.25, 31.6), LOWER_TILT = Math.atan2(8.25, 38.4)
/** Which way the base faces, so the first joint stays far from its limits. */
const FACING = MathUtils.degToRad(100)

const colors: Record<string, Mesh["material"]> = { white: m.white, black: m.holder, gray: m.casing }

/** Smooths the model's surface. Every arm shares the result. */
let smooth: { link: number; geometry: Mesh["geometry"]; color: string }[] | undefined
function smoothLinks(model: Object3D) {
  const found: NonNullable<typeof smooth> = []
  for (let link = 0; link < 8; link++) {
    model.getObjectByName(`link${link}`)!.traverse((piece) => {
      if (!(piece instanceof Mesh)) return
      // The model is in meters, and the bench is in centimeters.
      const geometry = toCreasedNormals(piece.geometry.clone().scale(100, 100, 100), 0.6)
      found.push({ link, geometry, color: (piece.material as MeshStandardMaterial).name })
    })
  }
  return found
}

function buildArm(model: Object3D) {
  const group = new Group()
  const links = Array.from({ length: 8 }, () => Object.assign(new Group(), { matrixAutoUpdate: false }))
  group.add(...links)
  for (const { link, geometry, color } of smooth ??= smoothLinks(model)) {
    links[link].add(Object.assign(new Mesh(geometry, colors[color]), { castShadow: true, receiveShadow: true }))
  }

  const at = new Matrix4(), step = new Matrix4(), turn = new Matrix4()
  const base = new Matrix4().makeRotationY(FACING).multiply(new Matrix4().makeRotationX(-Math.PI / 2))
  return {
    group,
    /** Puts the middle of the flange at a point, with the tool straight down and the elbow up. */
    reach(point: Vector3) {
      const x = point.x - group.position.x, z = point.z - group.position.z
      const out = Math.hypot(x, z) - WRIST, up = point.y - group.position.y + FLANGE - SHOULDER
      const far = Math.min(Math.hypot(out, up), UPPER + LOWER - 0.01)
      const bend = Math.PI - Math.acos((UPPER ** 2 + LOWER ** 2 - far ** 2) / (2 * UPPER * LOWER))
      const lean = Math.atan2(out, up) - Math.acos((UPPER ** 2 + far ** 2 - LOWER ** 2) / (2 * UPPER * far))
      const around = Math.atan2(-z, x), shoulder = lean - UPPER_TILT, forearm = lean + bend + LOWER_TILT
      const angles = [around - FACING, shoulder, 0, shoulder - forearm, 0, forearm, -around]

      links[0].matrix.copy(at.copy(base))
      JOINTS.forEach(([along, offset, quarter], i) => {
        const cos = Math.cos((quarter * Math.PI) / 2), sin = Math.sin((quarter * Math.PI) / 2)
        step.set(1, 0, 0, along, 0, cos, -sin, -offset * sin, 0, sin, cos, offset * cos, 0, 0, 0, 1)
        links[i + 1].matrix.copy(at.multiply(step).multiply(turn.makeRotationZ(angles[i])))
      })
      group.updateMatrixWorld(true)
    },
  }
}

export type ArmHandle = ReturnType<typeof buildArm>

/** A Franka Research 3, from the maker's own model. */
export function Arm({ ref, x = 0, z = 0 }: { ref: Ref<ArmHandle>; x?: number; z?: number }) {
  const scene = use(armReady)
  const arm = useMemo(() => {
    const arm = buildArm(scene)
    arm.group.position.set(x, 0, z)
    return arm
  }, [scene, x, z])
  useImperativeHandle(ref, () => arm, [arm])
  return <primitive object={arm.group} />
}
