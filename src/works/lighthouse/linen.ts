import * as T from 'three'
import { beam, group, mat, mesh, paint, random } from '../../engine/art'
import type { XYZ } from '../../engine/artwork'
import { ring, type Craft } from './craft'
import { PI, sin, cos, tau } from './island'

/** 以經緯線、染紗色差與逐段編織的菱紋，畫出實際使用中的布料。 */
function weave(c: CanvasRenderingContext2D, w: number, h: number, seed: number) {
  const r = random(seed)
  for (let i = 0; i < h; i += 2) {
    c.fillStyle = r() > 0.5 ? '#27150c1e' : '#fffad527'
    c.fillRect(0, i, w, 1)
  }
  for (let i = 0; i < w; i += 3) {
    c.fillStyle = r() > 0.5 ? '#21180c1b' : '#fceede22'
    c.fillRect(i, 0, 1, h)
  }
  for (let i = 0; i < w * h * 0.094; i++) {
    c.fillStyle = r() > 0.5 ? '#21170523' : '#fff9db36'
    c.fillRect(r() * w, r() * h, 1 + r() * 6, 1 + r())
  }
}
function textile(base: string, thread: string, band: string, reps: number) {
  const map = paint(384, 384, (c, w, h) => {
    c.fillStyle = base
    c.fillRect(0, 0, w, h)
    for (let j = 0; j < 2; j++) {
      c.globalAlpha = 0.6
      for (let i = 0; i < reps; i++) {
        const size = w / reps,
          at = i * size
        c.fillStyle = thread
        c.fillRect(at + 0.14 * size, 0, size * 0.31, h)
        c.fillStyle = band
        c.fillRect(at + 0.049 * size, 0, Math.max(1, size * 0.038), h)
        c.fillRect(at + 0.533 * size, 0, Math.max(1, size * 0.021), h)
      }
      c.rotate(PI / 2)
      c.translate(0, -h)
    }
    c.globalAlpha = 1
    weave(c, w, h, 600 + reps)
  })
  const material = mat('#fff9ef', 0.917, 0, { map, side: T.DoubleSide })
  return material
}
export function fabrics() {
  return {
    tartan: textile('#793c30', '#244341', '#d9b276', 7),
    gingham: textile('#f2deb6', '#a83e2d', '#802f1f', 15),
    plaid: textile('#294551', '#498074', '#d3ae68', 6),
    tea: textile('#ece6cf', '#498086', '#294854', 12),
  }
}
export type Fabrics = ReturnType<typeof fabrics>

/** 布料曲面，可展開到牆面、床尾或桌緣。形狀在三維空間有真實摺痕與輪廓。 */
export function surface(
  p: T.Object3D,
  m: T.Material,
  across: number,
  down: number,
  fn: (u: number, v: number) => XYZ,
) {
  const g = new T.PlaneGeometry(1, 1, across, down)
  const pos = g.attributes.position,
    uv = g.attributes.uv
  for (let i = 0; i < pos.count; i++) pos.setXYZ(i, ...fn(uv.getX(i), 1 - uv.getY(i)))
  g.computeVertexNormals()
  g.computeBoundingBox()
  g.computeBoundingSphere()
  return mesh(p, g, m)
}

