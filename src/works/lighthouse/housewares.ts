import * as T from 'three'
import { ball, beam, box, cyl, group, mat, mesh, paint, pipe, random } from '../../engine/art'
import { contact, dye, lathe, lettering, panel, ring, round, type Craft } from './craft'
import { PI, cos, sin, tau } from './island'

export function plate(p: T.Object3D, m: Craft, x: number, y: number, z: number, size = 1) {
  const g = group(p, x, y, z)
  g.scale.setScalar(size)
  lathe(
    g,
    m.porcelain,
    [
      [0.009, 0.003],
      [0.087, 0.003],
      [0.124, 0.024],
      [0.127, 0.029],
      [0.125, 0.034],
      [0.102, 0.026],
      [0.081, 0.012],
      [0, 0.012],
    ],
    0,
    0,
    0,
    22,
  )
  for (const r of [0.107, 0.119]) ring(g, m.blue, r, 0.0028, 0, r === 0.119 ? 0.032 : 0.028, 0, 22)
}

export function china(
  p: T.Object3D,
  m: Craft,
  x: number,
  y: number,
  z: number,
  pattern: T.Material = m.blue,
  shadow = true,
) {
  const cup = group(p, x, y, z)
  lathe(
    cup,
    m.porcelain,
    [
      [0, 0],
      [0.035, 0],
      [0.042, 0.013],
      [0.049, 0.096],
      [0.048, 0.106],
      [0.044, 0.105],
      [0.042, 0.095],
      [0.035, 0.017],
      [0, 0.012],
    ],
    0,
    0,
    0,
    28,
  )
  ring(cup, pattern, 0.0466, 0.0031, 0, 0.104, 0, 28)
  for (const h of [0.023, 0.079, 0.086]) ring(cup, pattern, 0.041 + h * 0.065, 0.001, 0, h, 0, 28)
  pipe(
    cup,
    m.porcelain,
    0.007,
    [
      [0.042, 0.085, 0],
      [0.071, 0.084, 0],
      [0.084, 0.07, 0],
      [0.079, 0.046, 0],
      [0.043, 0.029, 0],
    ],
    12,
  )
  for (let i = 0; i < 8; i++) {
    const a = (i * tau) / 8
    const bud = group(cup, 0.046 * sin(a), 0.051, 0.046 * cos(a))
    bud.rotation.y = a
    box(bud, pattern, 0.008, 0.016, 0.003, 0, 0, 0).rotation.z = 0.785
    beam(bud, pattern, 0.0018, [-0.009, -0.012, 0], [0.01, 0.012, 0], 0.0015, 4)
  }
  if (shadow) contact(cup, m, 0.174, 0.16, 0, 0, 0)
  return cup
}

export function jar(
  p: T.Object3D,
  m: Craft,
  x: number,
  y: number,
  z: number,
  r: number,
  h: number,
  material: T.Material,
  label?: string,
) {
  const g = group(p, x, y, z)
  lathe(
    g,
    material,
    [
      [0.7 * r, 0.002],
      [r, h * 0.048],
      [r, h * 0.778],
      [0.931 * r, h * 0.83],
      [0.809 * r, h * 0.862],
      [0.835 * r, h * 0.987],
    ],
    0,
    0,
    0,
    16,
  )
  cyl(g, m.brass, 0.9 * r, h * 0.096, 0, h * 0.941, 0, 16)
  ring(g, m.bronze, 0.881 * r, 0.004, 0, 0.913 * h, 0, 16)
  if (label) lettering(g, [label], [r * 1.57, h * 0.265], [0, h * 0.442, r + 0.0013], '#efe0bd', '#303d35')
  return g
}
export function bottle(
  p: T.Object3D,
  m: Craft,
  x: number,
  y: number,
  z: number,
  h: number,
  color = '#485b31',
) {
  const glass = m.tint(color, 0.212, 0.19)
  const g = group(p, x, y, z)
  g.scale.setScalar(h / 0.26)
  lathe(
    g,
    glass,
    [
      [0.02, 0.004],
      [0.048, 0.011],
      [0.048, 0.158],
      [0.041, 0.171],
      [0.022, 0.182],
      [0.02, 0.243],
      [0.026, 0.249],
      [0.025, 0.263],
      [0.017, 0.263],
      [0.015, 0.195],
    ],
    0,
    0,
    0,
    17,
  )
  cyl(g, m.dark, 0.019, 0.035, 0, 0.254, 0, 12)
  cyl(g, m.cream, 0.0489, 0.064, 0, 0.101, 0, 18)
  ring(g, m.red, 0.049, 0.002, 0, 0.119, 0, 18)
  ring(g, m.red, 0.049, 0.002, 0, 0.077, 0, 18)
  return g
}

