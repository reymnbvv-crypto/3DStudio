import type { Parameter, SceneState } from '../engine/artwork.ts'

export const skies = ['晴朗', '多雲', '濃霧', '雨天', '下雪'] as const
export const particles = ['無', '微塵', '螢火蟲', '落葉', '花瓣'] as const
export interface Climate {
  hour: number
  cycle: boolean
  wind: number
  sky: number
  scatter: number
  mist: number
}
export const weatherDefaults: Climate = {
  hour: 17.25,
  cycle: false,
  wind: 30,
  sky: 0,
  scatter: 1,
  mist: 35,
}
const clamp = (n: number, max: number) => Math.max(0, Math.min(max, n))
const valid = (n: unknown, initial: number, max: number) =>
  typeof n === 'number' && Number.isFinite(n) ? clamp(n, max) : initial
export function readWeather(s: SceneState, d = weatherDefaults): Climate {
  return {
    hour: valid(s.hour, d.hour, 24) % 24,
    cycle: typeof s.cycle === 'boolean' ? s.cycle : d.cycle,
    wind: valid(s.wind, d.wind, 100),
    sky: Math.round(valid(s.sky, d.sky, skies.length - 1)),
    scatter: Math.round(valid(s.scatter, d.scatter, particles.length - 1)),
    mist: valid(s.mist, d.mist, 100),
  }
}
export function clock(hour: number) {
  const m = Math.round(hour * 60) % 1440
  return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0')
}
export const smooth = (x: number, low: number, high: number) => {
  const t = clamp((x - low) / (high - low), 1)
  return t * t * (3 - 2 * t)
}
/** 美術化的東升西落。六點日出、十八點日落，方位可隨場景旋轉。 */
export function daylight(w: Climate, azimuth = 0) {
  const p = ((w.hour - 6) * Math.PI) / 12
  const h = Math.sin(p),
    v = Math.cos(p),
    a = azimuth + 0.42
  const x = Math.sin(a) * v - 0.5 * Math.cos(a) * h
  const z = Math.cos(a) * v + 0.5 * Math.sin(a) * h
  const y = h * Math.sqrt(0.75)
  const day = smooth(h, -0.17, 0.21)
  const twilight = 1 - smooth(Math.abs(h - 0.03), 0.015, 0.4)
  const veil = [0, 0.48, 0.78, 0.88, 0.67][w.sky]
  const haze = [0, 0.25, 4, 1.2, 1.85][w.sky]
  return { x, y, z, day, twilight, veil, haze }
}
export function weatherParameters(w: Climate): Parameter[] {
  const list: Parameter[] = [
    {
      kind: 'range',
      section: '天空與時間',
      label: '時間',
      get: () => w.hour,
      set: (n) => {
        w.hour = n
        w.cycle = false
      },
      min: 0,
      max: 23.99,
      step: 0.01,
      display: clock,
      presets: { 清晨: 6.3, 正午: 12, 黃昏: 17.5, 星夜: 22 },
    },
    {
      kind: 'toggle',
      label: '日夜循環',
      get: () => Number(w.cycle),
      set: (n) => {
        w.cycle = !!n
      },
    },
    {
      kind: 'choice',
      section: '天候',
      label: '天氣',
      choices: skies,
      get: () => w.sky,
      set: (n) => {
        w.sky = n
      },
    },
    {
      kind: 'range',
      label: '風力',
      get: () => w.wind,
      set: (n) => {
        w.wind = n
      },
      min: 0,
      max: 100,
      unit: '%',
    },
    {
      kind: 'range',
      label: '霧氣',
      get: () => w.mist,
      set: (n) => {
        w.mist = n
      },
      min: 0,
      max: 100,
      unit: '%',
    },
    {
      kind: 'choice',
      label: '飄散物',
      choices: particles,
      get: () => w.scatter,
      set: (n) => {
        w.scatter = n
      },
    },
  ]
  return list.map((p) => ({ ...p, photo: p.kind !== 'toggle' }))
}
