import * as T from 'three'
import { beam, box, cyl, group, mesh, random } from '../../engine/art'
import { joinParts, panel, type Craft } from './craft'
import { house, PI } from './island'

type Opening = { x: number; w: number; bottom: number; top: number; west?: boolean }
export type Hole = Opening
export const windowAt = (x: number, w = 1.76, bottom = 0.874, top = 2.52, west = false): Hole => ({
  x,
  w,
  bottom,
  top,
  west,
})
export const doorAt = (x: number, w: number): Hole => ({ x, w, bottom: 0, top: 2.35 })

/** 實牆和以內的護牆板共用門窗切口。傳回每塊牆在這一側的局部邊界。 */
export function runs(
  w: number,
  h: number,
  holes: Hole[],
  draw: (left: number, right: number, bottom: number, top: number) => void,
) {
  let start = -w / 2
  for (const o of holes.slice().sort((a, b) => a.x - b.x)) {
    if (o.x - o.w / 2 - start > 0.001) draw(start, o.x - o.w / 2, 0, h)
    if (o.bottom > 0) draw(o.x - o.w / 2, o.x + o.w / 2, 0, o.bottom)
    if (o.top < h) draw(o.x - o.w / 2, o.x + o.w / 2, o.top, h)
    start = o.x + o.w / 2
  }
  if (w / 2 - start > 0.001) draw(start, w / 2, 0, h)
}

export function planks(p: T.Object3D, m: Craft, w: number, d: number, seed: number) {
  const r = random(seed)
  box(p, m.dark, w, 0.19, d, 0, -0.128, 0)
  const n = Math.ceil(d / 0.213)
  const c = new T.Color()
  for (let i = 0; i < n; i++) {
    const z = ((i + 0.5) * d) / n - d / 2
    let x = -w / 2
    while (x < w / 2 - 0.05) {
      let b = (x === -w / 2 ? 0.46 : 1.89) + r() * 2.64
      if (w / 2 - x < b + 0.48) b = w / 2 - x
      c.set('#946645')
        .lerp(new T.Color('#bd9364'), r())
        .multiplyScalar((0.96 + r() * 0.1) * (0.74 + 0.26 * Math.min(1, d * 0.5 - Math.abs(z))))
      panel(p, m.wood, c, b - 0.005, 0.039, d / n - 0.004, x + b / 2, -0.0195, z, 0.32)
      if (i % 3 !== 1)
        for (const k of [-1, 1]) box(p, m.dark, 0.008, 0.003, 0.009, x + 0.043, 0.0006, z + 0.063 * k)
      x += b
    }
  }
}

const frameColor = '#d3d0b5',
  trim = '#385951'

export function frame(p: T.Object3D, m: Craft, o: Opening, depth = 0.36) {
  const { x, w, bottom, top } = o,
    h = top - bottom
  const f = group(p, x, bottom + h / 2)
  for (const k of [-1, 1]) {
    panel(f, m.wood, trim, 0.11, h + 0.16, depth + 0.035, (k * w) / 2, 0, 0, 0.22)
    panel(f, m.wood, trim, w, 0.088, depth + 0.035, 0, (k * h) / 2, 0, 0.22)
    panel(f, m.wood, frameColor, 0.07, h + 0.22, 0.056, (k * (w + 0.095)) / 2, 0, -depth / 2 - 0.031)
    panel(f, m.wood, frameColor, w + 0.152, 0.061, 0.046, 0, (k * (h + 0.11)) / 2, -depth / 2 - 0.03)
    panel(f, m.wood, frameColor, 0.025, h, 0.125, k * (w / 2 - 0.052), 0, -0.006)
    panel(f, m.wood, frameColor, w - 0.082, 0.035, 0.127, 0, k * (h / 2 - 0.034), -0.006)
  }
  panel(f, m.stone, '#b5a48d', w + 0.3, 0.158, depth + 0.148, 0, h / 2 + 0.093, 0.041, 0.36)
  panel(f, m.stone, '#a19a86', w + 0.35, 0.105, depth + 0.296, 0, -h / 2 - 0.048, 0.092, 0.36)
  panel(f, m.wood, frameColor, w + 0.302, 0.071, 0.356, 0, -h / 2 - 0.006, -depth / 2 - 0.067, 0.11)
  for (let i = 0; i < 3; i++) {
    panel(
      f,
      m.stone,
      '#a99c84',
      0.142,
      0.093,
      0.156,
      (i - 1) * w * 0.413,
      -h / 2 - 0.144,
      depth / 2 + 0.037,
      0.17,
    )
  }
}

function casement(g: T.Group, m: Craft, width: number, height: number, k: number, wide: boolean) {
  const f = group(g, (-k * width) / 2)
  for (const d of [-1, 1]) {
    panel(f, m.wood, frameColor, 0.06, height, 0.083, (d * (width - 0.06)) / 2, 0, 0, 0.22)
    panel(f, m.wood, frameColor, width, 0.073, 0.08, 0, (d * (height - 0.073)) / 2, 0, 0.15)
    const y = height * 0.28
    cyl(f, m.bronze, 0.014, 0.103, k * (width / 2 - 0.017), d * y, 0.047, 8)
  }
  panel(f, m.wood, frameColor, width - 0.05, 0.029, 0.037, 0, height * 0.195, 0)
  if (!wide) panel(f, m.wood, frameColor, 0.023, height - 0.094, 0.038, 0, 0, 0)
  else panel(f, m.wood, frameColor, 0.027, height * 0.265, 0.035, 0, height * 0.335, 0)
  const pane = mesh(f, new T.PlaneGeometry(width - 0.05, height - 0.087), m.pane)
  const uv = pane.geometry.attributes.uv
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) + k * 3.27, uv.getY(i) + height + 0.173 * k)
  pane.castShadow = pane.receiveShadow = false
  const xx = -k * (width / 2 - 0.028)
  box(f, m.bronze, 0.037, 0.103, 0.015, xx, -0.097, -0.055)
  cyl(f, m.brass, 0.012, 0.062, xx, -0.08, -0.079, 9).rotation.x = PI / 2
  beam(f, m.brass, 0.012, [xx, -0.08, -0.1], [xx + k * 0.067, -0.159, -0.107], 0.014, 9)
}
export function fixed(p: T.Object3D, m: Craft, o: Opening, depth = 0.36) {
  frame(p, m, o, depth)
  const width = (o.w - 0.134) / 2,
    h = o.top - o.bottom
  for (const k of [-1, 1]) {
    const g = group(p, o.x + k * width, o.bottom + h / 2, 0.034)
    casement(g, m, width, h - 0.113, k, false)
  }
}

export const west = windowAt(1.66, 2.54, 0.877, 2.606, true)
export function kitchenWindow(scene: T.Scene, m: Craft) {
  const g = group(scene, -13.149, house + (west.top + west.bottom) / 2, 3.66)
  g.name = '西窗・銅扣與外推窗扇'
  g.rotation.y = -PI / 2
  const leaves = [-1, 1].map((k) => {
    const width = (west.w - 0.134) / 2
    const leaf = group(g, k * width)
    casement(leaf, m, width, west.top - west.bottom - 0.113, k, true)
    return joinParts(leaf)
  })
  return {
    root: g,
    set(t: number) {
      leaves.forEach((p, i) => (p.rotation.y = (i ? -1 : 1) * -1.2 * t))
    },
  }
}
