import * as T from 'three'
import type { View, XYZ } from './artwork.ts'

/** 以額外父節點置中並縮放。保留來源模型的座標、骨架和動畫軌。 */
export function fitModel(root: T.Object3D, radius: number, base: number) {
  const bounds = new T.Box3().setFromObject(root, true)
  const size = bounds.getSize(new T.Vector3())
  const center = bounds.getCenter(new T.Vector3())
  const span = size.length()
  if (!Number.isFinite(span) || span <= 0 || !Number.isFinite(radius) || radius <= 0)
    throw Error('模型沒有可用的空間範圍，請檢查幾何和比例。')
  const pivot = new T.Group()
  const mount = new T.Group()
  const scale = (radius * 2) / span
  mount.add(root)
  mount.scale.setScalar(scale)
  mount.position.copy(center).multiplyScalar(-scale)
  pivot.position.y = base + (size.y * scale) / 2
  pivot.add(mount)
  pivot.updateMatrixWorld(true)
  return { pivot, height: size.y * scale }
}

/** 用包圍球安排相機。橫幅一起平移相機與目標，保留左側的標題空間。 */
export function exhibitView(
  name: string,
  centerY: number,
  radius: number,
  yaw: number,
  elevation: number,
  fov = 42,
  offset = 0,
): View {
  const distance = (radius * 1.055) / Math.sin((fov * Math.PI) / 360)
  const c = Math.cos(yaw),
    s = Math.sin(yaw)
  const pan = offset * radius
  const at: XYZ = [-c * pan, centerY, s * pan]
  const d = distance * Math.cos(elevation)
  return { name, at, eye: [at[0] + s * d, centerY + distance * Math.sin(elevation), at[2] + c * d], fov }
}

/** 時間由作品持有，攝影取樣、切換鏡位和還原存檔不會推進動畫。 */
export class ModelClips {
  readonly mixer: T.AnimationMixer
  readonly clips: T.AnimationClip[]
  index = 0
  time = 0
  playing = true
  constructor(root: T.Object3D, clips: T.AnimationClip[]) {
    this.mixer = new T.AnimationMixer(root)
    this.clips = clips
    this.select(0, 0)
  }
  select(index: number, time = 0) {
    if (!this.clips.length) return
    this.index = Number.isInteger(index) && this.clips[index] ? index : 0
    this.time = Number.isFinite(time) ? Math.max(0, time) : 0
    this.mixer.stopAllAction()
    this.mixer.clipAction(this.clips[this.index]).reset().play()
    this.mixer.setTime(this.time)
  }
  toggle(index: number) {
    if (index === this.index) this.playing = !this.playing
    else {
      this.select(index)
      this.playing = true
    }
  }
  advance(dt: number) {
    if (!this.playing || !this.clips.length || dt <= 0) return
    this.time += dt
    this.mixer.update(dt)
  }
  dispose() {
    this.mixer.stopAllAction()
    this.mixer.uncacheRoot(this.mixer.getRoot())
  }
}
