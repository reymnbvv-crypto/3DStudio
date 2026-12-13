import * as T from 'three'
import type { View } from './artwork'
import type { Mode } from '../catalog'
import type { Prepared } from './renderer'

const worldUp = new T.Vector3(0, 1, 0)
const direction = new T.Vector3()
const move = new T.Vector3()
const clamp = T.MathUtils.clamp

export class Rig {
  readonly prepared: Prepared
  readonly camera: T.PerspectiveCamera
  readonly target = new T.Vector3()
  readonly speed: number
  mode: Mode = 'orbit'
  auto = false
  speedFactor = 1
  #flight?: { start: View; end: View; elapsed: number }
  #range = 3
  constructor(prepared: Prepared) {
    this.prepared = prepared
    this.camera = prepared.camera
    this.speed = prepared.art.speed ?? 3
    this.target.set(...prepared.art.views[0].at)
    this.sync()
  }
  #offset() {
    const v = new T.Vector3().subVectors(this.camera.position, this.target)
    return new T.Spherical().setFromVector3(v)
  }
  #look() {
    this.camera.lookAt(this.target)
    this.camera.updateMatrixWorld()
  }
  #orbit(offset: T.Spherical) {
    this.camera.position.setFromSpherical(offset).add(this.target)
    this.#look()
  }
  sync(range?: number) {
    this.#range = range ?? Math.max(this.camera.position.distanceTo(this.target), 0.05)
    this.camera.getWorldDirection(direction)
    this.target.copy(this.camera.position).addScaledVector(direction, this.#range)
  }
  snapshot(name = '目前視角'): View {
    return { name, eye: this.camera.position.toArray(), at: this.target.toArray(), fov: this.camera.fov }
  }
  frameFov(index: number) {
    const view = this.prepared.art.views[index]
    return Math.min(96, (view.fov ?? 50) * Math.max(1, (1.25 / this.camera.aspect) ** 0.74))
  }
  frame(index: number, immediate = false) {
    const art = this.prepared.art
    const view = art.views[index]
    art.onView?.(index)
    // 直式裝置以較廣的垂直視角保留主體。
    this.go({ ...view, fov: this.frameFov(index) }, immediate)
  }
  go(view: View, immediate = false) {
    this.auto = false
    this.#flight = { start: this.snapshot(), end: view, elapsed: immediate ? 1 : 0 }
    if (immediate) this.animate(0)
  }
  cancel() {
    this.#flight = undefined
    this.auto = false
  }
  get moving() {
    return Boolean(this.#flight)
  }
  animate(dt: number) {
    if (this.#flight) {
      const f = this.#flight
      f.elapsed += dt * 1.38
      const t = T.MathUtils.smootherstep(f.elapsed, 0, 1)
      this.target.set(...f.start.at).lerp(direction.set(...f.end.at), t)
      const a = new T.Vector3(...f.start.eye).sub(direction.set(...f.start.at))
      const b = new T.Vector3(...f.end.eye).sub(direction.set(...f.end.at))
      const d = T.MathUtils.lerp(a.length(), b.length(), t)
      const q = new T.Quaternion().setFromUnitVectors(a.normalize(), b.normalize())
      const offset = a.applyQuaternion(new T.Quaternion().slerp(q, t)).multiplyScalar(d)
      this.camera.position.copy(this.target).add(offset)
      this.camera.fov = T.MathUtils.lerp(f.start.fov ?? 50, f.end.fov ?? 50, t)
      this.camera.updateProjectionMatrix()
      this.#look()
      if (f.elapsed >= 1) this.#flight = undefined
    } else if (this.auto && this.mode === 'orbit') {
      const v = this.#offset()
      v.theta += dt * 0.21
      this.#orbit(v)
    }
  }
  drag(dx: number, dy: number, pan = false) {
    this.cancel()
    const c = this.camera
    if (this.mode === 'orbit') {
      const v = this.#offset()
      if (pan) {
        const p = v.radius * Math.tan((c.fov * Math.PI) / 360) * 2.1
        const amount = move.set(-dx * p, dy * p, 0).applyQuaternion(c.quaternion)
        this.target.add(amount)
        c.position.add(amount)
      } else {
        v.theta -= dx * 4.3
        v.phi = clamp(v.phi - dy * 4.3, 0.009, Math.PI - 0.009)
        this.#orbit(v)
      }
    } else if (pan && this.mode !== 'walk') {
      const p = this.speed * this.speedFactor * 1.6
      move.set(-dx * p, dy * p, 0).applyQuaternion(c.quaternion)
      c.position.add(move)
      this.target.add(move)
    } else {
      const angles = new T.Euler().setFromQuaternion(c.quaternion, 'YXZ')
      angles.x = clamp(angles.x - dy * 2.42, -1.555, 1.555)
      angles.y -= dx * 2.42
      c.quaternion.setFromEuler(angles)
      this.sync()
    }
  }
  zoom(delta: number) {
    this.cancel()
    if (this.mode === 'orbit') {
      const v = this.#offset(),
        art = this.prepared.art
      v.radius = clamp(
        v.radius * Math.exp(clamp(delta, -2, 2)),
        art.minDistance ?? 0.14,
        art.maxDistance ?? 65,
      )
      this.#orbit(v)
    } else if (this.mode === 'fly' || this.mode === 'photo') {
      this.camera.translateZ(this.speed * delta * (this.mode === 'photo' ? this.speedFactor : 1))
      this.sync()
    }
  }
  fly(x: number, y: number, z: number, dt: number) {
    this.cancel()
    this.camera.getWorldDirection(direction)
    move.set(1, 0, 0).applyQuaternion(this.camera.quaternion).multiplyScalar(x)
    move.addScaledVector(direction, z).addScaledVector(worldUp, y)
    this.camera.position.addScaledVector(move.clampLength(0, 1), dt * this.speed * this.speedFactor)
    this.sync()
  }
  focus(point: T.Vector3, distance: number, immediate = false) {
    const v = this.camera.position
      .clone()
      .sub(point)
      .normalize()
      .multiplyScalar(distance * 0.54)
    this.go(
      { name: '聚焦', eye: point.clone().add(v).toArray(), at: point.toArray(), fov: this.camera.fov },
      immediate,
    )
  }
}
