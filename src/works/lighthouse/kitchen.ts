import * as T from 'three'
import { ball, beam, box, cyl, group, mat, mesh, paint, pipe, random } from '../../engine/art'
import { PI, house, cos, sin, tau } from './island'
import { contact, dye, joinParts, lathe, lettering, panel, ring, round, type Craft } from './craft'
import {
  bottle,
  book,
  chair,
  china,
  copperPan,
  jar,
  kettle,
  paper,
  plate,
  pot,
  panLoop,
} from './housewares'
import { drapes, surface, towel, type Fabrics } from './linen'
import type { Sections } from './sections'
import { calendar, picture } from './print'

const duck = '#577a70',
  oak = '#966240',
  ivory = '#ded4ad'

export function cupboard(
  parent: T.Group,
  m: Craft,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  n: number,
  col: string,
  drawers = false,
) {
  const g = group(parent, x, y, z)
  const step = w / n
  panel(g, m.wood, '#564536', w - 0.078, h - 0.071, d - 0.061, 0, h / 2, -0.029, 0.28)
  for (const k of [-1, 1]) panel(g, m.wood, col, 0.044, h, d, (k * (w - 0.044)) / 2, h / 2, 0, 0.31)
  panel(g, m.wood, col, w, 0.067, d - 0.117, 0, 0.032, -0.028, 0.33)
  for (let i = 0; i < n; i++) {
    const u = step * (i + 0.5) - w / 2
    const dx = (i % 2 === 0 ? 1 : -1) * (step / 2 - 0.092)
    const high = drawers ? h - 0.168 : h
    const c = new T.Color(col).multiplyScalar(0.941 + 0.079 * cos(7.315 * i))
    panel(g, m.wood, c, step - 0.031, high - 0.083, 0.068, u, (high + 0.048) / 2, d / 2 - 0.026, 0.28)
    for (const k of [-1, 1]) {
      panel(
        g,
        m.wood,
        c,
        0.062,
        high - 0.082,
        0.033,
        u + (k * (step - 0.082)) / 2,
        (high + 0.048) / 2,
        d / 2 + 0.011,
        0.19,
      )
      panel(
        g,
        m.wood,
        c,
        step - 0.139,
        0.071,
        0.028,
        u,
        (high + 0.048) / 2 + (k * (high - 0.166)) / 2,
        d / 2 + 0.012,
        0.15,
      )
    }
    const knob = (x: number, y: number) => {
      cyl(g, m.bronze, 0.022, 0.031, x, y, d / 2 + 0.032, 10).rotation.x = PI / 2
      ball(g, m.brass, 0.021, x, y, d / 2 + 0.064, 9)
    }
    if (high > 1.6) {
      panel(g, m.wood, c, step - 0.131, 0.084, 0.029, u, 0.749, d / 2 + 0.012, 0.26)
      const x = u + dx,
        face = d / 2 + 0.013
      round(g, m.bronze, 0.047, 0.142, 0.011, x, 1.049, face, 0.005)
      knob(x, 1.089)
      cyl(g, m.black, 0.006, 0.008, x, 1.021, face + 0.006, 9).rotation.x = PI / 2
      box(g, m.black, 0.007, 0.013, 0.007, x, 1.012, face + 0.007)
      for (const y of [0.279, 1.019, high - 0.214]) {
        const edge = u - Math.sign(dx) * (step / 2 - 0.017)
        box(g, m.bronze, 0.044, 0.06, 0.008, edge + 0.013 * Math.sign(dx), y, face + 0.02)
        cyl(g, m.brass, 0.01, 0.078, edge, y, face + 0.023, 8)
        for (const k of [-1, 1])
          cyl(
            g,
            m.dark,
            0.0035,
            0.005,
            edge + 0.027 * Math.sign(dx),
            y + k * 0.017,
            face + 0.026,
            6,
          ).rotation.x = PI / 2
      }
    } else knob(u + dx, high - 0.138)
    if (drawers) {
      panel(g, m.wood, c, step - 0.014, 0.151, 0.073, u, h - 0.087, d / 2 - 0.012, 0.23)
      knob(u, h - 0.09)
    }
  }
  // 高櫃貼著隔牆，將接觸陰影留在櫃門這一側，避免滲到隔壁房間。
  if (h > 1.96) contact(g, m, w * 1.29, d * 1.75, 0, 0.002, d * 0.243)
  else contact(g, m, w * 1.37, d * 2.47, 0, 0.002, 0)
  return g
}

