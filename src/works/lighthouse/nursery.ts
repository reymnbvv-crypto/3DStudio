import * as T from 'three'
import { ball, beam, box, cyl, group, mat, mesh, paint, pipe, random } from '../../engine/art'
import type { XYZ } from '../../engine/artwork'
import { joinParts, dye, panel, lathe, ring, contact, type Craft } from './craft'
import type { Sections } from './sections'
import { house, PI, sin, cos, tau, ground } from './island'
import { staging } from './workshop'
import { pot, paper } from './housewares'
import { crate } from './harbour'
import { rows } from './layout'
import type { Shade } from './land'

type Rand = () => number
/** 葉片沿中肋彎曲，正反兩面共用葉色。將一整畦合成一份緩衝區。 */
function greenery(p: T.Group, r: Rand) {
  const xyz: number[] = [],
    color: number[] = [],
    indices: number[] = []
  const c = new T.Color()
  function leaf(
    at: XYZ,
    a: number,
    out: number,
    rise: number,
    width: number,
    shade: string,
    curve = 0.041,
    serrated = false,
  ) {
    const [x, y, z] = at
    const sa = sin(a),
      ca = cos(a)
    const b = 0.82 + 0.39 * r()
    c.set(shade)
    const turns = serrated ? 7 : 4
    const bend = (r() - 0.5) * width * 0.491
    for (let i = 0; i <= turns; i++) {
      const t = i / turns
      const w =
        width * Math.pow(Math.max(0.009, sin(PI * t)), 0.769) * (serrated && i % 2 === 0 ? 0.499 : 1)
      const h = y + rise * t + curve * 4 * t * (1 - t)
      const k = xyz.length / 3
      for (let side = -1; side <= 1; side++) {
        const dx = side * w + bend * t * t
        xyz.push(
          x + out * t * sa + ca * dx,
          h - (side ? 0.167 * w : 0) + 0.027 * w * sin(13 * t + a),
          z + out * t * ca - sa * dx,
        )
        const l = b * (side === 0 ? 1.18 : 0.929) * (0.43 + 0.66 * t)
        color.push(c.r * l, c.g * l, c.b * l)
      }
      if (i > 0) indices.push(k - 3, k, k - 2, k - 2, k, k + 1, k - 2, k + 1, k - 1, k - 1, k + 1, k + 2)
    }
  }
  function finish() {
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(xyz, 3))
    g.setAttribute('color', new T.Float32BufferAttribute(color, 3))
    g.setIndex(indices)
    g.computeVertexNormals()
    const material = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })
    material.onBeforeCompile = (shader) => {
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <normal_fragment_begin>',
        '#include <normal_fragment_begin>\nnormal*=faceDirection;',
      )
    }
    mesh(p, g, material)
  }
  return { leaf, finish }
}
type Leaves = ReturnType<typeof greenery>
function tomatoes(p: T.Group, m: Craft, foliage: Leaves, r: Rand, x: number, z: number) {
  const y = 0.39,
    h = 1.26 + 0.897 * r()
  const startAngle = tau * r(),
    season = r()
  const green = m.tint('#4c662f')
  const stalk = (t: number): XYZ => [x + 0.053 * cos(t * 17), y + t * h, z + 0.057 * sin(t * 13)]
  dye(cyl(p, m.wood, 0.014, 2.113, x, 1.419, z - 0.073, 7), '#a37e52', 0.188)
  pipe(
    p,
    green,
    0.012,
    Array.from({ length: 14 }, (_, i) => stalk(i / 13)),
    15,
    false,
    5,
  )
  for (let j = 0; j < 3; j++)
    ring(p, m.dark, 0.047, 0.007, x, y + 0.393 + j * 0.486, z - 0.04, 9).scale.y = 1.649
  for (let k = 0; k < 15; k++) {
    const t = 0.09 + k * 0.061
    const a = k * 2.417 + r() * 0.741 + startAngle,
      start = stalk(t)
    const len = 0.179 + r() * 0.212
    const end: XYZ = [start[0] + len * sin(a), start[1] + 0.032 + 0.129 * r(), start[2] + len * cos(a)]
    beam(p, green, 0.0065, start, end, 0.0031, 5)
    const base = r() > 0.76 ? '#8b9635' : r() > 0.45 ? '#427035' : '#59853c'
    for (let j = 1; j <= 5; j++) {
      const q = j / 5
      const point = start.map((v, n) => v + (end[n] - v) * q) as XYZ
      const spread = 0.071 + 0.099 * r()
      const b = j === 5 ? 0 : (j % 2 ? 1 : -1) * (1.473 - 0.871 * q)
      foliage.leaf(
        point,
        a + b,
        spread,
        -0.096 + r() * 0.212,
        0.044 + 0.038 * r(),
        base,
        0.023 + 0.051 * r(),
        true,
      )
    }
    if ((k === 2 || k === 4 || k === 8 || k === 11 || k === 13) && r() > 0.269) {
      const fruit = group(p, start[0] + 0.157 * sin(a), start[1] - 0.086, start[2] + 0.152 * cos(a))
      const tip: XYZ = [fruit.position.x, fruit.position.y + 0.107, fruit.position.z]
      beam(p, green, 0.005, start, tip, 0.005, 5)
      const count = Math.ceil(1.156 + r() * 3.557)
      for (let j = 0; j < count; j++) {
        const q = 0.058 * k + 0.272 * season + 0.13 * j - 0.243 * r()
        const ripe = q < 0.424 ? '#bd3926' : q < 0.587 ? '#d37628' : '#89a140'
        const u = a + 2 * j,
          xx = 0.062 * sin(u),
          zz = 0.062 * cos(u),
          yy = -j * 0.041
        beam(fruit, green, 0.004, [0, 0.112, 0], [xx, yy + 0.052, zz], 0.004, 5)
        const tomato = ball(fruit, m.tint(ripe, 0.386), 0.048 + r() * 0.019, xx, yy, zz, 8)
        tomato.scale.y = 0.892
        cyl(fruit, green, 0.029, 0.011, xx, yy + 0.051, zz, 5, 0.009)
      }
    }
  }
}

