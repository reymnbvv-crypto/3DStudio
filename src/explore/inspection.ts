import * as T from 'three'
import type { Artifact, Optics } from './world'
import { studioLighting } from '../engine/art'

/** 暫時拿起展件。複製節點與姿勢，共用作品原有的幾何、紋理和材質。 */
export class Inspection {
  readonly item: Artifact
  readonly scene = new T.Scene()
  readonly camera = new T.PerspectiveCamera(36, 1, 0.01, 80)
  readonly pivot = new T.Group()
  readonly #originalVisible: boolean
  readonly #arrange?: () => void
  readonly #releases: (() => void)[] = []
  zoom = 1
  constructor(item: Artifact, renderer: T.WebGLRenderer, environment: T.Texture | null) {
    this.item = item
    item.prepare?.()
    this.#originalVisible = item.object.visible
    this.scene.background = new T.Color('#111a20')
    const model = item.object.clone(true)
    model.visible = true
    model.position.setScalar(0)
    model.scale.setScalar(1)
    model.rotation.set(0, 0, 0)
    const bounds = new T.Box3().setFromObject(model, true)
    const size = bounds.getSize(new T.Vector3())
    model.position.sub(bounds.getCenter(new T.Vector3()))
    this.pivot.scale.setScalar(2 / Math.max(size.x, size.y, size.z, 0.001))
    this.pivot.add(model)
    this.pivot.rotation.x = item.tilt ?? 0
    this.scene.add(this.pivot)
    this.#arrange = item.arrange?.(this.scene, this.pivot)
    if (environment) this.scene.environment = environment
    else
      studioLighting(
        {
          scene: this.scene,
          renderer,
          report: () => {},
          signal: new AbortController().signal,
          onDispose: (f) => this.#releases.push(f),
        },
        0.9,
      )
    const key = new T.DirectionalLight('#ffebcf', 1.66)
    key.position.set(5, 4, 3)
    const edge = new T.DirectionalLight('#a8caff', 1)
    edge.position.set(-2, 3, -4)
    this.scene.add(key, edge, new T.HemisphereLight('#f7fdff', '#7d6340', 0.86))
    item.object.visible = false
  }
  draw(renderer: T.WebGLRenderer) {
    const { width, height } = renderer.domElement
    const aspect = (this.camera.aspect = width / height)
    this.camera.position.set(0, -0.13, Math.max(4.75, 3.98 / aspect) / this.zoom)
    this.camera.updateProjectionMatrix()
    this.#arrange?.()
    renderer.render(this.scene, this.camera)
  }
  rotate(dx: number, dy: number) {
    this.pivot.rotation.y += dx
    this.pivot.rotation.x = T.MathUtils.clamp(this.pivot.rotation.x + dy, -Math.PI / 2, Math.PI / 2)
  }
  magnify(multiplier: number) {
    this.zoom = T.MathUtils.clamp(this.zoom * multiplier, 0.7, 2.75)
  }
  reset() {
    this.pivot.rotation.set(this.item.tilt ?? 0, 0, 0)
    this.zoom = 1
  }
  dispose() {
    this.item.object.visible = this.#originalVisible
    // clone 共用幾何、材質和貼圖，但實例矩陣與顏色緩衝各自獨立。
    this.pivot.traverse((node) => {
      if (node instanceof T.InstancedMesh) node.dispose()
    })
    this.scene.clear()
    for (const release of this.#releases) release()
  }
}

/** 透過原場景的物鏡觀察，保持與天窗、望遠鏡和天空相同的朝向。 */
export class Eyepiece {
  readonly item: Artifact
  readonly scene: T.Scene
  readonly optics: Optics
  readonly #initial
  readonly camera = new T.PerspectiveCamera(9, 1, 0.044, 390)
  zoom = 1
  constructor(item: Artifact, optics: Optics, scene: T.Scene) {
    this.item = item
    this.scene = scene
    this.optics = optics
    this.#initial = optics.orientation()
  }
  sync(renderer: T.WebGLRenderer) {
    const { width, height } = renderer.domElement
    const { yaw, pitch } = this.optics.orientation()
    const cam = this.camera
    cam.aspect = width / height
    cam.fov = 9 / this.zoom / Math.min(1, cam.aspect)
    cam.rotation.set(pitch, yaw, 0, 'YXZ')
    cam.position.set(...this.optics.origin)
    cam.translateZ(-2.28)
    cam.updateProjectionMatrix()
    return cam
  }
  draw(renderer: T.WebGLRenderer) {
    renderer.render(this.scene, this.sync(renderer))
  }
  rotate(dx: number, dy: number) {
    const { yaw, pitch } = this.optics.orientation()
    const speed = 0.057 / this.zoom
    this.optics.pointTo(yaw - dx * speed, pitch - dy * speed)
  }
  magnify(multiplier: number) {
    this.zoom = T.MathUtils.clamp(this.zoom * multiplier, 0.65, 4.6)
  }
  reset() {
    const { yaw, pitch } = this.#initial
    this.optics.pointTo(yaw, pitch)
    this.zoom = 1
  }
  dispose() {}
}
