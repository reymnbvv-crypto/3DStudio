import * as T from 'three'
import { beam, box, cyl, group, mat, mesh, paint, random } from '../../engine/art'
import {
  arch,
  casement,
  joinParts,
  lantern,
  railing,
  sash,
  slidingDoor,
  stairs,
  type Workshop,
} from '../../models/architecture'
import { sign } from './decals'
import { backZ, frontZ, doorSites, stair, end } from './site'

function hewnStone() {
  const rng = random(222)
  const map = paint(768, 768, (c, w, h) => {
    c.fillStyle = '#594637'
    c.fillRect(0, 0, w, h)
    for (let j = 0; j < 12; j++)
      for (let i = -1; i < 5; i++) {
        const x = (i + (j % 2) * 0.5) * 153.6,
          y = j * 64
        c.fillStyle = 'hsl(' + (25 + 13 * rng()) + ' 25% ' + (40 + 15 * rng()) + '%)'
        c.fillRect(x + 1.5, y + 1.65, 150.6, 60.7)
        c.fillStyle = '#ffedb52d'
        c.fillRect(x + 2, y + 1.84, 149, 3.13)
        c.fillStyle = '#160e1827'
        c.fillRect(x + 2, y + 59, 150, 3.5)
      }
    for (let i = 0; i < 74800; i++) {
      c.fillStyle = rng() < 0.5 ? '#23161019' : '#fff2ba1c'
      c.fillRect(rng() * w, rng() * w, rng() * 3 + 1, rng() * 2 + 1)
    }
  })
  return mat('#fff7ea', 0.89, 0.01, { map, bumpMap: map, bumpScale: 0.045 })
}

