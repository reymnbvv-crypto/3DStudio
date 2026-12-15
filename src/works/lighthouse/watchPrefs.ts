import { useSyncExternalStore } from 'react'

import {
  actions,
  names,
  readWatchPrefs,
  watchKeys,
  watchPrefsKey,
  type WatchAction,
  type WatchPrefs,
} from './watchPrefsData.ts'
export * from './watchPrefsData.ts'

function read() {
  try {
    return readWatchPrefs(JSON.parse(localStorage.getItem(watchPrefsKey) || '{}'))
  } catch {
    return readWatchPrefs({})
  }
}
let prefs = read()
const listeners = new Set<() => void>()
function subscribe(fn: () => void) {
  listeners.add(fn)
  return () => listeners.delete(fn)
}
export const getWatchPrefs = () => prefs
export const useWatchPrefs = () => useSyncExternalStore(subscribe, getWatchPrefs)
let unsaved = false
export const watchPrefsUnsaved = () => unsaved
export function setWatchPrefs(patch: Partial<WatchPrefs>) {
  prefs = readWatchPrefs({ ...prefs, ...patch })
  try {
    localStorage.setItem(watchPrefsKey, JSON.stringify(prefs))
    unsaved = false
  } catch {
    unsaved = true
  }
  listeners.forEach((fn) => fn())
}

export function watchCode(code: string): string {
  return actions.find((k) => prefs.bindings[k] === code) ?? (Object.hasOwn(watchKeys, code) ? '' : code)
}
export function keyLabel(code: string): string {
  const key = Object.hasOwn(watchKeys, code) ? prefs.bindings[code as WatchAction] : code
  return Object.hasOwn(names, key)
    ? names[key]
    : key.replace(/^(?:Key|Digit)/, '').replace('Numpad', '數字鍵 ')
}

if (typeof window !== 'undefined')
  window.addEventListener('3dstudio:restored', () => {
    prefs = read()
    unsaved = false
    listeners.forEach((fn) => fn())
  })
