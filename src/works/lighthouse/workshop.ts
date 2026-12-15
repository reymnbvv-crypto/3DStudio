import * as T from 'three'
import { ball, beam, box, cyl, group, mesh, pipe, random } from '../../engine/art'
import { coil, contact, dye, joinParts, lettering, panel, ring, round, type Craft } from './craft'
import { PI, house, cos, sin, tau } from './island'
import { crate, trap } from './harbour'
import { book, bottle, jar, paper } from './housewares'
import type { Sections } from './sections'

export function staging(g: T.Group, m: Craft, w: number, d: number, levels: number[], finish = '#6a4e31') {
  const top = levels.at(-1)!
  for (const k of [-1, 1])
    for (const j of [-1, 1]) {
      const x = k * (w / 2 - 0.086),
        z = j * (d / 2 - 0.076)
      panel(g, m.wood, finish, 0.089, top - 0.044, 0.086, x, (top - 0.044) / 2, z, 0.341)
      box(g, m.black, 0.095, 0.076, 0.089, x, 0.041, z)
      contact(g, m, 0.39, 0.284, x, 0, z)
    }
  for (const h of levels) {
    const n = Math.ceil(d / 0.18)
    for (let i = 0; i < n; i++)
      panel(
        g,
        m.wood,
        i % 2 ? finish : '#8e663c',
        w,
        0.059,
        d / n - 0.005,
        0,
        h - 0.03,
        ((i + 0.5) * d) / n - d / 2,
        0.218,
      )
    for (const k of [-1, 1]) {
      panel(g, m.wood, finish, w - 0.141, 0.085, 0.048, 0, h - 0.102, k * (d / 2 - 0.062), 0.211)
      for (const side of [-1, 1])
        cyl(
          g,
          m.black,
          0.011,
          0.022,
          k * (w / 2 - 0.086),
          h - 0.102,
          side * (d / 2 - 0.028),
          7,
        ).rotation.x = PI / 2
    }
  }
  contact(g, m, w * 1.38, d * 1.46, 0, 0, 0)
}

export function tin(
  g: T.Object3D,
  m: Craft,
  x: number,
  y: number,
  z: number,
  color: string,
  a: number,
  name?: string,
) {
  const p = group(g, x, y, z)
  p.rotation.y = a
  const zinc = m.tint('#8c8980', 0.58, 0.525)
  const paint = m.tint(color)
  cyl(p, zinc, 0.134, 0.294, 0, 0.147, 0, 18)
  cyl(p, paint, 0.135, 0.164, 0, 0.151, 0, 18)
  for (const h of [0.013, 0.288]) ring(p, m.black, 0.135, 0.007, 0, h, 0, 16)
  cyl(p, paint, 0.126, 0.008, 0, 0.294, 0, 18)
  for (let j = 0; j < 4; j++) {
    const b = j * 2.53 + 0.16 * a
    const d = 0.046 + 0.069 * Math.abs(sin(b))
    cyl(p, paint, 0.008, d, 0.134 * sin(b), 0.272 - d / 2, 0.134 * cos(b), 7)
  }
  pipe(
    p,
    m.black,
    0.006,
    [
      [-0.138, 0.243, 0],
      [-0.135, 0.166, 0.123],
      [0, 0.084, 0.171],
      [0.135, 0.153, 0.121],
      [0.138, 0.243, 0],
    ],
    12,
    false,
    5,
  )
  if (name) lettering(p, ['MARINE', name], [0.171, 0.116], [0, 0.151, 0.14], '#e7d5a7', color)
  return p
}

function vice(p: T.Group, m: Craft) {
  const color = '#334e54'
  const steel = m.tint('#969286', 0.41, 0.63)
  dye(cyl(p, m.iron, 0.124, 0.045, 0, 0.023, 0, 12), color)
  panel(p, m.iron, color, 0.141, 0.132, 0.161, 0, 0.105, 0, 0.281)
  for (const z of [0.078, 0.199]) {
    panel(p, m.iron, color, 0.163, 0.161, 0.059, 0, 0.143, z, 0.243)
    box(p, steel, 0.176, 0.031, 0.067, 0, 0.217, z)
  }
  beam(p, steel, 0.021, [0, 0.099, 0.057], [0, 0.099, 0.343])
  cyl(p, m.bronze, 0.035, 0.072, 0, 0.099, 0.324).rotation.x = PI / 2
  const q = group(p, 0, 0.09, 0.33)
  q.rotation.z = -0.34
  cyl(q, steel, 0.009, 0.364, 0, -0.045, 0, 9)
  for (const k of [-0.225, 0.139]) ball(q, steel, 0.021, 0, k, 0, 9)
  for (let i = 0; i < 4; i++)
    cyl(p, m.black, 0.015, 0.017, 0.099 * sin((i * PI) / 2), 0.051, 0.099 * cos((i * PI) / 2), 6)
  // 夾到一半的補窗木料
  panel(p, m.wood, '#b99456', 0.448, 0.052, 0.047, 0.083, 0.218, 0.137, 0.238)
}