export const panLoop = [0.388, 0.141, 0] as const
export function copperPan(p: T.Object3D, m: Craft, x: number, y: number, z: number, k = 1) {
  const g = group(p, x, y, z)
  const copper = m.tint('#b2683f', 0.336, 0.733)
  lathe(
    g,
    copper,
    [
      [0, 0.01],
      [0.099, 0.01],
      [0.122, 0.025],
      [0.13, 0.133],
      [0.125, 0.137],
      [0.118, 0.03],
      [0, 0.022],
    ],
    0,
    0,
    0,
    22,
  )
  ring(g, m.brass, 0.129, 0.006, 0, 0.134, 0)
  beam(g, m.bronze, 0.012, [0.108, 0.089, 0], [0.209, 0.107, 0])
  beam(g, m.dark, 0.022, [0.172, 0.101, 0], [0.375, 0.141, 0], 0.016)
  ring(g, m.bronze, 0.021, 0.006, ...panLoop, 11)
  g.scale.setScalar(k)
  return g
}

export function kettle(p: T.Object3D, m: Craft, x: number, y: number, z: number) {
  const g = group(p, x, y, z)
  const enamel = m.tint('#c05031', 0.214, 0.239)
  lathe(
    g,
    enamel,
    [
      [0.02, 0.009],
      [0.118, 0.009],
      [0.139, 0.052],
      [0.134, 0.109],
      [0.113, 0.165],
      [0.081, 0.186],
      [0.072, 0.194],
    ],
    0,
    0,
    0,
    28,
  )
  for (const i of [0, 1]) {
    ring(g, m.cream, 0.138, 0.0038, 0, 0.06 + 0.013 * i, 0, 30)
  }
  ring(g, m.black, 0.121, 0.009, 0, 0.017, 0, 24)
  cyl(g, m.bronze, 0.089, 0.019, 0, 0.201, 0, 20, 0.067)
  cyl(g, m.black, 0.025, 0.03, 0, 0.221, 0, 14)
  pipe(
    g,
    m.black,
    0.018,
    [
      [-0.114, 0.146, 0],
      [-0.137, 0.206, 0],
      [-0.077, 0.292, 0],
      [0.09, 0.286, 0],
      [0.134, 0.205, 0],
      [0.106, 0.141, 0],
    ],
    14,
  )
  beam(g, m.dark, 0.022, [-0.077, 0.292, 0], [0.093, 0.286, 0])
  beam(g, enamel, 0.045, [0.063, 0.057, 0.074], [0.118, 0.21, 0.177], 0.024, 12)
  beam(g, m.brass, 0.029, [0.111, 0.189, 0.167], [0.122, 0.227, 0.181], 0.031, 20)
  beam(g, m.black, 0.025, [0.122, 0.227, 0.181], [0.1223, 0.228, 0.1814], 0.025, 20)
  // 提把鉚釘旁崩落的琺瑯和壺底露出的鐵胎。
  for (const k of [-1, 1]) {
    cyl(g, m.bronze, 0.019, 0.015, k * 0.119, 0.146, 0, 14).rotation.z = PI / 2
    ball(g, m.brass, 0.008, k * 0.128, 0.146, 0, 8)
  }
  for (const [a, y, r, s] of [
    [1.07, 0.154, 0.117, 0.007],
    [1.11, 0.147, 0.12, 0.003],
    [-0.4, 0.039, 0.132, 0.006],
    [2.9, 0.095, 0.135, 0.003],
  ]) {
    const chip = ball(g, m.dark, s, cos(a) * r, y, sin(a) * r, 7)
    chip.scale.set(0.29, 0.52, 1)
    chip.rotation.y = -a
  }
  return g
}
export function pot(
  p: T.Object3D,
  m: Craft,
  x: number,
  y: number,
  z: number,
  scale: number,
  seed: number,
  flower = false,
) {
  const g = group(p, x, y, z)
  g.scale.setScalar(scale)
  const r = random(seed)
  const clay = m.tint('#b3613e', 0.88)
  lathe(
    g,
    clay,
    [
      [0.069, 0.009],
      [0.098, 0.137],
      [0.106, 0.138],
      [0.109, 0.159],
      [0.089, 0.159],
      [0.087, 0.133],
    ],
    0,
    0,
    0,
    16,
  )
  cyl(g, m.dark, 0.09, 0.012, 0, 0.142, 0, 16)
  ring(g, m.bronze, 0.082, 0.008, 0, 0.014, 0, 16)
  for (let i = 0; i < 10; i++) {
    const a = (tau * i) / 10,
      l = 0.067 + r() * 0.103,
      h = 0.207 + r() * 0.192
    const dark = r() < 0.45
    const leaf = m.tint(dark ? '#506834' : '#77873e')
    const dx = sin(a) * l,
      dz = cos(a) * l
    beam(g, leaf, 0.003, [0, 0.136, 0], [dx, h, dz], 0.0022, 4)
    for (const k of [-1, 1]) {
      const q = a + k * 0.7
      const b = ball(
        g,
        leaf,
        0.038,
        0.67 * dx + 0.039 * sin(q),
        h - 0.034 + 0.026 * k,
        0.67 * dz + 0.039 * cos(q),
        6,
      )
      b.scale.set(0.419, 0.169, 1.254)
      b.rotation.set(-0.41, q, 0.33 * k, 'YXZ')
    }
    if (flower && i % 2 === 0) {
      const bud = group(g, dx, h, dz)
      bud.rotation.y = a
      for (let j = 0; j < 5; j++)
        ball(
          bud,
          m.cream,
          0.014,
          0.015 * sin((j * tau) / 5),
          0.006,
          0.015 * cos((j * tau) / 5),
          6,
        ).scale.y = 0.5
      ball(bud, m.tint('#dd9627'), 0.012, 0, 0.012, 0, 7)
    }
  }
  contact(g, m, 0.341, 0.328, 0, 0, 0)
  return g
}

