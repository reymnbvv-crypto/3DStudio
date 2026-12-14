import * as T from 'three'
import { ball, beam, box, cyl, group, pipe, random } from '../../engine/art'
import { benches, clothesLine } from './layout'
import type { Shade } from './land'
import type { Sections } from './sections'
import { joinParts, dye, panel, ring, coil, lathe, type Craft } from './craft'
import { type Fabrics, surface } from './linen'
import { trap } from './harbour'
import { ground, sin, cos, PI, tau } from './island'
import { pot } from './housewares'
import { ivy } from './ivy'
import type { Life } from './life'

function seat(g: T.Group, m: Craft, paint: string) {
  const alt = paint === '#416058' ? '#56766a' : '#6a5946'
  const r = random(549)
  for (const side of [-1, 1]) {
    const x = 0.811 * side
    for (const [z, h] of [
      [-0.211, 0.988],
      [0.214, 0.679],
    ]) {
      panel(g, m.wood, paint, 0.085, h + 0.144, 0.097, x, (h - 0.144) / 2, z, 0.46)
      panel(g, m.iron, '#413e38', 0.097, 0.144, 0.116, x, 0.063, z, 0.391)
    }
    panel(g, m.wood, alt, 0.109, 0.065, 0.608, x, 0.674, 0, 0.257)
    panel(g, m.wood, paint, 0.134, 0.107, 0.56, x, 0.379, 0, 0.278)
    panel(g, m.wood, paint, 0.068, 0.582, 0.074, x, 0.398, 0.005, 0.391).rotation.x = -0.65
  }
  for (let j = 0; j < 7; j++) {
    const a = j < 4 ? 0 : -0.126
    const y = j < 4 ? 0.466 : 0.446 + (j - 3) * 0.137
    const z = j < 4 ? 0.217 - j * 0.134 : -0.147 - (j - 4) * 0.016
    panel(g, m.wood, j % 3 ? paint : alt, 1.93, 0.067, j < 4 ? 0.129 : 0.104, 0, y, z, 0.226).rotation.x = a
    if (j >= 4) {
      panel(g, m.wood, j % 2 ? paint : alt, 1.933, 0.127, 0.044, 0, y, z + 0.023, 0.251).rotation.x = a
      for (const k of [-1, 1]) cyl(g, m.black, 0.012, 0.017, k * 0.811, y, z + 0.054, 7).rotation.x = PI / 2
    } else {
      for (const k of [-1, 1]) cyl(g, m.bronze, 0.011, 0.008, k * 0.811, y + 0.035, z, 7)
      for (let i = 0; i < 7; i++)
        panel(
          g,
          m.wood,
          '#957a51',
          0.021 + r() * 0.091,
          0.003,
          0.002 + r() * 0.004,
          (r() - 0.476) * 1.645,
          y + 0.034,
          z + r() * 0.099 - 0.047,
        )
    }
  }
  box(g, m.brass, 0.321, 0.084, 0.015, 0, 0.858, -0.126)
  for (const k of [-1, 1]) cyl(g, m.bronze, 0.009, 0.017, 0.136 * k, 0.856, -0.116, 6).rotation.x = PI / 2
}

function logs(p: T.Group, m: Craft) {
  const r = random(46501)
  const wood = ['#5e4231', '#563b2e', '#714330', '#794c32']
  for (const k of [-1, 1]) {
    for (const side of [-1, 1])
      panel(p, m.wood, '#6c4e34', 0.086, 1.587, 0.1, k * 1.093, 0.771, 0.243 * side, 0.278)
    for (const ht of [0.197, 0.682, 1.181])
      panel(p, m.wood, '#926738', 0.062, 0.121, 0.632, k * 1.087, ht, 0, 0.246)
  }
  panel(p, m.wood, '#694e32', 2.267, 0.087, 0.622, 0, 0.103, 0, 0.291)
  panel(p, m.iron, '#474b46', 2.396, 0.074, 0.765, 0, 1.61, 0, 0.236).rotation.x = 0.177
  for (let j = 0; j < 7; j++)
    for (let i = 0; i < (j % 2 ? 9 : 10); i++) {
      const y = 0.244 + j * 0.166,
        x = (i - 4.474 + (j % 2) * 0.5) * 0.204
      if ((j === 5 && x > 0.527) || (j === 6 && x > 0.132)) continue
      const k = 0.071 + 0.043 * r()
      const piece = group(p, x, y, 0.136 * (r() - 0.45))
      piece.rotation.y = 0.17 * (r() - 0.5)
      piece.rotation.z = tau * r()
      const o = dye(cyl(piece, m.wood, k, 0.531, 0, 0, 0, 7, k * 0.886), wood[Math.floor(r() * 4)], 0.217)
      o.rotation.x = PI / 2
      const core = dye(cyl(piece, m.wood, k * 0.739, 0.013, 0, 0, 0.269, 7), '#bd905d', 0.146)
      core.rotation.x = PI / 2
      if (r() < 0.666) panel(piece, m.wood, '#71442a', k * 0.687, 0.006, 0.002, k * 0.272, 0, 0.277, 0.19)
    }
}