function bench(g: T.Group, m: Craft) {
  const w = 3.286,
    h = 0.912
  staging(g, m, w, 0.878, [0.211, h])
  const r = random(1772)
  for (let i = 0; i < 3; i++) {
    const x = (i - 1) * 0.803
    crate(g, m, x - 0.136, 0.218, -0.051, 0.051 * (i - 1))
    const color = ['#314e50', '#a9402d', '#566c52'][i]
    tin(
      g,
      m,
      -1.394 + i * 0.327,
      h,
      -0.193 + 0.069 * r(),
      color,
      r() * 0.54 - 0.23,
      i === 0 ? 'TEAL' : undefined,
    )
  }
  const jarPos = group(g, -1.281, h, 0.166)
  cyl(jarPos, m.bronze, 0.077, 0.134, 0, 0.067, 0, 14)
  for (let i = 0; i < 7; i++) {
    const p = group(jarPos, 0.036 * sin(i * 2), 0.076, 0.024 * cos(i))
    p.rotation.set(0.249 * cos(i * 2), r() * PI, 0.33 * sin(i * 2))
    const l = 0.191 + 0.133 * r()
    cyl(p, m.dark, 0.009, l, 0, l * 0.5, 0, 7)
    box(p, m.brass, 0.044, 0.048, 0.018, 0, l - 0.019, 0)
    panel(p, m.cloth, i % 2 ? '#d09c68' : '#b3a882', 0.041, 0.055, 0.017, 0, l + 0.024, 0, 0.314)
  }
  for (let i = 0; i < 3; i++) {
    panel(
      g,
      m.wood,
      i % 2 ? '#a48050' : '#cda973',
      0.858 - r() * 0.239,
      0.039,
      0.154,
      0.715,
      h + 0.021 + i * 0.042,
      -0.217,
      0.291,
    ).rotation.y = 0.17 * (r() - 0.562)
  }
  paper(g, -0.124, h + 0.003, 0.03, 0.474, 0.531, 'WINDOW  •  2A', 91207, -0.137)
  const pencil = group(g, 0.119, h + 0.016, 0.194)
  pencil.rotation.y = 0.52
  beam(pencil, m.red, 0.006, [0, 0, 0], [0.179, 0, 0], 0.006, 6)
  beam(pencil, m.cream, 0.006, [-0.021, 0, 0], [0, 0, 0], 0.002, 6)
  const meter = group(g, -0.576, h + 0.024, 0.226)
  meter.rotation.y = 0.245
  for (let j = 0; j < 4; j++) {
    const part = panel(meter, m.wood, '#ce9140', 0.326, 0.007, 0.029, 0.016 * (j % 2), j * 0.008 - 0.018, 0)
    part.rotation.y = j % 2 === 0 ? 0.101 : -0.119
  }
  for (let j = 0; j < 20; j++)
    box(
      meter,
      m.black,
      0.002,
      0.002,
      j % 5 === 0 ? 0.017 : 0.009,
      -0.126 + j * 0.015,
      0.011,
      (j - 10) * 0.00182 + 0.004,
    )
  vice(group(g, 1.207, h, 0.311), m)
  // 一盞可以移動燈頭的舊工作燈
  const p = group(g, 1.392, h, -0.222)
  cyl(p, m.blue, 0.139, 0.045, 0, 0.023, 0, 16, 0.106)
  for (const k of [-1, 1]) {
    const z = k * 0.024
    beam(p, m.black, 0.01, [0, 0.051, z], [0.141, 0.469, z])
    beam(p, m.black, 0.01, [0.141, 0.469, z], [-0.191, 0.834, z])
  }
  for (const [x, y] of [
    [0.141, 0.469],
    [0, 0.083],
    [-0.191, 0.834],
  ])
    cyl(p, m.bronze, 0.036, 0.071, x, y, 0, 11).rotation.x = PI / 2
  const cone = group(p, -0.231, 0.783, 0)
  cone.rotation.z = -0.579
  cyl(cone, m.blue, 0.146, 0.178, 0, -0.054, 0, 18, 0.066)
  ring(cone, m.brass, 0.146, 0.008, 0, -0.144, 0, 18)
  ball(cone, m.cream, 0.049, 0, -0.146, 0, 10)
  pipe(
    p,
    m.black,
    0.009,
    [
      [0.023, 0.019, 0.049],
      [0.276, 0.032, 0.066],
      [0.277, -0.284, 0.071],
      [0.283, -0.707, -0.132],
    ],
    12,
  )
}

