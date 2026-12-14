import * as T from 'three'
import { ball, beam, box, cyl, group, mat, mesh, paint, pipe, random } from '../../engine/art'
import { house, PI, cos, sin } from './island'
import { contact, dye, joinParts, lathe, lettering, panel, ring, round, type Craft } from './craft'
import { book, books, bottle, chair, jar, paper, pot } from './housewares'
import { drapes, surface, towel, type Fabrics } from './linen'
import { picture } from './print'
import type { Sections } from './sections'
import { cupboard } from './kitchen'

const oak = '#815438'
function writingRoom(p: T.Group, m: Craft, f: Fabrics) {
  const desk = group(p, -9.312, 0, -1.849)
  const dark = '#624430'
  for (const k of [-1, 1]) {
    panel(desk, m.wood, dark, 0.089, 0.773, 0.644, k * 0.829, 0.38, 0.02, 0.361)
    for (const j of [-1, 1]) contact(desk, m, 0.363, 0.441, k * 0.833, 0.002, j * 0.331)
  }
  panel(desk, m.wood, oak, 1.817, 0.086, 0.822, 0, 0.767, 0, 0.245)
  panel(desk, m.wood, dark, 1.611, 0.183, 0.627, 0, 0.645, -0.046, 0.222)
  for (let j = 0; j < 3; j++) {
    if (j === 1) continue
    panel(desk, m.wood, '#845236', 0.504, 0.151, 0.081, (j - 1) * 0.519, 0.659, 0.301, 0.391)
    ball(desk, m.brass, 0.023, (j - 1) * 0.519, 0.658, 0.367, 9)
  }
  contact(desk, m, 2.673, 1.315, 0, 0, 0.034)
  panel(desk, m.cloth, '#393d32', 0.886, 0.006, 0.555, 0, 0.816, 0.061, 0.334)
  books(desk, m, -0.799, 0.816, -0.208, 8, 9)
  for (let i = 0; i < 2; i++)
    book(desk, m, -0.641, 0.813 + i * 0.046, 0.118, 0.24, 0.281, 0.047, i ? oak : '#784838').rotation.y =
      0.087 * i
  const lamp = group(desk, 0.647, 0.811, -0.079)
  cyl(lamp, m.black, 0.124, 0.031, 0, 0.021, 0, 18, 0.103)
  pipe(
    lamp,
    m.brass,
    0.016,
    [
      [0, 0.039, 0],
      [0.025, 0.347, 0],
      [-0.153, 0.445, 0.035],
      [-0.175, 0.414, 0.059],
    ],
    15,
  )
  const shade = group(lamp, -0.174, 0.404, 0.057)
  shade.rotation.z = -0.421
  cyl(shade, m.sage, 0.133, 0.127, 0, -0.02, 0, 24, 0.065)
  ring(shade, m.brass, 0.131, 0.006, 0, -0.082, 0)
  ball(shade, m.cream, 0.061, 0, -0.078, 0, 12)
  pipe(
    desk,
    m.black,
    0.006,
    [
      [0.647, 0.831, -0.116],
      [0.618, 0.822, -0.391],
      [0.601, 0.718, -0.434],
      [0.597, 0.346, -0.446],
    ],
    12,
  )
  const pen = group(desk, 0.42, 0.827, 0.277)
  pen.rotation.y = 0.238
  beam(pen, m.black, 0.008, [0, 0, -0.051], [0, 0, 0.114], 0.009, 8)
  beam(pen, m.brass, 0.007, [0, 0, -0.082], [0, 0, -0.046], 0.007, 8)
  beam(pen, m.brass, 0.004, [0, 0, 0.113], [0, 0, 0.144], 0.001, 6)
  jar(desk, m, 0.309, 0.824, -0.125, 0.049, 0.092, m.blue)
  paper(desk, 0.151, 0.825, 0.036, 0.223, 0.295, 'Pencil notes', 48, 0.321)
  book(desk, m, -0.17, 0.819, 0.056, 0.296, 0.379, 0.051, '#283f41', 'LOG   98')
  for (let j = 0; j < 2; j++) {
    const cassette = group(desk, 0.549 + j * 0.148, 0.825, 0.244)
    cassette.rotation.y = -0.128 + j * 0.16
    round(cassette, m.black, 0.123, 0.025, 0.084, 0, 0, 0, 0.006)
    box(cassette, m.cream, 0.113, 0.003, 0.052, 0, 0.013, -0.006)
    for (const k of [-1, 1]) cyl(cassette, m.black, 0.011, 0.005, k * 0.029, 0.014, -0.003, 9)
    box(cassette, j ? m.red : m.blue, 0.088, 0.004, 0.008, 0, 0.014, -0.023)
  }
  const film = group(desk, -0.706, 0.917, 0.133)
  film.rotation.y = 0.224
  round(film, m.black, 0.161, 0.092, 0.061, 0, 0.046, 0, 0.009)
  box(film, m.bronze, 0.156, 0.014, 0.067, 0, 0.093, 0)
  for (const k of [-1, 1]) cyl(film, m.black, 0.017, 0.016, k * 0.051, 0.107, 0, 14)
  cyl(film, m.black, 0.046, 0.059, 0, 0.043, 0.049, 22).rotation.x = PI / 2
  cyl(film, m.brass, 0.043, 0.009, 0, 0.043, 0.079, 22).rotation.x = PI / 2
  cyl(film, m.tint('#172834', 0.09, 0.46), 0.032, 0.014, 0, 0.043, 0.08, 22).rotation.x = PI / 2
  pipe(
    film,
    m.dark,
    0.005,
    [
      [-0.074, 0.07, 0],
      [-0.119, 0.002, 0.03],
      [-0.087, 0, 0.113],
      [0.108, -0.002, 0.112],
      [0.071, 0.076, 0],
    ],
    17,
  )
  chair(p, m, -9.233, 0, -0.817, -2.933, '#704427')
  const shelves = group(p, -10.368, 0, -0.738)
  shelves.rotation.y = PI / 2
  for (const k of [-1, 1]) panel(shelves, m.wood, dark, 0.082, 2.151, 0.339, k * 0.537, 1.079, 0, 0.341)
  for (let i = 0; i < 6; i++) {
    const y = i * 0.384 + 0.132
    panel(shelves, m.wood, oak, 1.144, 0.067, 0.354, 0, y, 0, 0.286)
    if (i === 3) {
      box(shelves, m.sage, 0.629, 0.236, 0.224, -0.143, y + 0.157, 0)
      lettering(shelves, ['CHARTS'], [0.264, 0.074], [-0.14, y + 0.184, 0.119])
    } else if (i === 5) pot(shelves, m, -0.293, y + 0.043, 0.026, 1.18, 743)
    else books(shelves, m, -0.452, y + 0.037, 0.062, 13 + i, 174 + i * 106)
  }
  picture(p, m, -8.126, 1.764, -0.415, 0.784, 0.548, -PI / 2, 936)
  drapes(p, m, f.tea, -9.342, 0.901, -2.15, 1.316, 1.718, 0)
}