export function book(
  p: T.Object3D,
  m: Craft,
  x: number,
  y: number,
  z: number,
  width: number,
  depth: number,
  h: number,
  color: string,
  title?: string,
) {
  const g = group(p, x, y, z)
  panel(g, m.wood, '#ccc19e', width - 0.009, h - 0.003, depth - 0.008, 0, h / 2, 0, 0.142)
  for (const k of [-1, 1])
    panel(g, m.cloth, color, width, 0.005, depth, 0, h / 2 + (h - 0.003) * k * 0.5, 0, 0.187)
  panel(g, m.cloth, color, width, h, 0.009, 0, h / 2, depth / 2, 0.142)
  for (const k of [-1, 1])
    box(g, m.brass, 0.008, h - 0.003, 0.002, k * width * 0.39, h / 2, depth / 2 + 0.005)
  if (title)
    lettering(g, [title], [width * 0.67, h * 0.641], [0, h / 2, depth / 2 + 0.006], '#2c3432', '#fad681')
  return g
}
export function books(p: T.Object3D, m: Craft, x: number, y: number, z: number, n: number, seed: number) {
  const g = group(p, x, y, z),
    rand = random(seed)
  const colors = ['#8a3a2d', '#37564f', '#433c32', '#597078', '#8e6c38', '#62292c', '#363644']
  let start = 0
  for (let i = 0; i < n; i++) {
    const h = rand() * 0.106 + 0.184,
      w = 0.022 + rand() * 0.042
    const b = book(
      g,
      m,
      start + w,
      0,
      rand() * 0.018,
      h,
      0.166 + 0.051 * rand(),
      w,
      colors[Math.floor(rand() * colors.length)],
    )
    b.rotation.z = PI / 2
    b.position.y = h * 0.5
    start += w + 0.0037
  }
  return g
}
export function chair(
  p: T.Object3D,
  m: Craft,
  x: number,
  y: number,
  z: number,
  angle: number,
  finish: string,
) {
  const g = group(p, x, y, z)
  g.rotation.y = angle
  const wood = finish
  dye(round(g, m.wood, 0.482, 0.064, 0.468, 0, 0.451, 0, 0.024), wood, 0.26)
  for (const k of [-1, 1]) {
    for (const j of [-1, 1]) {
      const ht = j < 0 ? 0.994 : 0.448
      const leg = panel(g, m.wood, wood, 0.045, ht, 0.045, k * 0.188, ht / 2, j * 0.181, 0.31)
      leg.rotation.x = j < 0 ? -0.105 : -0.1
      leg.rotation.z = -k * 0.044
      contact(g, m, 0.218, 0.227, k * 0.184, 0.002, j * 0.212)
    }
    panel(g, m.wood, wood, 0.032, 0.042, 0.395, 0.192 * k, 0.209, 0, 0.16)
  }
  for (let i = -2; i <= 2; i++)
    panel(g, m.wood, wood, 0.032, 0.46, 0.028, i * 0.059, 0.716, -0.222, 0.32).rotation.x = -0.079
  for (const [h, b] of [
    [0.558, 0.056],
    [0.944, 0.098],
    [0.999, 0.033],
  ]) {
    panel(g, m.wood, wood, 0.461, b, 0.052, 0, h, -0.205 - 0.042 * (h - 0.578), 0.31)
  }
  contact(g, m, 0.943, 0.914, 0, 0, 0)
  return g
}