function crumbs(g: T.Group, m: Craft, x: number, y: number, z: number) {
  const rings = paint(256, 256, (c, w, h) => {
    c.clearRect(0, 0, w, h)
    const r = random(927)
    for (let i = 0; i < 7; i++) {
      c.strokeStyle = '#69361431'
      c.lineWidth = 1.5 + r() * 4
      c.beginPath()
      c.arc(113 + r() * 6, 117 + r() * 8, 73 + r() * 5, 0.3 + r(), 5.11 + r())
      c.stroke()
    }
    c.fillStyle = '#65351e88'
    for (let i = 0; i < 30; i++) {
      c.beginPath()
      c.arc(r() * w, r() * h, r() ** 3 * 4 + 0.5, 0, tau)
      c.fill()
    }
  })
  const stain = mat('#9d7955', 0.88, 0, { map: rings, transparent: true, depthWrite: false })
  const o = mesh(g, new T.PlaneGeometry(0.178, 0.178), stain, x, y + 0.002, z)
  o.castShadow = false
  o.rotation.x = -PI / 2
  const r = random(312)
  for (let j = 0; j < 9; j++)
    box(
      g,
      m.tint('#c49554'),
      0.008,
      0.004,
      0.006,
      x + 0.128 + r() * 0.072,
      y + 0.002,
      z - 0.281 + r() * 0.216,
    ).rotation.y = 7 * r()
}

function breakfast(p: T.Group, m: Craft, f: Fabrics) {
  const g = group(p, -12.16, 0, 3.66)
  const w = 0.95,
    d = 2.076,
    h = 0.79
  for (const k of [-1, 1]) {
    for (const q of [-1, 1]) {
      const x = k * 0.376,
        z = q * 0.918
      const leg = group(g, x, 0, z)
      dye(
        lathe(
          leg,
          m.wood,
          [
            [0.033, 0],
            [0.049, 0.039],
            [0.046, 0.078],
            [0.035, 0.113],
            [0.037, 0.443],
            [0.049, 0.473],
            [0.039, 0.536],
            [0.057, 0.607],
            [0.063, 0.721],
          ],
          0,
          0,
          0,
          12,
        ),
        duck,
        0.213,
      )
      contact(g, m, 0.396, 0.347, x, 0.002, z)
    }
    panel(g, m.wood, duck, 0.047, 0.162, d - 0.21, 0.374 * k, 0.669, 0, 0.32)
    panel(g, m.wood, duck, w - 0.146, 0.152, 0.051, 0, 0.661, k * 0.926, 0.26)
  }
  for (let i = 0; i < 5; i++)
    panel(
      g,
      m.wood,
      i % 2 ? '#9d6840' : '#a87248',
      w / 5 - 0.004,
      0.067,
      d,
      ((i - 2) * w) / 5,
      h - 0.0335,
      0,
      0.31,
    )
  for (const k of [-1, 1]) panel(g, m.wood, oak, 0.026, 0.069, d, 0.48 * k, h - 0.034, 0, 0.24)
  contact(g, m, w * 2.107, d * 1.5, 0, 0, 0)
  const top = group(g, 0, h, 0)
  const cloth = group(top, 0, 0.009, 0.515)
  cloth.rotation.y = -0.043
  surface(cloth, f.gingham, 38, 17, (u, v) => {
    const s = 1.425 * (u - 0.5)
    const side = Math.sign(s),
      over = Math.max(0, Math.abs(s) - 0.464)
    const drop = Math.min(1, over / 0.074)
    const fold = 0.016 * sin(v * 31 + drop * 0.72) + 0.011 * sin(v * 13 - u * 4)
    return [
      side * Math.min(0.509, Math.abs(s)) + fold * drop,
      -over + 0.024 * drop + 0.003 * sin(u * 17 - v * 3),
      (v - 0.5) * 0.69 + fold * 0.28,
    ]
  })
  plate(top, m, 0.049, 0.019, 0.551, 1.142)
  contact(top, m, 0.453, 0.422, 0.066, 0.013, 0.557)
  const toast = round(top, m.tint('#c3833d'), 0.147, 0.023, 0.132, 0.039, 0.066, 0.531, 0.018)
  toast.rotation.y = -0.123
  round(top, m.tint('#e3b96e'), 0.123, 0.021, 0.109, 0.042, 0.07, 0.536, 0.016).rotation.y = -0.12
  round(top, m.tint('#ffdc89'), 0.049, 0.01, 0.032, 0.062, 0.085, 0.561, 0.008).rotation.y = -0.36
  const jam = jar(top, m, -0.224, 0.019, 0.68, 0.063, 0.139, m.tint('#692b29', 0.22), 'PLUM')
  contact(top, m, 0.263, 0.254, -0.204, 0.013, 0.692)
  jam.rotation.y = 1.262
  beam(top, m.bronze, 0.009, [0.213, 0.025, 0.632], [0.228, 0.029, 0.472], 0.006, 8)
  ball(top, m.brass, 0.032, 0.231, 0.032, 0.463, 9).scale.set(0.627, 0.24, 1.09)
  contact(top, m, 0.118, 0.291, 0.226, 0.013, 0.541)
  plate(top, m, -0.221, 0.014, 0.372, 0.861)
  contact(top, m, 0.383, 0.35, -0.206, 0.013, 0.368)
  china(top, m, -0.222, 0.028, 0.369, m.red).rotation.y = 0.878
  crumbs(top, m, 0.111, 0, 0.074)
  pot(top, m, -0.267, 0, -0.788, 0.997, 609, true)
  contact(top, m, 0.399, 0.371, -0.227, 0.001, -0.775)
  book(top, m, 0.014, 0.001, -0.548, 0.259, 0.34, 0.038, '#415c61', 'TIDE TABLES').rotation.y = 0.184
  contact(top, m, 0.501, 0.595, 0.041, 0, -0.54)
  beam(top, m.tint('#de9a36'), 0.006, [0.251, 0.011, -0.49], [0.256, 0.011, -0.679], 0.006, 6)
  beam(top, m.dark, 0.005, [0.256, 0.011, -0.678], [0.256, 0.011, -0.696], 0.001, 6)
  jar(top, m, -0.258, 0, -0.172, 0.046, 0.112, m.porcelain)
  contact(top, m, 0.247, 0.207, -0.232, 0, -0.158)
  chair(p, m, -11.377, 0, 4.512, -1.34, '#46594c')
  chair(p, m, -12.093, 0, 2.341, 0.103, duck)
  drapes(p, m, f.tea, -12.605, 0.91, 3.66, 2.56, 1.837, PI / 2)
}

