import * as T from 'three'
import { random } from '../engine/art'

/** 程序月面，座標僅供構圖。紅色通道記錄反照率，綠、藍保留地形梯度。 */
export function lunarSurface(seed = 428) {
  const n = 512,
    rng = random(seed)
  const albedo = new Float32Array(n * n),
    heights = new Float32Array(n * n)
  const grid = Float32Array.from({ length: 256 * 256 }, () => rng() - 0.5)
  const fade = (v: number) => v * v * (3 - 2 * v)
  const at = (x: number, y: number) => grid[(x & 255) + ((y & 255) << 8)]
  const noise = (x: number, y: number) => {
    const i = Math.floor(x),
      j = Math.floor(y),
      u = fade(x - i),
      v = fade(y - j)
    return (
      (at(i, j) * (1 - u) + at(i + 1, j) * u) * (1 - v) +
      (at(i, j + 1) * (1 - u) + at(i + 1, j + 1) * u) * v
    )
  }
  const basins = [
    [-0.48, 0.26, 0.36, 0.32],
    [-0.22, 0.47, 0.35, 0.32],
    [-0.57, -0.103, 0.29, 0.32],
    [-0.31, -0.32, 0.23, 0.173],
    [0.164, 0.35, 0.188, 0.213],
    [0.378, 0.112, 0.27, 0.214],
    [0.713, 0.256, 0.146, 0.131],
    [0.622, -0.091, 0.14, 0.155],
    [0.31, -0.16, 0.071, 0.093],
    [-0.11, 0.032, 0.124, 0.089],
    [-0.141, 0.827, 0.291, 0.084],
  ]
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const a = (x / n) * 2 - 1,
        b = (y / n) * 2 - 1
      const u = a + 0.061 * noise(b * 18, a * 18) + 0.055 * noise(a * 7, b * 7)
      const v = b + 0.051 * noise(a * 18, b * 18) + 0.08 * noise(b * 6, a * 6)
      let density = 0
      for (const [cx, cy, rx, ry] of basins)
        density = Math.max(density, 1 - ((u - cx) / rx) ** 2 - ((v - cy) / ry) ** 2)
      const variation =
        noise(x * 0.014, y * 0.014) * 0.6 +
        noise(x * 0.059, y * 0.059) * 0.46 +
        noise(x * 0.154, y * 0.154) * 0.63 +
        (rng() - 0.5) * 0.44
      const dark = fade(Math.max(0, Math.min(1, 2.1 * density + variation * 0.35)))
      albedo[x + y * n] = 0.632 + 0.37 * variation - 0.344 * dark
      heights[x + y * n] = (0.6 - dark * 0.42) * variation
    }
  const crater = (x: number, y: number, r: number) => {
    const reach = r > 10 ? r * 3.1 : r * 1.45
    for (let j = Math.max(1, Math.floor(y - reach)); j <= Math.min(n - 2, y + reach); j++)
      for (let i = Math.max(1, Math.floor(x - reach)); i <= Math.min(n - 2, x + reach); i++) {
        const t = Math.sqrt((x - i) ** 2 + (y - j) ** 2) / r
        if (t >= 3.1) continue
        const rim = Math.exp(-(((t - 0.88) * 7.2) ** 2))
        const core = t < 0.89 ? (t / 0.89) ** 2 - 1 : 0
        const rays =
          t > 1 && r > 10
            ? Math.max(0, Math.sin(21 * Math.atan2(j - y, i - x) + 0.123 * t)) ** 14 * (1 - t / 3.1)
            : 0
        heights[i + n * j] += (rim * 0.45 + core * 0.63) * Math.sqrt(r)
        albedo[i + n * j] += rim * 0.163 + core * 0.084 + rays * 0.27
      }
  }
  for (let i = 0; i < 2800; i++) crater(rng() * n, rng() * n, 0.88 + Math.pow(rng(), 7) * 5.75)
  for (const [x, y, r] of [
    [0.422, 0.168, 0.036],
    [0.29, 0.526, 0.033],
    [0.116, 0.478, 0.025],
    [0.83, 0.247, 0.049],
    [0.46, 0.832, 0.021],
  ])
    crater(x * n, y * n, r * n)
  const buf = new Uint8ClampedArray(n * n * 4)
  for (let i = 0; i < n * n; i++) {
    buf[i * 4] = 255 * albedo[i]
    buf[i * 4 + 1] = 128 + 112 * (heights[i - 1] - heights[i + 1])
    buf[i * 4 + 2] = 128 + 112 * (heights[i - n] - heights[i + n])
    buf[i * 4 + 3] = 255
  }
  const map = new T.DataTexture(new Uint8Array(buf.buffer), n, n)
  map.magFilter = T.LinearFilter
  map.minFilter = T.LinearMipMapLinearFilter
  map.generateMipmaps = map.needsUpdate = true
  return map
}
