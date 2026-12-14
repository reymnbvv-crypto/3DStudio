import * as T from 'three'
import { ball, beam, box, cyl, group, pipe } from '../../engine/art'
import { PI, cos, sin, tau, hill } from './island'
import { station, storey } from './site'
import type { Sections } from './sections'
import { coil, joinParts, lettering, panel, ring, round, type Craft } from './craft'
import { staging, tin } from './workshop'
import { crate } from './harbour'
import { book, books, paper } from './housewares'

function pump(p: T.Group, m: Craft) {
  const gray = m.tint('#75766a', 0.414, 0.6)
  panel(p, m.iron, '#3d4b4a', 0.881, 0.13, 0.446, 0, 0.064, 0, 0.36)
  for (const x of [-0.261, 0.259]) {
    cyl(p, m.bronze, 0.075, 1.796, x, 0.99, 0, 12)
    for (const y of [0.246, 0.346, 0.813, 1.355, 1.672]) {
      cyl(p, gray, 0.119, 0.057, x, y, 0, 11)
      for (let i = 0; i < 5; i++)
        cyl(p, m.black, 0.014, 0.081, x + 0.092 * sin((i * tau) / 5), y, 0.091 * cos((i * tau) / 5), 6)
    }
    pipe(
      p,
      gray,
      0.063,
      [
        [x, 1.882, 0],
        [x, 1.974, 0.002],
        [x, 2.031, -0.069],
        [x, 2.031, -0.441],
      ],
      9,
    )
    box(p, m.blue, 0.189, 0.247, 0.241, x, 1.11, 0)
    const gauge = group(p, x, 1.14, 0.145)
    cyl(gauge, m.black, 0.124, 0.077, 0, 0, 0, 16).rotation.x = PI / 2
    cyl(gauge, m.cream, 0.111, 0.012, 0, 0, 0.043, 16).rotation.x = PI / 2
    const needle = group(gauge, 0, 0, 0.055)
    needle.rotation.z = x > 0 ? 0.14 : -0.931
    box(needle, m.red, 0.009, 0.088, 0.007, 0, 0.041, 0)
    for (let i = 0; i < 13; i++) {
      const a = (i * PI) / 8 - PI * 0.75
      box(gauge, m.black, 0.004, 0.016, 0.009, 0.091 * sin(a), 0.091 * cos(a), 0.049).rotation.z = -a
    }
  }
  beam(p, m.bronze, 0.054, [-0.266, 0.664, 0], [0.265, 0.664, 0])
  cyl(p, m.bronze, 0.048, 0.24, 0, 0.664, 0.118, 9).rotation.x = PI / 2
  const wheel = group(p, 0, 0.664, 0.226)
  ring(wheel, m.red, 0.169, 0.019, 0, 0, 0, 22).rotation.x = 0
  for (let j = 0; j < 5; j++)
    beam(wheel, m.red, 0.012, [0, 0, 0], [0.169 * sin((j * tau) / 5), 0.169 * cos((j * tau) / 5), 0])
  cyl(wheel, m.black, 0.044, 0.067, 0, 0, 0, 7).rotation.x = PI / 2
  lettering(p, ['FRESH WATER'], [0.322, 0.067], [0, 0.067, 0.229], '#2b3934', '#e9cd9a')
}

function wireless(p: T.Group, m: Craft) {
  staging(p, m, 1.169, 0.521, [0.17, 0.971, 1.926], '#414c40')
  const radio = group(p, -0.09, 0.989, -0.033)
  round(radio, m.black, 0.688, 0.396, 0.371, 0, 0.196, 0, 0.028)
  panel(radio, m.iron, '#495453', 0.649, 0.359, 0.026, 0, 0.198, 0.19, 0.311)
  box(radio, m.dark, 0.401, 0.104, 0.019, -0.091, 0.286, 0.208)
  box(radio, m.glow, 0.389, 0.081, 0.013, -0.091, 0.286, 0.219)
  for (let i = 0; i < 33; i++)
    box(radio, m.black, 0.002, i % 5 ? 0.027 : 0.06, 0.007, -0.27 + 0.011 * i, 0.293, 0.229)
  box(radio, m.red, 0.006, 0.077, 0.009, -0.093, 0.293, 0.231)
  for (let j = 0; j < 6; j++) {
    const x = -0.254 + j * 0.061
    cyl(radio, m.black, 0.022, 0.052, x, 0.119, 0.229, 9).rotation.x = PI / 2
    box(radio, m.cream, 0.003, 0.016, 0.005, x, 0.13, 0.257)
  }
  for (let i = 0; i < 13; i++) box(radio, m.black, 0.005, 0.202, 0.012, 0.148 + i * 0.011, 0.219, 0.206)
  for (const x of [-0.26, 0.066]) cyl(radio, m.brass, 0.01, 0.523, x, 0.641, 0, 7)
  const mic = group(p, 0.401, 0.982, 0.103)
  round(mic, m.black, 0.177, 0.071, 0.168, 0, 0.037, 0, 0.013)
  pipe(
    mic,
    m.bronze,
    0.014,
    [
      [0, 0.059, 0],
      [0, 0.252, -0.016],
      [0, 0.357, 0.087],
    ],
    9,
  )
  round(mic, m.black, 0.106, 0.141, 0.083, 0, 0.368, 0.083, 0.028)
  for (let i = 0; i < 5; i++) box(mic, m.bronze, 0.076, 0.006, 0.006, 0, 0.321 + i * 0.022, 0.127)
  const cable = Array.from({ length: 94 }, (_, j): [number, number, number] => [
    0.372 - j * 0.0039,
    0.949 - 0.316 * sin((PI * j) / 93) + 0.021 * cos(j * 0.736),
    0.263 + 0.021 * sin(j * 0.736),
  ])
  cable[0] = [0.411, 1.019, 0.174]
  cable[93] = [0.006, 1.032, 0.201]
  pipe(p, m.rubber, 0.008, cable, 97, false, 5)
  books(p, m, -0.483, 1.932, 0.029, 6, 228)
  book(p, m, 0.277, 1.931, 0.03, 0.319, 0.198, 0.054, '#8f4f2e', 'VHF')
  crate(p, m, 0, 0.18, 0, -0.044)
}