function bed(p: T.Group, m: Craft, f: Fabrics) {
  const g = group(p, -3.659, 0, -0.847)
  g.rotation.y = -PI / 2
  const dark = '#614331'
  for (const k of [-1, 1]) {
    for (const j of [-1, 1]) {
      panel(
        g,
        m.wood,
        dark,
        0.067,
        j > 0 ? 0.54 : 1.057,
        0.079,
        k * 0.737,
        j > 0 ? 0.275 : 0.534,
        j * 1.052,
        0.331,
      )
      ball(g, m.bronze, 0.052, k * 0.737, j > 0 ? 0.561 : 1.078, j * 1.052, 9)
    }
    panel(g, m.wood, oak, 0.061, 0.174, 2.083, 0.743 * k, 0.326, 0, 0.28)
    panel(g, m.wood, oak, 1.491, 0.103, 0.087, 0, 0.971 - 0.299 * (k + 1), 1.043 * k, 0.31)
  }
  for (let i = -5; i <= 5; i++) panel(g, m.wood, oak, 0.108, 0.717, 0.042, 0.129 * i, 0.614, -1.061, 0.267)
  dye(round(g, m.cloth, 1.491, 0.218, 2.134, 0, 0.466, 0, 0.097), '#d4c7a5', 0.234)
  for (const k of [-1, 1]) {
    const pillow = dye(
      round(g, m.cloth, 0.674, 0.156, 0.466, k * 0.341, 0.621, -0.732, 0.078),
      '#efdfbd',
      0.16,
    )
    pillow.rotation.set(0.188, 0.102 * k, 0.035 * k)
    for (let i = 0; i < 3; i++)
      panel(g, m.cloth, '#b79d76', 0.005, 0.081, 0.399, k * 0.571 + i * 0.012, 0.636, -0.731).rotation.x =
        0.302
  }
  // 沿床沿逐漸捲下。角落用斜向垂距，避免兩片直角折痕互穿。
  const linen = mat('#e7d3a7', 0.921, 0, { side: T.DoubleSide })
  const cover = (u: number, v: number, plaid: boolean): [number, number, number] => {
    const x = (u - 0.5) * (plaid ? 2.04 : 1.96)
    const z = v * 1.885 - 0.53 + sin(u * 14) * 0.024 + cos(u * 4) * 0.016
    const side = Math.max(0, Math.abs(x) - 0.715)
    const end = Math.max(0, z - 1.002)
    const d = Math.hypot(side, end)
    const a = Math.min(PI / 2, d / 0.093)
    const drape = Math.max(0, d - PI * 0.0465)
    const pleat = 0.013 * sin(z * 22 + x * 9) + 0.022 * cos(x * 18 + z * 5)
    const edge = (0.098 + 0.039 * Number(plaid) + pleat * sin(a) ** 2 + drape * 0.22) * sin(a)
    const ripple = 0.01 * sin(x * 22 + sin(v * 4) + v * 12) + 0.011 * cos(x * 18 - v * 3.2)
    const crest = plaid
      ? 0.024 * Math.exp(-((v - 0.433) ** 2) / 0.0016)
      : 0.066 * Math.exp(-((v - 0.04) ** 2) / 0.003)
    const f = d ? edge / d - 1 : 0
    return [
      x + Math.sign(x) * side * f,
      0.637 - 0.093 * (1 - cos(a)) - drape + ripple + crest + (plaid ? 0.031 : 0),
      z + end * f,
    ]
  }
  surface(g, linen, 44, 38, (u, v) => cover(u, v * 0.968, false))
  surface(g, f.plaid, 52, 26, (u, v) => cover(u, 0.403 + 0.59 * v, true))
  // 床腳一排長短不一的毛線穗，縫邊沿著同一曲面。
  const thread = m.tint('#bda784')
  const hem = Array.from({ length: 53 }, (_, i) => cover(i / 52, 0.993, true))
  pipe(g, thread, 0.0045, hem, 56, false, 5)
  for (const [i, top] of hem.entries()) {
    const [x, y, z] = top
    beam(
      g,
      thread,
      0.0046,
      top,
      [x + 0.011 * sin(i * 7), y - 0.035 - 0.011 * cos(i * 53), z + 0.012 * sin(i * 0.476)],
      0.0026,
      4,
    )
  }
  contact(g, m, 2.892, 3.566, 0, 0.001, 0)
  const side = group(p, -2.618, 0, 0.401)
  cupboard(side, m, 0, 0, 0, 0.651, 0.553, 0.541, 2, '#71442a')
  panel(side, m.wood, oak, 0.706, 0.063, 0.615, 0, 0.578, 0, 0.213)
  side.rotation.y = -PI / 2
  book(side, m, -0.116, 0.612, 0.042, 0.144, 0.237, 0.038, '#225554').rotation.y = -0.123
  const lamp = group(side, 0.144, 0.61, -0.031)
  lathe(
    lamp,
    m.bronze,
    [
      [0.067, 0],
      [0.086, 0.015],
      [0.021, 0.059],
      [0.029, 0.181],
      [0.019, 0.277],
    ],
    0,
    0,
    0,
    16,
  )
  cyl(lamp, m.tint('#d7ac76'), 0.148, 0.178, 0, 0.267, 0, 20, 0.09)
  ring(lamp, m.dark, 0.147, 0.008, 0, 0.181, 0, 20)
  const cabinet = group(p, -7.341, 0, -0.719)
  cabinet.rotation.y = PI / 2
  cupboard(cabinet, m, 0, 0, 0, 1.764, 2.064, 0.863, 3, '#866341')
  panel(cabinet, m.wood, dark, 1.861, 0.095, 0.908, 0, 2.089, 0, 0.28)
  const rail = group(cabinet, -0.888, 1.685, 0.024)
  rail.rotation.y = -PI / 2
  panel(rail, m.wood, '#60402d', 0.66, 0.104, 0.046, 0, 0, 0.012, 0.17)
  for (const x of [-0.225, 0, 0.225]) {
    beam(rail, m.bronze, 0.018, [x, -0.018, 0.013], [x, 0.019, 0.147], 0.012)
    ball(rail, m.brass, 0.022, x, 0.021, 0.147, 9)
  }
  // 一條羊毛圍巾在木鉤上繞過半圈，兩端各自垂落，邊線和穗帶跟著摺痕。
  const scarf = (u: number, v: number): [number, number, number] => {
    const d = v * 1.69 - 0.65
    const side = d < 0 ? -1 : 1
    const drop = Math.max(0, Math.abs(d) - 0.052)
    const angle = Math.max(-PI / 2, Math.min(PI / 2, d / 0.033))
    return [
      (u - 0.5) * (0.144 + 0.084 * drop) + 0.038 * side * drop,
      0.024 + 0.033 * cos(angle) - drop + 0.016 * cos(u * 13.1) * drop,
      0.088 + 0.033 * sin(angle) + (0.008 + 0.015 * drop) * cos(u * 12 + v * 3) + 0.025 * sin(5 * drop),
    ]
  }
  surface(rail, f.tartan, 16, 44, scarf)
  for (const v of [0, 1])
    for (let i = 0; i <= 18; i++) {
      const pt = scarf(i / 18, v)
      beam(
        rail,
        m.tint(i % 3 ? '#924336' : '#ceab6d'),
        0.0039,
        pt,
        [pt[0] + 0.008 * sin(i), pt[1] - 0.053 - 0.012 * sin(i * 25.97), pt[2] + 0.004 * cos(i)],
        0.002,
        4,
      )
    }
  const caseG = group(cabinet, 0.077, 2.152, -0.046)
  caseG.rotation.y = -0.124
  round(caseG, m.dark, 0.819, 0.172, 0.456, 0, 0.086, 0)
  for (const k of [-1, 1]) panel(caseG, m.wood, '#ad895e', 0.045, 0.178, 0.463, k * 0.233, 0.084, 0)
  pipe(
    caseG,
    m.black,
    0.011,
    [
      [-0.117, 0.083, 0.224],
      [-0.097, 0.092, 0.272],
      [0.098, 0.092, 0.276],
      [0.119, 0.083, 0.226],
    ],
    9,
  )
  lettering(caseG, ['TRAVEL'], [0.153, 0.071], [0.289, 0.072, 0.232], '#b78343', '#423323')
  picture(p, m, -2.126, 1.844, -0.92, 0.981, 0.651, -PI / 2, 326)
  drapes(p, m, f.tea, -5.63, 0.901, -2.099, 1.976, 1.741, 0)
  for (const k of [-1, 1]) {
    const slip = group(p, -4.154, 0, 0.153 + 0.194 * k)
    slip.rotation.y = 1.547 + k * 0.193
    round(slip, m.dark, 0.124, 0.041, 0.288, 0, 0.027, 0, 0.019)
    dye(round(slip, m.cloth, 0.128, 0.093, 0.157, 0, 0.072, -0.053, 0.043), '#6a7164', 0.23)
    contact(slip, m, 0.342, 0.538, 0, 0.002, 0)
  }
}

