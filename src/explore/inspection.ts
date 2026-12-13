import * as T from 'three'
import type { Artifact } from './world'
import { studioLighting } from '../engine/art'

/** 暫時拿起展件。複製節點與姿勢，共用作品原有的幾何、紋理和材質。 */
export class Inspection {
  readonly item: Artifact
  readonly scene = new T.Scene()
  readonly camera = new T.PerspectiveCamera(36, 1, 0.01, 80)
  readonly pivot = new T.Group()
  readonly #originalVisible: boolean
  readonly #releases: (() => void)[] = []
  zoom = 1
  constructor(item: Artifact, renderer: T.WebGLRenderer, environment: T.Texture | null) {
    this.item = item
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
    this.scene.add(this.pivot)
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
    this.pivot.rotation.set(0, 0, 0)
    this.zoom = 1
  }
  dispose() {
    this.item.object.visible = this.#originalVisible
    this.scene.clear()
    for (const release of this.#releases) release()
  }
}