function greens(foliage: Leaves, r: Rand, x: number, y: number, z: number, h: number, kind: number) {
  const palettes = [
    ['#5a7c2d', '#758c39', '#8caa4a'],
    ['#375937', '#4b7749', '#719358'],
    ['#7f4537', '#695935', '#987444'],
    ['#466538', '#708648', '#547939'],
  ]
  const n = kind === 3 ? 9 : 14
  for (let j = 0; j < n; j++) {
    const q = j / n
    const a = j * 2.39 + r() * 0.314
    const out = h * (0.267 + q * 0.596) * (0.754 + 0.42 * r())
    const rise = h * (1 - q * 0.966) * (0.773 + 0.371 * r())
    const w = (kind === 3 ? 0.096 : 0.365) * h
    foliage.leaf(
      [x, y, z],
      a,
      out,
      rise,
      w * (0.716 + r() * 0.417),
      palettes[kind][j % 3],
      (kind === 3 ? 0.12 : 0.28) * h,
      true,
    )
  }
}

function tag(p: T.Group, m: Craft, name: string, x: number, y: number, z: number, angle = 0) {
  const t = group(p, x, y, z)
  t.rotation.set(-0.302, angle, -0.087, 'YXZ')
  panel(t, m.wood, '#997341', 0.041, 0.346, 0.018, 0, 0.116, 0)
  panel(t, m.wood, '#cdba86', 0.244, 0.092, 0.016, 0, 0.246, 0.012, 0.19)
  const map = paint(196, 74, (c, w, h) => {
    c.fillStyle = '#d1bf8f'
    c.fillRect(0, 0, w, h)
    c.fillStyle = '#3b4a34'
    c.font = 'italic bold 37px Georgia,serif'
    c.rotate(-0.024)
    c.fillText(name, 12, 51, w - 19)
  })
  mesh(t, new T.PlaneGeometry(0.238, 0.084), mat('#ffffff', 0.84, 0, { map }), 0, 0.246, 0.022)
}

function bed(g: T.Group, m: Craft, soil: T.Material, w: number, d: number, h: number) {
  box(g, soil, w - 0.074, h - 0.025, d - 0.073, 0, h / 2 - 0.013, 0)
  for (const k of [-1, 1]) {
    const wood = '#795b3f'
    for (const y of [h * 0.25, h * 0.75]) {
      panel(g, m.wood, wood, w, h / 2 - 0.008, 0.061, 0, y, k * (d / 2 - 0.031), 0.314)
      panel(g, m.wood, wood, 0.061, h / 2 - 0.008, d - 0.116, k * (w / 2 - 0.031), y, 0, 0.357)
    }
    for (const side of [-1, 1])
      panel(
        g,
        m.wood,
        '#6c563e',
        0.084,
        h + 0.141,
        0.081,
        k * (w / 2 - 0.103),
        h / 2,
        side * (d / 2 - 0.103),
        0.431,
      )
  }
}

