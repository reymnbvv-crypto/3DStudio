import type { Object3D, PerspectiveCamera, Scene, WebGLRenderer } from 'three'

export type XYZ = [number, number, number]
export interface View {
  name: string
  eye: XYZ
  at: XYZ
  fov?: number
  roll?: number
}
export interface Frame {
  time: number
  dt: number
  camera: PerspectiveCamera
}
export interface Action {
  id: string
  label: string
  object: Object3D
  focus?: View
  active?: () => boolean
  run: () => void
}
export interface Artwork {
  views: View[]
  onView?: (index: number) => void
  hero?: View
  cover?: View
  speed?: number
  near?: number
  far?: number
  maxDistance?: number
  minDistance?: number
  actions?: Action[]
  detail?: (level: 'low' | 'standard' | 'photo') => void
  tick?: (frame: Frame) => void
  /** 有切換效果時，記住穩定狀態，供重返鏡位使用。 */
  state?: () => Record<string, boolean>
  restore?: (state: Record<string, boolean>) => void
}
export interface Context {
  scene: Scene
  renderer: WebGLRenderer
  signal: AbortSignal
  onDispose: (fn: () => void) => void
  report: (progress: number, title: string) => void
}
export type Build = (ctx: Context) => Artwork | Promise<Artwork>
