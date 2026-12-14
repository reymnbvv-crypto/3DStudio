import type { XYZ } from '../../engine/artwork.ts'
import type { Life } from './life.ts'
import { house } from './island.ts'

export const spots: { id: string; name: string; cup: XYZ; jug: XYZ; rotation: number }[] = [
  {
    id: 'counter',
    name: '爐邊檯面',
    cup: [-9.548, house + 0.951, 5.698],
    jug: [-9.878, house + 0.951, 5.898],
    rotation: Math.PI,
  },
  {
    id: 'table',
    name: '西窗餐桌',
    cup: [-12.05, house + 0.79, 3.735],
    jug: [-12.294, house + 0.79, 3.623],
    rotation: 1.57,
  },
  {
    id: 'sill',
    name: '西窗窗台',
    cup: [-12.72, house + 0.908, 3.243],
    jug: [-12.717, house + 0.908, 3.971],
    rotation: 1.57,
  },
  {
    id: 'hearth',
    name: '爐火旁茶几',
    cup: [-2.459, house + 0.514, 3.771],
    jug: [-2.319, house + 0.514, 3.506],
    rotation: 2.32,
  },
  {
    id: 'pantry',
    name: '杯櫃',
    cup: [-12.398, house + 0.982, 0.744],
    jug: [-12.573, house + 0.982, 0.644],
    rotation: 1.57,
  },
  {
    id: 'bench',
    name: '工具間工作檯',
    cup: [6.361, house + 0.912, 9.653],
    jug: [6.648, house + 0.912, 9.601],
    rotation: 0.14,
  },
  {
    id: 'sink',
    name: '水槽邊',
    cup: [-11.123, house + 0.91, -1.705],
    jug: [-11.034, house + 0.91, -1.942],
    rotation: 0,
  },
]
export type Vessel = 'cup' | 'jug'
export const code = (item: Vessel) => (item === 'cup' ? 1 : 2)
export const vessel = (life: Life): Vessel | undefined =>
  life.carrying === 1 ? 'cup' : life.carrying === 2 ? 'jug' : undefined
export const surface = (l: Life, item: Vessel) => spots[l[item]] ?? spots[0]
export function anchor(l: Life, item: Vessel): XYZ {
  const [x, y, z] = surface(l, item)[item]
  return [x, y + (item === 'jug' ? 0.105 : 0.064), z]
}
export function take(l: Life, item: Vessel) {
  if (l.carrying || l.burner || l.pail) return false
  l.carrying = code(item)
  return true
}
export function setDown(l: Life, index?: number) {
  const held = vessel(l)
  if (!held) return false
  if (index !== undefined) {
    if (!Number.isInteger(index) || !spots[index]) return false
    l[held] = index
  }
  l.carrying = 0
  return true
}
export function drink(l: Life) {
  if (l.carrying !== 1 || l.coffee < 0) return false
  l.lastDrink = l.minutes
  l.coffee = -1
  return true
}
export function stove(l: Life) {
  if (l.burner) {
    l.burner = false
    return true
  }
  if (l.pail || l.carrying === 2 || l.coffee >= 0 || (!l.carrying && l.cup !== 0)) return false
  if (l.carrying) setDown(l, 0)
  l.burner = true
  l.brewAt = l.minutes
  return true
}
export const brewing = 1.68
// 遊戲時鐘由總秒數換算。跨日後從起點加上時長，和換算當前時刻可能相差幾個浮點末位。
export function remaining(now: number, due: number) {
  const left = due - now
  return left <= Math.max(1e-8, 8 * Number.EPSILON * due) ? 0 : left
}
export function fill(l: Life) {
  const ready = l.brewAt + brewing
  if (!l.burner || remaining(l.minutes, ready) > 0) return false
  l.coffee = Math.min(l.minutes, ready)
  l.burner = false
  return true
}
export const beds = ['tomatoes', 'herbs', 'cabbage', 'leeks', 'beets', 'carrots'] as const
export type Bed = (typeof beds)[number]
export const fresh = (l: Life, bed: Bed) =>
  l.minutes - l[bed] < 720 ||
  (bed !== 'tomatoes' && bed !== 'herbs' && (l.minutes - l.lastRain < 720 || l.weather >= 3))
export function water(l: Life, bed: Bed) {
  if (!l.pail || fresh(l, bed)) return false
  l[bed] = l.minutes
  return true
}
