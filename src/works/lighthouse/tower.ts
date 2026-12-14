import * as T from 'three'
import { ball, beam, box, cyl, group, mesh, pipe, random } from '../../engine/art'
import type { XYZ } from '../../engine/artwork'
import { dye, joinParts, lathe, lettering, panel, ring, type Craft } from './craft'
import { hill, tower, cos, sin, PI, clamp, tau } from './island'
import { spiral, stride, storey, summit, railRadius, roomRadius, deckRadius, portals } from './site'
import type { Sections } from './sections'
import { arc, course } from './arc'
import { fixed, windowAt } from './joinery'

const height = summit - hill
const unit = tau / 40
const radius = (h: number) => 3.871 - 0.386 * clamp(h / height)
const chalk = '#f2e6c9',
  red = '#973426',
  rail = '#27383b'
const radial = (parent: T.Group, a: number, r: number, h: number) => {
  const g = group(parent, r * sin(a), h, r * cos(a))
  g.rotation.y = a
  return g
}

function shaft(g: T.Group, m: Craft) {
  const inner = 3.227
  const rand = random(316)
  const surround = (a: number, b: number, t: number, u: number) => {
    if (u - t < 0.012) return
    const cuts = Math.ceil((b - a) / unit) * 2
    arc(
      g,
      m.lime,
      chalk,
      [
        [inner, t],
        [radius(t), t],
        [radius(u), u],
        [inner, u],
      ],
      a,
      b,
      cuts,
      t < 0.32 ? 0.39 : 0.103,
    )
  }
  for (const [x, y] of [
    [2, 9],
    [11, 19],
    [21, 29],
    [31, 38],
  ])
    surround(x * unit, y * unit, 0, height)
  for (const i of [0, 10, 20, 30]) {
    const a = i * unit
    const spread = i === 0 ? unit * 2 : unit
    const tread = i === 0 ? 0 : Math.ceil((a - spiral.start) / stride) * spiral.rise
    let last = i === 0 ? 2.35 : 0
    for (let j = i === 0 ? 1 : 0; j < 4; j++) {
      const sill = j * storey + tread + 0.815
      const top = Math.min(sill + 1.548, height - 0.38)
      if (top - sill < 1.177) continue
      surround(a - spread, a + spread, last, sill)
      const radiusMid = radius((sill + top) / 2)
      const depth = radiusMid - inner
      const wall = radial(g, a, inner + depth / 2, 0)
      const width = 2 * (inner + depth / 2) * sin(unit)
      fixed(wall, m, windowAt(0, width, sill, top), depth + 0.104)
      for (const k of [-1, 1]) {
        panel(
          wall,
          m.lime,
          '#dbd0b3',
          0.142,
          top - sill,
          depth + 0.086,
          k * (width / 2 + 0.03),
          (sill + top) / 2,
          -0.041,
          0.27,
        )
        for (let l = 0; l < 3; l++)
          panel(
            wall,
            m.stone,
            '#beb397',
            0.214,
            (top - sill) / 3 - 0.012,
            0.102,
            k * (width / 2 + 0.057),
            sill + ((l + 0.5) * (top - sill)) / 3,
            depth / 2 - 0.016,
            0.24,
          )
      }
      last = top
    }
    surround(a - spread, a + spread, last, height)
  }
  const half = portals.tower.w / 2
  for (const k of [-1, 1]) {
    panel(g, m.lime, '#b5ac96', 0.31, 2.405, 0.557, k * (half + 0.205), 1.17, 3.516, 0.42)
    for (let i = 0; i < 7; i++) {
      panel(
        g,
        m.stone,
        new T.Color('#a49a80').multiplyScalar(0.83 + 0.22 * rand()),
        0.429,
        0.344,
        0.296,
        k * (half + 0.283),
        0.174 + i * 0.351,
        3.756,
        0.34,
      )
    }
  }
  panel(g, m.stone, '#9b917f', 2.845, 0.253, 0.424, 0, 2.468, 3.755, 0.31)
  panel(g, m.stone, '#776758', 3.151, 0.101, 0.488, 0, 2.645, 3.777, 0.26)
  // 門下連續路面、底座斜腳、滴水線
  dye(cyl(g, m.stone, 4.16, 0.276, 0, -0.153, 0, 80), '#665e54', 0.23)
  for (let i = 0; i < 21; i++) {
    course(
      g,
      m.stone,
      new T.Color('#8b806e').multiplyScalar(0.83 + 0.24 * rand()),
      0.856,
      4.12,
      -0.16,
      0.003,
      (tau * i) / 21 + 0.001,
      (tau * (i + 1)) / 21 - 0.001,
      5,
    )
  }
  arc(
    g,
    m.stone,
    '#786f63',
    [
      [3.82, 0],
      [4.118, 0],
      [4.01, 0.725],
      [3.892, 0.854],
      [3.822, 0.867],
    ],
    unit * 2,
    tau - unit * 2,
    72,
    0.49,
  )
  course(g, m.stone, '#9e9582', 3.832, 3.996, 0.728, 0.811, unit * 2, tau - unit * 2, 72)
  const plate = radial(g, -0.438, 3.85, 1.522)
  panel(plate, m.iron, '#34524d', 0.883, 0.628, 0.058, 0, 0, 0, 0.28)
  lettering(
    plate,
    ['GREYCAPE', 'LIGHT   •   1891', 'H  39 M   /   WHITE'],
    [0.828, 0.574],
    [0, 0, 0.033],
    '#2d4b49',
    '#f8e6ad',
  )
  for (const y of [4.271, 8.718, 13.258, 17.51]) {
    const r = radius(y)
    course(g, m.lime, '#c4beaa', r - 0.027, r + 0.043, y, y + 0.063, 0, tau, 80, 0.42)
  }
  // 迎風面修補過的外漆與下緣色帶
  for (let i = 0; i < 38; i++) {
    const a = rand() * tau
    const y = 0.935 + rand() * 15.31
    if (Math.abs(sin(a * 2)) < 0.71) continue
    const dx = 0.037 + rand() * 0.128,
      h = 0.047 + rand() * 0.291
    const r = radius(y)
    arc(
      g,
      m.lime,
      rand() < 0.5 ? '#e0d6be' : '#efe6d2',
      [
        [r - 0.042, y],
        [r + 0.002, y],
        [radius(y + h) + 0.002, y + h],
        [radius(y + h) - 0.037, y + h],
      ],
      a,
      a + dx,
      4,
      0.09,
    )
  }
  const cable = radial(g, -0.662, 3.879, 0)
  pipe(
    cable,
    m.black,
    0.042,
    [
      [0.06, 0.074, 0.263],
      [0.028, 0.71, 0.184],
      [0, 1.344, 0.075],
      [-0.034, 2.731, 0.062],
      [0, 4.416, 0.014],
      [0, 17.693, -0.281],
    ],
    24,
  )
  for (let i = 0; i < 15; i++)
    box(cable, m.bronze, 0.131, 0.047, 0.167, 0, 1.08 + i * 1.139, 0.062 - 0.0241 * i)
}