function tray(g: T.Group, m: Craft, r: Rand, green: Leaves, x: number, y: number, z: number, kind: number) {
  const p = group(g, x, y, z)
  box(p, m.rubber, 0.547, 0.053, 0.344, 0, 0.031, 0)
  for (const k of [-1, 1]) {
    box(p, m.black, 0.574, 0.017, 0.023, 0, 0.062, 0.16 * k)
    box(p, m.black, 0.021, 0.016, 0.339, 0.271 * k, 0.062, 0)
  }
  for (let i = 0; i < 5; i++)
    for (let j = 0; j < 3; j++) {
      const xx = (i - 2) * 0.1,
        zz = (j - 1) * 0.101
      cyl(p, m.dark, 0.043, 0.018, xx, 0.064, zz, 7)
      if (r() > 0.18) greens(green, r, x + xx, y + 0.073, z + zz, 0.038 + r() * 0.074, kind)
    }
  return p
}

function bench(g: T.Group, m: Craft, r: Rand, green: Leaves) {
  const p = group(g, 2.259, 0, 0.489)
  p.rotation.y = -PI / 2
  staging(p, m, 4.661, 1.084, [0.166, 0.894], '#61674e')
  crate(p, m, -1.867, 0.167, -0.021, 0.005, 'SEEDS')
  for (let i = 0; i < 5; i++) {
    const x = -1.221 + 0.308 * i
    const h = 1 + Math.floor(r() * 4)
    for (let j = 0; j < h; j++) {
      lathe(
        p,
        m.tint('#995234'),
        [
          [0.085, 0.004],
          [0.121, 0.187],
          [0.137, 0.192],
          [0.137, 0.222],
          [0.111, 0.222],
          [0.1, 0.183],
          [0.074, 0.034],
        ],
        x,
        0.169 + j * 0.079,
        0.207,
        14,
      )
    }
  }
  for (const x of [0.479, 0.941, 1.632]) {
    const t = group(p, x, 0.164, -0.068)
    lathe(
      t,
      m.blue,
      [
        [0.176, 0.003],
        [0.199, 0.343],
        [0.209, 0.363],
        [0.182, 0.364],
        [0.164, 0.019],
      ],
      0,
      0,
      0,
      16,
    )
    ring(t, m.black, 0.206, 0.009, 0, 0.352, 0, 16)
    cyl(t, m.dark, 0.168, 0.026, 0, 0.031, 0, 16)
  }
  for (let i = 0; i < 8; i++) {
    const x = -1.981 + i * 0.533
    if (i === 6 || i === 2) continue
    const a = group(p, x, 0.894 + 0.003 * r(), -0.319)
    const k = 0.69 + r() * 0.766
    pot(a, m, 0, 0, 0, k, 13854 + i, i % 2 === 1)
  }
  for (let i = 0; i < 4; i++) {
    const z = -1.421 + 0.621 * i
    tray(g, m, r, green, 2.033, 0.896, z, i % 2)
  }
  paper(p, 1.92, 0.902, 0.319, 0.417, 0.287, 'SEED LIST', 86179, 0.24)
  // 長芽的種子包藏在筆記下方
  for (let i = 0; i < 3; i++) {
    const pack = group(p, 0.277 + i * 0.128, 0.901 + 0.007 * i, 0.216)
    pack.rotation.y = (r() - 0.5) * 0.717
    panel(pack, m.lime, '#e8cf98', 0.119, 0.009, 0.178, 0, 0, 0)
    box(pack, i === 0 ? m.red : m.sage, 0.111, 0.004, 0.083, 0, 0.006, 0.008)
    box(pack, m.cream, 0.096, 0.003, 0.009, 0, 0.0065, -0.061)
  }
  const line = group(p, -0.265, 1.681, -0.396)
  panel(line, m.wood, '#6b6044', 3.139, 0.048, 0.281, 0, 0, 0, 0.174)
  for (const k of [-1, 1]) {
    const x = k * 1.326
    panel(line, m.wood, '#6b684c', 0.058, 1.027, 0.079, x, -0.308, -0.091)
    panel(line, m.wood, '#6b684c', 0.043, 0.234, 0.044, x, -0.081, 0.017).rotation.x = 0.851
  }
  for (let i = 0; i < 11; i++) {
    const q = group(line, -1.341 + 0.262 * i, 0.03, r() * 0.026)
    const h = 0.132 + r() * 0.065
    if (i === 4 || i === 5) continue
    if (i % 3 === 0) pot(q, m, 0, 0, 0, 0.679, i + 7135, true)
    else {
      cyl(q, m.tint('#965437'), 0.083, h, 0, h * 0.5, 0, 13, 0.108)
      ring(q, m.tint('#be754f'), 0.108, 0.013, 0, h - 0.016, 0, 14)
    }
  }
}

