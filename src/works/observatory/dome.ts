import * as T from 'three'
import { beam, box, cyl, group, mat, mesh, pipe, tau } from '../../engine/art'
import type { XYZ } from '../../engine/artwork'
import { arch, joinParts, sash, type Workshop } from '../../models/architecture'
import { band } from '../../models/mechanics'
import { divisions, drumRadius, drumZ, portals } from './site'

function drum(p: T.Group, m: Workshop) {
  const base = group(p)
  base.name = '環廊和圓頂軌道'
  const w = 2 * drumRadius * Math.tan(Math.PI / divisions)
  for (let i = 0; i < divisions; i++) {
    const angle = (tau * i) / divisions
    const g = group(base, drumRadius * Math.sin(angle), 0, drumRadius * Math.cos(angle))
    g.rotation.y = angle
    if (!portals(i)) {
      box(g, m.frame, w + 0.055, 1.035, 0.235, 0, 0.5175, 0)
      for (const k of [-1, 1]) {
        box(g, m.wood, w - 0.16, 0.728, 0.061, 0, 0.52, 0.133 * k)
        box(g, m.dark, w - 0.31, 0.606, 0.062, 0, 0.52, 0.136 * k)
        box(g, m.brass, 0.162, 0.162, 0.024, 0, 0.52, 0.17 * k).rotation.z = Math.PI / 4
      }
      box(g, m.sandstone, w + 0.093, 0.101, 0.412, 0, 1.042, 0)
      sash(g, m, w - 0.08, 1.621, 3, 3).position.set(0, 1.89, 0)
      arch(g, m.brass, 0, 2.269, 0.1, w * 0.465, 0.383, 0.033)
    }
    if (!portals(i) || !portals((i + 1) % divisions)) {
      box(g, m.frame, 0.144, 2.807, 0.24, w / 2, 1.4, 0)
      cyl(g, m.brass, 0.043, 2.684, w / 2, 1.425, 0.149, 8)
      for (const y of [0.134, 2.505, 2.61]) box(g, m.brass, 0.165, 0.041, 0.34, w / 2, y, 0)
    }
    box(g, m.frame, w + 0.052, 0.174, 0.229, 0, 2.755, 0)
  }
  band(base, m.iron, 4.99, 5.55, 2.922, 0.298)
  band(base, m.brass, 4.939, 5.68, 2.811, 0.078)
  band(base, m.frame, 5, 5.756, 3.098, 0.136)
  band(base, m.brass, 2.18, 2.226, 0.008, 0.011)
  band(base, m.frame, 3.916, 4.204, 0.006, 0.012)
  band(base, m.brass, 4, 4.032, 0.015, 0.013)
  for (let i = 0; i < 96; i++) {
    const a = (tau * i) / 96
    box(
      base,
      m.brass,
      0.028,
      0.01,
      i % 4 ? 0.099 : 0.192,
      4.096 * Math.sin(a),
      0.018,
      4.096 * Math.cos(a),
    ).rotation.y = a
  }
  joinParts(base)
}

const radius = 5.79,
  gap = 0.248
