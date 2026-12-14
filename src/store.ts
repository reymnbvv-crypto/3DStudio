import { useSyncExternalStore } from 'react'
import { originalEffects, richEffects, readEffects, type Effects } from './engine/effects'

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
export interface Local {
  favorites: string[]
  recent: string[]
  settings: Settings
}
const key = '3dstudio:v1'
export function readSettings(source?: Partial<Settings>): Settings {
  const q = source?.quality ?? defaultProfile
  const profile =
    q === 'custom' ? undefined : Object.hasOwn(profiles, q) ? profiles[q] : profiles[defaultProfile]
  return {
    ...defaults,
    ...profile,
    ...source,
    effects: readEffects(source?.effects, profile?.effects ?? originalEffects),
  }
}
function read(): Local {
  const init: Local = { favorites: [], recent: [], settings: defaults }
  try {
    const saved = JSON.parse(localStorage.getItem(key) || '{}')
    return {
      favorites: Array.isArray(saved.favorites) ? saved.favorites : init.favorites,
      recent: Array.isArray(saved.recent) ? saved.recent : init.recent,
      settings: readSettings(saved.settings),
    }
  } catch {
    return init
  }
}
let data = read()
const listeners = new Set<() => void>()
function emit() {
  listeners.forEach((fn) => fn())
}
export function write(changes: Partial<Local>) {
  data = { ...data, ...changes }
  try {
    localStorage.setItem(key, JSON.stringify(data))
  } catch {
    notify('無法存取本機空間，變更只保留到關閉頁面。')
  }
  emit()
}
export function configure(changes: Partial<Settings>) {
  write({ settings: { ...data.settings, ...changes } })
}
export const store = () => data
export function subscribe(fn: () => void) {
  listeners.add(fn)
  return () => {
    listeners.delete(fn)
  }
}
export const useLocal = () => useSyncExternalStore(subscribe, store)
export function toggleFavorite(id: string) {
  const old = data.favorites
  write({ favorites: old.includes(id) ? old.filter((x) => x !== id) : [id, ...old] })
}
export function remember(id: string) {
  write({ recent: [id, ...data.recent.filter((x) => x !== id)].slice(0, 40) })
}
export const alerts = new EventTarget()
export function notify(message: string) {
  alerts.dispatchEvent(new CustomEvent('message', { detail: message }))
}
window.addEventListener('storage', (e) => {
  if (e.key === key || e.key === null) {
    data = read()
    emit()
  }
})
