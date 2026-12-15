import type { Work } from '../catalog'
import type { SceneState } from '../engine/artwork'
import type { GameSave, GameEvent, Pose, WalkGame } from './world'

export interface Journal {
  version: string
  pose: Pose
  scene: SceneState
  found: string[]
  game?: GameSave
  savedAt?: number
  zone?: string
}
export const journalKey = (id: string) => '3dstudio:walk:' + id
export const previousKey = (id: string) => '3dstudio:previous:' + id
export const damagedKey = (id: string) => '3dstudio:unreadable:' + id
const validName = (v: unknown) => typeof v === 'string' && /^[a-z0-9_.-]{1,64}$/i.test(v)
export function validEvents(events: unknown): events is GameEvent[] {
  return (
    Array.isArray(events) &&
    events.length <= 512 &&
    events.every(
      (e) =>
        e &&
        validName(e.id) &&
        validName(e.actor) &&
        Number.isFinite(e.at) &&
        e.at >= 0 &&
        e.at < 1e10 &&
        (typeof e.value === 'boolean' || Number.isFinite(e.value)),
    )
  )
}
export function validGame(g: GameSave) {
  return (
    !!g &&
    Number.isSafeInteger(g.version) &&
    g.version >= 0 &&
    Array.isArray(g.notes) &&
    g.notes.length <= 500 &&
    g.notes.every((n) => typeof n === 'string' && n.length <= 4096 && !!n.trim()) &&
    (g.events === undefined || validEvents(g.events)) &&
    !!g.values &&
    typeof g.values === 'object' &&
    !Array.isArray(g.values) &&
    validScene(g.values)
  )
}
function validScene(data: unknown) {
  return (
    data &&
    typeof data === 'object' &&
    !Array.isArray(data) &&
    Object.keys(data).length <= 1024 &&
    Object.entries(data).every(
      ([k, v]) =>
        k &&
        k.length <= 128 &&
        !['__proto__', 'constructor', 'prototype'].includes(k) &&
        (typeof v === 'boolean' || (typeof v === 'number' && Number.isFinite(v) && Math.abs(v) <= 1e12)),
    )
  )
}

export function validJournal(entry: Journal) {
  if (
    typeof entry?.version !== 'string' ||
    !/^\d+\.\d+\.\d+$/.test(entry.version) ||
    (entry.savedAt !== undefined &&
      (!Number.isSafeInteger(entry.savedAt) || entry.savedAt < 0 || entry.savedAt > 8640000000000000)) ||
    (entry.zone !== undefined &&
      (typeof entry.zone !== 'string' || !entry.zone.trim() || entry.zone.length > 160)) ||
    !Array.isArray(entry.found) ||
    !entry.pose ||
    entry.found.length > 10000 ||
    entry.found.some((n: unknown) => typeof n !== 'string' || !n || n.length > 160)
  )
    return false
  const p = entry.pose
  if (![p.x, p.y, p.z, p.yaw, p.pitch ?? 0].every((n) => Number.isFinite(n) && Math.abs(n) <= 1e6))
    return false
  return !!validScene(entry.scene) && (entry.game === undefined || validGame(entry.game))
}

/** 大廳只需讀取進度，不引入 Three.js 或實際場景。 */
export function readJournal(work: Work, previous = false): Journal | undefined {
  try {
    const entry = JSON.parse(localStorage.getItem((previous ? previousKey : journalKey)(work.id)) ?? 'null')
    if (validJournal(entry) && (entry.version === work.version || entry.game)) return entry
  } catch {
    // 使用者可以關閉本機儲存，仍然可以開始新的探索。
    return
  }
}

/** 遊戲進度另有格式版號，由作品判斷舊版資料是否可用。一般手記仍依作品版號載入。 */
export function resumeGame(
  work: Work,
  accepts: WalkGame['accepts'],
): { entry?: Journal; message?: string } {
  const current = readJournal(work)
  if (current?.game && accepts(current.game)) return { entry: current }
  const previous = readJournal(work, true)
  if (previous?.game && accepts(previous.game))
    return { entry: previous, message: '最近的存檔無法讀取，已找回上一份進度。' }
  try {
    if (
      localStorage.getItem(journalKey(work.id)) !== null ||
      localStorage.getItem(previousKey(work.id)) !== null
    )
      return { message: '沒有可讀取的進度。這次從起點開始，無法讀取的資料會另外保留。' }
  } catch {
    /* 無法存取時仍可進入遊戲。 */
  }
  return {}
}

/** 先備份再換檔。第二次寫入失敗時，原本最新的進度仍然可讀。 */
export function saveGame(work: Work, entry: Journal, accepts: WalkGame['accepts']) {
  if (!validJournal(entry) || !entry.game || !accepts(entry.game)) throw Error('遊戲資料不完整')
  const key = journalKey(work.id)
  const raw = JSON.stringify(entry)
  const original = localStorage.getItem(key)
  if (original === raw) return entry.savedAt
  const current = readJournal(work)
  if (current?.game && accepts(current.game)) {
    // 暫停、離場和切換分頁可能重複儲存，不要只因時間戳改變就蓋掉前一份。
    if (current.savedAt && JSON.stringify({ ...current, savedAt: entry.savedAt }) === raw)
      return current.savedAt
    localStorage.setItem(previousKey(work.id), JSON.stringify(current))
  } else {
    const previous = readJournal(work, true)
    const badCopy =
      !previous?.game || !accepts(previous.game) ? localStorage.getItem(previousKey(work.id)) : null
    if (original !== null || badCopy !== null) {
      localStorage.setItem(damagedKey(work.id), JSON.stringify({ current: original, previous: badCopy }))
    }
  }
  localStorage.setItem(key, raw)
  return entry.savedAt
}
