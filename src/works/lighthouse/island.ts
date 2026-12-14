/** 舞台以公尺為單位。北為 -Z。建模、浪沫與腳底共用同一個高度場。 */
export const PI = Math.PI,
  tau = PI * 2
export const { sin, cos, hypot } = Math
export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v))
export const mix = (a: number, b: number, t: number) => a + (b - a) * t
export const smooth = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a))
  return t * t * (3 - 2 * t)
}
export const yard = 10,
  house = 10.16,
  hill = 19,
  quay = 1.62
export const tower = { x: 6, z: -34, r: 3.75 }
export const cottage = { x: -6, z: 2, w: 14, d: 9 }
export const shed = { x: 6, z: 11, w: 5.6, d: 4.5 }
export const glasshouse = { x: 11, z: 0, w: 6, d: 6.5 }
export const dock = { start: 55, end: 76, width: 3.4 }
// 礁石匯水處。表面和水底的高度差不能讓玩家陷住。
export const basins = [
  { x: -36.18, z: 2.32, w: 1.73, d: 1.16, y: 0.636 },
  { x: -37.06, z: 5.81, w: 1.52, d: 1.09, y: 0.523 },
  { x: -38.72, z: 7.54, w: 1.26, d: 0.94, y: 0.362 },
  { x: -39.41, z: 4.48, w: 1.41, d: 0.966, y: 0.219 },
]
export const grotto = { x: -40.34, lip: 1.27, end: -4.32, width: 1.45 }
export const inCave = (x: number, z: number) =>
  z > grotto.end && z < grotto.lip + 0.192 && Math.abs(x - grotto.x) < grotto.width + 0.32
export const grid = 320,
  extent = 80
export const route = (z: number) =>
  -6 * smooth(50, 21, z) - 4.3 * Math.sin((z - 12) * 0.16) * smooth(53, 38, z) * smooth(13, 27, z)