function tackle(p: T.Group, m: Craft) {
  const w = 3.05,
    r = random(772)
  staging(p, m, w, 0.664, [0.139, 0.793, 1.316, 1.847, 2.334], '#596050')
  const cord = m.tint('#ad895b')
  trap(p, m, -0.782, 0.141, 0, -0.032)
  crate(p, m, 0.251, 0.14, -0.03, -0.042, 'BOLTS')
  for (let j = 0; j < 2; j++) coil(p, cord, 0.182, 6, 0.783 + 0.43 * j, 0.815, -0.017)
  for (let j = 0; j < 5; j++) {
    const x = -1.277 + j * 0.259
    jar(
      p,
      m,
      x,
      0.794,
      r() * 0.061,
      0.102,
      0.205 + 0.083 * r(),
      j % 2 ? m.dark : m.sage,
      j === 1 ? 'PINS' : undefined,
    )
  }
  for (let j = 0; j < 3; j++) {
    const x = -1.334 + j * 0.348
    const k = group(p, x, 1.319, 0.094)
    const a = r() * 0.18
    k.rotation.y = a
    cyl(k, j === 0 ? m.red : j === 1 ? m.black : cord, 0.094, 0.233, 0, 0.136, 0, 16)
    for (const h of [0.021, 0.247]) dye(cyl(k, m.wood, 0.141, 0.032, 0, h, 0, 16), '#8e663c', 0.22)
    cyl(k, m.dark, 0.037, 0.279, 0, 0.139, 0, 9)
  }
  for (const x of [0, 0.59, 1.19]) round(p, m.blue, 0.51, 0.239, 0.377, x, 1.438, 0, 0.022)
  for (let i = 0; i < 4; i++)
    tin(p, m, 0.211 + i * 0.349, 1.847, 0.038, ['#566c52', '#8a7359', '#a9402d', '#314e50'][i], 0.7 - r())
  for (let j = 0; j < 4; j++) {
    const x = -1.242 + j * 0.269
    bottle(p, m, x, 1.852, r() * 0.087, 0.274 + r() * 0.087, j % 2 ? '#62472b' : '#354e44')
  }
  trap(p, m, 0.774, 2.337, 0, 0.021)
  coil(p, cord, 0.283, 6, -0.631, 2.353, 0)
}

