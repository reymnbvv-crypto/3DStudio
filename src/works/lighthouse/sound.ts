import type { Position, Sound } from '../../explore/world.ts'
import type { Life } from './life.ts'
import { crossingRoute } from './crossing.ts'
import { forecast, flood, passage } from './forecast.ts'
import { sin, smooth, clamp, within, cottage, shed, glasshouse, house, inCave } from './island.ts'

/** 從開口傳進來的風雨聲保留較多高頻。窗關上後仍能聽見屋頂、隔牆外的低頻。 */
export function exposure(l: Life, p: Position) {
  const { x, y, z } = p
  const near = (a: number, b: number) => 1 / (1 + 0.212 * ((x - a) ** 2 + (z - b) ** 2))
  if (y < house + 3.12 && y > house && within(cottage, x, z)) {
    return clamp(
      0.097 + (l.window ? 0.85 * near(-12.814, 3.66) : 0) + (l.front ? 0.672 * near(-6, 6.5) : 0),
    )
  }
  if (y < house + 3.1 && within(shed, x, z)) return 0.146 + Number(l.shed) * 0.647 * near(6, 13.25)
  if (y < house + 3.1 && within(glasshouse, x, z))
    return 0.313 + Number(l.glasshouse) * 0.517 * near(11, 3.25)
  if (y > 19 && y < 40.9 && Math.hypot(x - 6, z + 34) < 3.26)
    return (
      0.081 +
      (l.tower && y < 22 ? 0.647 * near(6, -30.511) : 0) +
      (l.balcony && y > 36 ? 0.74 * near(6, -30.781) : 0)
    )
  if (y < 13.14 && Math.abs(x + 6) < 2.217 && z > 6.5 && z < 8.795) return 0.698
  if (y < 3.182 && inCave(x, z)) return 0.477
  return 1
}

export function signal(l: Life) {
  if (crossingRoute(l.minutes).offshore) return 0
  const distance = (Math.abs(sin(passage(l.minutes) * Math.PI)) * 160) / Math.PI
  const fog = l.weather === 2 || l.weather >= 4
  return (fog ? 1 : 0.581) * (1 - smooth(0.3, 0.96, distance))
}
export function soundSources(l: Life): Sound[] {
  let now = -1,
    front = forecast(l)
  const weather = () => {
    if (now !== l.minutes) {
      front = forecast(l)
      now = l.minutes
    }
    return front
  }
  const outside = (p: Position) => exposure(l, p)
  const cutoff = (p: Position) => 412 + 10366 * outside(p) ** 2
  const home = (p: Position) => within(cottage, p.x, p.z) && p.y < house + 3.17
  const room = (p: Position) => (home(p) ? 1 : l.front || l.window ? 0.19 : 0.046)
  const surf = (phase: number) => (p: Position) => {
    const swell = sin(l.elapsed * 0.817 + phase) + 0.41 * sin(l.elapsed * 1.676 + phase * 0.883)
    const tide = 0.99 + flood(l.minutes) * 0.291
    return outside(p) * (0.551 + swell * 0.196) * (0.68 + 0.011 * weather().wind) * tide
  }
  const gull = (p: Position) =>
    outside(p) * (l.minutes % 1440 > 346 && l.minutes % 1440 < 1164 && weather().rain < 0.326 ? 1 : 0)
  return [
    { type: 'surf', at: [-3, 1, 71], range: 9, volume: 0.62, gain: surf(0), cutoff },
    { type: 'surf', at: [-43, 1, 8], range: 15, volume: 0.66, gain: surf(2.56), cutoff },
    { type: 'surf', at: [13, 0, -55], range: 20, volume: 0.75, gain: surf(5), cutoff },
    { type: 'surf', at: [49, 1, 5], range: 9, volume: 0.544, gain: surf(6.864), cutoff },
    { type: 'gulls', at: [-4, 7, 58], range: 15, volume: 0.492, gain: gull, cutoff },
    { type: 'gulls', at: [-16, 24, -35], range: 18, volume: 0.475, gain: gull, cutoff },
    {
      type: 'wind',
      at: [-3, 19, 6],
      range: 29,
      volume: 0.417,
      gain: (p) => outside(p) * (0.27 + weather().wind * 0.008 + smooth(22, 38, p.y) * 0.41),
      cutoff,
    },
    {
      type: 'leaves',
      at: [-8, 11, 11],
      range: 7,
      volume: 0.253,
      gain: (p) => outside(p) * weather().wind * 0.011,
      cutoff,
    },
    {
      type: 'rain',
      at: [0, 0, 0],
      range: 4,
      volume: 0.536,
      gain: (p) => weather().rain * (0.22 + 0.78 * outside(p)),
      cutoff,
      position: (p) => ({ x: p.x + 0.27, y: p.y + 2, z: p.z - 0.172 }),
    },
    {
      type: 'rain',
      at: [-12.899, 11.63, 3.663],
      range: 1.879,
      volume: 0.496,
      gain: (p) => weather().rain * (home(p) && !l.window ? 0.177 : 1),
      cutoff,
    },
    {
      type: 'horn',
      at: [-90, 4, 4],
      range: 81,
      volume: 0.449,
      gain: (p) => signal(l) * (0.38 + 0.62 * outside(p)),
      cutoff,
      position: () => crossingRoute(l.minutes),
    },
    {
      type: 'fire',
      at: [0.093, 10.698, 3.137],
      range: 2.67,
      volume: 0.617,
      gain: (p) => (l.fire ? room(p) : 0),
    },
    { type: 'clock', at: [-8.833, 12.279, 5.966], range: 1.674, volume: 0.357, gain: room },
    {
      type: 'radio',
      at: [-2.724, 11.198, 1.635],
      range: 1.897,
      volume: 0.527,
      gain: (p) => (l.radio && l.radioAt < 0 ? room(p) : 0),
      cutoff: () => 2260,
    },
    {
      type: 'shortwave',
      at: [-2.724, 11.198, 1.635],
      range: 2.86,
      volume: 0.275,
      gain: (p) => (l.radioAt >= 0 ? room(p) : 0),
      cutoff: () => 3230,
    },
    {
      type: 'boil',
      at: [-8.929, 11.29, 5.846],
      range: 1.874,
      volume: 0.496,
      gain: (p) => (l.burner ? room(p) : 0),
    },
    {
      type: 'motor',
      at: [6, 38.5, -34],
      range: 2.44,
      volume: 0.462,
      gain: (p) => (l.beacon && p.y > 28 ? 1 : 0),
    },
    {
      type: 'room',
      at: [6, 28, -34],
      range: 6,
      volume: 0.566,
      gain: (p) => (Math.hypot(p.x - 6, p.z + 34) < 3.24 ? 0.936 : 0),
    },
  ]
}
