import * as T from 'three'
import type { World } from './world'

const boundary = new T.Color('#56f6db')
const target = new T.Color('#ffb440')
const segments = 16

/** 獨立於作品的開發圖層，單次繪製所有碰撞框和互動目標，不介入反射、選取或照片。 */
export class CollisionOverlay {
  readonly scene = new T.Scene()
  readonly geometry = new T.BufferGeometry()
  readonly material = new T.LineBasicMaterial({
    vertexColors: true,
    transparent: true,
    opacity: 0.73,
    depthTest: false,
    depthWrite: false,
    toneMapped: false,
  })
  readonly #position: T.BufferAttribute
  readonly #color: T.BufferAttribute
  #count = 0

  constructor(world: World) {
    const size =
      (world.colliders.length * (segments * 2 + 4) + (world.encounters?.length ?? 0) * 3 * segments) * 2
    const attribute = () =>
      new T.BufferAttribute(new Float32Array(3 * size), 3).setUsage(T.DynamicDrawUsage)
    this.#position = attribute()
    this.#color = attribute()
    this.geometry.setAttribute('position', this.#position)
    this.geometry.setAttribute('color', this.#color)
    const overlay = new T.LineSegments(this.geometry, this.material)
    overlay.frustumCulled = false
    this.scene.add(overlay)
  }
  #point(x: number, y: number, z: number, tint = boundary) {
    this.#position.setXYZ(this.#count, x, y, z)
    this.#color.setXYZ(this.#count++, tint.r, tint.g, tint.b)
  }
  #volumes(world: World) {
    for (const b of world.colliders) {
      if (b.enabled && !b.enabled()) continue
      const { bottom: low, top: high } = b
      const count = b.kind === 'circle' ? segments : 4
      const c = b.kind === 'box' ? Math.cos(b.rotation) : 1
      const s = b.kind === 'box' ? Math.sin(b.rotation) : 0
      let previousX = 0,
        previousZ = 0
      for (let i = 0; i <= count; i++) {
        const angle = (i / count) * 2 * Math.PI
        const xx = b.kind === 'circle' ? Math.cos(angle) * b.radius : (i % 4 < 2 ? 1 : -1) * b.halfX
        const zz =
          b.kind === 'circle' ? Math.sin(angle) * b.radius : (i % 4 === 0 || i % 4 === 3 ? 1 : -1) * b.halfZ
        const x = b.x + c * xx + s * zz,
          z = b.z - s * xx + c * zz
        if (i > 0) {
          this.#point(previousX, low, previousZ)
          this.#point(x, low, z)
          this.#point(previousX, high, previousZ)
          this.#point(x, high, z)
          if (i % (count / 4) === 0) {
            this.#point(x, low, z)
            this.#point(x, high, z)
          }
        }
        previousX = x
        previousZ = z
      }
    }
  }
  #targets(world: World) {
    for (const task of world.encounters ?? []) {
      const [x, y, z] = typeof task.at === 'function' ? task.at() : task.at
      for (const axis of [0, 1, 2])
        for (let i = 0; i < segments; i++) {
          for (const edge of [i, i + 1]) {
            const u = Math.sin((2 * Math.PI * edge) / segments) * task.width
            const v = Math.cos((2 * Math.PI * edge) / segments) * task.width
            this.#point(
              x + (axis === 0 ? 0 : u),
              y + (axis === 0 ? u : axis === 2 ? v : 0),
              z + (axis === 2 ? 0 : v),
              target,
            )
          }
        }
    }
  }
  draw(renderer: T.WebGLRenderer, camera: T.Camera, world: World) {
    this.#count = 0
    this.#volumes(world)
    this.#targets(world)
    this.geometry.setDrawRange(0, this.#count)
    this.#position.needsUpdate = this.#color.needsUpdate = true
    const clear = renderer.autoClear
    try {
      renderer.autoClear = false
      renderer.render(this.scene, camera)
    } finally {
      renderer.autoClear = clear
    }
  }
  dispose() {
    this.geometry.dispose()
    this.material.dispose()
    this.scene.clear()
  }
}
