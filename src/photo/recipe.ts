import { readEffects, originalEffects } from '../engine/effects.ts'
import type { SceneState, XYZ } from '../engine/artwork'
import {
  checkDimensions,
  dims,
  guides,
  looks,
  presetEdge,
  ratios,
  sizes,
  type Options,
  type Shot,
} from './options.ts'

export interface Lighting {
  enabled: boolean
  key: number
  fill: number
  rim: number
  turn: number
  warmth: number
}
export const basicLighting: Lighting = { enabled: false, key: 75, fill: 25, rim: 85, turn: 0, warmth: 16 }
const kind = '3d-studio-shot'
export const recipeLimit = 128 * 1024

function invalid(): never {
  throw Error('鏡位資料不完整或超出範圍。')
}
function numeric(value: unknown, min: number, max: number) {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < min || value > max) invalid()
  return value
}
function entry<K extends string>(items: Record<K, unknown>, value: unknown) {
  if (typeof value !== 'string' || !Object.hasOwn(items, value)) invalid()
  return value as K
}
function object(value: unknown) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) invalid()
  return value as Record<string, unknown>
}
function xyz(value: unknown): XYZ {
  if (!Array.isArray(value) || value.length !== 3) invalid()
  return value.map((n) => numeric(n, -1e6, 1e6)) as XYZ
}
function lights(value: unknown): Lighting {
  if (value === undefined) return { ...basicLighting }
  const l = object(value)
  if (typeof l.enabled !== 'boolean') invalid()
  return {
    enabled: l.enabled,
    key: numeric(l.key, 0, 200),
    fill: numeric(l.fill, 0, 200),
    rim: numeric(l.rim, 0, 200),
    turn: numeric(l.turn, -180, 180),
    warmth: numeric(l.warmth, -100, 100),
  }
}
/** 只接受作品的純量狀態，避免匯入時覆蓋方法或設定原型。 */
export function readScene(value: unknown): SceneState {
  const data = Object.entries(object(value))
  if (data.length > 1024) invalid()
  for (const [key, v] of data) {
    if (!key || key.length > 128 || ['__proto__', 'constructor', 'prototype'].includes(key)) invalid()
    if (typeof v !== 'boolean') numeric(v, -1e12, 1e12)
  }
  return Object.fromEntries(data) as SceneState
}

/** 鏡位檔和備份共用驗證。既有書籤缺少燈具及光圈模式時採用舊效果。 */
export function readShot(value: unknown, source: 'recipe' | 'photo' = 'recipe'): Shot {
  const shot = object(value),
    v = object(shot.view),
    o = object(shot.options)
  const eye = xyz(v.eye),
    at = xyz(v.at)
  if (eye.every((n, i) => n === at[i])) invalid()
  const size = entry({ ...sizes, custom: 0 }, o.size)
  if (typeof o.edge !== 'number' || !Number.isFinite(o.edge)) invalid()
  // 舊版照片可能以小數長邊分別四捨五入寬、高。相簿還會比對原圖實際尺寸。
  const settings = {
    effects: readEffects(o.effects, originalEffects),
    ratio: entry(ratios, o.ratio),
    size,
    edge: numeric(presetEdge(size, o.edge), 0, source === 'photo' ? 8192.5 : 8192),
    samples: numeric(o.samples, 1, 64),
    format: entry({ png: 1, jpeg: 1 }, o.format),
    focal: numeric(o.focal, 8, 1200),
    roll: numeric(o.roll, -90, 90),
    depth: numeric(o.depth, 0, 100),
    focus: numeric(o.focus, 0.000001, 1e6),
    ev: numeric(o.ev, -3, 3),
    warmth: numeric(o.warmth, -100, 100),
    contrast: numeric(o.contrast, -100, 100),
    saturation: numeric(o.saturation, -100, 100),
    vignette: numeric(o.vignette, 0, 100),
    look: entry(looks, o.look),
    grid: entry(guides, o.grid),
    lights: lights(o.lights),
    lens: entry({ screen: 0, aperture: 1 }, o.lens ?? 'screen'),
  } satisfies Options
  const { width, height } = dims(settings)
  checkDimensions(width, height, settings.samples)
  if (source !== 'photo' && size === 'custom' && !Number.isInteger(settings.edge)) invalid()
  return {
    view: {
      eye,
      at,
      name: typeof v.name === 'string' ? v.name.slice(0, 100) : '匯入鏡位',
      fov: v.fov === undefined ? 50 : numeric(v.fov, 0.01, 179.99),
    },
    scene: readScene(shot.scene),
    time: numeric(shot.time, 0, 1e10),
    options: settings,
  }
}
export function encodeRecipe(work: { id: string; version: string }, shot: Shot) {
  const data = JSON.stringify(
    { kind, schema: 1, workId: work.id, version: work.version, shot: readShot(shot) },
    null,
    2,
  )
  if (new TextEncoder().encode(data).length > recipeLimit) throw Error('鏡位資料超過 128 KB。')
  return data
}
export function decodeRecipe(text: string, work: { id: string; version: string }) {
  if (new TextEncoder().encode(text).length > recipeLimit) throw Error('鏡位資料超過 128 KB。')
  let raw: unknown
  try {
    raw = JSON.parse(text)
  } catch {
    throw Error('請選擇 3D Studio 的 JSON 鏡位檔。')
  }
  const data = object(raw)
  if (data.kind !== kind || data.schema !== 1) throw Error('不支援這份鏡位檔的格式或版本。')
  if (data.workId !== work.id) throw Error('這份鏡位屬於其他作品，請先進入對應作品。')
  if (data.version !== work.version) throw Error('作品版本不同，無法精確重現這份鏡位。')
  return readShot(data.shot)
}