// 以天窗為界，弧線沿子午線從一側地平線跨過天頂。
const point = (a: number, b: number, r: number): XYZ => [
  r * Math.sin(a),
  r * Math.cos(a) * Math.sin(b),
  -r * Math.cos(a) * Math.cos(b),
]
function cap(a: number, b: number, r: number, inside = false) {
  const geo = new T.PlaneGeometry(1, 1, Math.ceil(28 * Math.abs(a - b)), 60)
  const pos = geo.attributes.position
  const normal = geo.attributes.normal
  for (let i = 0; i < pos.count; i++) {
    const u = pos.getX(i) + 0.5,
      v = pos.getY(i) + 0.5
    const [x, y, z] = point(a + (b - a) * u, v * Math.PI, r)
    pos.setXYZ(i, x, y, z)
    const k = (inside ? -1 : 1) / r
    normal.setXYZ(i, x * k, y * k, z * k)
    geo.attributes.uv.setXY(i, u * Math.abs(a - b) * 1.7, v * 5.4)
  }
  return geo
}
export function dome(scene: T.Scene, m: Workshop) {
  const room = group(scene, 0, 5, drumZ)
  room.name = '穹頂觀測室'
  drum(room, m)
  const rotating = group(room, 0, 3.163, 0)
  rotating.name = '旋轉圓頂'
  const inner = mat('#183248', 0.52, 0.32, { side: T.BackSide })
  const outer = m.bronze.clone()
  outer.color.set('#8acec7')
  outer.side = T.FrontSide
  const ribs = group(rotating)
  ribs.name = '銅瓦與經線肋骨'
  for (const k of [-1, 1]) {
    // U 增加的方向對應球殼的外法線。
    const a = k === 1 ? Math.PI / 2 : -gap,
      b = k === 1 ? gap : -Math.PI / 2
    mesh(ribs, cap(a, b, radius), outer)
    mesh(ribs, cap(a, b, radius - 0.076, true), inner)
    for (let i = 0; i < 9; i++) {
      const angle = k * (gap + ((Math.PI * 0.5 - gap) * i) / 9)
      const arc = (r: number) => Array.from({ length: 31 }, (_, j) => point(angle, (j * Math.PI) / 30, r))
      pipe(ribs, i === 0 ? m.brass : m.frame, i === 0 ? 0.086 : 0.038, arc(radius + 0.003), 34, false, 6)
      pipe(ribs, i % 3 === 0 ? m.brass : m.iron, 0.048, arc(radius - 0.118), 34, false, 6)
    }
    for (let j = 0; j <= 10; j++) {
      const angle = (j * Math.PI) / 10
      const arc = (r: number) =>
        Array.from({ length: 19 }, (_, u) => point(k * (gap + ((Math.PI / 2 - gap) * u) / 18), angle, r))
      pipe(ribs, j % 5 === 0 ? m.brass : m.frame, 0.032, arc(radius + 0.003), 20, false, 6)
      pipe(ribs, m.frame, 0.046, arc(radius - 0.132), 20, false, 6)
    }
  }
  band(ribs, m.frame, 5.51, 5.926, 0.079, 0.209)
  band(ribs, m.brass, 5.45, 5.961, 0.151, 0.054)
  for (let i = 0; i < 48; i++) {
    const a = (tau * i) / 48
    const cog = group(ribs, 5.17 * Math.sin(a), -0.241, 5.17 * Math.cos(a))
    cog.rotation.y = a
    beam(cog, m.brass, 0.063, [0, 0, -0.269], [0, 0, -0.154])
  }
  joinParts(ribs)
  const covers = [-1, 1].map((k) => {
    const shutter = group(rotating)
    shutter.name = '子午線天窗'
    const a = k > 0 ? gap + 0.018 : 0,
      b = k > 0 ? 0 : -gap - 0.018
    const panel = m.frame.clone()
    panel.side = T.DoubleSide
    mesh(shutter, cap(a, b, radius + 0.099), panel)
    for (const angle of [0, k * gap]) {
      const arc = Array.from({ length: 31 }, (_, j) => point(angle, (j * Math.PI) / 30, radius + 0.134))
      pipe(shutter, m.brass, 0.059, arc, 54)
    }
    for (let i = 0; i < 17; i++) {
      const arc = Array.from({ length: 5 }, (_, j) =>
        point((k * (gap + 0.01) * j) / 4, (i * Math.PI) / 16, radius + 0.106),
      )
      pipe(shutter, m.bronze, 0.028, arc, 5, false, 6)
    }
    return joinParts(shutter)
  })
  const pointTo = (yaw: number, openness: number) => {
    rotating.rotation.y = yaw
    covers.forEach((g, i) => (g.position.x = (i ? 1 : -1) * 1.51 * openness))
  }
  return { room, rotating, covers, pointTo }
}