function sink(p: T.Group, m: Craft, f: Fabrics) {
  const g = group(p, -11.827, 0, -1.944)
  cupboard(g, m, 0, 0, 0, 1.923, 0.706, 0.756, 3, duck)
  panel(g, m.wood, duck, 1.923, 0.062, 0.767, 0, 0.711, 0, 0.219)
  for (const k of [-1, 1]) {
    panel(g, m.wood, duck, 0.516, 0.143, 0.759, k * 0.702, 0.784, 0, 0.274)
    panel(g, m.wood, oak, 0.481, 0.069, 0.825, k * 0.735, 0.875, 0.023, 0.297)
    round(g, m.porcelain, 0.067, 0.192, 0.477, k * 0.461, 0.817, 0.212, 0.014)
    round(g, m.porcelain, 0.915, 0.206, 0.069, 0, 0.811, 0.212 + k * 0.204, 0.017)
  }
  box(g, m.porcelain, 0.912, 0.08, 0.428, 0, 0.737, 0.212)
  panel(g, m.wood, oak, 0.989, 0.067, 0.37, 0, 0.874, -0.204, 0.121)
  const tap = group(g, 0.006, 0.907, -0.062)
  pipe(
    tap,
    m.brass,
    0.021,
    [
      [0, 0, 0],
      [0, 0.206, 0],
      [0, 0.329, 0.054],
      [0, 0.296, 0.234],
      [0, 0.236, 0.236],
    ],
    17,
  )
  for (const k of [-1, 1]) {
    cyl(tap, m.bronze, 0.032, 0.081, k * 0.143, 0.031, 0, 14)
    beam(tap, m.brass, 0.011, [k * 0.143 - 0.054, 0.087, 0], [k * 0.143 + 0.054, 0.087, 0], 0.011)
    beam(tap, m.brass, 0.012, [k * 0.143, 0.087, -0.054], [k * 0.143, 0.087, 0.054], 0.012)
    ball(tap, k > 0 ? m.red : m.blue, 0.017, k * 0.143, 0.105, 0, 10)
  }
  cyl(g, m.bronze, 0.042, 0.009, 0, 0.779, 0.179, 16)
  for (let j = 0; j < 8; j++)
    cyl(g, m.black, 0.005, 0.002, 0.024 * cos((j * PI) / 4), 0.784, 0.179 + 0.024 * sin((j * PI) / 4), 8)
  ring(g, m.brass, 0.039, 0.003, 0, 0.783, 0.179, 17)
  pot(g, m, -0.747, 0.91, 0.119, 0.98, 24)
  bottle(g, m, 0.352, 1.071, -0.245, 0.218)
  contact(g, m, 0.216, 0.185, 0.352, 1.075, -0.245)
  contact(g, m, 0.432, 0.39, -0.747, 0.91, 0.119)
  round(g, m.sage, 0.105, 0.014, 0.148, 0.544, 0.916, 0.279, 0.007)
  round(g, m.cream, 0.069, 0.041, 0.107, 0.543, 0.943, 0.276, 0.014).rotation.y = -0.121
  beam(g, m.brass, 0.013, [0.016, 0.841, 0.513], [0.429, 0.841, 0.513])
  for (const x of [0.029, 0.416]) beam(g, m.bronze, 0.016, [x, 0.841, 0.513], [x, 0.841, 0.444])
  towel(g, f.tea, 0.246, 0.841, 0.513, 0.318, 0.491, -0.008)
  // 北窗用短簾，收在水龍頭後面，水槽右側要能同時放下杯子和奶壺。
  drapes(g, m, f.gingham, 0, 1.391, -0.221, 1.511, 1.351, 0)
}