/** 紙筆留在桌上。用多層筆壓和不等長的行列畫手寫草記。 */
export function paper(
  p: T.Object3D,
  x: number,
  y: number,
  z: number,
  w: number,
  d: number,
  title: string,
  seed: number,
  angle = 0,
  back = '#e7dcb7',
) {
  const g = group(p, x, y, z)
  g.rotation.y = angle
  const map = paint(320, 400, (c, w, h) => {
    c.fillStyle = back
    c.fillRect(0, 0, w, h)
    c.strokeStyle = '#6e867d77'
    c.lineWidth = 1
    for (let i = 0; i < 16; i++) {
      c.beginPath()
      c.moveTo(23, i * 21 + 57)
      c.lineTo(w - 23, i * 21 + 57)
      c.stroke()
    }
    c.font = 'italic bold 23px Georgia,serif'
    c.fillStyle = '#254251'
    c.fillText(title, 32, 43, w - 51)
    const r = random(seed)
    for (let i = 0; i < 14; i++) {
      if (i === 6 || i === 11) continue
      c.strokeStyle = r() < 0.24 ? '#793e2c' : '#243f51'
      c.lineWidth = 1.25
      let x = 36
      const limit = 178 + r() * 91
      while (x < limit) {
        c.beginPath()
        const yy = 70 + i * 21 + r() * 3
        c.moveTo(x, yy)
        for (let j = 0; j < 3 + r() * 7; j++) {
          c.bezierCurveTo(x + 1, yy + r() * 5, x + 5, yy - r() * 17, x + 5, yy)
          x += 5
        }
        x += 10
        c.stroke()
      }
    }
  })
  const page = mat('#fff8f0', 0.9, 0, { map, side: T.DoubleSide })
  const o = mesh(g, new T.PlaneGeometry(w, d), page)
  o.rotation.x = -PI / 2
  return g
}
