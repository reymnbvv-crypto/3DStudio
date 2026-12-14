import { originalEffects, richEffects, readEffects, type Effects } from './engine/effects.ts'

export const profiles = {
  low: { density: 0.75, shadow: 0, filter: 1, effects: originalEffects },
  balanced: { density: 1, shadow: 1024, filter: 4, effects: { ...originalEffects, soft: true } },
  high: { density: 1.5, shadow: 2048, filter: 8, effects: { ...richEffects, ao: false } },
  ultra: { density: 2, shadow: 4096, filter: 16, effects: richEffects },
} as const
export type Profile = keyof typeof profiles
export const profileNames: Record<Profile, string> = {
  low: '低',
  balanced: '中',
  high: '高',
  ultra: '極致',
}
export interface Settings {
  effects: Effects
  quality: Profile | 'custom'
  density: number
  shadow: number
  filter: number
  sensitivity: number
  invert: boolean
  motion: boolean
  showHints: boolean
  walkSpeed: number
  bob: number
  sound: boolean
  volume: number
}
const defaultProfile: Profile =
  typeof window !== 'undefined' && window.matchMedia('(pointer:coarse)').matches ? 'balanced' : 'high'
export const defaults: Settings = {
  quality: defaultProfile,
  ...profiles[defaultProfile],
  sensitivity: 1,
  invert: false,
  motion: typeof window === 'undefined' || !window.matchMedia('(prefers-reduced-motion:reduce)').matches,
  showHints: true,
  walkSpeed: 1,
  bob: 45,
  sound: false,
  volume: 50,
}

/** 偏好來自本機或使用者選取的備份，逐欄驗證，避免任意數值進入渲染器。 */
export function readSettings(input: unknown): Settings {
  const source = (input && typeof input === 'object' ? input : {}) as Partial<Settings>
  const candidate = source.quality
  const quality =
    candidate === 'custom' || (typeof candidate === 'string' && Object.hasOwn(profiles, candidate))
      ? candidate
      : defaultProfile
  const baseline = quality === 'custom' ? defaults : profiles[quality]
  const value = (n: unknown, min: number, max: number, fallback: number) =>
    typeof n === 'number' && Number.isFinite(n) && n >= min && n <= max ? n : fallback
  const flag = (n: unknown, fallback: boolean) => (typeof n === 'boolean' ? n : fallback)
  return {
    quality,
    density: value(source.density, 0.5, 2, baseline.density),
    shadow:
      source.shadow !== undefined && [0, 512, 1024, 2048, 4096].includes(source.shadow)
        ? source.shadow
        : baseline.shadow,
    filter:
      source.filter !== undefined && [1, 2, 4, 8, 16].includes(source.filter)
        ? source.filter
        : baseline.filter,
    effects: readEffects(source.effects, quality === 'custom' ? originalEffects : baseline.effects),
    sensitivity: value(source.sensitivity, 0.2, 2.5, defaults.sensitivity),
    invert: flag(source.invert, defaults.invert),
    motion: flag(source.motion, defaults.motion),
    showHints: flag(source.showHints, defaults.showHints),
    walkSpeed: value(source.walkSpeed, 0.5, 2, defaults.walkSpeed),
    bob: value(source.bob, 0, 100, defaults.bob),
    sound: flag(source.sound, defaults.sound),
    volume: value(source.volume, 0, 100, defaults.volume),
  }
}