/** 積霧的銀鏡。窗格在霧氣裡只剩模糊的光斑，無須為小鏡子重畫整座島。 */
function lookingGlass(p: T.Group, m: Craft) {
  const haze = paint(256, 256, (c, w, h) => {
    const r = random(701)
    const shade = c.createLinearGradient(35, 19, 136, 250)
    shade.addColorStop(0, '#94aca6')
    shade.addColorStop(0.48, '#d2dcce')
    shade.addColorStop(0.7, '#a2b8b7')
    shade.addColorStop(1, '#7c988f')
    c.fillStyle = shade
    c.fillRect(0, 0, w, h)
    c.save()
    c.filter = 'blur(12px)'
    c.fillStyle = '#fcfdebd3'
    c.rotate(0.27)
    for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) c.fillRect(98 + i * 59, -92 + j * 107, 41, 88)
    c.restore()
    for (let i = 0; i < 1950; i++) {
      const x = r() * w,
        y = r() * h
      if (Math.hypot(x - 131, y - 126) < 101 && r() > 0.1) continue
      c.fillStyle = r() > 0.5 ? '#fcffef68' : '#35535037'
      c.beginPath()
      c.ellipse(x, y, r() + 0.2, r() * 1.7 + 0.34, 0, 0, 2 * PI)
      c.fill()
    }
  })
  cyl(p, m.brass, 0.396, 0.053, 0, 1.725, -0.313, 36).rotation.x = PI / 2
  ring(p, m.bronze, 0.376, 0.013, 0, 1.725, -0.281, 36).rotation.x = 0
  mesh(p, new T.CircleGeometry(0.368, 44), mat('#eef9f6', 0.31, 0.429, { map: haze }), 0, 1.725, -0.278)
  for (const k of [-1, 1]) cyl(p, m.bronze, 0.013, 0.098, 0.378 * k, 1.725, -0.35, 10).rotation.x = PI / 2
}

