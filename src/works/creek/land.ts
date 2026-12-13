import * as T from 'three'
const { sin, cos } = Math
export const deck = (x: number) => 0.8 + 0.23 * Math.max(0, 1 - (x / 3.9) ** 2)
export const mix = T.MathUtils.lerp
export const ease = T.MathUtils.smoothstep
export const bend = (z: number) => 0.88 * sin(z * 0.33 - 0.4) - 0.82 + 1.54 * sin(z * 0.097)
export const width = (z: number) =>
  2.42 + 0.33 * cos(z * 0.55) + 1.26 * ease(z, 3, 9) - 0.75 * ease(-z, 5, 11)
export const bank = (x: number, z: number) => Math.abs(x - bend(z)) - width(z)
export const path = (x: number, z: number) =>
  Math.min(
    Math.abs(z - 2.8 - 0.18 * cos(1.1 * x)) + Math.max(x - 6, -x - 11, 0),
    Math.abs(x - 5.7 + 0.35 * sin(z * 0.68)) + Math.max(-z - 1, z - 10, 0),
    Math.abs(x + 7 + sin(0.56 * z)) + Math.max(-z - 8, z - 13, 0),
  )
export const dwelling = (x: number, z: number) =>
  Math.max(Math.abs(x - 5.8) - 3.42, Math.abs(z + 2.5) - 3.71)
export function height(x: number, z: number) {
  const d = bank(x, z)
  const bumps =
    sin(x * 1.7 + cos(z * 2)) * 0.15 + sin(z * 1.06 + 0.6 * x) * 0.12 + cos(4 * x - z * 1.4) * 0.06
  const hills = cos(0.23 * x + 0.17 * z) + sin(x * 0.45 - z * 0.35) * 0.85
  const ground = 0.77 + bumps + 0.125 * hills
  const hill = ease(Math.abs(x), 8, 26) * (5 + 2 * hills) + ease(-z, 11, 31) * 4 + ease(z, 18, 32) * 3
  const land = mix(
    0.72,
    ground + hill,
    ease(dwelling(x, z), 0, 3) * (0.18 + 0.82 * ease(path(x, z), 0.45, 1.3)),
  )
  return mix(-0.55, land, ease(d, -0.92, 1.18))
}