function tumble(g: T.Group, m: Craft) {
  const r = random(507)
  // 花盆架外的一小串鞋印，靠門較深。
  for (let i = 0; i < 7; i++) {
    const h = group(g, 0.317 + 0.124 * (i % 2 ? 1 : -1) + i * 0.132, 0.005, 2.814 - i * 0.362)
    h.rotation.y = -0.394 + r() * 0.297
    const shade = m.tint(i < 3 ? '#61432a' : '#784c33')
    for (let j = 0; j < 5; j++)
      for (const k of [-1, 1]) {
        if (r() > 0.81) continue
        const mark = box(h, shade, 0.04, 0.002, 0.016, k * 0.022, 0.001, -0.102 + j * 0.047)
        mark.rotation.y = k * 0.394
      }
    for (let j = 0; j < 8; j++)
      cyl(h, shade, 0.007 + r() * 0.019, 0.003, (r() - 0.5) * 0.247, 0.0018, (r() - 0.5) * 0.271, 5)
  }
}
function rainBarrel(p: T.Group, m: Craft) {
  lathe(
    p,
    m.blue,
    [
      [0.276, 0.013],
      [0.322, 0.073],
      [0.331, 0.713],
      [0.303, 0.833],
      [0.291, 0.839],
      [0.296, 0.678],
    ],
    0,
    0,
    0,
    21,
  )
  for (const y of [0.073, 0.731, 0.826]) ring(p, m.black, 0.32, 0.016, 0, y, 0, 21)
  cyl(p, m.tint('#304d4d', 0.126, 0.291), 0.301, 0.019, 0, 0.741, 0, 21)
  pipe(
    p,
    m.brass,
    0.019,
    [
      [0, 0.218, 0.304],
      [0, 0.219, 0.429],
      [0, 0.146, 0.432],
    ],
    9,
  )
  cyl(p, m.bronze, 0.011, 0.099, 0, 0.271, 0.389, 9)
  ring(p, m.red, 0.048, 0.009, 0, 0.321, 0.389, 12)
}

export function nursery(parts: Sections, m: Craft) {
  const r0 = random(105467)
  const soilMap = paint(288, 416, (c, w, h) => {
    c.fillStyle = '#64422f'
    c.fillRect(0, 0, w, h)
    for (let i = 0; i < 9472; i++) {
      c.fillStyle = r0() > 0.52 ? '#d193683f' : '#190f0c8a'
      c.beginPath()
      c.ellipse(r0() * w, r0() * h, 0.5 + 2.891 * r0(), 0.6 + 5.11 * r0(), tau * r0(), 0, tau)
      c.fill()
    }
  })
  const soil = Array.from({ length: 6 }, () => mat('#ecdfbd', 0.934, 0, { map: soilMap }))
  const inside = parts.near('玻璃房・番茄、藥草與育苗盤', [11, 11.31, 0], 31)
  const g = group(inside, 11, house, 0)
  const r = random(936196)
  const green = greenery(g, r)
  const row = group(g, -2.161, 0, -0.41)
  bed(row, m, soil[0], 1.269, 4.971, 0.403)
  for (let j = 0; j < 7; j++) tomatoes(g, m, green, r, -2.239 + 0.175 * sin(j * 2), -2.447 + j * 0.638)
  for (let j = 0; j < 10; j++) greens(green, r, -1.784, 0.386, -2.54 + j * 0.491, 0.238 + r() * 0.124, 1)
  tag(g, m, 'Tomatoes', -1.888, 0.396, 1.974, 0.671)
  const box = group(g, 0.49, 0, -2.557)
  bed(box, m, soil[1], 3.677, 0.954, 0.394)
  for (let j = 0; j < 11; j++)
    for (let i = 0; i < 2; i++)
      greens(green, r, -1.061 + 0.313 * j, 0.368, -2.756 + 0.372 * i, 0.261 + r() * 0.262, j < 5 ? 0 : 3)
  tag(g, m, 'Basil', -0.766, 0.367, -2.197)
  tag(g, m, 'Chives', 1.298, 0.367, -2.172)
  bench(g, m, r, green)
  tumble(g, m)
  rainBarrel(group(g, -2.148, 0, 2.61), m)
  contact(g, m, 0.975, 0.989, -2.148, 0, 2.61)
  green.finish()
  joinParts(inside)
  return soil
}

