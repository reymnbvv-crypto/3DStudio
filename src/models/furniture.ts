import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { beam, box, cyl, group, mat, mesh, random, tau } from '../engine/art'
import { type Workshop } from './architecture'

export function sofa(p: T.Object3D, m: Workshop, width = 2.12) {
  const g = group(p)
  const velvet = mat('#164246', 0.79),
    pillow = mat('#cc854a', 0.91)
  const padded = (w: number, h: number, d: number, x: number, y: number, z: number, material = velvet) => {
    return mesh(g, new RoundedBoxGeometry(w, h, d, 2, 0.069), material, x, y, z)
  }
  box(g, m.wood, width - 0.052, 0.183, 0.82, 0, 0.21, 0)
  for (const k of [-1, 1]) {
    for (const j of [-1, 1]) cyl(g, m.dark, 0.059, 0.171, k * (width / 2 - 0.135), 0.082, j * 0.32, 8)
    padded(0.184, 0.449, 0.839, k * (width / 2 - 0.092), 0.509, 0)
    padded(width / 2 - 0.196, 0.19, 0.63, k * (width / 4 - 0.095), 0.39, 0.095)
    const b = padded(0.49, 0.49, 0.14, k * (width / 2 - 0.458), 0.658, -0.041, pillow)
    b.rotation.set(-0.233, -k * 0.361, -k * 0.334)
  }
  padded(width, 0.758, 0.216, 0, 0.609, -0.355).rotation.x = -0.133
  for (let i = 0; i < 9; i++)
    for (const y of [0.58, 0.819]) {
      cyl(g, m.brass, 0.022, 0.01, (i - 4) * 0.21, y, -0.236 - (y - 0.608) * 0.135, 8).rotation.x =
        Math.PI / 2
    }
  return g
}

/** 沿區間排列裝訂本，同色書脊和金線可由 joinParts 合批。 */
export function shelves(p: T.Object3D, m: Workshop, width: number, rows = 7, seed = 44) {
  const g = group(p)
  const r = random(seed)
  box(g, m.dark, width, 0.44 * rows + 0.26, 0.087, 0, rows * 0.22 + 0.13, -0.199)
  for (const k of [-1, 1]) {
    const x = (k * (width - 0.107)) / 2
    box(g, m.wood, 0.106, rows * 0.44 + 0.26, 0.45, x, rows * 0.22 + 0.13, 0)
    box(g, m.brass, 0.022, rows * 0.44 + 0.26, 0.031, x, rows * 0.22 + 0.13, 0.212)
  }
  const colors = ['#893c29', '#245050', '#2e3b54', '#633e34', '#594650', '#635829', '#384e34'].map((c) =>
    mat(c, 0.615),
  )
  const sets = Math.ceil(width / 1.04)
  for (let i = 0; i <= rows; i++) {
    const y = 0.18 + i * 0.44
    box(g, m.wood, width, 0.058, 0.46, 0, y, 0)
    box(g, m.brass, width, 0.012, 0.018, 0, y + 0.007, 0.236)
    if (i === rows) break
    for (let b = 0; b < sets; b++) {
      const x = -width / 2 + (b * width) / sets
      if (b) box(g, m.dark, 0.05, 0.409, 0.412, x, y + 0.22, 0)
      const stop = x + width / sets - 0.081
      let t = x + (b === 0 ? 0.133 : 0.056)
      while (t < stop - 0.048) {
        const w = Math.min(0.062 + r() * 0.064, stop - t),
          h = 0.204 + 0.15 * r()
        const z = 0.016 + r() * 0.066
        const c = colors[Math.floor(r() * colors.length)]
        box(g, c, w - 0.006, h, 0.237, t + w / 2, y + 0.03 + h / 2, z)
        if (r() > 0.15) {
          box(g, m.brass, w - 0.008, 0.011, 0.012, t + w / 2, y + h - 0.026, z + 0.119)
          box(g, m.brass, w * 0.65, 0.022, 0.012, t + w / 2, y + h * 0.55, z + 0.119)
        }
        t += w
        if (r() < 0.056) break
      }
    }
  }
  box(g, m.wood, width + 0.079, 0.124, 0.498, 0, rows * 0.44 + 0.269, 0)
  return g
}
export function tableLamp(parent: T.Object3D, m: Workshop) {
  const g = group(parent)
  cyl(g, m.frame, 0.156, 0.039, 0, 0.023, 0, 24, 0.148)
  cyl(g, m.brass, 0.084, 0.062, 0, 0.055, 0, 24, 0.039)
  cyl(g, m.brass, 0.018, 0.463, 0, 0.303, 0, 16)
  for (const k of [-1, 1]) beam(g, m.brass, 0.012, [0, 0.395, 0], [k * 0.19, 0.49, 0])
  cyl(g, m.light, 0.18, 0.194, 0, 0.545, 0, 24, 0.117)
  cyl(g, m.frame, 0.196, 0.191, 0, 0.587, 0, 24, 0.127)
  cyl(g, m.brass, 0.136, 0.018, 0, 0.687, 0, 24)
  return g
}
export function chandelier(parent: T.Object3D, m: Workshop, count = 7, drop = 0.88) {
  const g = group(parent)
  cyl(g, m.brass, 0.046, drop, 0, -drop * 0.5, 0, 8)
  cyl(g, m.brass, 0.157, 0.085, 0, -0.07, 0, 16)
  cyl(g, m.frame, 0.24, 0.21, 0, -drop, 0, 16, 0.138)
  cyl(g, m.brass, 0.153, 0.076, 0, -drop - 0.133, 0, 12)
  mesh(g, new T.TorusGeometry(0.729, 0.035, 6, 36), m.brass, 0, -drop, 0).rotation.x = Math.PI / 2
  for (let i = 0; i < count; i++) {
    const x = 0.73 * Math.sin((tau * i) / count),
      z = 0.73 * Math.cos((tau * i) / count)
    beam(g, m.brass, 0.021, [0, -drop, 0], [x, -drop, z], 0.031)
    beam(g, m.frame, 0.012, [0, -0.1, 0], [x, -drop, z])
    cyl(g, m.brass, 0.122, 0.104, x, -drop, z, 10, 0.082)
    cyl(g, m.light, 0.114, 0.243, x, -drop + 0.173, z, 12, 0.161).castShadow = false
    cyl(g, m.brass, 0.164, 0.018, x, -drop + 0.294, z, 12)
  }
  return g
}
