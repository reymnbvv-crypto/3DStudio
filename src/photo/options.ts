import type { Lighting } from './recipe'
import type { Effects } from '../engine/effects'
import type { SceneState, View } from '../engine/artwork'

export const ratios = {
  '16:9': 16 / 9,
  '3:2': 3 / 2,
  '4:3': 4 / 3,
  '1:1': 1,
  '21:9': 21 / 9,
  '4:5': 4 / 5,
  '9:16': 9 / 16,
}
export const guides = { off: '無', thirds: '三分法', golden: '黃金比例', center: '中心十字' }
export const looks = {
  natural: '原色',
  cinema: '電影',
  warm: '暖調',
  cool: '冷調',
  film: '柔霧底片',
  silver: '銀鹽黑白',
  mono: '黑白',
}
export const sizes = { quick: 960, hd: 1920, qhd: 2560, uhd: 3840, eight: 7680 }
export const sampleCounts = [1, 4, 8, 16, 32, 64]
export interface Options {
  effects?: Effects
  lights?: Lighting
  lens?: 'screen' | 'aperture'
  ratio: keyof typeof ratios
  size: keyof typeof sizes | 'custom'
  edge: number
  samples: number
  format: 'png' | 'jpeg'
  focal: number
  roll: number
  depth: number
  focus: number
  ev: number
  warmth: number
  contrast: number
  saturation: number
  vignette: number
  look: keyof typeof looks
  grid: keyof typeof guides
}
export const baseOptions: Options = {
  ratio: '16:9',
  lens: 'screen',
  size: 'hd',
  edge: 1920,
  samples: 4,
  format: 'png',
  focal: 35,
  roll: 0,
  depth: 0,
  focus: 2,
  ev: 0,
  warmth: 0,
  contrast: 0,
  saturation: 0,
  vignette: 0,
  look: 'natural',
  grid: 'thirds',
}
export interface Shot {
  view: View
  scene: SceneState
  time: number
  options: Options
}
export interface PhotoRecord {
  id: string
  workId: string
  title: string
  version: string
  created: number
  width: number
  height: number
  bytes: number
  preview: Blob
  starred?: boolean
  category?: string
  shot: Shot
}
export interface Photo extends PhotoRecord {
  original: Blob
}

export const dims = (s: Options) => {
  const a = ratios[s.ratio],
    edge = s.size === 'custom' ? s.edge : sizes[s.size]
  return { width: Math.round(Math.min(1, a) * edge), height: Math.round(Math.min(1, 1 / a) * edge) }
}
export function checkDimensions(width: number, height: number, samples: number, maxPixels = 34_000_000) {
  if (
    !Number.isInteger(width) ||
    !Number.isInteger(height) ||
    Math.min(width, height) < 64 ||
    Math.max(width, height) > 8192
  )
    throw Error('照片每邊需介於 64 到 8192 像素。')
  if (width * height > maxPixels) throw Error('超出裝置的照片像素預算，請縮小尺寸或調整比例。')
  if (!sampleCounts.includes(samples)) throw Error('不支援的採樣次數。')
}
/** 切換到預設時保留有效的自訂值，清掉還沒輸入完或超出範圍的舊值。 */
export function presetEdge(size: Options['size'], edge: number) {
  return size !== 'custom' && (!Number.isInteger(edge) || edge < 64 || edge > 8192) ? sizes[size] : edge
}

/** 舊版允許在尺寸尚未填好時儲存書籤。只調整重拍用的尺寸，原圖保持原樣。 */
export function reopenShot(shot: Shot): Shot {
  const o = shot.options
  if (!Number.isFinite(o.edge) || (o.size !== 'custom' && o.size !== 'eight')) return shot
  const options = { ...o, edge: Math.round(o.edge) }
  const { width, height } = dims(options)
  try {
    checkDimensions(width, height, options.samples)
  } catch {
    options.size = 'quick'
    options.edge = sizes.quick
  }
  return { ...shot, options }
}
export function lensFov(focal: number, ratio: number) {
  return (360 / Math.PI) * Math.atan(18 / (Math.max(1, ratio) * focal))
}
export function focalFromFov(fov: number, ratio: number) {
  return 18 / (Math.tan((fov * Math.PI) / 360) * Math.max(1, ratio))
}

/** Hammersley 取樣，兩軸的平均偏移為零，單次採樣固定在像素中心。 */
export function jitter(i: number, n: number): [number, number] {
  let inverse = 0
  for (let k = i, w = 0.5; k > 0; k >>= 1, w *= 0.5) inverse += (k & 1) * w
  return [(i + 0.5) / n - 0.5, inverse + 0.5 / n - 0.5]
}

export interface Tile {
  x: number
  y: number
  w: number
  h: number
}
export function tiles(width: number, height: number, maxSide: number) {
  const list: Tile[] = []
  const columns = Math.ceil(width / maxSide),
    rows = Math.ceil(height / maxSide)
  const w = Math.ceil(width / columns),
    h = Math.ceil(height / rows)
  for (let y = 0; y < height; y += h)
    for (let x = 0; x < width; x += w)
      list.push({ x, y, w: Math.min(w, width - x), h: Math.min(h, height - y) })
  return list
}

export const seconds = (value: number) =>
  value < 60
    ? Math.ceil(value) + ' 秒'
    : value < 3600
      ? Math.ceil(value / 60) + ' 分鐘'
      : (value / 3600).toFixed(1) + ' 小時'
export const fileSize = (bytes: number) =>
  bytes < 1048576 ? Math.ceil(bytes / 1024) + ' KB' : (bytes / 1048576).toFixed(1) + ' MB'