export const ascent = (z: number) => mix(4, 6, smooth(-8, -26, z)) + 2.8 * sin(clamp((-z - 5) / 21) * PI)
export function segment(x: number, z: number, a: number, b: number, c: number, d: number) {
  const t = clamp(((x - a) * (c - a) + (z - b) * (d - b)) / ((c - a) ** 2 + (d - b) ** 2))
  return hypot(x - a - (c - a) * t, z - b - (d - b) * t)
}
export function path(x: number, z: number) {
  return Math.min(
    z >= 8 && z < 59 ? Math.abs(x - route(z)) * 0.85 : 90,
    segment(x, z, -6, 8, -6, 13),
    segment(x, z, -6, 11, 2, 11),
    segment(x, z, 2, 11, 4, -6),
    z < -5 && z > -33 ? Math.abs(x - ascent(z)) * 0.87 : 90,
    segment(x, z, 2, 13, 6, 14),
    segment(x, z, 4, 5, 11, 5),
    segment(x, z, -6, 11, -15, 10),
    segment(x, z, -14.886, 10, -14.73, 5.379) * 1.35,
    segment(x, z, -14.73, 5.379, -14.658, -3.147) * 2.032,
    segment(x, z, -14.658, -3.147, -7.641, -3.682) * 1.67,
    segment(x, z, -7.641, -3.682, 2.47, -3.39) * 1.548,
    segment(x, z, -15, 10, -19, 6),
    segment(x, z, -19, 6, -38, 3) * 1.4,
    segment(x, z, 6, -28, 17, -32),
    segment(x, z, 15.81, 5.733, 11, 5),
    segment(x, z, 18.48, 7.08, 18.35, -2.39) * 1.618,
    segment(x, z, 15.938, 1.11, 21.043, 1.019) * 1.869,
  )
}
export function openGround(x: number, z: number) {
  return !(
    (x >= -14 && x <= 2 && z >= -3.3 && z <= 8.2) ||
    (x >= 2.85 && x <= 9.2 && z >= 8.35 && z < 13.85) ||
    (x >= 7.6 && x <= 14.4 && z >= -3.75 && z <= 4) ||
    (x > 15 && x < 22 && z > -5 && z < 8) ||
    hypot(x - 6, z + 34) < 4.42
  )
}
function ridge(x: number, z: number) {
  const edge =
    hypot((x + 4 * sin(z * 0.062)) / 49, z / 63) +
    0.04 * sin(x * 0.31 + z * 0.128) +
    0.026 * cos(z * 0.36 - x * 0.15) +
    0.011 * cos(z * 1.1 + x * 0.8) +
    0.007 * sin(x * 1.55)
  const ridges =
    1.6 * cos(0.35 + x * 0.17 + z * 0.12) +
    1.85 * sin(0.16 * z - 0.105 * x) +
    0.38 * sin(x * 0.65 + z * 0.22) +
    0.19 * cos(z * 0.89 + x * 0.41)
  const paved = Math.max(
    smooth(6.8, 0.87, path(x, z)),
    1 - smooth(1, 10, Math.max(-x - 16, x - 21, -z - 5, z - 15)),
    1 - smooth(6, 15, hypot(x - tower.x, z - tower.z)),
  )
  let y = yard + 9 * smooth(-6, -28, z) - 8.45 * smooth(15, 55, z)
  y += ridges * (1 - paved) * smooth(57, 39, z) * 0.833 + 0.04 * cos(x * 1.13 + z * 2.24) * (1 - paved)
  // 西岸向潮間帶緩降，東北迎風面形成台階海崖。
  const cove = smooth(15, 4, Math.abs(z - 4)) * smooth(-14, -38, x)
  y = mix(y, 0.44 + 0.095 * sin(x * 2 + z) * cos(z * 4), cove)
  if (cove > 0.5)
    for (const basin of basins) {
      const q = hypot((x - basin.x) / basin.w, (z - basin.z) / basin.d) + 0.045 * cos(x * 4 + z * 2)
      y = mix(
        y,
        basin.y - 0.157 + 0.312 * smooth(0.28, 0.986, q) + 0.034 * sin(x * 3.73 + z * 4.16),
        smooth(1.38, 0.89, q),
      )
    }
  const cliffs = smooth(-2, -18, z)
  const coast = smooth(0.8 + 0.085 * cliffs, 1.01, edge)
  y = mix(y, -3.8, coast * (1 - smooth(45, 51, z) * smooth(20, 8, Math.abs(x))))
  if (x < -34 && z < 4 && z > -10) {
    const bed = 0.126 + 0.319 * smooth(-0.2, -4.4, z) + 0.028 * sin(z * 3 + x * 2)
    const bank = smooth(4.28, 1.492, Math.abs(x - grotto.x)) * smooth(4, 1.38, z) * smooth(-7, -4.35, z)
    y = mix(y, bed, bank)
  }
  // 南岸卵石灘與棧橋銜接處
  const beach = mix(1.55, -3.6, smooth(55, 74, z)) + 0.11 * cos(x * 0.72 + z * 2) * smooth(53, 62, z)
  y = mix(y, beach, smooth(51, 55, z) * smooth(19, 5, Math.abs(x)))
  // 碼頭西面有一條清過的泊船溝，低水時划艇仍浮在水面上。
  y = mix(
    y,
    Math.min(y, -1.68),
    smooth(2.578, 1.08, Math.abs(x + 3.46)) * smooth(5.98, 2.9, Math.abs(z - 64)),
  )
  return y
}
const heights = () => {
  const a = new Float32Array((grid + 1) ** 2)
  for (let j = 0, k = 0; j <= grid; j++)
    for (let i = 0; i <= grid; i++) a[k++] = ridge(i / 2 - extent, j / 2 - extent)
  return a
}
let data: Float32Array | undefined
export function field() {
  return (data ??= heights())
}
export function ground(x: number, z: number) {
  const u = clamp(2 * (x + extent), 0, grid - 0.0001),
    v = clamp(2 * (z + extent), 0, grid - 0.0001)
  const i = Math.floor(u),
    j = Math.floor(v),
    a = i + (grid + 1) * j,
    b = a + grid + 1
  const h = field(),
    dx = u - i,
    dz = v - j
  return dx + dz <= 1
    ? h[a] + dx * (h[a + 1] - h[a]) + dz * (h[b] - h[a])
    : h[b + 1] + (1 - dx) * (h[b] - h[b + 1]) + (1 - dz) * (h[a + 1] - h[b + 1])
}
export function slope(x: number, z: number) {
  return hypot(ground(x + 0.45, z) - ground(x - 0.45, z), ground(x, z + 0.45) - ground(x, z - 0.45))
}
export function inDock(x: number, z: number) {
  return (
    z >= dock.start && z <= dock.end && (Math.abs(x) <= dock.width / 2 || (z >= 69 && Math.abs(x) < 5.2))
  )
}
export type Footprint = typeof cottage
export const within = (r: Footprint, x: number, z: number, margin = 0) =>
  Math.abs(x - r.x) < r.w / 2 + margin && Math.abs(z - r.z) < r.d / 2 + margin
