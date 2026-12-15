import * as T from 'three'
import { ball, beam, box, cyl, group, mat, mesh, pipe, random } from '../../engine/art'
import { cabin } from './cabin'
import { crossingRoute } from './crossing'
import { flood, minutesPerSecond } from './forecast'
import type { XYZ } from '../../engine/artwork'
import { type Craft, contact, coil, dye, joinParts, lettering, panel, ring, round } from './craft'
import { sin, cos, quay } from './island'

function buoy(p: T.Object3D, m: Craft, x: number, y: number, z: number, k: number) {
  const root = group(p, x, y, z)
  root.rotation.z = 0.15 * k
  const hoop = ring(root, m.red, 0.287, 0.062, 0, 0, 0, 32)
  hoop.rotation.x = 0
  for (let i = 0; i < 4; i++) {
    mesh(root, new T.TorusGeometry(0.287, 0.064, 8, 5, 0.35), m.porcelain).rotation.z =
      (i * Math.PI) / 2 - 0.175
  }
  ring(root, m.cream, 0.371, 0.011, 0, 0, 0, 24).rotation.x = 0
}
export function crate(
  p: T.Object3D,
  m: Craft,
  x: number,
  y: number,
  z: number,
  angle: number,
  label?: string,
) {
  const q = group(p, x, y, z)
  q.rotation.y = angle
  box(q, m.dark, 0.7, 0.44, 0.5, 0, 0.22, 0)
  for (const side of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      panel(
        q,
        m.wood,
        i % 2 === 0 ? '#a78250' : '#967446',
        0.73,
        0.105,
        0.03,
        0,
        0.054 + i * 0.112,
        side * 0.26,
      )
      panel(
        q,
        m.wood,
        i % 2 === 0 ? '#896846' : '#947547',
        0.025,
        0.105,
        0.54,
        0.36 * side,
        0.054 + i * 0.112,
        0,
      )
      if (side === 1)
        panel(q, m.wood, i % 2 === 0 ? '#b59165' : '#a88958', 0.74, 0.026, 0.12, 0, 0.458, (i - 1.5) * 0.13)
    }
    for (const a of [-1, 1]) {
      panel(q, m.wood, '#78512d', 0.075, 0.456, 0.044, 0.301 * a, 0.222, 0.285 * side)
      for (const b of [0.056, 0.395])
        cyl(q, m.black, 0.008, 0.012, 0.3 * a, b, 0.308 * side, 6).rotation.x = Math.PI / 2
    }
    panel(q, m.wood, '#775632', 0.083, 0.023, 0.58, 0.3 * side, 0.478, 0)
  }
  if (label) lettering(q, [label, 'No. 24'], [0.29, 0.166], [0, 0.22, 0.281], '#dbc38d')
  contact(q, m, 1.32, 1, 0, 0, 0)
  return q
}
export function trap(p: T.Object3D, m: Craft, x: number, y: number, z: number, angle: number) {
  const q = group(p, x, y, z)
  q.rotation.y = angle
  const rope = m.tint('#987b46')
  for (const side of [-1, 1]) {
    box(q, m.dark, 1, 0.032, 0.062, 0, 0.034, 0.29 * side)
    if (side === 1)
      for (let j = 0; j < 8; j++) {
        const a = (Math.PI * j) / 8
        beam(
          q,
          rope,
          0.008,
          [-0.49, 0.04 + 0.33 * sin(a), 0.32 * cos(a)],
          [0.49, 0.04 + 0.33 * sin(a), 0.32 * cos(a)],
          0.008,
          5,
        )
      }
    ring(q, m.black, 0.132, 0.021, 0.49 * side, 0.149, 0, 14).rotation.set(0, Math.PI / 2, 0)
    for (let i = 0; i < 7; i++)
      beam(
        q,
        rope,
        0.008,
        [side * 0.49, 0.149 + 0.132 * sin(i * 0.52), 0.132 * cos(i * 0.52)],
        [side * 0.49, 0.04 + 0.33 * sin(i * 0.52), 0.32 * cos(i * 0.52)],
        0.008,
        4,
      )
  }
  for (let i = 0; i <= 12; i++) {
    mesh(
      q,
      new T.TorusGeometry(0.32, i % 4 === 0 ? 0.021 : 0.008, 4, 9, Math.PI),
      i % 4 === 0 ? m.black : rope,
      i / 12 - 0.5,
      0.04,
      0,
    ).rotation.y = Math.PI / 2
  }
}
/** 兩側各有六道搭接的船板。船艏、艉逐漸收向龍骨，內面露出沒漆的木頭。 */
function clinker(hull: T.Group, m: Craft, k: number, points: XYZ[]) {
  const p = new T.Vector3(),
    q = new T.Vector3(),
    a = new T.Vector3(),
    b = new T.Vector3()
  const outer = ['#ab3731', '#1f5e71', '#17505c', '#225565', '#154b51', '#283e3d']
  const widths = [1, 0.982, 0.921, 0.795, 0.628, 0.383, 0.009]
  const skin: number[] = [],
    color: number[] = [],
    uv: number[] = [],
    indices: number[] = []
  const tint = new T.Color()
  const edge = (v: T.Vector3, i: number, j: number, inset = 0) => {
    const [x, y, z] = points[i]
    const f = Math.min(1, Math.abs(x) * 3)
    return v.set(
      x * widths[j] + k * inset * f,
      y - 0.12 * j - (0.088 * Math.sin((i * Math.PI) / 12) * j) / 6,
      z * (1 - j * 0.022),
    )
  }
  function strip(start: T.Vector3, end: T.Vector3, i: number, side: number, shade: number) {
    for (const [j, v] of [start, end].entries()) {
      skin.push(v.x, v.y, v.z)
      uv.push(v.z + 0.194 * k * v.x + 0.43 * side, v.y + 0.677 * side)
      const t = (1 - 0.23 * j) * shade
      color.push(tint.r * t, tint.g * t, tint.b * t)
    }
    if (i === 0) return
    const offset = skin.length / 3 - 4
    const seq = side < 0 ? [0, 2, 1, 2, 3, 1] : [0, 1, 2, 2, 1, 3]
    if (k > 0) seq.reverse()
    for (const n of seq) indices.push(offset + n)
  }
  for (let j = 0; j < 6; j++) {
    for (const side of [1, 0, -1]) {
      tint.set(side === 1 ? outer[j] : side === 0 ? '#765339' : j === 0 ? '#39738a' : '#6a8883')
      for (let i = 0; i <= 12; i++) {
        edge(p, i, j)
        edge(q, i, j + 1, 0.023)
        edge(a, i, j, -0.037)
        edge(b, i, j + 1, -0.037)
        if (side === 1) strip(p, q, i, 1, 1 - 0.047 * j)
        else if (side === 0) strip(q, edge(p, i, j + 1), i, 0, 0.74)
        else strip(a, b, i, -1, 1 - j * 0.079)
      }
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(skin, 3))
  g.setAttribute('color', new T.Float32BufferAttribute(color, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setIndex(indices)
  g.computeVertexNormals()
  mesh(hull, g, m.wood)
}
export function jetty(scene: T.Scene, m: Craft) {
  const g = group(scene, 0, quay, 0)
  g.name = '南碼頭・舊繫纜樁和郵袋'
  const r = random(3701)
  const tar = m.tint('#2e302c')
  const rope = m.tint('#b1966b')
  const wood = ['#8f7355', '#685442', '#977b55', '#9f815a', '#78634e', '#877158']
  for (let i = 0; i < 90; i++) {
    const z = 55 + ((i + 0.5) * 21) / 90
    const wide = z > 69
    for (const dx of wide ? [-3.45, 0, 3.45] : [0]) {
      const w = 3.38 + r() * 0.04
      panel(
        g,
        m.wood,
        wood[Math.floor(r() * wood.length)],
        w,
        0.16,
        0.222,
        dx + 0.028 * (r() - 0.5),
        -0.08 + r() * 0.007,
        z,
        0.36,
      ).rotation.y = (r() - 0.5) * 0.004
      for (const sign of [-1, 1]) cyl(g, tar, 0.015, 0.009, dx + sign * 1.488, 0.005, z + 0.018, 6)
    }
  }
  for (const k of [-1, 1]) {
    panel(g, m.wood, '#4f4134', 0.2, 0.32, 21, k * 1.46, -0.29, 65.5)
    for (let i = 0; i < 10; i++) {
      const z = 55.6 + i * 2.21
      const x = (i < 6 ? 1.57 : 4.94) * k
      const h = 0.53 + r() * 0.22
      dye(cyl(g, m.wood, 0.135, 3 + h, x, h / 2 - 1.5, z, 10), '#715c45', 0.55)
      cyl(g, tar, 0.114, 2, x, -1.97, z, 10)
      cyl(g, tar, 0.146, 0.07, x, h, z, 12)
      for (let a = 0; a < 3; a++) ring(g, rope, 0.144, 0.019, x, h - 0.092 - a * 0.031, z, 12)
      if (i < 5) {
        pipe(
          g,
          rope,
          0.021,
          [
            [x, h - 0.15, z],
            [x - 0.09 * k, 0.25, z + 1.1],
            [x, 0.43, z + 2.21],
          ],
          10,
          false,
          5,
        )
      }
      if (i === 1 || i === 4) {
        const lamp = mat('#fdcd75', 0.5, 0, { emissive: '#ff8d2b', emissiveIntensity: 1.45 })
        cyl(g, lamp, 0.088, 0.21, x, h + 0.145, z, 12)
        cyl(g, tar, 0.124, 0.086, x, h + 0.294, z, 14, 0.072)
      }
      if (i >= 6) {
        const tyre = ring(g, m.rubber, 0.32, 0.095, x + 0.24 * k, -0.36, z, 18)
        tyre.rotation.set(0, Math.PI / 2, 0.09)
        pipe(
          g,
          tar,
          0.019,
          [
            [x, 0.29, z],
            [x + 0.26 * k, 0.1, z],
            [x + 0.26 * k, -0.2, z - 0.16],
          ],
          6,
        )
      }
    }
  }
  const sign = group(g, 1.34, 0, 58.4)
  sign.rotation.y = -0.44
  panel(sign, m.wood, '#63523d', 0.13, 1.97, 0.13, 0, 0.94, 0)
  panel(sign, m.wood, '#27525a', 1.46, 0.49, 0.057, 0, 1.61, 0.095)
  lettering(
    sign,
    ['GREYCAPE', 'LIGHT STATION   •   1891'],
    [1.39, 0.46],
    [0, 1.61, 0.127],
    '#245458',
    '#efdfaf',
  )
  buoy(sign, m, 0, 0.83, 0.15, -1)
  coil(g, rope, 0.31, 5, -1, 0.02, 64)
  trap(g, m, 1.1, 0, 66, 0.22)
  crate(g, m, -1.05, 0, 68, -0.18, 'SUPPLY')
  crate(g, m, -1.16, 0, 67.36, 0.09)
  const pouch = group(g, 1.2, 0, 68.54)
  pouch.rotation.y = -0.54
  const canvas = m.cloth
  const sack = dye(round(pouch, canvas, 0.48, 0.39, 0.242, 0, 0.199, 0, 0.071), '#9f9467')
  sack.rotation.z = -0.11
  dye(round(pouch, canvas, 0.437, 0.169, 0.049, 0, 0.298, 0.111, 0.022), '#c6b588')
  for (const k of [-1, 1]) {
    box(pouch, m.dark, 0.028, 0.349, 0.019, 0.156 * k, 0.204, 0.137)
    box(pouch, m.brass, 0.042, 0.038, 0.023, 0.156 * k, 0.221, 0.141)
    box(pouch, m.bronze, 0.027, 0.022, 0.024, 0.156 * k, 0.221, 0.142)
  }
  lettering(pouch, ['POST', 'SOUTH JETTY'], [0.208, 0.103], [0, 0.301, 0.138], '#bda875', '#4c372c')
  pipe(
    pouch,
    m.dark,
    0.014,
    [
      [-0.183, 0.337, 0],
      [-0.131, 0.482, 0],
      [0.111, 0.49, 0],
      [0.172, 0.369, 0],
    ],
    12,
  )
  contact(g, m, 0.85, 0.55, 1.2, 0.004, 68.54)
  const bag = round(g, m.tint('#71513d'), 0.68, 0.37, 0.28, 0.96, 0.19, 69, 0.055)
  bag.rotation.y = -0.3
  for (const x of [0.76, 1.16]) box(g, m.dark, 0.032, 0.39, 0.31, x, 0.2, 69).rotation.y = -0.3
  pipe(
    g,
    m.dark,
    0.021,
    [
      [0.86, 0.37, 69],
      [0.88, 0.46, 69],
      [1.04, 0.46, 69],
      [1.06, 0.37, 69],
    ],
    10,
  )
  const tag = group(g, 0.916, 0.281, 69.136)
  tag.rotation.set(0.036, -0.3, -0.136)
  round(tag, m.bronze, 0.172, 0.074, 0.018, 0, 0, 0, 0.006)
  lettering(tag, ['E. REED'], [0.159, 0.059], [0, 0, 0.01], '#c4a477', '#423532')
  contact(g, m, 1.1, 0.71, 0.96, 0.003, 69)
  for (let i = 0; i < 3; i++) trap(g, m, 2.6 + i * 0.59, i === 2 ? 0.41 : 0, 70.4, i * 0.23)
  for (let i = 0; i < 5; i++) {
    const o = ball(g, i % 2 === 0 ? m.red : m.porcelain, 0.117, 1.28, 0.135, 63.4 + 0.24 * i, 10)
    o.scale.x = 1.25
  }
  joinParts(g)
  const boat = group(scene, -3.42, 0, 64)
  boat.name = '繫在棧橋旁的划艇'
  const hull = group(boat)
  for (const k of [-1, 1]) {
    const coords: XYZ[] = []
    for (let j = 0; j <= 12; j++) {
      const f = j / 12
      coords.push([
        k * 0.89 * Math.pow(sin(f * Math.PI), 0.69),
        0.41 + 0.22 * (f - 0.57) ** 2 * 4,
        (f - 0.5) * 4.63,
      ])
    }
    clinker(hull, m, k, coords)
    pipe(hull, m.cream, 0.047, coords, 24)
    for (const [i, [x, y, z]] of coords.entries()) {
      if (i === 0 || i === 12) continue
      cyl(hull, m.bronze, 0.009, 0.022, x, y + 0.039, z, 7)
      if (i % 2 === 1) panel(hull, m.wood, '#a58858', 0.033, 0.004, 0.066, x, y + 0.047, z, 0.15)
    }
  }
  for (const k of [-1, 1]) {
    const h = k === 1 ? 0.574 : 0.696
    const bow: XYZ = [0, h, 2.314 * k]
    beam(hull, m.dark, 0.046, [0, h - 0.718, 2.018 * k], bow, 0.055)
    beam(hull, m.red, 0.05, [0, h - 0.125, 2.275 * k], bow, 0.055)
    panel(hull, m.wood, '#9f7546', 0.367, 0.034, 0.174, 0, h - 0.064, 2.069 * k, 0.255).rotation.x =
      -k * 0.23
  }
  beam(hull, m.dark, 0.056, [0, -0.147, -2.012], [0, -0.176, 2.017], 0.047)
  for (let i = 0; i < 3; i++) {
    const w = i === 1 ? 1.695 : 1.39,
      z = (i - 1) * 0.91
    panel(hull, m.wood, i === 0 ? '#ae8055' : '#a77a51', w, 0.055, 0.31, 0, 0.331, z, 0.24)
    for (const k of [-1, 1]) {
      panel(hull, m.wood, '#6d4f39', 0.215, 0.072, 0.27, (w / 2 - 0.115) * k, 0.27, z)
      for (const j of [-1, 1])
        cyl(hull, m.bronze, 0.01, 0.004, k * (w / 2 - 0.085), 0.359, z + 0.105 * j, 7)
    }
  }
  for (const k of [-1, 1]) {
    beam(hull, rope, 0.028, [0.176 * k, 0.387, -1.4], [0.455 * k, 0.402, 1.12], 0.043, 8)
    panel(hull, m.wood, '#977347', 0.137, 0.057, 0.61, 0.47 * k, 0.4, 1.244, 0.24).rotation.y = 0.11 * k
    for (let i = 0; i < 5; i++)
      beam(
        hull,
        m.dark,
        0.033,
        [(0.176 + i * 0.0046) * k, 0.387, -1.4 + i * 0.042],
        [(0.18 + i * 0.0046) * k, 0.387, -1.361 + i * 0.042],
        0.031,
        10,
      )
  }
  for (let i = -3; i <= 3; i++) {
    const len = 3.594 - i * i * 0.187
    panel(hull, m.wood, i % 2 ? '#805638' : '#765136', 0.132, 0.058, len, i * 0.129, 0.148, 0.018, 0.32)
  }
  for (const z of [-1.29, -0.69, 0.42, 1.43]) {
    const w = 0.879 * Math.pow(cos((z * Math.PI) / 4.63), 0.69)
    pipe(
      hull,
      rope,
      0.027,
      [
        [-w + 0.09, 0.386, z],
        [-w * 0.69, 0.193, z],
        [0, 0.184, z],
        [w * 0.69, 0.193, z],
        [w - 0.09, 0.386, z],
      ],
      10,
      false,
      6,
    )
  }
  coil(hull, rope, 0.163, 4, -0.043, 0.201, 1.39)
  for (const k of [-1, 1])
    ring(hull, m.bronze, 0.051, 0.014, k * 0.884, 0.49, 0.184, 12).rotation.set(0, Math.PI / 2, 0)
  joinParts(hull)
  const tie = new T.Vector3(0, 0.671, -2.31)
  ring(boat, m.bronze, 0.064, 0.014, 0, 0.686, -2.294, 10).rotation.x = 0
  const mooring = pipe(
    scene,
    rope,
    0.018,
    [
      [-1.59, quay + 0.414, 62.19],
      [-2.241, 0.908, 61.911],
      [-3.42, 0.673, 61.69],
    ],
    12,
  )
  mooring.name = '繫纜'
  const line = mooring.geometry.attributes.position
  const rest = line.array.slice()
  const end = new T.Vector3()
  mooring.frustumCulled = false
  return (time: number, tide: number) => {
    boat.position.y = tide + 0.052 * sin(time * 1.58) + 0.037 * sin(time * 2.18)
    boat.rotation.z = 0.045 * sin(time * 0.94)
    boat.rotation.x = 0.037 * sin(time * 1.35)
    end.copy(tie).applyQuaternion(boat.quaternion).add(boat.position)
    for (let i = 0; i < line.count; i++) {
      const t = Math.floor(i / 9) / 12
      line.setXYZ(
        i,
        rest[3 * i] + t * (end.x + 3.42),
        rest[3 * i + 1] + t * (end.y - 0.673),
        rest[3 * i + 2] + t * (end.z - 61.69),
      )
    }
    line.needsUpdate = true
  }
}

export function ferry(scene: T.Scene, m: Craft) {
  const ship = group(scene)
  ship.name = '西航道・沿岸渡輪'
  const fixed = group(ship)
  const navy = m.tint('#203241'),
    alabaster = m.tint('#e8e3ce')
  const glass = mat('#3e5860', 0.26, 0.44, { emissive: '#ffbd69' })
  // 鋼殼逐段收進船首。兩道乾舷線包住甲板邊緣。
  const sections = [
    [-11.43, 0.04, 0.63],
    [-10.06, 1.43, 0.317],
    [-7.71, 2.756, 0.074],
    [-5.49, 3.117, 0],
    [6.33, 3.15, 0],
    [8.17, 3.06, 0.031],
    [9.163, 2.947, 0.063],
    [10.21, 2.523, 0.079],
    [10.593, 1.876, 0.086],
  ]
  function strip(y0: number, y1: number, k0: number, k1: number, m: T.Material) {
    const pts: number[] = [],
      indices: number[] = []
    for (const sign of [-1, 1]) {
      const s = sign === 1 ? [...sections].reverse() : sections
      for (const [z, w, h] of s) {
        const j = pts.length / 3
        pts.push(
          sign * k0 * w,
          y0 + h,
          z * (0.677 + 0.323 * k0),
          sign * k1 * w,
          y1 + h,
          z * (k1 === 0 ? 1 : 0.677 + 0.323 * k1),
        )
        if (j > 1) indices.push(j - 2, j, j + 1, j - 2, j + 1, j - 1)
      }
    }
    const j = pts.length / 3
    indices.push(j - 2, 0, 1, j - 2, 1, j - 1)
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(pts, 3))
    g.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array(j * 2), 2))
    g.setIndex(indices)
    g.computeVertexNormals()
    mesh(fixed, g, m)
  }
  strip(-1.89, 0.291, 0.716, 0.926, m.red)
  strip(0.289, 1.32, 0.926, 1, navy)
  strip(1.31, 1.431, 1, 1, alabaster)
  strip(1.413, 1.561, 1, 1.011, navy)
  strip(1.55, 1.55, 1.011, 0, m.dark)
  for (let j = 0; j < 2; j++) {
    box(fixed, alabaster, 5.86 - 1.1 * j, 1.89, 15 - 4 * j, 0, 2.24 + j * 1.94, -0.5 - j * 1.2)
    box(fixed, navy, 6 - j * 0.88, 0.15, 15.7 - 4 * j, 0, 3.25 + j * 1.94, -0.5 - j * 1.2)
  }
  const windows = cabin(ship)
  for (let j = 0; j < 5; j++) box(fixed, glass, 0.68, 0.81, 0.045, (j - 2) * 0.86, 4.26, -7.21)
  cyl(fixed, m.red, 0.82, 2.41, 0, 5.53, 3.83, 12)
  cyl(fixed, navy, 0.86, 0.43, 0, 6.86, 3.83, 12)
  cyl(fixed, alabaster, 0.087, 4, 0, 7, -3.2, 8)
  beam(fixed, navy, 0.07, [-1.92, 7.55, -3.2], [1.92, 7.55, -3.2])
  ball(fixed, glass, 0.168, 0, 9.09, -3.2)
  for (const k of [-1, 1]) {
    for (let i = 0; i < 9; i++) box(fixed, alabaster, 0.052, 0.64, 0.056, k * 2.91, 3.61, -6 + i * 1.68)
    beam(fixed, alabaster, 0.038, [k * 2.91, 3.91, -6], [k * 2.91, 3.91, 7.55])
    for (let i = 2; i <= 8; i++) {
      const [z, w, h] = sections[i]
      beam(fixed, alabaster, 0.032, [k * w, 1.56 + h, z], [k * w, 2.29 + h, z])
    }
    pipe(
      fixed,
      alabaster,
      0.043,
      sections.map(([z, w, h]) => [k * w, 2.29 + h, z]),
      18,
    )
    for (let j = 0; j < 3; j++) {
      const raft = round(
        fixed,
        j === 0 ? m.red : alabaster,
        0.737,
        0.665,
        1.582,
        k * 2.383,
        3.634,
        2.146 + j * 1.91,
        0.24,
      )
      raft.rotation.x = 0.033
    }
    for (let i = 0; i < 4; i++)
      cyl(fixed, m.black, 0.197, 0.092, k * 3.098, 0.93, 1 + 1.5 * i, 10).rotation.z = Math.PI / 2
    const lamp = ball(fixed, glass, 0.127, k * 2.02, 4.965, -6.879, 8)
    lamp.scale.y = 1.52
  }
  joinParts(fixed)
  const wake = mat('#adc9c4', 1, 0, { transparent: true, opacity: 0.33, depthWrite: false })
  for (const a of [-1, 1]) {
    const o = ball(ship, wake, 1, 5 * a, 0.068, 13)
    o.scale.set(1.55, 0.09, 11)
    o.rotation.y = 0.28 * a
    const surf = ball(ship, wake, 1, 2.584 * a, 0.04, -6.31)
    surf.scale.set(0.656, 0.269, 5.22)
    surf.rotation.y = 0.279 * a
  }
  const future = new T.Object3D()
  const pane = new T.Vector3()
  function sail(hull: T.Object3D, t: number, minutes: number, tide: number) {
    const { x, z, yaw } = crossingRoute(minutes)
    hull.position.set(x, tide + 0.072 * sin(t), z)
    hull.rotation.set(0.023 * sin(t * 0.9), yaw, 0.028 * sin(t * 0.69), 'YXZ')
  }
  return {
    update(t: number, tide: number, day: number, minutes: number, reply: number) {
      sail(ship, t, minutes, tide)
      glass.emissiveIntensity = 0.08 + 3.742 * (1 - day)
      return windows(day, minutes, reply)
    },
    // 讓兩次回光都落在看得見的玻璃內，避開正要掠過的中柱，保持航速與鏡頭自由。
    ahead(target: T.Vector3, t: number, minutes: number, seconds: number) {
      const then = minutes + seconds * minutesPerSecond
      sail(future, t + seconds, then, flood(then))
      return future.localToWorld(ship.worldToLocal(pane.copy(target)))
    },
  }
}