function boxes(p: T.Group, m: Craft) {
  for (const k of [-1, 1]) {
    panel(p, m.wood, '#496458', 2.27, 0.216, 0.033, 0, -0.036, k * 0.154, 0.232)
    panel(p, m.wood, '#547060', 0.051, 0.213, 0.323, k * 1.094, -0.038, 0, 0.273)
    panel(p, m.wood, '#92a07d', 2.326, 0.031, 0.067, 0, 0.058, k * 0.154, 0.112)
    panel(p, m.iron, '#383633', 0.059, 0.121, 0.486, k * 0.714, -0.154, -0.113, 0.418)
    panel(p, m.iron, '#3e3933', 0.061, 0.391, 0.061, k * 0.714, -0.289, -0.301, 0.448)
  }
  box(p, m.dark, 2.237, 0.084, 0.296, 0, -0.023, 0)
  const r = random(69271)
  for (let j = 0; j < 76; j++) {
    const x = 2.18 * (r() - 0.5),
      z = 0.272 * (r() - 0.5)
    const h = 0.09 + r() * 0.247
    const g = group(p, x, 0.026, z)
    g.rotation.set((r() - 0.5) * 1.082, r() * tau, 0)
    beam(g, m.sage, 0.006, [0, 0, 0], [0, h, 0], 0.003, 4)
    for (let i = 0; i < 3; i++) {
      const a = i * 2.14,
        k = ball(
          g,
          i === 1 ? m.sage : m.tint('#405637'),
          0.073,
          0.061 * sin(a),
          0.27 * h + i * 0.053,
          0.061 * cos(a),
          6,
        )
      k.scale.set(0.867, 0.131, 1.119)
      k.rotation.set(-0.496, a, 0.116, 'YXZ')
    }
    if (j % 2 === 0) {
      for (let i = 0; i < 5; i++) {
        const a = (tau * i) / 5
        const b = ball(g, j % 6 ? m.tint('#bd4334') : m.cream, 0.029, 0.022 * sin(a), h, 0.023 * cos(a), 5)
        b.scale.y = 0.67
      }
      ball(g, m.brass, 0.018, 0, 0.019 + h, 0, 6)
    }
  }
}

function wash(scene: T.Scene, m: Craft, linen: Fabrics) {
  const { x, z, length } = clothesLine
  const p = group(scene, x, 10, z)
  p.name = '屋後曬衣繩'
  const l = length * 0.5
  const height = (x: number) => 2.133 + 0.2 * (x / l) ** 2
  for (const k of [-1, 1]) {
    panel(p, m.wood, '#866844', 0.099, 2.557, 0.099, l * k, 1.136, 0, 0.42)
    box(p, m.black, 0.116, 0.056, 0.116, l * k, 2.41, 0)
    for (let j = 0; j < 4; j++) ring(p, m.cream, 0.077, 0.011, l * k, 2.328 + j * 0.021, 0, 10)
  }
  pipe(
    p,
    m.cream,
    0.011,
    Array.from({ length: 12 }, (_, i) => {
      const x = (i * length) / 11 - l
      return [x, height(x), 0]
    }),
    16,
    false,
    5,
  )
  const base = group(p, -2.943, 0, 0.72)
  const material = m.tint('#986a3c')
  lathe(
    base,
    material,
    [
      [0.173, 0.014],
      [0.198, 0.071],
      [0.232, 0.269],
      [0.216, 0.283],
      [0.184, 0.054],
      [0.12, 0.042],
      [0, 0.038],
    ],
    0,
    0,
    0,
    20,
  )
  for (let j = 0; j < 9; j++) ring(base, m.dark, 0.19 + 0.0049 * j, 0.008, 0, 0.061 + 0.025 * j, 0, 20)
  for (const k of [-1, 1]) ring(base, m.dark, 0.067, 0.013, k * 0.217, 0.244, 0, 11).rotation.z = 1.33
  joinParts(p)
  const cloth = group(scene, x, 10, z)
  cloth.name = '曬到一半的桌布與毛巾'
  const pins = group(cloth)
  const sheets = [linen.tea, linen.gingham, linen.plaid, linen.tea, m.porcelain].map((pattern, j) => {
    const cx = [-2.17, -0.936, 0.393, 1.237, 2.044][j]
    const w = [0.62, 1.547, 0.733, 0.536, 0.678][j]
    const h = [0.775, 1.317, 0.966, 0.654, 1.146][j]
    const piece = surface(cloth, j === 4 ? linen.gingham : pattern, 16, 12, (u, v) => {
      const x = cx + (u - 0.5) * w
      return [
        x,
        height(x) - v * h - 0.052 * sin(PI * u) * v,
        0.034 * sin(u * PI * 6 + 0.8 * v) + 0.063 * v * sin(PI * u * 3),
      ]
    })
    piece.geometry.boundingSphere!.radius += 1.17
    for (const k of [-1, 1]) {
      const x = cx + (w * 0.5 - 0.044) * k
      panel(pins, m.wood, '#b39056', 0.031, 0.123, 0.033, x, height(x) + 0.019, 0, 0.184).rotation.x =
        0.266 * k
      box(pins, m.bronze, 0.034, 0.017, 0.034, x, height(x) + 0.012, 0.004)
    }
    return { piece, still: piece.geometry.attributes.position.array.slice() }
  })
  joinParts(pins)
  const basket = group(scene, x - 2.946, 10, z + 0.72)
  basket.name = '收下的衣物'
  for (let i = 0; i < 4; i++) {
    const g = group(basket, 0, 0.131 + 0.061 * i, 0.009 * i)
    g.rotation.y = i * 0.32
    const fabric = i % 2 ? linen.tea : linen.plaid
    surface(g, fabric, 12, 5, (u, v) => [
      (u - 0.5) * 0.328,
      0.022 * sin(PI * u * 3) + 0.011 * cos(4 * v),
      0.262 * (v - 0.5),
    ])
  }
  joinParts(basket)
  return (time: number, wind: number, life: Life, camera: T.PerspectiveCamera) => {
    cloth.visible = life.laundry
    basket.visible = !life.laundry
    if (!life.laundry || camera.position.distanceToSquared(cloth.position) > 80 ** 2) return
    for (const { piece, still } of sheets) {
      const v = piece.geometry.attributes.position,
        uv = piece.geometry.attributes.uv
      for (let i = 0; i < v.count; i++) {
        const u = 1 - uv.getY(i),
          x = still[i * 3]
        const phase = x * 1.773 - time * 2.471
        const d = wind * (0.5 + 0.316 * sin(phase - u * 3) + 0.126 * sin(3.83 * phase + u * 6.7))
        const sweep = d * u * u * 0.716
        v.setXYZ(i, x + sweep, still[i * 3 + 1] + sweep * sweep * 0.464, still[i * 3 + 2] + d * 0.338 * u)
      }
      v.needsUpdate = true
      piece.geometry.computeVertexNormals()
    }
  }
}

