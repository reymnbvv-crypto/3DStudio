import * as T from 'three'
import { ball, beam, box, cyl, group, mat, mesh, paint, random } from '../../engine/art'
import { PI, house, cos, sin } from './island'
import { contact, dye, joinParts, lathe, panel, ring, round, type Craft } from './craft'
import { book, books, bottle, jar, paper, pot } from './housewares'
import { drapes, rug, surface, type Fabrics } from './linen'
import { clockFace, picture } from './print'
import { masonry } from './masonry'
import { aura } from './beacon'
import type { Sections } from './sections'
import type { Life } from './life'

function firebox(p: T.Group, m: Craft) {
  const g = group(p, 0.764, 0, 3.143)
  g.rotation.y = -PI / 2
  const mortar = '#5b5347'
  const bricks = masonry(g, m, random(684))
  panel(g, m.stone, mortar, 2.413, 3.056, 0.309, 0, 1.517, 0.064, 0.24)
  panel(g, m.lime, '#ae9579', 1.628, 1.821, 0.642, 0, 2.185, 0.242, 0.274)
  bricks.fill(-1.201, 1.201, 1.121, 1.424, 0.632, 0.242, 0.733)
  bricks.fill(-0.843, 0.843, 1.528, 3.054, 0.556, 0.203, 0.837)
  box(g, m.black, 1.42, 1.167, 0.184, 0, 0.604, 0.244)
  for (const k of [-1, 1]) {
    panel(g, m.stone, mortar, 0.504, 1.346, 0.708, k * 0.95, 0.715, 0.333, 0.27)
    const x = k * 0.951
    bricks.fill(x - 0.25, x + 0.25, 0, 1.134, 0.676, 0.26, 0.801)
    box(g, m.black, 0.085, 1.143, 0.473, k * 0.669, 0.674, 0.499)
    panel(g, m.iron, '#323433', 0.115, 1.124, 0.083, k * 0.653, 0.613, 0.744, 0.31)
    for (const j of [0.211, 0.267, 1.023]) box(g, m.bronze, 0.149, 0.037, 0.103, k * 0.661, j, 0.766)
  }
  bricks.finish()
  panel(g, m.slate, '#4a433e', 2.812, 0.135, 1.216, 0, 0.064, 0.475, 0.33)
  for (let i = 0; i < 6; i++) {
    panel(
      g,
      m.stone,
      i % 2 ? '#796f62' : '#706b61',
      0.456,
      0.039,
      1.144,
      (i - 2.5) * 0.461,
      0.153,
      0.517,
      0.214,
    )
  }
  panel(g, m.wood, '#71482b', 2.638, 0.158, 0.948, 0, 1.443, 0.373, 0.344)
  panel(g, m.wood, '#9b6847', 2.742, 0.063, 1, 0, 1.537, 0.382, 0.33)
  panel(g, m.iron, '#272e2e', 1.496, 0.146, 0.561, 0, 1.122, 0.518, 0.31)
  box(g, m.bronze, 1.468, 0.012, 0.058, 0, 1.129, 0.801)
  box(g, m.black, 1.442, 0.272, 0.144, 0, 0.279, 0.701)
  for (let i = -6; i <= 6; i++) {
    const w = 0.081
    box(g, m.bronze, w * 0.36, 0.291, 0.051, i * 0.093, 0.487, 0.787)
    for (let n = 0; n < 2; n++) box(g, m.rubber, 0.063, 0.026, 0.058, i * 0.084, 0.254 + n * 0.057, 0.754)
  }
  beam(g, m.bronze, 0.032, [-0.63, 0.551, 0.779], [0.63, 0.551, 0.779])
  for (const k of [-1, 1]) {
    box(g, m.black, 0.031, 0.262, 0.066, 0.423 * k, 0.431, 0.864)
    ball(g, m.brass, 0.034, 0.423 * k, 0.564, 0.864, 9)
  }
  const timber = m.tint('#422519')
  for (let i = 0; i < 7; i++) {
    const x = -0.413 + i * 0.135
    const log = beam(g, timber, 0.077, [x, 0.43, 0.692], [x + 0.201 * sin(i * 3), 0.354, 0.293], 0.067, 9)
    log.rotation.y += 0.161
    ball(g, m.dark, 0.069, x, 0.433, 0.701, 9).scale.z = 0.32
  }
  for (let i = 0; i < 7; i++) {
    const k = i % 3,
      dx = Math.floor(i / 3) * 0.131
    const log = group(g, 0.765 + 0.138 * k + 0.045 * cos(i), 0.268 + dx, 1.007)
    log.rotation.z = i
    beam(log, m.dark, 0.084, [0, 0, -0.261], [0, 0, 0.081], 0.092, 7)
    beam(log, m.tint('#b98449'), 0.071, [0, 0, 0.087], [0, 0, 0.096], 0.071, 8)
    for (const h of [0.039, 0.058]) ring(log, m.tint('#94663c'), h, 0.003, 0, 0, 0.101, 10).rotation.x = 0
  }
  contact(g, m, 3.4, 1.77, 0, 0, 0.606)
  const tongs = group(g, -0.998, 0.191, 0.949)
  cyl(tongs, m.black, 0.133, 0.064, 0, 0.024, 0, 14)
  cyl(tongs, m.black, 0.021, 0.877, 0, 0.438, 0, 10)
  beam(tongs, m.bronze, 0.018, [-0.145, 0.756, 0], [0.145, 0.756, 0])
  ring(tongs, m.brass, 0.089, 0.014, 0, 0.903, 0, 14).rotation.x = 0
  for (const k of [-1, 1]) {
    const x = 0.121 * k
    beam(tongs, m.black, 0.014, [x, 0, 0], [x, 0.747, 0])
    ring(tongs, m.bronze, 0.039, 0.012, x, 0.757, 0, 12).rotation.x = 0
    if (k < 0) box(tongs, m.black, 0.145, 0.156, 0.021, x, 0.137, 0)
    else beam(tongs, m.black, 0.012, [x, 0.023, 0], [x + 0.093, 0.137, 0.022])
  }
  picture(g, m, 0, 2.226, 0.673, 1.236, 0.776, 0, 817)
  const mantel = group(g, 0, 1.569, 0.639)
  for (const k of [-1, 1]) {
    const stick = group(mantel, k * 1.067, 0, 0)
    const h = k < 0 ? 0.221 : 0.147
    lathe(
      stick,
      m.brass,
      [
        [0.096, 0],
        [0.098, 0.019],
        [0.033, 0.052],
        [0.014, 0.136],
        [0.052, 0.169],
        [0.049, 0.208],
      ],
      0,
      0,
      0,
      14,
    )
    cyl(stick, m.cream, 0.031, h, 0, 0.197 + h / 2, 0, 14)
    cyl(stick, m.dark, 0.003, 0.023, 0, 0.202 + h, 0, 6)
  }
  pot(mantel, m, 0.825, 0, 0.039, 0.758, 664)
  const photo = picture(mantel, m, -0.721, 0.162, 0.094, 0.426, 0.315, -0.21, 112)
  photo.rotation.x = -0.113
  box(mantel, m.dark, 0.032, 0.302, 0.109, -0.67, 0.14, -0.017).rotation.x = 0.32
}

