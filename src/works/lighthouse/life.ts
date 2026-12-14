import type { GameSave } from '../../explore/world.ts'
import type { SceneState } from '../../engine/artwork.ts'
import { firstFront, progress, validForecast, minutesPerSecond } from './forecast.ts'
import { fill, brewing, spots, beds, remaining } from './routine.ts'
import { validGame } from '../../explore/journal.ts'
export { minutesPerSecond }

export const doors = [
  'front',
  'study',
  'bedroom',
  'bath',
  'shed',
  'glasshouse',
  'tower',
  'balcony',
] as const
export type Door = (typeof doors)[number]
export const starts = {
  ...firstFront,
  minutes: 16 * 60 + 20,
  elapsed: 0,
  elapsedError: 0,
  reduced: false,
  lamp: false,
  beacon: false,
  beaconAt: 0,
  rotor: 0,
  fire: true,
  window: false,
  radio: false,
  burner: false,
  brewAt: -1,
  drawer: false,
  key: false,
  pail: false,
  laundry: true,
  retreat: false,
  tomatoes: -1,
  herbs: -1,
  cabbage: -1,
  leeks: -1,
  beets: -1,
  carrots: -1,
  captions: true,
  lastDrink: -1,
  coffee: -1,
  cup: 0,
  jug: 0,
  carrying: 0,
  front: false,
  study: true,
  bedroom: true,
  bath: false,
  shed: false,
  glasshouse: false,
  tower: false,
  balcony: false,
}
export type Life = typeof starts
export function isSave(s: GameSave) {
  if (!validGame(s) || s.version !== 1) return false
  const l = s.values as Life
  return (
    Object.entries(starts).every(([k, v]) => typeof s.values[k] === typeof v) &&
    l.minutes >= starts.minutes &&
    l.minutes < 1e9 &&
    l.elapsed >= 0 &&
    Math.abs(l.elapsedError) < 0.00001 &&
    Math.abs(l.minutes - starts.minutes - l.elapsed * minutesPerSecond) < 0.00001 &&
    validIndex(l.cup, spots.length - 1) &&
    validIndex(l.jug, spots.length - 1) &&
    validIndex(l.carrying, 2) &&
    [l.brewAt, l.coffee, l.lastDrink, ...beds.map((b) => l[b])].every(
      (v) => v === -1 || (v >= starts.minutes && v <= l.minutes),
    ) &&
    (!l.pail || (!l.carrying && !l.burner)) &&
    (!l.burner ||
      (l.brewAt >= 0 && l.minutes - l.brewAt < brewing && l.coffee < 0 && !l.cup && !l.carrying)) &&
    l.beaconAt >= 0 &&
    l.beaconAt <= l.elapsed &&
    Math.abs(l.rotor) < 1e10 &&
    (!s.events || s.events.every((e) => e.at <= l.minutes)) &&
    validForecast(l)
  )
}

function validIndex(n: unknown, max: number) {
  return typeof n === 'number' && Number.isInteger(n) && n >= 0 && n <= max
}
export function restoreLife(life: Life, input: SceneState) {
  const dest: SceneState = life
  for (const [k, v] of Object.entries(starts)) {
    const n = input[k]
    dest[k] = typeof n === typeof v && (typeof v === 'boolean' || Number.isFinite(n)) ? n : v
  }
  life.minutes = Math.max(0, life.minutes) % 1e10
  life.elapsed = Math.max(0, life.elapsed) % 1e10
  if (!validIndex(life.cup, spots.length - 1)) life.cup = 0
  if (!validIndex(life.jug, spots.length - 1)) life.jug = 0
  if (!validIndex(life.carrying, 2)) life.carrying = 0
}
export const gameDay = (l: Life) => 1 + Math.floor(l.minutes / 1440)
export const hour = (l: Life) => (l.minutes / 60) % 24
export const timeText = (mins: number) =>
  String(Math.floor(mins / 60) % 24).padStart(2, '0') + ':' + String(Math.floor(mins) % 60).padStart(2, '0')
export function advance(l: Life, seconds: number) {
  if (seconds <= 0 || !Number.isFinite(seconds)) return
  // 保留浮點殘差，避免更新步長改變時，跨過整分的時間落到下一幀。
  const add = seconds - l.elapsedError
  const total = l.elapsed + add
  l.elapsedError = total - l.elapsed - add
  l.elapsed = total
  const minutes = starts.minutes + total * minutesPerSecond
  const integer = Math.round(minutes)
  l.minutes = Math.abs(integer - minutes) < 1e-8 ? integer : minutes
  progress(l, l.minutes)
  fill(l)
}
export function until(l: Life, target: number) {
  const d = target - (l.minutes % 1440)
  advance(l, (d > 0 ? d : 1440 + d) / minutesPerSecond)
}
export function nextClock(now: number, minute: number) {
  const d = minute - (now % 1440)
  return Math.round(now + (d > 0 ? d : 1440 + d))
}
export function sleep(l: Life) {
  until(l, 6 * 60 + 30)
  l.burner = false
}
export const warmth = (l: Life) => (l.coffee < 0 ? 0 : remaining(l.minutes, l.coffee + 37) / 37)
export const coffeeName = (l: Life) =>
  l.coffee < 0 ? '空杯' : warmth(l) > 0.6 ? '熱咖啡' : warmth(l) > 0 ? '溫咖啡' : '涼咖啡'
export const calendarDate = (minutes: number) => new Date(Date.UTC(1998, 8, 1 + Math.floor(minutes / 1440)))
export function dateText(minutes: number) {
  const date = calendarDate(minutes)
  return date.getUTCMonth() + 1 + ' 月 ' + date.getUTCDate() + ' 日'
}