export function lodge(scene: T.Scene, m: Workshop) {
  const brick = hewnStone()
  const structure = group(scene)
  structure.name = '觀測所本館'
  const curtain = mat('#b28242', 0.72, 0.13, { emissive: '#ffa64d', emissiveIntensity: 1.62 })
  const stone = (g: T.Group, w: number, h: number, d: number, x: number, y: number, z: number) => {
    const block = box(g, brick, w, h, d, x, y, z)
    const a = block.geometry.attributes.uv
    for (let i = 0; i < a.count; i++) a.setXY(i, (a.getX(i) * Math.max(w, d)) / 3.1, (a.getY(i) * h) / 3.1)
    return block
  }
  const walls = group(structure)
  walls.name = '石牆和窗框'
  box(walls, m.ash, 16.68, 0.983, 13.36, 0, 0.459, -2)
  box(walls, m.sandstone, 16.91, 0.143, 13.59, 0, 0.9285, -2)
  // 每一面牆的區間都在局部 X 軸上，由空白開口分段。
  const side = (x: number, z: number, width: number, angle: number) => {
    const g = group(walls, x, 0, z)
    g.rotation.y = angle
    stone(g, width, 0.62, 0.373, 0, 4.42, 0)
    for (const [y, h, d] of [
      [0.25, 0.32, 0.49],
      [0.768, 0.137, 0.45],
      [4.16, 0.092, 0.446],
      [4.64, 0.14, 0.51],
    ]) {
      box(g, y < 1 ? m.ash : m.sandstone, width, h, d, 0, y, 0)
    }
    return g
  }
  const fixedWindow = (p: T.Group, x: number, w: number, moving = false) => {
    const y = 2.845,
      h = 2.02
    stone(p, w, 0.85, 0.348, x, 1.418, 0)
    box(p, m.dark, w, 0.23, 0.285, x, 3.987, 0)
    for (const y of [1.776, 3.954]) box(p, m.sandstone, w + 0.21, 0.123, 0.504, x, y, 0)
    for (const k of [-1, 1]) {
      box(p, m.dark, 0.087, 2.15, 0.299, x + k * w * 0.5, 2.85, 0)
      box(p, m.brass, 0.043, 2.062, 0.301, x + k * (w * 0.5 - 0.049), 2.85, 0.014)
      box(p, m.sandstone, 0.117, 2.112, 0.165, x + k * (w * 0.5 + 0.078), 2.875, 0.201)
      for (const y of [1.872, 3.821])
        box(p, m.ash, 0.171, 0.158, 0.236, x + k * (w * 0.5 + 0.078), y, 0.234)
    }
    arch(p, m.brass, x, 4.027, 0.217, w * 0.5 + 0.108, 0.473, 0.055)
    for (const k of [-1, 0, 1])
      box(p, m.frame, 0.071, 0.163, 0.11, x + k * 0.21, 4.262 - 0.051 * Math.abs(k), 0.218).rotation.z =
        Math.PI / 4
    box(p, curtain, w, 0.146, 0.218, x, 3.763, 0.015)
    if (!moving) sash(p, m, w, h, 4, 4).position.set(x, y, 0)
  }
  function face(
    p: T.Group,
    w: number,
    windows: [number, number, boolean?][],
    door?: { x: number; width: number },
  ) {
    const intervals = [...windows.map(([x, w]) => [x - w / 2, x + w / 2])]
    if (door) intervals.push([door.x - door.width / 2, door.x + door.width / 2])
    intervals.sort((a, b) => a[0] - b[0])
    let a = -w / 2
    for (const [b, c] of [...intervals, [w / 2, w / 2]]) {
      if (b > a) stone(p, b - a, 3.145, 0.349, (a + b) / 2, 2.55, 0)
      a = c
    }
    windows.forEach(([x, w, f]) => fixedWindow(p, x, w, f))
    if (door) {
      const { x, width } = door
      for (const k of [-1, 1]) {
        box(p, m.frame, 0.198, 3.15, 0.51, x + k * (width / 2 + 0.07), 2.559, 0)
        box(p, m.brass, 0.032, 3.15, 0.541, x + k * (width / 2 + 0.08), 2.559, 0)
      }
      box(p, m.frame, width + 0.49, 0.18, 0.546, x, 4.083, 0)
      box(p, m.brass, width + 0.58, 0.034, 0.583, x, 4.116, 0)
    }
  }
  face(
    side(0, frontZ, 16.6, 0),
    16.6,
    [
      [-6.48, 1.82],
      [-3.62, 1.82],
      [3.62, 1.82],
      [6.48, 1.82],
    ],
    doorSites[0],
  )
  face(
    side(0, backZ, 16.6, Math.PI),
    16.6,
    [
      [-6.67, 1.92],
      [-4.22, 1.68],
    ],
    { x: -doorSites[1].x, width: doorSites[1].width },
  )
  face(side(8.29, -2, 13.2, Math.PI * 0.5), 13.2, [
    [-4.95, 1.89],
    [-2.36, 1.78],
    [0.2, 1.78],
    [2.78, 1.78],
    [5.12, 1.64],
  ])
  face(side(-8.29, -2, 13.2, -Math.PI * 0.5), 13.2, [
    [-0.756, 1.88, true],
    [5.11, 1.24],
  ])
  for (const k of [-1, 1])
    for (const j of [-1, 1]) {
      const x = 8.16 * k,
        z = -2 + 6.5 * j
      box(walls, m.ash, 0.71, 4.12, 0.71, x, 2.44, z)
      for (let i = 0; i <= 8; i++) box(walls, m.sandstone, 0.75, 0.343, 0.75, x, 1.124 + i * 0.4, z)
      for (const y of [1.08, 4.49]) box(walls, m.sandstone, 0.93, 0.24, 0.93, x, y, z)
    }
  // 內側腰板
  for (const [lo, hi, z] of [
    [-8.18, -1.43, 4.39],
    [1.43, 8.18, 4.39],
    [-8.18, 0.6, -8.39],
    [3, 8.18, -8.39],
  ]) {
    box(walls, m.wood, hi - lo, 0.689, 0.081, (lo + hi) / 2, 1.348, z)
    box(walls, m.brass, hi - lo, 0.04, 0.104, (lo + hi) / 2, 1.706, z)
  }
  for (const k of [-1, 1]) {
    box(walls, m.wood, 0.084, 0.689, 13, k * 8.081, 1.348, -2)
    box(walls, m.brass, 0.107, 0.04, 13, k * 8.081, 1.706, -2)
  }
  joinParts(walls)
  const window = casement(structure, m, 1.88, 2.02)
  window.root.position.set(-8.42, 2.845, -2.756)
  window.root.rotation.y = -Math.PI * 0.5
  window.root.name = '研究室的西窗'
  const doors = doorSites.map((s) => {
    const door = slidingDoor(structure, m, s.width, 3.11)
    door.root.position.set(s.x, 1, s.z)
    door.root.name = s.name
    return door
  })
  const deck = group(structure)
  deck.name = '觀測台樓板'
  const x1 = stair.x - stair.width * 0.5,
    x2 = stair.x + stair.width * 0.5
  const floor = (x: number, z: number, x2: number, z2: number) => {
    box(deck, m.dark, x2 - x, 0.219, z2 - z, (x + x2) / 2, 4.827, (z2 + z) / 2)
    box(deck, m.ash, x2 - x, 0.065, z2 - z, (x + x2) / 2, 4.9675, (z2 + z) / 2)
  }
  floor(-8.57, -8.83, x1, 4.83)
  floor(x2, -8.83, 8.57, 4.83)
  floor(x1, -8.83, x2, end)
  floor(x1, stair.z, x2, 4.83)
  for (const k of [-1, 1]) {
    for (const [y, w, h] of [
      [4.76, 0.41, 0.144],
      [4.851, 0.45, 0.044],
      [4.932, 0.526, 0.093],
    ]) {
      const trim = y === 4.851 ? m.brass : m.frame
      box(deck, trim, 17.44, h, w, 0, y, -2 + k * 6.633)
      box(deck, trim, w, h, 13.685, k * 8.426, y, -2)
    }
    railing(deck, m, [-8.22, 5, -2 + k * 6.56], [8.22, 5, -2 + k * 6.56])
    railing(deck, m, [k * 8.22, 5, -8.56], [k * 8.22, 5, 4.56])
    for (let i = 0; i < 17; i++) {
      box(deck, m.dark, 0.178, 0.222, 0.34, i - 8, 4.588, -2 + k * 6.79)
      if (i <= 12) box(deck, m.dark, 0.34, 0.222, 0.178, k * 8.48, 4.588, i - 8)
    }
    railing(
      deck,
      m,
      [stair.x + k * stair.width * 0.5, 5, stair.z],
      [stair.x + k * stair.width * 0.5, 5, end],
    )
  }
  railing(deck, m, [x1, 5, stair.z], [x2, 5, stair.z])
  for (let i = 0; i < 6; i++) box(deck, m.wood, 0.152, 0.13, 12.87, -7.5 + i * 2.48, 4.658, -2)
  for (let i = 0; i < 7; i++) box(deck, m.wood, 13.49, 0.154, 0.137, -1.319, 4.646, -8 + i * 2)
  canopy(deck, m)
  joinParts(deck)
  stairs(structure, m, stair, 1)
  portico(structure, m)
  return { structure, window, doors, curtain }
}
function portico(root: T.Group, m: Workshop) {
  const p = group(root)
  p.name = '門廊與銅瓦雨棚'
  for (const k of [-1, 1]) {
    const x = k * 2.292
    cyl(p, m.sandstone, 0.211, 3.17, x, 2.587, 6.78, 12, 0.165)
    for (const [y, r, h] of [
      [1.189, 0.32, 0.348],
      [1.39, 0.333, 0.06],
      [1.48, 0.264, 0.116],
      [3.981, 0.266, 0.068],
      [4.124, 0.32, 0.203],
    ])
      cyl(p, m.frame, r, h, x, y, 6.78, 8)
    for (const y of [1.47, 1.59, 3.86, 4.032]) cyl(p, m.brass, 0.252, 0.051, x, y, 6.78, 12)
    box(p, m.dark, 0.201, 0.201, 2.85, x, 4.24, 5.84)
    beam(p, m.dark, 0.087, [x, 3.55, 6.79], [x, 4.27, 5.94])
    beam(p, m.frame, 0.076, [x, 3.23, 6.76], [x - k * 0.86, 4.2, 6.76])
    lantern(p, m, [k * 1.812, 3.27, 5.21], 1.02)
    beam(p, m.iron, 0.032, [k * 1.812, 3.69, 5.21], [k * 1.812, 3.78, 4.6])
  }
  box(p, m.frame, 5.45, 0.353, 2.589, 0, 4.304, 5.99)
  box(p, m.brass, 5.52, 0.046, 2.69, 0, 4.177, 5.99)
  box(p, m.bronze, 5.782, 0.17, 2.842, 0, 4.55, 6.03)
  for (let i = 0; i < 12; i++) box(p, m.brass, 0.027, 0.035, 2.857, -2.75 + i * 0.5, 4.628, 6.03)
  box(p, m.frame, 3.282, 0.708, 0.114, 0, 4.374, 7.452)
  sign(p, 'A L T A   S P E C U L A', 'MCMXXXI     ✦     3 2 8 6  m', 3.18, 0.623).position.set(
    0,
    4.374,
    7.513,
  )
  const face = mesh(p, new T.TorusGeometry(0.36, 0.035, 6, 36), m.brass, 0, 4.065, 4.946)
  face.scale.y = 0.844
  joinParts(p)
}

function canopy(deck: T.Group, m: Workshop) {
  const g = group(deck, stair.x, 5, -0.734)
  // 中央屋脊與滑動圓頂保留間隙，兩側立柱位於護欄上。
  for (const k of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      const z = 3.788 - i * 2.13
      box(g, m.frame, 0.097, 2.39, 0.092, 1.027 * k, 1.195, z)
      beam(g, m.brass, 0.029, [k * 1.027, 1.878, z], [0.598 * k, 2.543, z])
    }
    box(g, m.frame, 0.092, 0.083, 7.909, 1.032 * k, 2.386, 0)
    const pane = mesh(g, new T.PlaneGeometry(1.147, 7.842), m.pane, 0.536 * k, 2.556, 0)
    pane.castShadow = false
    pane.rotation.set(-Math.PI / 2, 0, -0.308 * k, 'ZXY')
    for (let j = 0; j <= 9; j++) {
      const z = -3.911 + j * 0.87
      beam(g, m.frame, 0.038, [1.093 * k, 2.376, z], [0, 2.74, z])
    }
  }
  box(g, m.brass, 0.067, 0.063, 7.982, 0, 2.744, 0)
}