function watch(p: T.Group, m: Craft) {
  staging(p, m, 1.17, 0.51, [0.893], '#7a6347')
  const binoculars = group(p, 0.304, 0.956, 0.014)
  binoculars.rotation.y = -0.252
  for (const k of [-1, 1]) {
    const x = k * 0.048
    cyl(binoculars, m.black, 0.034, 0.17, x, 0, 0, 12, 0.047).rotation.x = -PI / 2
    for (const [z, r] of [
      [-0.073, 0.049],
      [0.029, 0.041],
      [0.075, 0.034],
    ])
      cyl(binoculars, m.bronze, r, 0.017, x, 0, z, 12).rotation.x = PI / 2
    cyl(binoculars, m.rubber, 0.026, 0.033, x, 0, 0.102, 12).rotation.x = PI / 2
    cyl(binoculars, m.blue, 0.022, 0.011, x, 0, 0.118, 12).rotation.x = PI / 2
  }
  beam(binoculars, m.black, 0.021, [-0.053, 0, 0], [0.053, 0, 0])
  pipe(
    binoculars,
    m.dark,
    0.008,
    [
      [-0.08, 0, 0],
      [-0.101, -0.056, 0.149],
      [-0.028, -0.113, 0.26],
      [0.068, -0.259, 0.271],
      [0.142, -0.059, 0.262],
      [0.08, 0, 0.036],
    ],
    18,
  )
  book(p, m, -0.139, 0.896, 0.051, 0.375, 0.269, 0.039, '#375443').rotation.y = 0.026
  paper(p, -0.169, 0.937, 0.071, 0.343, 0.241, 'WATCH LOG', 33741, -0.089)
  const board = group(p, 0, 1.612, -0.177)
  panel(board, m.wood, '#634b36', 1.014, 0.716, 0.053, 0, 0, 0, 0.27)
  const chart = paper(board, 0, 0, 0.041, 0.691, 0.574, 'GREYCAPE   N', 57094)
  chart.rotation.x = PI / 2
  for (const x of [-0.417, 0.424])
    for (const y of [-0.315, 0.309]) ball(board, m.brass, 0.017, x, y, 0.039, 7)
  lettering(board, ['N', 'W', '—', 'S'], [0.102, 0.546], [0.416, 0, 0.032], '#365661', '#ffdfa3')
  for (const k of [-1, 1]) cyl(p, m.black, 0.024, 1.441, k * 0.431, 1.338, -0.209, 8)
  const scroll = group(p, -0.407, 0.306, 0)
  cyl(scroll, m.dark, 0.109, 0.571, 0, 0, 0, 16)
  for (let j = 0; j < 3; j++) {
    const d = cyl(
      scroll,
      m.cream,
      0.035,
      0.593 + j * 0.041,
      0.046 * cos((tau * j) / 3),
      0.171,
      0.046 * sin((tau * j) / 3),
      11,
    )
    d.rotation.x = j * 0.079
  }
}
function supplies(p: T.Group, m: Craft) {
  staging(p, m, 1.173, 0.527, [0.141, 0.886, 1.633], '#6d5135')
  crate(p, m, -0.112, 0.147, 0.006, 0.016, 'LAMP')
  coil(p, m.tint('#c4aa74'), 0.176, 6, 0.236, 0.897, 0)
  const oil = group(p, -0.262, 0.89, 0.024)
  cyl(oil, m.blue, 0.107, 0.173, 0, 0.091, 0, 15, 0.118)
  cyl(oil, m.bronze, 0.064, 0.072, 0, 0.216, 0, 12)
  cyl(oil, m.glow, 0.079, 0.179, 0, 0.329, 0, 14, 0.064)
  cyl(oil, m.black, 0.132, 0.074, 0, 0.446, 0, 14, 0.069)
  for (const k of [-1, 1]) beam(oil, m.black, 0.012, [k * 0.106, 0.189, 0], [k * 0.106, 0.446, 0])
  ring(oil, m.bronze, 0.083, 0.009, 0, 0.499, 0, 12).rotation.x = 0
  for (let j = 0; j < 3; j++)
    tin(
      p,
      m,
      (j - 1) * 0.337,
      1.638,
      0,
      ['#425d5a', '#933b30', '#756543'][j],
      0.04 - 0.13 * j,
      j === 1 ? 'RED' : undefined,
    )
}

export function landings(parts: Sections, m: Craft) {
  const { x, z, angle } = station
  const p = parts.near('白塔・機房、通訊台與值班紀錄', [x, 27, z], 14.1)
  for (const [j, draw] of [supplies, pump, wireless, watch].entries()) {
    const g = group(p, x, hill + j * storey, z)
    g.rotation.y = angle + PI
    draw(g, m)
  }
  joinParts(p)
}