export function homestead(scene: T.Scene, parts: Sections, m: Craft, linen: Fabrics, shadow: Shade) {
  const p = parts.near('庭院・柴架、花盆與搪瓷盆', [-5.81, 11, 4.048], 33)
  ivy(p, m)
  const a = group(p, 1.593, 10, 2.348)
  a.rotation.y = PI / 2
  logs(a, m)
  shadow(1.593, 2.348, 0.891, 0.757, 1.8)
  boxes(group(p, -2.23, 10.961, 6.926), m)
  shadow(-2.23, 6.926, 1.674, 0.589, 0.734)
  pot(p, m, -12.292, 10, 7.492, 1.713, 72122, true)
  pot(p, m, -11.831, 10, 7.316, 2.414, 19995, true)
  pot(p, m, -11.384, 10, 7.556, 1.341, 44410)
  shadow(-11.869, 7.46, 1.047, 0.577, 0.743)
  const store = group(p, 9.418, 10, 10.837)
  store.rotation.y = PI / 2
  trap(store, m, 0.686, 0, 0, -0.073)
  trap(store, m, 0.536, 0.366, -0.041, 0.058)
  coil(store, m.tint('#aa936b'), 0.29, 7, -0.299, 0.014, 0)
  shadow(9.418, 10.837, 0.949, 0.609, 1.884)
  const tub = group(store, -0.904, 0, -0.044)
  lathe(
    tub,
    m.blue,
    [
      [0.189, 0.01],
      [0.256, 0.224],
      [0.236, 0.227],
      [0.183, 0.046],
      [0, 0.031],
    ],
    0,
    0,
    0,
    18,
  )
  ring(tub, m.cream, 0.252, 0.008, 0, 0.226, 0, 18)
  for (const j of [-1, 1]) ring(tub, m.black, 0.069, 0.012, 0.247 * j, 0.209, 0, 9).rotation.z = 1.182
  joinParts(p)
  parts.exterior(p)
  const benchesGroup = group(scene)
  benchesGroup.name = '西牆與北崖的長椅'
  for (const [x, z, a] of benches) {
    const b = group(benchesGroup, x, ground(x, z), z)
    b.rotation.y = a
    seat(b, m, x > 0 ? '#75614b' : '#416058')
    shadow(x, z, x > 0 ? 1.367 : 0.617, 0.613, 1.21)
  }
  joinParts(benchesGroup)
  parts.exterior(benchesGroup)
  return wash(scene, m, linen)
}