function stairs(g: T.Group, m: Craft) {
  const rand = random(30521)
  const curve: XYZ[] = []
  const { start, rise, count, turns, steps } = spiral
  const stone = new T.Color('#a8997e'),
    dark = new T.Color('#786e61')
  const treadY = (i: number) => storey * Math.floor(i / count) + Math.min(i % count, steps) * rise
  dye(cyl(g, m.lime, 0.916, height - 0.025, 0, height / 2, 0, 60), '#c7bba2', 0.36)
  for (let i = 0; i < count * turns; i++) {
    const a = start + i * stride,
      b = a + stride
    const y = treadY(i + 1)
    const riser = stone.clone().lerp(dark, rand() * 0.59)
    const slab = course(g, m.stone, riser, 0.909, 3.248, y - 0.252, y - 0.003, a, b, 3, 0.44)
    slab.receiveShadow = true
    if (i % count < steps) {
      course(g, m.stone, '#c2ad89', 1.027, 3.174, y - 0.045, y + 0.001, a - 0.0064, a + 0.022, 2, 0.44)
      const post = radial(g, a + 0.019, 1.07, y)
      cyl(post, m.black, 0.023, 0.943, 0, 0.46, 0, 9)
      cyl(post, m.bronze, 0.054, 0.077, 0, 0.041, 0, 10)
      cyl(post, m.brass, 0.034, 0.065, 0, 0.854, 0, 10)
    }
    curve.push([1.07 * sin(a), treadY(i) + 1.005, 1.07 * cos(a)])
  }
  curve.push([1.07 * sin(start), height + 1.005, 1.07 * cos(start)])
  pipe(g, m.brass, 0.044, curve, 460, false, 9)
  for (let i = 0; i <= turns; i++) {
    const y = i * storey
    for (const [h, r] of [
      [0.038, 0.964],
      [0.226, 0.941],
      [2.861, 0.957],
    ]) {
      if (y + h > height) continue
      dye(cyl(g, m.iron, r, 0.139, 0, y + h, 0, 40), rail, 0.26)
    }
    if (i === turns) continue
    const sign = radial(g, 0.008, 0.932, y + 1.62)
    box(sign, m.black, 0.691, 0.536, 0.056, 0, 0, 0)
    lettering(
      sign,
      [['01   STORES', '02   PUMP', '03   WIRELESS', '04   WATCH'][i], 'UP   →   LANTERN'],
      [0.667, 0.511],
      [0, 0, 0.035],
      '#26403d',
      '#f4e4b9',
    )
    for (const k of [-1, 1])
      for (const j of [-1, 1]) ball(sign, m.brass, 0.017, 0.305 * k, j * 0.229, 0.042, 7)
    const sconce = radial(g, 0.04, 1.027, y + 2.354)
    cyl(sconce, m.glow, 0.095, 0.304, 0, 0, 0, 10)
    for (const k of [-1, 1]) {
      cyl(sconce, m.black, 0.118, 0.037, 0, k * 0.145, 0, 10)
      box(sconce, m.black, 0.012, 0.307, 0.014, 0.073 * k, 0, 0.073)
      beam(sconce, m.bronze, 0.023, [0, k * 0.163, 0], [0, k * 0.163, -0.159])
    }
    ring(sconce, m.bronze, 0.111, 0.013, 0, 0, 0, 12)
  }
  // 位於最高一圈的上方，平台保留通往下層的實體梯口。
  const end = start + 11 * stride
  course(g, m.slate, '#68665f', 0.883, 3.328, height - 0.189, height, start, end, 25)
  const bar = radial(g, end, 0, height)
  for (let i = 0; i < 9; i++) {
    const z = 0.985 + i * 0.269
    cyl(bar, m.black, 0.024, 1.154, 0, 0.558, z, 8)
    cyl(bar, m.bronze, 0.054, 0.057, 0, 0.029, z, 8)
  }
  for (const y of [0.401, 1.101]) beam(bar, y < 1 ? m.black : m.brass, 0.038, [0, y, 0.961], [0, y, 3.269])
}