export function drapes(
  p: T.Object3D,
  m: Craft,
  f: T.Material,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  a: number,
) {
  const g = group(p, x, y, z)
  g.rotation.y = a
  beam(g, m.bronze, 0.019, [-w * 0.615, h + 0.086, 0], [w * 0.615, h + 0.086, 0], 0.019, 10)
  for (const k of [-1, 1]) {
    const offset = k > 0 ? 0.037 : -0.012
    beam(g, m.brass, 0.031, [k * w * 0.543, h + 0.085, 0.013], [k * w * 0.543, h + 0.087, -0.173], 0.014)
    beam(g, m.brass, 0.036, [k * w * 0.603, h + 0.086, 0], [k * w * 0.639, h + 0.086, 0], 0.016)
    for (let i = 0; i < 7; i++)
      ring(g, m.brass, 0.028, 0.005, k * w * (0.247 + i * 0.052), h + 0.074, 0, 10).rotation.y = PI / 2
    const tie = 0.64 + offset
    const cloth = (u: number, v: number): XYZ => {
      const gather = Math.exp(-((v - tie) ** 2) / 0.023)
      const width = w * (0.314 - gather * 0.146 - 0.079 * sin(v * PI) - v * 0.102)
      const taper = (1 - v) * (0.151 - 0.116 * sin(v * PI))
      const x = k * (w * (0.532 - taper * 0.016 - 0.019 * cos(v * PI * 2)) - width * u)
      const y =
        h +
        0.059 -
        (h + 0.148 + offset) * v +
        0.044 * sin(u * 12.1) * v ** 4 +
        0.023 * cos(5 * v + u * 4) * v
      const wave =
        cos(u * tau * 5 + v * k * 0.86) * (0.047 - 0.018 * gather) + 0.016 * sin(u * tau * 9 + v * 2)
      const z = 0.014 + wave + sin(PI * v) * 0.029 + v ** 5 * 0.078
      return [x, y, z]
    }
    surface(g, f, 38, 17, cloth)
    const t = cloth(0.5, tie)
    const bow = ring(g, m.bronze, 0.138, 0.014, t[0], t[1], t[2], 18)
    bow.scale.set(1.03, 0.65, 1)
    beam(
      g,
      m.brass,
      0.014,
      [t[0], t[1], t[2] + 0.073],
      [t[0] + 0.021 * k, t[1] - 0.178, t[2] + 0.09],
      0.025,
      7,
    )
  }
  return g
}
export function towel(
  p: T.Object3D,
  f: T.Material,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  rot = 0,
) {
  const g = group(p, x, y, z)
  g.rotation.y = rot
  // 一整條布從背面的短邊繞過橫桿，離開支點後才漸漸鬆開成波浪。
  surface(g, f, 23, 23, (u, t) => {
    const fold = t * 23 - 4
    const arc = Math.max(0, Math.min(1, fold / 5)) * PI
    const v = Math.max(0, (fold - 5) / 14)
    const back = Math.max(0, -fold / 4)
    const wave = cos(5 * PI * u + v * 0.9)
    const r = 0.024 + 0.002 * wave
    return [
      (u - 0.5) * w * (0.87 + 0.133 * v) + 0.031 * sin(v * 4),
      r * sin(arc) + 0.031 * cos(2 * PI * u) * v - v * h - back * h * 0.27,
      -r * cos(arc) +
        wave * (Math.min(1, v * 4) * 0.038 + back * 0.011) +
        0.042 * sin(v * 4) +
        v ** 3 * 0.055,
    ]
  })
}

export function rug(
  p: T.Object3D,
  m: Craft,
  x: number,
  y: number,
  z: number,
  w: number,
  d: number,
  a: number,
) {
  const g = group(p, x, y, z)
  g.rotation.y = a
  const map = paint(768, 512, (c, W, H) => {
    c.fillStyle = '#783d2a'
    c.fillRect(0, 0, W, H)
    const r = random(9468),
      colors = ['#35555a', '#ad5437', '#e6b96f', '#5e2620', '#ebd09d']
    const line = (x: number, y: number, s: number, t: number, color: string) => {
      c.fillStyle = color
      c.beginPath()
      c.moveTo(x - s, y)
      c.lineTo(x, y - t)
      c.lineTo(x + s, y)
      c.lineTo(x, y + t)
      c.closePath()
      c.fill()
    }
    for (let i = 0; i < 5; i++) {
      c.strokeStyle = colors[i]
      c.lineWidth = 9 - i
      const l = 7 + i * 11
      c.strokeRect(l, l, W - 2 * l, H - 2 * l)
    }
    for (let i = 0; i < 2; i++) {
      for (let j = 0; j < 26; j++) {
        line(59 + j * 26, 31 + i * (H - 62), 13, 10, j % 2 ? '#d59958' : '#2b4545')
        if (j < 16) line(31 + i * (W - 62), 61 + j * 26, 10, 14, j % 2 ? '#dda462' : '#263d45')
      }
    }
    for (let j = 0; j < 3; j++)
      for (let i = 0; i < 5; i++) {
        const x = 124 + i * 130,
          y = 125 + j * 131
        const h = 55 + r() * 9,
          k = (i + j) % 2
        for (let n = 0; n < 5; n++) line(x, y, h - n * 10, h - n * 11, colors[(n + 2 * k) % 5])
        for (let t = 0; t < 4; t++)
          line(x + cos(PI / 4 + (t * PI) / 2) * 71, y + sin(PI / 4 + (t * PI) / 2) * 71, 11, 11, '#d18853')
      }
    for (let j = 0; j < 431; j++) {
      const y = H * r()
      c.fillStyle = '#e7b58721'
      c.fillRect(W * r(), y, 12 + r() * 131, 1.2)
    }
    weave(c, W, H, 242)
  })
  const pile = mat('#fff3ea', 1, 0, { map, side: T.DoubleSide })
  surface(g, pile, 24, 18, (u, v) => [
    (u - 0.5) * w,
    0.006 + 0.009 * sin(tau * 2 * u) * sin(4 * v) ** 2 + 0.018 * v ** 9 * sin(18 * u) ** 2,
    (v - 0.5) * d,
  ])
  for (const k of [-1, 1])
    for (let i = 0; i < 97; i++) {
      const z = (i / 97 - 0.5) * d
      const b = 0.047 + 0.021 * sin(i * 13.2)
      beam(
        g,
        m.cream,
        0.0061,
        [(k * w) / 2, 0.012, z],
        [k * (w / 2 + b), 0.008, z + 0.013 * cos(i)],
        0.0043,
        4,
      )
    }
  return g
}