function longHandles(p: T.Group, m: Craft) {
  for (let i = 0; i < 5; i++) {
    const x = (i - 2) * 0.331
    const y = 1.487 + 0.21 * sin(i * 3.477)
    const h = group(p, x, 0.056, 0.164)
    h.rotation.x = -0.085
    h.rotation.z = 0.048 * sin(i * 2.914)
    dye(cyl(h, m.wood, 0.023, y, 0, y * 0.5, 0, 9), '#9b7042', 0.216)
    cyl(h, m.bronze, 0.029, 0.086, 0, 0.109, 0, 9)
    if (i === 2 || i === 4) {
      box(h, m.dark, 0.273, 0.064, 0.081, 0, 0.045, 0)
      for (let j = 0; j < 16; j++)
        box(h, i === 2 ? m.cream : m.bronze, 0.014, 0.063, 0.064, (j - 7.5) * 0.017, -0.017, 0).rotation.z =
          (7.5 - j) * 0.033
    } else {
      round(h, m.black, 0.196, 0.269, 0.021, 0, 0.096, 0, 0.041)
      cyl(h, m.brass, 0.029, 0.193, 0, 0.163, 0.016, 9)
      const handle = ring(h, m.black, 0.072, 0.019, 0, y + 0.049, 0, 10)
      handle.rotation.x = 0
      box(h, m.dark, 0.172, 0.032, 0.035, 0, y + 0.119, 0)
    }
    for (const k of [-1, 1]) {
      const xx = x + k * 0.045
      beam(p, m.bronze, 0.011, [xx, y * 0.713, -0.031], [xx, y * 0.713, 0.178])
    }
  }
  panel(p, m.wood, '#446453', 1.928, 0.348, 0.051, 0, 1.128, -0.079, 0.22)
}
function hooks(g: T.Group, m: Craft) {
  const steel = m.tint('#908d7a', 0.42, 0.56)
  panel(g, m.wood, '#584730', 1.026, 0.962, 0.095, 0, 0, 0, 0.231)
  for (const h of [-0.352, 0.358]) panel(g, m.wood, '#7f6346', 1.079, 0.088, 0.088, 0, h, 0.049, 0.225)
  for (let j = 0; j < 6; j++) {
    const x = (j - 2.5) * 0.16
    beam(g, m.black, 0.012, [x, 0.247, 0.027], [x, 0.247, 0.157])
    const tool = group(g, x, 0.235, 0.114)
    if (j < 3) {
      ring(tool, steel, 0.043, 0.012, 0, 0, 0, 10).rotation.x = 0
      const d = 0.314 + 0.045 * j
      box(tool, steel, 0.039, d, 0.022, 0, -0.033 - d * 0.5, 0)
      ring(tool, steel, 0.052, 0.017, 0, -d - 0.053, 0, 9).rotation.x = 0
    } else if (j !== 4) {
      cyl(tool, j === 5 ? m.red : m.dark, 0.031, 0.133, 0, -0.117, 0, 8, 0.025)
      cyl(tool, steel, 0.009, 0.284, 0, -0.294, 0, 7)
      ring(tool, m.dark, 0.034, 0.008, 0, 0.014, 0, 10).rotation.x = 0
    }
  }
}

export function workshop(parts: Sections, m: Craft) {
  const work = parts.near('工具間・正等著換玻璃的窗框', [6, 11.49, 11], 15)
  const g = group(work, 6, house, 11)
  bench(group(g, 0, 0, -1.564), m)
  const rack = group(g, 2.224, 0, 0.17)
  rack.rotation.y = -PI / 2
  tackle(rack, m)
  const brushes = group(g, -2.292, 0, 0.836)
  brushes.rotation.y = PI / 2
  longHandles(brushes, m)
  hooks(group(g, -1.769, 1.749, -1.964), m)
  const shelf = group(g, -2.097, 0, -1.069)
  shelf.rotation.y = PI / 2
  crate(shelf, m, 0, 0, 0, 0.087)
  book(shelf, m, -0.1, 0.493, 0.071, 0.26, 0.182, 0.054, '#596458', 'MARINE')
  const frame = group(g, -1.646, 0, 1.766)
  frame.rotation.set(-0.149, 0.051, 0.063)
  for (const i of [-1, 1]) {
    panel(frame, m.wood, '#ae9770', 0.087, 1.19, 0.063, i * 0.447, 0.593, 0, 0.416)
    for (const h of [0.051, 0.609, 1.146])
      panel(frame, m.wood, '#b79a64', 0.434, 0.059, 0.059, i * 0.221, h, 0.003, 0.299)
  }
  panel(frame, m.wood, '#b79a64', 0.045, 1.138, 0.044, 0, 0.592, 0.003, 0.291)
  for (const [x, y] of [
    [-0.22, 0.329],
    [0.22, 0.329],
    [0.22, 0.885],
  ])
    mesh(frame, new T.PlaneGeometry(0.417, 0.489), m.indoorPane, x, y, 0)
  const stool = group(g, 0.921, 0, -0.357)
  for (let j = 0; j < 3; j++) {
    const a = (j * tau) / 3
    dye(
      beam(
        stool,
        m.wood,
        0.036,
        [0.204 * sin(a), 0.009, 0.204 * cos(a)],
        [0.143 * sin(a), 0.559, 0.143 * cos(a)],
        0.032,
      ),
      '#71563d',
      0.38,
    )
  }
  ring(stool, m.black, 0.181, 0.012, 0, 0.217, 0, 14)
  dye(cyl(stool, m.wood, 0.231, 0.067, 0, 0.559, 0, 18), '#936949', 0.231)
  contact(stool, m, 0.812, 0.812, 0, 0, 0)
  joinParts(work)
}
