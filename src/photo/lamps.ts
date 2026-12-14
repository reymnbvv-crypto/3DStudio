import * as T from 'three'
import type { Lighting } from './recipe'

const front = new T.Vector3(-0.68, 0.64, 0.78).normalize()
const bounce = new T.Vector3(0.83, 0.21, 0.54).normalize()
const edge = new T.Vector3(0.46, 0.73, -0.89).normalize()
const warm = new T.Color('#ffb164'),
  cold = new T.Color('#8ac7ff')
const vertical = new T.Vector3(0, 1, 0)

/** 取景時跟隨相機的三點打光，離開時整組移除。 */
export class PhotoLights {
  readonly group = new T.Group()
  readonly key = new T.DirectionalLight()
  readonly fill = new T.DirectionalLight()
  readonly rim = new T.DirectionalLight()
  readonly scene: T.Scene
  constructor(scene: T.Scene) {
    this.scene = scene
    this.group.name = '攝影燈'
    this.key.name = '主光'
    this.fill.name = '補光'
    this.rim.name = '輪廓光'
    this.group.add(this.key, this.fill, this.rim)
  }
  sync(camera: T.PerspectiveCamera, l?: Lighting) {
    if (!l?.enabled) {
      this.dispose()
      return
    }
    if (!this.group.parent) this.scene.add(this.group)
    const orient = (light: T.DirectionalLight, v: T.Vector3, power: number, temperature: number) => {
      light.position
        .copy(v)
        .applyAxisAngle(vertical, T.MathUtils.degToRad(l.turn))
        .applyQuaternion(camera.quaternion)
      light.intensity = power * 0.018
      light.color.set('#ffffff').lerp(temperature < 0 ? cold : warm, Math.abs(temperature * 0.01))
    }
    orient(this.key, front, l.key, l.warmth)
    orient(this.fill, bounce, l.fill, 0.35 * l.warmth)
    orient(this.rim, edge, l.rim, -l.warmth)
  }
  dispose() {
    this.group.removeFromParent()
  }
}
