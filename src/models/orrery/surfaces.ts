import * as T from 'three'
import { paint, random, tau, cos, sin } from '../../engine/art'

const palettes = [
  ['#4e4042', '#bcaba2', '#e6d3b6'],
  ['#b46e32', '#e4ba88', '#faeed0'],
  ['#0a1c47', '#1257a1', '#27b7cd'],
  ['#722e21', '#c36138', '#eea464'],
  ['#824832', '#e4b485', '#ffedd6'],
  ['#a78154', '#dbc19f', '#fff3d5'],
  ['#357d99', '#6dcad4', '#c0f6ec'],
  ['#143b92', '#2166d5', '#88bffe'],
  ['#ad370b', '#f69822', '#fff580'],
  ['#6d6460', '#bcb7b1', '#f5efdc'],
]
// 小型木製地球儀的手繪大陸輪廓。橫座標經度，縱座標緯度。
const land = [
  [
    [-16, 34],
    [11, 38],
    [32, 31],
    [52, 9],
    [42, -10],
    [33, -26],
    [21, -35],
    [12, -19],
    [9, 1],
    [-10, 5],
    [-17, 18],
  ],
  [
    [-9, 36],
    [-11, 44],
    [4, 49],
    [22, 70],
    [53, 70],
    [80, 79],
    [122, 69],
    [168, 70],
    [179, 61],
    [161, 52],
    [133, 48],
    [121, 27],
    [107, 8],
    [96, 16],
    [87, 23],
    [78, 7],
    [68, 23],
    [53, 27],
    [49, 16],
    [40, 13],
    [32, 33],
    [23, 39],
    [15, 43],
    [12, 38],
    [1, 43],
  ],
  [
    [112, -23],
    [115, -34],
    [130, -32],
    [143, -40],
    [153, -30],
    [149, -20],
    [140, -11],
    [131, -14],
    [122, -14],
  ],
  [
    [-167, 65],
    [-142, 70],
    [-112, 74],
    [-82, 71],
    [-56, 50],
    [-71, 42],
    [-81, 25],
    [-96, 20],
    [-84, 10],
    [-104, 19],
    [-122, 39],
    [-136, 57],
    [-158, 57],
  ],
  [
    [-83, 9],
    [-65, 12],
    [-50, 3],
    [-34, -7],
    [-42, -22],
    [-53, -35],
    [-68, -56],
    [-74, -44],
    [-69, -21],
    [-82, -5],
  ],
  [
    [-56, 61],
    [-72, 76],
    [-36, 83],
    [-18, 80],
    [-29, 65],
  ],
  [
    [100, 5],
    [128, -4],
    [147, -8],
    [119, -9],
    [103, -6],
  ],
  [
    [-9, 49],
    [-8, 59],
    [0, 57],
    [1, 53],
  ],
  [
    [132, 32],
    [142, 45],
    [144, 38],
    [138, 34],
  ],
  [
    [44, -13],
    [51, -16],
    [47, -25],
    [43, -24],
  ],
]
function continents(c: CanvasRenderingContext2D, w: number, h: number) {
  const rng = random(82)
  for (const points of land) {
    c.beginPath()
    points.forEach(([u, v], j) => {
      const [a, b] = points[(j + points.length - 1) % points.length]
      const count = Math.ceil(Math.hypot(u - a, v - b) * 1.9)
      for (let i = 0; i < count; i++) {
        const x = ((a + ((u - a) * i) / count + 180 + (rng() - 0.5) * 3) * w) / 360
        const y = ((90 - b - ((v - b) * i) / count + (rng() - 0.5) * 2.5) * h) / 180
        c.lineTo(x, y)
      }
    })
    c.closePath()
    c.lineWidth = 1.7
    c.strokeStyle = '#81dbce'
    c.stroke()
    const tint = c.createLinearGradient(0, 0, 0, h)
    for (const [pos, color] of [
      [0, '#ecf9fa'],
      [0.2, '#6a8644'],
      [0.34, '#bda759'],
      [0.45, '#c59351'],
      [0.54, '#327547'],
      [0.7, '#b6a852'],
      [1, '#ffffff'],
    ] as const)
      tint.addColorStop(pos, color)
    c.fillStyle = tint
    c.fill()
  }
  c.fillStyle = '#c9eaff'
  for (let i = 0; i < 2; i++) {
    const s = i ? 1 : -1
    for (let x = 0; x < w; x++) {
      const y = h * 0.07 * (0.8 + 0.31 * sin(x * 0.056) + rng() * 0.21)
      c.fillRect(x, i ? 0 : h, 1, y * s)
    }
  }
}
function turbulence(width: number, seed: number) {
  const r = random(seed),
    noise = Float32Array.from({ length: 256 * 256 }, () => r())
  const field = (x: number, y: number, n: number) => {
    let u = (x / width) * n,
      v = (y / width) * n
    const i = Math.floor(u),
      j = Math.floor(v)
    u -= i
    v -= j
    u = u * u * (3 - 2 * u)
    v = v * v * (3 - 2 * v)
    const at = (a: number, b: number) => noise[(((b + 256) & 255) << 8) + ((a + n * 32) % n)]
    return (
      (at(i, j) * (1 - u) + at(i + 1, j) * u) * (1 - v) +
      (at(i, j + 1) * (1 - u) + at(i + 1, j + 1) * u) * v
    )
  }
  return (x: number, y: number) =>
    field(x, y, 10) * 0.45 +
    field(x, y, 25) * 0.26 +
    field(x, y, 54) * 0.16 +
    field(x, y, 118) * 0.09 +
    field(x, y, 224) * 0.04
}
export function sphereMap(index: number, mini = false) {
  const w = mini ? 192 : [2, 4, 5, 8].includes(index) ? 768 : 384
  const [lo, mid, hi] = palettes[index].map((h) => new T.Color(h).convertLinearToSRGB().multiplyScalar(255))
  const r = random(1879 + index),
    field = turbulence(w, index + 773)
  const map = paint(w, w / 2, (c, w, h) => {
    const image = c.createImageData(w, h),
      p = image.data
    const color = new T.Color()
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const n = field(x, y)
        const u = x / w,
          v = y / h
        let k = T.MathUtils.clamp((n - 0.5) * 1.91 + 0.51, 0, 1)
        if ((index >= 4 && index < 8) || index === 1) {
          const a = v * tau + 0.018 * cos(u * 3 * tau) + n * 0.051
          const stripes =
            0.157 * sin(a * 9) + 0.072 * sin(a * 17) + 0.084 * sin(a * 38) + 0.036 * sin(a * 81)
          k = 0.48 + stripes * (index === 4 ? 1.55 : 1) + 0.42 * (n - 0.5)
          if (index === 4) k += 0.094 * sin(a * 4)
        }
        if (index === 8)
          k = 0.5 + sin(n * 15 + u * tau * 8 + v * tau * 6) * 0.114 + 0.76 * (n - 0.5) + (r() - 0.5) * 0.34
        if (index === 3 && (v < 0.085 || v > 0.91)) k = 0.9 + (0.6 - n)
        if (k < 0.5) color.copy(lo).lerp(mid, 2 * k)
        else color.copy(mid).lerp(hi, 2 * k - 1)
        const j = (y * w + x) * 4
        color.multiplyScalar(0.93 + 0.14 * r()).toArray(p, j)
        p[j + 3] = 255
      }
    c.putImageData(image, 0, 0)
    if (index === 2) {
      continents(c, w, h)
      const earth = c.getImageData(0, 0, w, h)
      for (let y = 0; y < h; y++)
        for (let x = 0; x < w; x++) {
          const a = field(
            x + 53,
            y * 1.71 + 23 * sin((x * tau * 3) / w) + 9 * sin(((x + 2 * y) * tau * 4) / w),
          )
          const cloud = T.MathUtils.smoothstep(a, 0.53, 0.81) * 0.89
          for (let ch = 0; ch < 3; ch++) {
            const j = (y * w + x) * 4 + ch
            earth.data[j] = earth.data[j] * (1 - cloud) + cloud * 252
          }
        }
      c.putImageData(earth, 0, 0)
    }
    if (index === 4) {
      const storm = c.getImageData(0, 0, w, h)
      for (let y = 0; y < h; y++)
        for (let x = 0; x < w; x++) {
          const a = (x / w - 0.28) * 18,
            b = (y / h - 0.598) * 20
          const d = Math.hypot(a, b)
          if (d > 2.2) continue
          const twist = 1.64 * Math.exp(-d * d * 0.5)
          const swirl = field(
            w * 0.28 + 31 * (a * cos(twist) + b * sin(twist)),
            h * 0.6 + 39 * (b * cos(twist) - a * sin(twist)),
          )
          const k = d + (swirl - 0.5) * 0.3
          const strength = (1 - T.MathUtils.smoothstep(k, 0.93, 1.53)) * 0.92
          const tone = k > 0.68 ? [252, 218, 176] : [202, 82, 46]
          for (let i = 0; i < 3; i++) {
            const j = (y * w + x) * 4 + i
            storm.data[j] =
              storm.data[j] * (1 - strength) + (tone[i] + (swirl - 0.5) * 114 + sin(23 * k) * 8) * strength
          }
        }
      c.putImageData(storm, 0, 0)
    }
    if (index === 0 || index === 9) {
      for (let j = 0; j < 300; j++) {
        const x = r() * w,
          y = r() * h,
          a = 1 + r() ** 4 * w * 0.025
        c.strokeStyle = '#fff5cc69'
        c.fillStyle = '#301c1c52'
        c.beginPath()
        c.arc(x, y, a, 0, tau)
        c.fill()
        c.stroke()
      }
    }
  })
  map.wrapT = T.ClampToEdgeWrapping
  return map
}
export function saturnBelt() {
  const t = paint(512, 8, (c, w, h) => {
    const r = random(8432)
    for (let x = 0; x < w; x++) {
      const u = x / w
      if ((u > 0.605 && u < 0.65) || (u > 0.874 && u < 0.888)) continue
      c.fillStyle =
        'hsl(' +
        (32 + 9 * r()) +
        ' 50% ' +
        (54 + 20 * r() + 10 * sin(u * 36)) +
        '% / ' +
        (u < 0.24 ? 0.23 + r() * 0.45 : 0.62 + r() * 0.36) +
        ')'
      c.fillRect(x, 0, 1, h)
    }
  })
  t.wrapS = T.ClampToEdgeWrapping
  return t
}