function gallery(g: T.Group, m: Craft) {
  const rad = roomRadius
  const eaves = 3.837
  const r = railRadius
  const base = group(g, 0, height, 0)
  arc(
    base,
    m.iron,
    red,
    [
      [3.24, -0.744],
      [3.59, -0.744],
      [3.844, -0.453],
      [4.461, -0.272],
      [deckRadius, -0.237],
      [deckRadius, -0.096],
      [rad, -0.096],
    ],
    0,
    tau,
    80,
    0.41,
  )
  course(base, m.slate, '#6f6860', 3.216, deckRadius, -0.142, 0, 0, tau, 80)
  course(base, m.iron, rail, 4.407, 4.732, -0.191, -0.067)
  for (let i = 0; i < 32; i++) {
    const a = (tau * i) / 32
    const post = radial(base, a, railRadius, 0)
    cyl(post, m.black, 0.032, 1.159, 0, 0.541, 0, 10)
    cyl(post, m.black, 0.077, 0.135, 0, 0.06, 0, 10)
    cyl(post, m.bronze, 0.05, 0.038, 0, 0.934, 0, 10)
    if (i % 2 === 0) {
      const gusset = radial(base, a, 0, 0)
      beam(gusset, m.black, 0.074, [0, -1.481, 3.49], [0, -0.212, 4.553], 0.081, 8)
      beam(gusset, m.black, 0.049, [0, -1.155, 3.574], [0, -0.216, 4.034], 0.077, 8)
      panel(gusset, m.iron, rail, 0.19, 0.752, 0.19, 0, -1.119, 3.529, 0.41)
    }
  }
  for (const h of [0.323, 0.68, 1.121]) ring(base, m.black, r, h > 1 ? 0.044 : 0.021, 0, h, 0, 80)
  const opening = 2 * unit
  course(base, m.iron, red, rad - 0.081, rad + 0.068, 0, 0.813, opening, tau - opening, 72, 0.34)
  for (const h of [0.123, 0.816])
    course(base, m.iron, rail, rad - 0.087, rad + 0.082, h - 0.053, h + 0.047, opening, tau - opening, 72)
  // 每格燈室窗都有下擋水板和橫向壓條，留出可滑動的南門。
  for (let i = 2; i <= 38; i += 2) {
    const a = i * unit
    const frame = radial(base, a, rad, 0)
    panel(frame, m.iron, rail, 0.084, eaves, 0.123, 0, eaves / 2, 0, 0.27)
    for (const h of [0.805, 2.323, 3.605]) {
      box(frame, m.bronze, 0.104, 0.125, 0.148, 0, h, 0)
      cyl(frame, m.brass, 0.023, 0.166, 0, h, 0, 6).rotation.x = PI / 2
    }
    if (i === 38) continue
    const pane = radial(base, a + unit, rad * cos(unit), 0)
    const width = 2 * rad * sin(unit)
    const glass = mesh(pane, new T.PlaneGeometry(width, eaves - 0.8), m.pane, 0, (eaves + 0.8) / 2, 0)
    glass.castShadow = false
    for (const h of [2.329, 3.588]) box(pane, m.black, width, 0.043, 0.061, 0, h, 0)
  }
  for (const k of [-1, 1]) panel(base, m.iron, rail, 0.311, 3.835, 0.143, k * 0.899, 1.91, rad - 0.1, 0.26)
  panel(base, m.iron, rail, 1.72, 1.496, 0.192, 0, 3.088, rad - 0.018, 0.27)
  box(base, m.bronze, 2.861, 0.063, 0.053, -0.153, 2.501, rad + 0.095)
  const weight = radial(base, -0.406, rad + 0.137, 2.508)
  cyl(weight, m.black, 0.06, 0.064, 0, 0, 0, 10).rotation.x = PI / 2
  const lip = eaves - 0.124
  for (const h of [lip, lip + 0.133, lip + 0.219]) {
    dye(cyl(base, m.iron, h === lip ? 3.387 : 3.628, 0.152, 0, h, 0, 64), h === lip ? rail : red, 0.35)
  }
  const cap = group(base, 0, eaves + 0.176, 0)
  dye(
    lathe(
      cap,
      m.iron,
      [
        [3.641, -0.18],
        [3.67, -0.055],
        [3.531, 0.113],
        [3.173, 0.503],
        [2.456, 1.121],
        [1.502, 1.617],
        [0.381, 1.947],
        [0.312, 2.01],
        [0, 2.018],
      ],
      0,
      0,
      0,
      64,
    ),
    red,
    0.22,
  )
  for (let i = 0; i < 16; i++) {
    const seam = radial(cap, (i * tau) / 16, 0, 0)
    pipe(
      seam,
      m.red,
      0.026,
      [
        [0, -0.057, 3.675],
        [0, 0.099, 3.58],
        [0, 0.539, 3.159],
        [0, 1.128, 2.47],
        [0, 1.631, 1.5],
        [0, 1.972, 0.371],
      ],
      18,
      false,
      6,
    )
  }
  cyl(cap, m.black, 0.348, 0.34, 0, 2.07, 0, 20)
  cyl(cap, m.brass, 0.266, 0.133, 0, 2.238, 0)
  ball(cap, m.brass, 0.213, 0, 2.47, 0)
  cyl(cap, m.black, 0.034, 1.732, 0, 2.845, 0, 10)
  for (const a of [0, PI / 2]) {
    const arm = group(cap, 0, 2.893, 0)
    arm.rotation.y = a
    beam(arm, m.black, 0.024, [-0.751, 0, 0], [0.751, 0, 0])
    for (const k of [-1, 1]) ball(arm, m.brass, 0.06, k * 0.751, 0, 0, 8)
  }
}

export function whiteTower(scene: T.Scene, m: Craft, parts: Sections) {
  const { x, z } = tower
  const shell = group(scene, x, hill, z)
  shell.name = '灰岬燈塔・石灰白外壁與紅頂'
  shaft(shell, m)
  gallery(shell, m)
  joinParts(shell)
  parts.exterior(shell)
  const spiral = group(parts.near('塔內・百級旋梯', [x, hill + 9, z], 34), x, hill, z)
  stairs(spiral, m)
  joinParts(spiral)
  const vane = group(scene, x, summit + 7.394, z)
  vane.name = '風向標'
  beam(vane, m.brass, 0.031, [-0.931, 0, 0], [1.044, 0, 0])
  for (const k of [-1, 1]) {
    panel(vane, m.iron, '#2b3839', 0.379, 0.147, 0.034, -0.73, k * 0.081, 0).rotation.z = -k * 0.188
    beam(vane, m.brass, 0.034, [1.064, 0.002, 0], [0.788, k * 0.133, 0], 0.031, 6)
  }
  joinParts(vane)
  return vane
}
