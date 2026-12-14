import type { Object3D, PerspectiveCamera, Scene, WebGLRenderer } from 'three'

import type { World } from '../explore/world'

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
  walkOnly?: boolean
  /** 指定可直接點選的節點。省略時僅由互動面板或步行目標觸發。 */
  object?: Object3D
  focus?: View
  active?: () => boolean
  run: () => void
}
export type SceneState = Record<string, boolean | number>
/** 數值及選項由作品管理，同一組控制器可給互動面板與靜態攝影使用。 */
export type Parameter = {
  label: string
  get: () => number
  set: (value: number) => void
  section?: string
  photo?: boolean
} & (
  | {
      kind: 'range'
      min: number
      max: number
      step?: number
      unit?: string
      display?: (value: number) => string
      presets?: Record<string, number>
    }
  | { kind: 'choice'; choices: readonly string[] }
  | { kind: 'toggle' }
)

export interface Artwork {
  parameters?: Parameter[]
  views: View[]
  onView?: (index: number) => void
  hero?: View
  cover?: View
  speed?: number
  near?: number
  far?: number
  maxDistance?: number
  minDistance?: number
  world?: World
  actions?: Action[]
  /** F3 編輯與離線統計時載入並保留所有分區。 */
  pinSections?: (on: boolean) => void
  detail?: (level: 'low' | 'standard' | 'photo') => void
  tick?: (frame: Frame) => void
  /** 一般切換取目標狀態，攝影定格時另保存動態物件的當下角度。 */
  state?: (freeze?: boolean) => SceneState
  restore?: (state: SceneState) => void
}
export interface Context {
  scene: Scene
  renderer: WebGLRenderer
  signal: AbortSignal
  onDispose: (fn: () => void) => void
  report: (progress: number, title: string) => void
}
export type Build = (ctx: Context) => Artwork | Promise<Artwork>