function embers(p: T.Group, m: Craft, life: Life) {
  const flames = group(p, 0.187, house + 0.394, 3.143)
  flames.name = '爐膛・火舌與餘燼'
  flames.rotation.y = -PI / 2
  const flare = mat('#b64c16', 0.51, 0, { emissive: '#f53d0c' })
  const g = group(flames)
  for (let i = 0; i < 17; i++)
    ball(g, flare, 0.083, -0.52 + i * 0.063, 0.021 * sin(i * 9), 0.059 + cos(i * 3) * 0.034, 6).scale.y =
      0.58
  joinParts(g)
  const burn = mat('#ffe1a4', 1, 0, {
    transparent: true,
    depthWrite: false,
    emissive: '#ff7d0b',
    emissiveIntensity: 1.23,
    side: T.DoubleSide,
    blending: T.AdditiveBlending,
  })
  burn.forceSinglePass = true
  burn.map = paint(96, 192, (c, w, h) => {
    c.translate(w / 2, h * 0.61)
    c.scale(0.369, 1)
    const gr = c.createRadialGradient(0, 17, 0, 0, 0, h * 0.562)
    gr.addColorStop(0, '#ffdc67ce')
    gr.addColorStop(0.413, '#f051127e')
    gr.addColorStop(1, '#f82f0000')
    c.fillStyle = gr
    c.fillRect(-w * 2, -h, w * 4, h * 2)
  })
  const glow = aura(flames, '#ff6822', 0, 0.291, 0.244, 1.742)
  const tongues = Array.from({ length: 13 }, (_, i) => {
    const h = 0.365 + 0.398 * (1 - Math.abs((i - 6) / 7))
    const s = mesh(
      flames,
      new T.PlaneGeometry(0.221, h, 3, 8),
      burn,
      (i - 6) * 0.079,
      0.228,
      0.018 + 0.046 * sin(i * 46),
    )
    const pos = s.geometry.attributes.position
    for (let j = 0; j < pos.count; j++) {
      const v = pos.getY(j) / h
      pos.setX(j, pos.getX(j) * (0.9 - v) + 0.059 * sin(v * 9 + i))
    }
    s.castShadow = false
    return s
  })
  const sparks = group(flames)
  for (let i = 0; i < 12; i++) box(sparks, m.glow, 0.009, 0.021, 0.009, 0.426 * sin(i * 42), 0, 0.058)
  return (t: number) => {
    flames.visible = life.fire
    if (!life.fire) return
    sparks.visible = !life.reduced
    const speed = life.reduced ? 0.63 : 4.93
    tongues.forEach((s, i) => {
      const a = t * speed + i * 2
      s.scale.y = (0.79 + 0.151 * cos(a) + 0.093 * sin(a * 1.672)) * (life.reduced ? 0.76 : 1)
      s.rotation.z = 0.211 * sin(a) + 0.162 * sin(5.99 * i + t)
      s.position.x = (i - 6) * 0.076 + 0.021 * sin(a * 1.817)
    })
    glow.material.opacity = life.reduced ? 0.355 : 0.547 + 0.112 * sin(t * 9.385)
    flare.emissiveIntensity = life.reduced ? 1.13 : 1.422 + 0.359 * sin(t * 7)
    sparks.children.forEach((s, i) => {
      const a = (t * 0.531 + i * 0.317) % 1
      s.position.y = a * 0.647
      s.position.x = 0.428 * sin(i * 7) + a * sin(a * 9 + i) * 0.042
      s.scale.setScalar((1 - a) * 0.718)
    })
  }
}