function bath(p: T.Group, m: Craft, f: Fabrics) {
  const floor = group(p, -0.528, 0.001, -0.759)
  for (let i = 0; i < 8; i++)
    for (let j = 0; j < 9; j++) {
      panel(
        floor,
        m.stone,
        (i + j) % 2 ? '#536b65' : '#cbbd9b',
        0.328,
        0.015,
        0.351,
        (i - 3.5) * 0.331,
        0.004,
        (j - 4) * 0.355,
        0.092,
      )
    }
  const sink = group(p, -1.523, 0, -0.897)
  sink.rotation.y = PI / 2
  cyl(sink, m.porcelain, 0.116, 0.657, 0, 0.341, 0, 16, 0.092)
  contact(sink, m, 0.467, 0.426, 0, 0.016, 0)
  lathe(
    sink,
    m.porcelain,
    [
      [0.084, 0.611],
      [0.201, 0.657],
      [0.286, 0.716],
      [0.311, 0.81],
      [0.307, 0.84],
      [0.295, 0.851],
      [0.267, 0.852],
      [0.242, 0.84],
      [0.226, 0.799],
      [0.187, 0.731],
      [0.125, 0.681],
      [0.036, 0.669],
      [0, 0.668],
    ],
    0,
    0,
    0,
    36,
  ).scale.z = 0.756
  round(sink, m.porcelain, 0.586, 0.063, 0.172, 0, 0.817, -0.231, 0.028)
  cyl(sink, m.bronze, 0.032, 0.005, 0, 0.67, 0, 16)
  for (let i = 0; i < 6; i++)
    cyl(sink, m.black, 0.004, 0.002, 0.018 * sin((i * PI) / 3), 0.673, 0.018 * cos((i * PI) / 3), 7)
  pipe(
    sink,
    m.brass,
    0.013,
    [
      [0, 0.831, -0.209],
      [0, 0.991, -0.195],
      [0, 0.993, -0.064],
      [0, 0.941, -0.046],
    ],
    12,
  )
  for (const k of [-1, 1]) {
    const x = k * 0.114
    cyl(sink, m.bronze, 0.029, 0.054, x, 0.87, -0.201, 12, 0.014)
    beam(sink, m.brass, 0.007, [x - 0.036, 0.898, -0.201], [x + 0.036, 0.898, -0.201])
    beam(sink, m.brass, 0.007, [x, 0.898, -0.237], [x, 0.898, -0.165])
    cyl(sink, m.cream, 0.015, 0.019, x, 0.9, -0.201, 12)
    cyl(sink, k < 0 ? m.red : m.blue, 0.01, 0.002, x, 0.91, -0.201, 12)
  }
  const dish = group(sink, 0.217, 0.855, -0.201)
  dish.rotation.y = 0.178
  round(dish, m.tint('#89bfb2'), 0.111, 0.014, 0.084, 0, 0, 0, 0.007)
  round(dish, m.cream, 0.083, 0.031, 0.053, 0, 0.022, 0.002, 0.015).rotation.y = -0.12
  const brush = group(sink, -0.213, 0.849, -0.216)
  lathe(
    brush,
    m.blue,
    [
      [0.034, 0],
      [0.037, 0.085],
      [0.035, 0.091],
      [0.031, 0.091],
      [0.031, 0.026],
      [0, 0.025],
    ],
    0,
    0,
    0,
    16,
  )
  ring(brush, m.cream, 0.034, 0.003, 0, 0.09, 0, 16)
  beam(brush, m.cream, 0.006, [0.011, 0.037, 0], [-0.044, 0.206, 0.011], 0.004)
  box(brush, m.blue, 0.011, 0.026, 0.018, -0.041, 0.201, 0.017).rotation.z = 0.307
  lookingGlass(sink, m)
  beam(sink, m.brass, 0.021, [0.367, 1.219, -0.199], [0.935, 1.219, -0.199])
  for (const x of [0.389, 0.913]) {
    beam(sink, m.brass, 0.016, [x, 1.219, -0.199], [x, 1.219, -0.401])
    cyl(sink, m.bronze, 0.037, 0.022, x, 1.219, -0.392, 12).rotation.x = PI / 2
  }
  towel(sink, f.tea, 0.594, 1.219, -0.199, 0.437, 0.693)
  const tub = group(p, 0.33, 0, -1.316)
  for (const i of [-1, 1])
    for (const j of [-1, 1]) ball(tub, m.bronze, 0.069, i * 0.306, 0.103, j * 0.698, 9)
  round(tub, m.cream, 0.797, 0.362, 1.774, 0, 0.293, 0, 0.159)
  for (const k of [-1, 1]) {
    round(tub, m.porcelain, 0.116, 0.406, 1.884, k * 0.388, 0.446, 0, 0.052)
    round(tub, m.porcelain, 0.8, 0.412, 0.146, 0, 0.441, k * 0.876, 0.061)
  }
  contact(tub, m, 1.782, 2.439, 0, 0.02, 0)
  pipe(
    tub,
    m.bronze,
    0.016,
    [
      [0, 0.46, -0.866],
      [0, 2.054, -0.879],
      [-0.05, 2.211, -0.863],
      [-0.09, 2.124, -0.574],
    ],
    16,
  )
  cyl(tub, m.brass, 0.091, 0.048, -0.09, 2.126, -0.571, 17, 0.032).rotation.x = -0.279
  beam(tub, m.black, 0.013, [-0.424, 2.219, -0.976], [-0.424, 2.219, 1.344])
  for (let i = 0; i < 6; i++)
    ring(tub, m.brass, 0.033, 0.004, -0.424, 2.208, 0.434 + i * 0.16, 10).rotation.x = 0
  surface(tub, f.tea, 34, 12, (u, v) => [
    -0.439 + 0.038 * sin(41 * u) + 0.038 * v,
    2.176 - 1.643 * v,
    0.431 + u * 0.831 - 0.051 * v,
  ])
  const tank = group(p, -0.666, 0.021, -1.929)
  cyl(tank, m.porcelain, 0.137, 0.421, 0, 0.231, 0.139, 18, 0.172).scale.z = 1.197
  round(tank, m.porcelain, 0.39, 0.421, 0.177, 0, 0.627, -0.186, 0.045)
  round(tank, m.dark, 0.376, 0.044, 0.521, 0, 0.454, 0.116, 0.021)
  cyl(tank, m.brass, 0.026, 0.024, 0.145, 0.756, -0.094, 9).rotation.x = PI / 2
  panel(p, m.wood, '#567165', 0.487, 0.044, 0.267, -1.535, 1.137, -2.137, 0.183)
  for (const x of [-1.712, -1.375]) {
    beam(p, m.bronze, 0.009, [x, 0.958, -2.31], [x, 1.115, -2.04])
    box(p, m.bronze, 0.031, 0.021, 0.267, x, 1.107, -2.159)
  }
  for (let j = 0; j < 3; j++)
    bottle(p, m, -1.664 + j * 0.127, 1.158, -2.122, 0.188 + j * 0.039, j === 1 ? '#2c6565' : '#526c43')
}

export function rooms(parts: Sections, m: Craft, f: Fabrics) {
  for (const [id, name, x, build] of [
    ['study', '書房・航海圖與墨水筆', -9.32, writingRoom],
    ['bedroom', '臥室・床腳的格紋毯', -5.34, bed],
    ['bath', '盥洗室・霧鏡和陶盆', -0.58, bath],
  ] as const) {
    const row = group(parts.near(name, [x, house + 0.881, -1.09], 19, id), 0, house, 0)
    build(row, m, f)
    joinParts(row)
  }
}
