import { Box3, InstancedMesh, MathUtils, Mesh, Spherical, Vector3, type Object3D, type PerspectiveCamera } from "three"
import { OrbitControls } from "three/addons/controls/OrbitControls.js"
import type { Model } from "./model"

/** How much of the picture the model may fill, from 0 to 1, and how far up to move it, as a share of half the height. */
export type Fit = { width: number; height: number; up?: number }

/** What to look at: one pin with `room` around it, or the model, with its sizes or not. `whole` also shows the far end of a long one. */
export type Look = { pin: number | null; room: number; whole: boolean; sizes: boolean; fit: Fit }

type Spot = { target: Vector3; position: Vector3; distance: number }

/** Seconds to fly from one look to another. */
const FLIGHT = 0.9
const easeOut = (t: number) => 1 - (1 - t) ** 3

/** The outermost points of a box, so the camera can keep all of them in view. */
const corners = ({ min, max }: Box3) =>
  [min.x, max.x].flatMap((x) => [min.y, max.y].flatMap((y) => [min.z, max.z].map((z) => new Vector3(x, y, z))))

/** Measures what is on show. */
function measure(object: Object3D) {
  const box = new Box3(), one = new Box3()
  object.updateWorldMatrix(true, true)
  object.traverseVisible((mesh) => {
    if (!(mesh instanceof Mesh)) return
    if (mesh instanceof InstancedMesh) mesh.computeBoundingBox()
    else mesh.geometry.computeBoundingBox()
    box.union(one.copy(mesh instanceof InstancedMesh ? mesh.boundingBox! : mesh.geometry.boundingBox!).applyMatrix4(mesh.matrixWorld))
  })
  return box
}

/** A camera that can be dragged around a model, and that flies to what it should look at. */
export function createView(camera: PerspectiveCamera, canvas: HTMLCanvasElement, object: Object3D, { from, sizes, pins = [], near }: Model, still: boolean, redraw: () => void) {
  const orbit = new OrbitControls(camera, canvas)
  orbit.enableDamping = !still
  orbit.dampingFactor = 0.12
  orbit.zoomToCursor = true
  orbit.addEventListener("change", redraw)

  let flight: { t: number; start: Spot; end: Spot } | null = null
  /** True once someone has moved the camera, so a new window size doesn't undo that. */
  let moved = false
  const take = () => {
    flight = null
    moved = true
  }
  orbit.addEventListener("start", take)

  const points = corners(measure(object))
  const sizePoints = sizes.flatMap(({ a, b, off }) => [a.clone().add(off), b.clone().add(off)])
  const workingEnd = near && corners(new Box3().setFromPoints(near.map((point) => new Vector3(...point))))

  /** Finds the closest place to stand with every point in view, centered on what is seen. */
  function stand(points: Vector3[], direction: Vector3, { width, height }: Fit): Spot {
    const probe = camera.clone()
    probe.clearViewOffset()
    probe.near = 0.1
    probe.far = 20000
    probe.updateProjectionMatrix()
    const way = direction.clone().normalize(), target = new Box3().setFromPoints(points).getCenter(new Vector3())
    const lookFrom = (distance: number) => {
      probe.position.copy(way).multiplyScalar(distance).add(target)
      probe.lookAt(target)
      probe.updateMatrixWorld()
      return points.map((point) => point.clone().project(probe))
    }
    let distance = 0
    for (let pass = 0; pass < 3; pass++) {
      let close = 1, far = 5000
      for (let i = 0; i < 24; i++) {
        const middle = (close + far) / 2
        if (lookFrom(middle).every(({ x, y, z }) => Math.abs(x) < width && Math.abs(y) < height && z < 1)) far = middle
        else close = middle
      }
      distance = far
      const seen = new Box3().setFromPoints(lookFrom(distance)).getCenter(new Vector3())
      target.copy(seen.setZ(target.clone().project(probe).z).unproject(probe))
    }
    return { target, position: way.multiplyScalar(distance).add(target), distance }
  }

  function standFor({ pin, room, whole, sizes, fit }: Look) {
    if (pin !== null) {
      const { at, from, span } = pins[pin], radius = (span / 2) * room
      const around = [0, 1, 2].flatMap((axis) => [-radius, radius].map((by) => at.clone().setComponent(axis, at.getComponent(axis) + by)))
      return stand(around, from, fit)
    }
    return stand(sizes ? [...points, ...sizePoints] : whole ? points : workingEnd ?? points, from, fit)
  }

  const round = new Spherical(), arm = new Vector3()
  function move(change: () => void) {
    take()
    round.setFromVector3(arm.copy(camera.position).sub(orbit.target))
    change()
    round.makeSafe()
    camera.position.setFromSpherical(round).add(orbit.target)
    orbit.update()
    redraw()
  }

  return {
    get moved() { return moved },
    /** Flies to a look, or jumps there. */
    go(look: Look, jump: boolean) {
      const { clientWidth, clientHeight } = canvas
      camera.aspect = clientWidth / clientHeight
      camera.setViewOffset(clientWidth, clientHeight, 0, ((look.fit.up ?? 0) * clientHeight) / 2, clientWidth, clientHeight)
      const end = standFor(look), all = stand([...points, ...sizePoints], from, look.fit).distance
      camera.near = end.distance / 50
      camera.far = all * 20
      camera.updateProjectionMatrix()
      orbit.minDistance = Math.min(all * 0.12, end.distance * 0.5)
      orbit.maxDistance = all * 3
      moved = false
      if (jump || still) {
        flight = null
        // Without this, the camera would keep drifting from the last drag.
        orbit.enableDamping = false
        orbit.update()
        camera.position.copy(end.position)
        orbit.target.copy(end.target)
        orbit.update()
        orbit.enableDamping = !still
      } else {
        flight = { t: 0, start: { target: orbit.target.clone(), position: camera.position.clone(), distance: 0 }, end }
      }
      redraw()
    },
    zoom: (by: number) => move(() => { round.radius = MathUtils.clamp(round.radius * by, orbit.minDistance, orbit.maxDistance) }),
    turn: (x: number, y: number) => move(() => {
      round.theta += x
      round.phi += y
    }),
    /** Moves the camera along, once per frame. */
    update(delta: number) {
      if (flight) {
        flight.t = Math.min(1, flight.t + Math.min(0.05, delta) / FLIGHT)
        const { start, end } = flight, t = easeOut(flight.t)
        // Swings around the model instead of cutting through it.
        const a = start.position.clone().sub(start.target), b = end.position.clone().sub(end.target)
        const distance = MathUtils.lerp(a.length(), b.length(), t)
        orbit.target.lerpVectors(start.target, end.target, t)
        camera.position.copy(a.normalize().lerp(b.normalize(), t).setLength(distance)).add(orbit.target)
        camera.lookAt(orbit.target)
        if (flight.t >= 1) flight = null
        redraw()
      } else orbit.update()
      camera.updateMatrixWorld()
    },
    /** Where a point is on the picture, in pixels. */
    place(point: Vector3) {
      const { x, y } = point.clone().project(camera)
      return { x: ((x + 1) / 2) * canvas.clientWidth, y: ((1 - y) / 2) * canvas.clientHeight }
    },
    dispose: () => orbit.dispose(),
  }
}

export type View = ReturnType<typeof createView>
