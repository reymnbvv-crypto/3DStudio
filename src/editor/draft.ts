import * as T from 'three'
import type { Studio } from '../engine/studio'
import { solidHit } from '../engine/renderer.ts'
import { checkWorld } from '../explore/check.ts'
import { describe, sceneNode, targetPoint, type Field, type InputValue, type Selection } from './fields.ts'

interface Change {
  selection: Selection
  field: Field
  value: InputValue
  undo: () => void
}
const xAxis = new T.Vector3(1, 0, 0)
export class Draft {
  readonly #changes = new Map<string, Change>()
  readonly #studio: Studio
  readonly #update: () => void
  readonly #bounds = new T.Box3()
  readonly #overlay = new T.Scene()
  readonly #box = new T.Box3Helper(this.#bounds, 0x7fffd8)
  readonly #direction = new T.ArrowHelper(new T.Vector3(0, 0, -1), new T.Vector3(), 1, 0xffcf87)
  #closed = false
  selection?: Selection
  picking = false
  constructor(studio: Studio, update: () => void) {
    this.#studio = studio
    this.#update = update
    const material = this.#box.material as T.LineBasicMaterial
    material.depthTest = false
    material.toneMapped = false
    material.depthWrite = false
    this.#overlay.add(this.#box, this.#direction)
  }
  get count() {
    return this.#changes.size
  }
  get warning() {
    if (
      !this.#studio.stage.art.world ||
      ![...this.#changes.values()].some((v) => v.selection.type !== 'object')
    )
      return ''
    try {
      checkWorld(this.#studio.stage.art)
      return ''
    } catch (e) {
      return e instanceof Error ? e.message : '請檢查場地'
    }
  }
  select(s?: Selection) {
    this.selection = s
    this.#studio.selected = undefined
    this.#studio.invalidate()
    this.#update()
  }
  pick(ray: T.Raycaster) {
    const hit = ray.intersectObjects(this.#studio.stage.scene.children, true).find(solidHit)
    this.select(hit ? sceneNode(hit.object) : undefined)
  }
  edit(field: Field, v: InputValue) {
    const s = this.selection
    if (this.#closed || !s) return
    if (typeof v === 'number') {
      if (!Number.isFinite(v)) return
      v = T.MathUtils.clamp(v, field.min ?? -100000, field.max ?? 100000)
    }
    const k = s.path + '.' + field.key
    const before = field.read()
    const change = this.#changes.get(k) ?? {
      selection: s,
      field,
      value: v,
      undo: field.undo ?? (() => field.set(before)),
    }
    change.value = v
    this.#changes.set(k, change)
    field.set(v)
    this.touch()
  }
  touch() {
    this.#studio.stage.scene.traverse((o) => {
      if (o instanceof T.DirectionalLight || o instanceof T.SpotLight || o instanceof T.PointLight)
        o.shadow.needsUpdate = true
    })
    this.#studio.invalidate()
    if (!this.#closed) this.#update()
  }
  apply() {
    for (const { field, value } of this.#changes.values()) field.set(value)
  }
  reset() {
    for (const change of [...this.#changes.values()].reverse()) change.undo()
    this.#changes.clear()
    this.touch()
  }
  snapshot() {
    return {
      work: this.#studio.work.id,
      version: this.#studio.work.version,
      ...(this.selection && { selected: describe(this.selection) }),
      changes: [...this.#changes.values()].map(({ selection, field, value }) => ({
        path: selection.path,
        name: selection.name,
        key: field.key,
        value,
      })),
    }
  }
  draw(renderer: T.WebGLRenderer, camera: T.Camera) {
    const s = this.selection
    if (!s || this.#closed) return
    const box = this.#bounds
    box.makeEmpty()
    this.#direction.visible = false
    if (s.type === 'object') {
      const o = s.node
      if (o instanceof T.Light || (!o.children.length && !(o instanceof T.Mesh))) {
        box.expandByPoint(o.getWorldPosition(new T.Vector3())).expandByScalar(0.12)
      } else box.setFromObject(o).expandByScalar(0.008)
    } else if (s.type === 'collider') {
      const c = s.volume
      const low = Math.max(-10, c.bottom),
        high = Math.min(30, c.top)
      if (c.kind === 'circle') {
        box.min.set(c.x - c.radius, low, c.z - c.radius)
        box.max.set(c.x + c.radius, high, c.z + c.radius)
      } else {
        box.min.set(-c.halfX, low, -c.halfZ)
        box.max.set(c.halfX, high, c.halfZ)
        box.applyMatrix4(new T.Matrix4().makeRotationY(c.rotation)).translate(new T.Vector3(c.x, 0, c.z))
      }
    } else if (s.type === 'pose') {
      const p = s.pose,
        base = new T.Vector3(p.x, p.y, p.z)
      box.expandByPoint(base).expandByScalar(0.23)
      box.max.y += 1.43
      box.min.y = p.y
      this.#direction.position.copy(base).addScaledVector(T.Object3D.DEFAULT_UP, 1.57)
      this.#direction.setDirection(
        new T.Vector3(0, 0, -1)
          .applyAxisAngle(xAxis, p.pitch ?? 0)
          .applyAxisAngle(T.Object3D.DEFAULT_UP, p.yaw),
      )
      this.#direction.visible = true
    } else {
      box.expandByPoint(new T.Vector3(...targetPoint(s.target))).expandByScalar(s.target.width)
    }
    if (box.isEmpty()) return
    const clear = renderer.autoClear
    try {
      renderer.autoClear = false
      renderer.render(this.#overlay, camera)
    } finally {
      renderer.autoClear = clear
    }
  }
  dispose() {
    if (this.#closed) return
    this.#closed = true
    this.reset()
    this.#box.dispose()
    this.#direction.dispose()
    this.#overlay.clear()
  }
}