function range(p: T.Group, m: Craft, f: Fabrics) {
  const g = group(p, -8.671, 0, 5.846)
  g.rotation.y = PI
  const green = m.tint('#344f4e', 0.282, 0.267)
  const steel = m.tint('#a29c83', 0.295, 0.61)
  round(g, m.black, 1.052, 0.144, 0.75, 0, 0.11, 0, 0.029)
  round(g, green, 1.074, 0.769, 0.766, 0, 0.491, 0, 0.042)
  round(g, m.black, 1.124, 0.054, 0.801, 0, 0.902, 0, 0.022)
  for (const k of [-1, 1]) {
    const x = 0.258 * k
    cyl(g, m.black, 0.195, 0.043, x, 0.948, 0, 24)
    cyl(g, steel, 0.18, 0.021, x, 0.966, 0, 24)
    ring(g, steel, 0.189, 0.014, x, 0.971, 0, 22)
    for (const h of [0, 0.035, 0.07]) ring(g, m.black, 0.141 - h, 0.006, x, 0.976, 0, 22)
    const door = group(g, 0.256 * k, 0.459, 0.388)
    round(door, m.black, 0.477, 0.517, 0.04, 0, 0, 0, 0.023)
    round(door, green, 0.446, 0.489, 0.047, 0, 0, 0.016, 0.02)
    beam(door, m.brass, 0.019, [-0.149, 0.171, 0.099], [0.149, 0.171, 0.099])
    for (const j of [-1, 1]) {
      box(door, m.bronze, 0.041, 0.033, 0.066, 0.138 * j, 0.169, 0.069)
      box(door, steel, 0.048, 0.063, 0.039, 0.205 * k, 0.169 * j, 0.042)
      cyl(g, m.bronze, 0.039, 0.077, x + j * 0.087, 0.791, 0.419, 16).rotation.x = PI / 2
      box(g, m.cream, 0.012, 0.041, 0.017, x + j * 0.087, 0.792, 0.456).rotation.z = 0.315 * j
    }
  }
  panel(g, m.iron, '#213634', 1.114, 0.218, 0.058, 0, 1.016, -0.368, 0.31)
  beam(g, steel, 0.019, [-0.577, 0.865, 0.507], [0.577, 0.865, 0.507])
  for (const x of [-0.567, 0.567]) beam(g, steel, 0.014, [x, 0.865, 0.507], [x, 0.862, 0.341])
  lettering(g, ['APRON'], [0.168, 0.05], [0, 0.798, 0.402], '#b8a97b', '#202c2c')
  kettle(g, m, -0.27, 0.984, 0.03).rotation.y = -0.422
  towel(g, f.gingham, -0.321, 0.865, 0.507, 0.348, 0.532)
  contact(g, m, 2.079, 1.564, 0, 0.003, 0)
}
function counter(p: T.Group, m: Craft, f: Fabrics) {
  const wall = group(p, -10.981, 0, 5.902)
  wall.rotation.y = PI
  cupboard(wall, m, 0, 0, 0, 3.431, 0.876, 0.7, 6, duck, true)
  panel(wall, m.wood, '#9b7350', 3.457, 0.069, 0.776, 0, 0.903, 0.016, 0.187)
  for (let j = 0; j < 5; j++)
    panel(wall, m.wood, '#a87552', 3.449, 0.026, 0.142, 0, 0.935, (j - 2) * 0.146 + 0.016, 0.234)
  const work = group(wall, 0, 0.951, 0)
  for (let i = 0; i < 4; i++) plate(work, m, 1.384, 0.012 + i * 0.028, 0.038)
  contact(work, m, 0.494, 0.447, 1.384, 0, 0.038)
  for (let i = 0; i < 3; i++) {
    const o = jar(
      work,
      m,
      0.621 + 0.202 * i,
      0.003,
      -0.147,
      0.082,
      0.202 + i * 0.035,
      [m.blue, m.porcelain, m.sage][i],
      ['TEA', 'SUGAR', 'FLOUR'][i],
    )
    o.rotation.y = 0.154 - 0.128 * i
    contact(work, m, 0.343, 0.348, 0.631 + 0.202 * i, 0, -0.147)
  }
  bottle(work, m, -0.616, 0, -0.123, 0.283)
  contact(work, m, 0.31, 0.231, -0.616, 0, -0.123)
  round(work, m.tint('#815234'), 0.411, 0.031, 0.315, -0.208, 0.018, 0.091, 0.016).rotation.y = 0.133
  contact(work, m, 0.774, 0.519, -0.198, 0, 0.098)
  for (let i = 0; i < 6; i++) {
    const carrot = ball(
      work,
      m.tint(i % 2 ? '#ce6638' : '#b64729'),
      0.051,
      -0.324 + 0.085 * (i % 3),
      0.076 + 0.028 * (i > 3 ? 1 : 0),
      0.119 + 0.047 * cos(i * 2),
      10,
    )
    carrot.scale.y = 0.874
  }
  const rack = group(work, 1.433, 0.084, -0.047)
  for (let i = 0; i < 6; i++) ring(rack, m.brass, 0.126, 0.004, 0, 0.02 * i, 0, 14)
  copperPan(work, m, 0.194, 0, 0.171, 0.869).rotation.y = 0.276
  drapes(p, m, f.gingham, -10.62, 1.135, 6.158, 2.24, 1.557, PI)
  const pantry = group(p, -12.49, 0, 0.742)
  pantry.rotation.y = PI / 2
  cupboard(pantry, m, 0, 0, 0, 1.31, 0.933, 0.501, 2, ivory)
  panel(pantry, m.wood, '#90663a', 1.355, 0.069, 0.592, 0, 0.947, 0, 0.23)
  for (const y of [1.483, 1.961, 2.367]) {
    panel(pantry, m.wood, duck, 1.443, 0.057, 0.311, 0, y, -0.093, 0.21)
    for (const k of [-1, 1]) {
      panel(pantry, m.wood, duck, 0.066, 0.293, 0.061, 0.53 * k, y - 0.127, -0.112, 0.267).rotation.x =
        0.794
      panel(pantry, m.wood, duck, 0.071, 0.325, 0.042, 0.53 * k, y - 0.142, -0.229, 0.267)
    }
  }
  for (let i = 0; i < 5; i++) {
    plate(pantry, m, 0.389, 1.514 + i * 0.027, -0.081)
    const j = jar(
      pantry,
      m,
      -0.54 + i * 0.241,
      1.995,
      -0.081,
      0.082,
      0.214 + 0.074 * sin(i * 4),
      [m.cream, m.blue, m.red][i % 3],
    )
    j.rotation.y = cos(i)
    if (i < 3) china(pantry, m, -0.514 + i * 0.241, 1.516, -0.081).rotation.y = -i * 0.396
  }
  for (let i = 0; i < 4; i++)
    bottle(
      pantry,
      m,
      -0.51 + i * 0.238,
      2.399,
      -0.092,
      0.241 + 0.059 * sin(i + 5),
      i < 2 ? '#48604e' : '#69533b',
    )
  const crock = group(pantry, -0.439, 0.979, -0.009)
  lathe(
    crock,
    m.blue,
    [
      [0.073, 0],
      [0.087, 0.044],
      [0.069, 0.134],
      [0.078, 0.184],
      [0.064, 0.185],
      [0.061, 0.148],
      [0.056, 0.023],
      [0, 0.021],
    ],
    0,
    0,
    0,
    16,
  )
  for (let i = 0; i < 5; i++) {
    const stick = group(crock, 0, 0.054, 0)
    stick.rotation.set(0.19 * sin(i * 23), i * 0.37, 0.321 * cos(i * 2))
    const h = 0.389 + i * 0.021
    beam(stick, m.dark, 0.007, [0, 0.004, 0], [0, h, 0])
    ball(stick, m.dark, 0.039, 0, h, 0, 8).scale.set(0.734, 1.428, 0.31)
  }
  pot(pantry, m, 0.423, 0.984, 0, 0.84, 967)
}
function coldBox(g: T.Group, m: Craft) {
  const body = group(g, -7.73, 0, 5.816)
  body.rotation.y = PI
  const enamel = m.tint('#dace99', 0.321, 0.036)
  round(body, m.black, 0.667, 1.749, 0.703, 0, 0.895, 0, 0.041)
  round(body, enamel, 0.672, 1.772, 0.708, 0, 0.912, -0.052, 0.064)
  for (const [h, y] of [
    [1.166, 0.674],
    [0.498, 1.526],
  ]) {
    round(body, enamel, 0.683, h, 0.143, 0, y, 0.335, 0.066)
    beam(body, m.brass, 0.016, [-0.222, y - h * 0.212, 0.485], [-0.222, y + h * 0.212, 0.485])
    for (const k of [-1, 1])
      beam(body, m.bronze, 0.019, [-0.222, y + k * h * 0.212, 0.384], [-0.222, y + k * h * 0.212, 0.482])
  }
  lettering(body, ['ICE  BOX'], [0.168, 0.041], [0.103, 1.673, 0.412], '#d7c997', '#684231')
  const receipt = paper(body, 0.064, 1.101, 0.413, 0.171, 0.216, 'Saturday', 212, 0.0, '#f5db99')
  receipt.rotation.set(PI / 2, 0.074, 0.069)
  cyl(body, m.red, 0.021, 0.019, 0.081, 1.197, 0.424, 9).rotation.x = PI / 2
  cyl(body, m.blue, 0.019, 0.019, 0.179, 1.354, 0.416, 9).rotation.x = PI / 2
  jar(body, m, -0.163, 1.803, 0, 0.093, 0.194, m.red, 'OATS')
  pot(body, m, 0.123, 1.808, 0.099, 0.897, 223)
  contact(body, m, 1.171, 1.24, 0, 0, 0)
}
export function kitchen(parts: Sections, m: Craft, f: Fabrics) {
  const g = group(parts.near('廚房・西窗早餐與搪瓷爐具', [-11, house + 1.2, 3.77], 24, 'hall'), 0, house, 0)
  breakfast(g, m, f)
  sink(g, m, f)
  range(g, m, f)
  counter(g, m, f)
  coldBox(g, m)
  calendar(g, m, -10.78, 1.754, -0.786, -PI / 2)
  picture(g, m, -10.781, 1.742, 0.244, 0.701, 0.49, -PI / 2, 12)
  const hooks = group(g, -8.568, 2.083, 6.282)
  hooks.rotation.y = PI
  panel(hooks, m.wood, '#644732', 1.137, 0.115, 0.081, 0, 0, 0, 0.283)
  for (const k of [-1, 1]) {
    cyl(hooks, m.bronze, 0.012, 0.009, 0.521 * k, 0.002, 0.041, 10).rotation.x = PI / 2
    box(hooks, m.black, 0.013, 0.002, 0.002, 0.521 * k, 0.002, 0.046).rotation.z = 0.39 * k
  }
  for (let i = 0; i < 3; i++) {
    const x = 0.319 * (i - 1)
    pipe(
      hooks,
      m.brass,
      0.011,
      [
        [x, 0.01, 0],
        [x, -0.044, 0.132],
        [x, 0.004, 0.151],
      ],
      7,
    )
    if (i !== 1) {
      const scale = i ? 0.892 : 0.741
      const pan = copperPan(hooks, m, x, -0.035, 0.125, scale)
      pan.rotation.set(PI / 2 + 0.051, 0, 1.524 + i * 0.051, 'ZXY')
      // 按鍋柄末端吊環的實際中心懸掛，大小不同的鍋子自然錯落。
      pan.position.sub(new T.Vector3(...panLoop).multiplyScalar(scale).applyQuaternion(pan.quaternion))
    }
  }
  joinParts(g)
}