function settee(
  p: T.Group,
  m: Craft,
  f: Fabrics,
  x: number,
  z: number,
  angle: number,
  n: number,
  col: string,
) {
  const g = group(p, x, 0, z),
    w = n * 0.637
  g.rotation.y = angle
  const fabric = (
    w: number,
    h: number,
    d: number,
    x: number,
    y: number,
    z: number,
    color: string,
    r: number,
  ) => dye(round(g, m.cloth, w, h, d, x, y, z, r), color, 0.314)
  for (const k of [-1, 1]) {
    for (const j of [-1, 1]) {
      const xx = k * (w / 2 + 0.066)
      panel(g, m.wood, '#714532', 0.086, 0.235, 0.087, xx, 0.112, j * 0.306, 0.46).rotation.z = -k * 0.134
      contact(g, m, 0.312, 0.343, xx, 0.004, j * 0.306)
    }
    fabric(0.202, 0.438, 0.896, k * (w / 2 + 0.089), 0.467, 0.023, col, 0.084)
    fabric(0.243, 0.166, 0.894, k * (w / 2 + 0.093), 0.662, 0.03, col, 0.077)
  }
  fabric(w + 0.221, 0.231, 0.907, 0, 0.265, 0, col, 0.051)
  fabric(w + 0.21, 0.733, 0.276, 0, 0.666, -0.392, col, 0.132).rotation.x = -0.088
  for (let i = 0; i < n; i++) {
    const x = (i - (n - 1) / 2) * 0.64
    fabric(0.65, 0.192, 0.734, x, 0.451, 0.094, col, 0.074)
    fabric(0.689, 0.562, 0.238, x, 0.794, -0.274, col, 0.114).rotation.x = -0.188
    for (const k of [-1, 1]) {
      ball(g, m.tint('#6e392d'), 0.014, x + k * 0.139, 0.814, -0.156, 8)
    }
    if (n > 1 && i < 2) {
      const cushion = dye(
        round(g, m.cloth, 0.433, 0.382, 0.185, x - 0.044, 0.702, 0.027, 0.083),
        i ? '#b8863c' : '#eac994',
        0.28,
      )
      cushion.rotation.set(-0.311, i * 0.341, i ? 0.178 : -0.16)
      for (let k = -3; k <= 3; k++) box(g, m.cream, 0.025, 0.005, 0.003, x - 0.04 + k * 0.038, 0.72, 0.125)
    }
  }
  const blanket = group(g, w / 2 + 0.078, 0.721, 0.112)
  blanket.rotation.y = -0.081
  surface(blanket, n === 1 ? f.tartan : f.plaid, 24, 23, (u, v) => {
    const x = (u - 0.5) * 0.502
    const rise = Math.max(0, 0.354 - v),
      end = Math.max(0.0, v - 0.577)
    return [
      end * 0.213 - rise * 0.587 + 0.023 * sin(u * 23 + v * 6),
      0.067 - 0.427 * rise - 0.842 * end + 0.009 * sin(u * 35) - 0.02 * sin(v * 9),
      x + 0.083 * u + 0.015 * sin(v * 7 + u * 21),
    ]
  })
  contact(g, m, (w + 0.72) * 1.326, 1.632, 0, 0.014, 0)
}
function sideTable(p: T.Group, m: Craft) {
  const table = group(p, -2.134, 0.021, 3.674)
  table.rotation.y = -0.052
  const oak = '#815337'
  const h = 0.493
  dye(round(table, m.wood, 1.296, 0.076, 0.674, 0, h - 0.038, 0, 0.023), oak, 0.236)
  panel(table, m.wood, oak, 1.172, 0.064, 0.573, 0, 0.191, 0, 0.32)
  for (const k of [-1, 1])
    for (const j of [-1, 1]) {
      panel(table, m.wood, '#62412b', 0.062, 0.433, 0.059, k * 0.541, 0.212, j * 0.246, 0.39)
      contact(table, m, 0.286, 0.242, k * 0.541, 0.006, j * 0.246)
    }
  books(table, m, -0.393, 0.233, 0.057, 6, 24).scale.setScalar(0.676)
  book(table, m, 0.294, h, -0.119, 0.288, 0.362, 0.06, '#8a422b', 'WEATHER').rotation.y = 0.121
  paper(table, 0.312, h + 0.064, -0.118, 0.233, 0.294, 'Mon.  14 kt', 71, 0.082)
  const tin = jar(table, m, 0.446, h, 0.189, 0.074, 0.052, m.blue, 'PINS')
  tin.rotation.y = 0.271
  const glass = mat('#b6bda9', 0.15, 0.15, {
    transparent: true,
    opacity: 0.35,
    depthWrite: false,
    side: T.DoubleSide,
  })
  lathe(
    table,
    glass,
    [
      [0.061, 0],
      [0.062, 0.094],
      [0.069, 0.111],
      [0.059, 0.116],
      [0.054, 0.106],
      [0.05, 0.007],
    ],
    -0.476,
    h,
    -0.184,
    18,
  )
  cyl(table, m.tint('#a15a31'), 0.05, 0.019, -0.476, h + 0.066, -0.184, 16)
  for (let i = 0; i < 2; i++) {
    const pencil = beam(
      table,
      i ? m.dark : m.red,
      0.007,
      [-0.135 + i * 0.031, h + 0.009, 0.224],
      [-0.091 + i * 0.045, h + 0.009, 0.008],
      0.0063,
      6,
    )
    pencil.rotation.y += 0.081 * i
  }
  // 摺好眼鏡，連鼻橋和鏡腿都朝同一側收妥。
  const glasses = group(table, 0.069, h + 0.012, 0.079)
  glasses.rotation.y = 0.143
  for (const k of [-1, 1]) {
    ring(glasses, m.bronze, 0.029, 0.0021, k * 0.036, 0, 0, 16).scale.y = 0.732
    cyl(glasses, m.tint('#537075', 0.153, 0.48), 0.027, 0.002, k * 0.036, 0, 0, 16).scale.z = 0.763
    beam(glasses, m.bronze, 0.002, [k * 0.066, 0, 0], [-k * 0.057, 0.006, k * 0.026], 0.002, 5)
  }
  box(glasses, m.bronze, 0.018, 0.003, 0.005, 0, 0, 0)
  contact(table, m, 2.338, 1.45, 0, 0, 0)
}