/** 靠菜園入口的採收籃與輪車。菜畦之間留出能迴轉的走道。 */
function wheelbarrow(p: T.Group, m: Craft) {
  const g = group(p)
  for (const k of [-1, 1]) {
    panel(g, m.wood, '#8a6644', 0.062, 0.059, 1.86, k * 0.212, 0.371, 0.129, 0.283).rotation.x = -0.127
    panel(g, m.wood, '#6c5035', 0.073, 0.071, 0.311, k * 0.212, 0.489, 0.96, 0.263).rotation.x = -0.127
    panel(g, m.iron, '#4d7165', 0.038, 0.422, 1.122, k * 0.361, 0.611, -0.144, 0.324).rotation.z =
      -k * 0.331
    beam(g, m.black, 0.028, [k * 0.221, 0.023, 0.54], [k * 0.219, 0.423, 0.415])
    beam(g, m.black, 0.028, [k * 0.221, 0.023, 0.54], [k * 0.196, 0.444, 0.847])
  }
  for (const k of [-1, 1])
    panel(g, m.iron, '#59705f', 0.736, 0.432, 0.038, 0, 0.612, -0.152 + k * 0.497, 0.294).rotation.x =
      k * 0.224
  box(g, m.dark, 0.661, 0.04, 0.879, 0, 0.436, -0.141)
  ring(g, m.rubber, 0.18, 0.064, 0, 0.237, -0.654, 16).rotation.set(0, PI / 2, 0)
  cyl(g, m.blue, 0.144, 0.107, 0, 0.237, -0.654, 14).rotation.z = PI / 2
  cyl(g, m.bronze, 0.054, 0.499, 0, 0.237, -0.654, 8).rotation.z = PI / 2
  const r = random(229)
  for (let j = 0; j < 9; j++) {
    const o = ball(
      g,
      m.tint(j % 2 ? '#a97832' : '#81612c'),
      0.099,
      0.388 * (r() - 0.5),
      0.55 + r() * 0.183,
      0.712 * (r() - 0.5) - 0.14,
      7,
    )
    o.scale.set(1.287, 0.81, 1.114)
  }
}

export function kitchenGarden(parts: Sections, m: Craft, soil: T.Material[], shadow: Shade) {
  const p = parts.near('東院・菜畦、採收籃和輪車', [18.37, 10.37, 1.42], 71)
  const r = random(119679)
  for (const [i, { x, z, w, d, name }] of rows.entries()) {
    const bedstead = group(p, x, ground(x, z), z)
    const h = 0.263 + 0.128 * r()
    bed(bedstead, m, soil[i + 2], w, d, h)
    shadow(x, z, w * 1.1, 0.716, d * 0.762)
    const greensAt = greenery(bedstead, r)
    for (let j = 0; j < 9; j++)
      for (let k = 0; k < 3; k++) {
        if ((k + j === 7 && i === 3) || r() < 0.142) continue
        const xx = (k - 1) * w * 0.302 + 0.089 * (r() - 0.5),
          zz = d * (j - 4) * 0.103 + 0.111 * (r() - 0.5)
        if (i === 2) {
          const beet = ball(bedstead, m.tint('#7a3840'), 0.096, xx, h - 0.023, zz, 7)
          beet.scale.y = 1.38
        }
        if (i === 0) ball(bedstead, m.sage, 0.166, xx, h + 0.089, zz, 9)
        greens(
          greensAt,
          r,
          xx,
          h - 0.036,
          zz,
          (i === 1 ? 0.631 : 0.492) * (0.531 + r() * 0.49),
          [0, 3, 2, 3][i],
        )
      }
    greensAt.finish()
    tag(bedstead, m, name, -w * 0.26, h - 0.036, d * 0.5 - 0.118)
    if (i === 2 || i === 1) {
      for (const k of [-1, 1])
        for (const side of [-1, 1]) {
          dye(
            cyl(bedstead, m.wood, 0.033, 1.229, 0.507 * w * k, 0.503, 0.462 * d * side, 6),
            '#715338',
            0.37,
          )
        }
      for (const k of [-1, 1])
        pipe(
          bedstead,
          m.cream,
          0.008,
          [
            [k * w * 0.507, 1.02, -0.46 * d],
            [k * w * 0.522, 0.824, 0.074],
            [k * w * 0.507, 1.019, 0.46 * d],
          ],
          9,
          false,
          4,
        )
    }
  }
  wheelbarrow(group(p, 18.413, 10, -2.784), m)
  shadow(18.413, -2.784, 0.951, 0.573, 1.38)
  const bin = group(p, 20.72, 10, 1.044)
  crate(bin, m, 0, 0, 0, 0.117, 'POTATO')
  crate(bin, m, 0.177, 0.491, 0.012, -0.054)
  const rain = group(p, 14.684, 10, 4.774)
  rainBarrel(rain, m)
  shadow(14.684, 4.774, 0.594, 0.623)
  joinParts(p)
}
