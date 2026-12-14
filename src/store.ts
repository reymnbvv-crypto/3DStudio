import { useSyncExternalStore } from 'react'
import { emptyCollection, readCollection, type Collection } from './gallery/personal'
import { defaults, readSettings, type Settings } from './settingsData'
export { profiles, defaults, profileNames, readSettings, type Profile, type Settings } from './settingsData'
export interface Local extends Collection {
  settings: Settings
}
export const localKey = '3dstudio:v1'
function read(): Local {
  try {
    const saved = JSON.parse(localStorage.getItem(localKey) || '{}')
    return { ...readCollection(saved), settings: readSettings(saved.settings) }
  } catch {
    return { ...emptyCollection, settings: defaults }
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
    localStorage.setItem(localKey, JSON.stringify(data))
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
export function reloadLocal() {
  data = read()
  emit()
}
window.addEventListener('storage', (e) => {
  if (e.key === localKey || e.key === null) reloadLocal()
})