function consoleTable(p: T.Group, m: Craft) {
  const g = group(p, -2.873, 0, 1.434)
  const oak = '#663f29'
  panel(g, m.wood, oak, 1.708, 0.684, 0.513, 0, 0.465, 0.052, 0.387)
  panel(g, m.wood, '#82512f', 1.806, 0.09, 0.599, 0, 0.839, 0.044, 0.27)
  for (const k of [-1, 1]) {
    panel(g, m.wood, oak, 0.071, 0.209, 0.419, k * 0.71, 0.101, 0.055, 0.351)
    panel(g, m.wood, '#92603e', 0.791, 0.576, 0.06, k * 0.416, 0.477, 0.33, 0.308)
    ball(g, m.brass, 0.028, k * 0.064, 0.641, 0.401, 10)
    for (let i = 0; i < 11; i++)
      panel(g, m.wood, '#53341f', 0.026, 0.418, 0.033, k * (0.135 + i * 0.056), 0.465, 0.369, 0.34)
  }
  books(g, m, -0.816, 0.883, 0.057, 6, 65)
  book(g, m, -0.351, 0.884, 0.072, 0.256, 0.211, 0.037, '#30574e').rotation.y = -0.05
  book(g, m, -0.35, 0.923, 0.076, 0.223, 0.194, 0.041, '#90733e').rotation.y = 0.013
  bottle(g, m, 0.608, 0.886, 0.129, 0.317)
  for (let i = 0; i < 5; i++) {
    const x = 0.609 + 0.154 * sin(i * 47)
    const y = 1.194 + 0.204 + 0.106 * sin(i * 2.39)
    beam(g, m.sage, 0.003, [0.608, 1.137, 0.129], [x, y, 0.147], 0.002, 5)
    ball(g, i % 2 ? m.cream : m.tint('#bf8753'), 0.036, x, y, 0.146, 7)
  }
  contact(g, m, 2.481, 1.077, 0, 0, 0.161)
  picture(g, m, -0.067, 1.978, -0.268, 1.218, 0.856, 0, 386)
}

export function parlour(scene: T.Scene, m: Craft, f: Fabrics, parts: Sections, life: Life) {
  const region = parts.near('起居室・爐火、閱讀椅與茶几', [-2.32, house + 1, 3.633], 24, 'hall')
  const g = group(region, 0, house, 0)
  firebox(g, m)
  const fire = embers(region, m, life)
  drapes(g, m, f.tartan, -2.25, 0.927, 6.142, 2.567, 1.75, PI)
  drapes(g, m, f.plaid, 0.638, 0.912, 5.288, 1.39, 1.812, -PI / 2)
  rug(g, m, -2.319, 0.007, 3.858, 3.881, 2.721, 0.056)
  settee(g, m, f, -2.114, 5.663, PI, 3, '#3d625e')
  settee(g, m, f, -3.947, 3.223, 1.087, 1, '#9e5434')
  sideTable(g, m)
  consoleTable(g, m)
  joinParts(g)
  const clock = clockFace(group(scene), m, -7.813, house + 1.954, 1.174, 0)
  return (t: number, h: number) => {
    clock(h)
    fire(t)
  }
}
