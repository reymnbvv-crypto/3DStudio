import type { Object3D } from 'three'
import type { ComponentType } from 'react'
import type { SceneState, XYZ } from '../engine/artwork'
import type { Explorer } from './explorer'
import type { Motion } from './physics'

export type Surface = 'stone' | 'wood' | 'soil' | 'carpet' | 'water'
export interface Floor {
  y: number
  material: Surface
  /** 不平滑的橋面、階梯或平台可讓角色跨越短落差。 */
  stepped?: boolean
  ceiling?: number
  blocked?: boolean
  zone?: string
}
export interface Position {
  x: number
  y: number
  z: number
}
/** 腳底位置，yaw 與 pitch 為 Three.js 的 YXZ 弧度。預設朝向 -Z。 */
export interface Pose extends Position {
  yaw: number
  pitch?: number
}
interface Volume {
  x: number
  z: number
  bottom: number
  top: number
  enabled?: () => boolean
}
export interface Wall extends Volume {
  kind: 'box'
  halfX: number
  halfZ: number
  rotation: number
}
export interface Trunk extends Volume {
  kind: 'circle'
  radius: number
}
export type Collider = Wall | Trunk
export const wall = (x1: number, z1: number, x2: number, z2: number, bottom = -100, top = 100): Wall => ({
  kind: 'box',
  x: (x1 + x2) / 2,
  z: (z1 + z2) / 2,
  halfX: Math.abs(x2 - x1) / 2,
  halfZ: Math.abs(z2 - z1) / 2,
  rotation: 0,
  bottom,
  top,
})
export const circle = (x: number, z: number, radius: number, bottom = -100, top = 100): Trunk => ({
  kind: 'circle',
  x,
  z,
  radius,
  bottom,
  top,
})
export interface Place {
  guard?: () => string | undefined
  name: string
  pose: Pose
}
export interface Discovery {
  id: string
  title: string
  description: string
  /** 到達地點或完成動作時留下手記。 */
  zone?: string
  action?: string
}
export interface Sound {
  type:
    | 'stream'
    | 'leaves'
    | 'room'
    | 'clock'
    | 'birds'
    | 'fire'
    | 'wind'
    | 'rain'
    | 'surf'
    | 'gulls'
    | 'horn'
    | 'radio'
    | 'shortwave'
    | 'motor'
    | 'boil'
  at: XYZ
  volume: number
  range: number
  gain?: (listener: Position) => number
  cutoff?: (listener: Position) => number
  position?: (listener: Position) => Position
}
export interface Optics {
  origin: XYZ
  orientation: () => { yaw: number; pitch: number }
  pointTo: (yaw: number, pitch: number) => void
  find: () => void
  target: string
}
export interface Artifact {
  /** 指向同一展品的完整作品，或透過光學裝置觀看原場景。 */
  workId?: string
  transcript?: string
  tilt?: number
  optics?: Optics
  /** 可能從地點直接抵達，先確保按需載入的細節已就緒。 */
  prepare?: () => void
  /** 額外擺設只借用原場景的幾何、材質，傳回的函式會在拖曳、翻面或縮放時更新。 */
  arrange?: (scene: Object3D, pivot: Object3D) => () => void
  object: Object3D
  title: string
  description: string
}
export interface Encounter {
  /** id 與 actions 對應，或用 item 提供可拿起的展示品。 */
  id: string
  label: string | (() => string)
  at: XYZ | (() => XYZ)
  reach: number
  width: number
  cue?: 'door' | 'switch' | 'pick' | 'keys' | 'ceramic' | 'paper' | 'water'
  item?: Artifact
  zones?: string[]
  guard?: (p: Position) => string | undefined
  available?: () => boolean
}
/** 遊戲進度與鏡位畫面分開。只在步行時交給作品，拍照不會攜帶私人文字。 */
export interface GameSave {
  version: number
  values: SceneState
  notes: string[]
  events?: GameEvent[]
}
export interface GameEvent {
  id: string
  actor: string
  at: number
  value: boolean | number
}
export interface WalkGame {
  /** 作品可以提供自己的遊戲選單，仍使用共用的步行場景與攝影工具。 */
  Shell?: ComponentType<{ tour: Explorer; openDebug: () => void }>
  accessibility?: {
    readonly captions: boolean
    readonly reduced: boolean
    set: (key: 'captions' | 'reduced', value: boolean) => void
  }
  accepts: (save: GameSave) => boolean
  fresh?: () => GameSave
  enter: (tour: Explorer, save?: GameSave, replacing?: boolean) => void
  leave: () => void
  save: () => GameSave
  assist?: (input: Motion, dt: number) => void
  stopAssist?: () => void
  openNotebook?: () => void
  Status?: ComponentType<{ tour: Explorer; open: () => void; hidden?: boolean }>
  Notebook?: ComponentType<{ tour: Explorer; close: () => void }>
}
export interface World {
  game?: WalkGame
  start: Pose
  limits: { minX: number; maxX: number; minZ: number; maxZ: number }
  colliders: Collider[]
  /** 同一區域存在多層地板時，用腳底高度決定當前樓層。 */
  floor: (x: number, z: number, feetY: number) => Floor
  /** 漲潮等環境變化蓋過最後的安全落點時，優先就近回到高地。 */
  refuge?: (p: Position) => Position
  encounters?: Encounter[]
  fallLimit?: number
  places?: Place[]
  sounds?: Sound[]
  discoveries?: Discovery[]
}
