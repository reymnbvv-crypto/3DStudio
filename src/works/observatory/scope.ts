import * as T from 'three'
import { beam, box, cyl, group, mat, mesh, paint, tau } from '../../engine/art'
import { joinParts, type Workshop } from '../../models/architecture'
import { band, lathe, screw, wheel } from '../../models/mechanics'
import { drumZ } from './site'
import { sign } from './decals'

function meter(parent: T.Group, m: Workshop) {
  const tex = paint(256, 256, (c, w, h) => {
    c.fillStyle = '#eddeb0'
    c.fillRect(0, 0, w, h)
    c.translate(w / 2, h / 2)
    c.strokeStyle = '#30291f'
    c.lineWidth = 6
    c.beginPath()
    c.arc(0, 0, 107, 0.75 * Math.PI, 2.25 * Math.PI)
    c.stroke()
    c.rotate(-0.75 * Math.PI)
    for (let i = 0; i <= 36; i++) {
      c.fillStyle = '#241a16'
      c.fillRect(-1, -108, i % 3 ? 2 : 5, i % 3 ? 11 : 22)
      c.rotate(Math.PI / 24)
    }
    c.rotate(-1.96)
    c.fillStyle = '#a82b0f'
    c.fillRect(-4, -94, 8, 118)
    c.beginPath()
    c.arc(0, 0, 12, 0, tau)
    c.fill()
  })
  cyl(parent, m.brass, 0.117, 0.067, 0, 0, 0, 32)
  mesh(
    parent,
    new T.CircleGeometry(0.099, 32),
    mat('#fff8dc', 0.74, 0, { map: tex, emissiveMap: tex, emissive: '#ffdeb0', emissiveIntensity: 0.59 }),
    0,
    0.034,
    0,
  ).rotation.x = -Math.PI / 2
}
function consoleDesk(scene: T.Scene, m: Workshop) {
  const root = group(scene, 2.805, 5, 0.38)
  root.name = '圓頂控制台'
  box(root, m.frame, 1.046, 0.93, 0.581, 0, 0.473, 0)
  for (const y of [0.099, 0.8]) box(root, m.brass, 1.078, 0.034, 0.62, 0, y, 0)
  for (let i = 0; i < 7; i++) box(root, m.iron, 0.36, 0.026, 0.032, 0, 0.23 + i * 0.042, 0.29)
  const panel = group(root, 0, 1, 0)
  panel.rotation.x = 0.42
  box(panel, m.wood, 1.122, 0.19, 0.713, 0, 0, 0)
  box(panel, m.frame, 1.044, 0.057, 0.64, 0, 0.086, 0)
  const dial = group(panel, -0.327, 0.144, -0.099)
  meter(dial, m)
  sign(panel, 'S P E C U L A', 'OPEN    ✦    CLOSE', 0.594, 0.174).position.set(0.132, 0.119, -0.147)
  panel.children.at(-1)!.rotation.x = -Math.PI / 2
  for (let i = 0; i < 4; i++) {
    const x = -0.387 + i * 0.23
    cyl(panel, m.brass, 0.066, 0.047, x, 0.152, 0.159, 16)
    cyl(panel, i === 3 ? m.light : m.iron, 0.045, 0.064, x, 0.19, 0.159, 16)
  }
  return joinParts(root)
}
export function telescope(scene: T.Scene, m: Workshop) {
  const enamel = mat('#104962', 0.247, 0.57)
  const ivory = mat('#eadabe', 0.27, 0.33)
  const lens = mat('#175690', 0.072, 0.613, { emissive: '#123561', emissiveIntensity: 0.48 })
  const root = group(scene, 0, 5, drumZ)
  root.name = '折射望遠鏡'
  const pier = group(root)
  lathe(pier, m.ash, [
    [1.2, 0],
    [1.18, 0.137],
    [1.021, 0.186],
    [1.021, 0.291],
    [0.923, 0.353],
    [0.64, 0.428],
    [0.482, 1.318],
    [0.61, 1.37],
    [0.61, 1.503],
    [0, 1.503],
  ])
  for (const [y, r] of [
    [0.113, 1.215],
    [0.295, 1.018],
    [0.419, 0.792],
    [1.333, 0.599],
    [1.506, 0.68],
  ])
    cyl(pier, m.brass, r, 0.043, 0, y, 0, 48)
  for (let i = 0; i < 16; i++) {
    const a = (tau * i) / 16
    screw(pier, m.brass, m.iron, 0.051, Math.sin(a) * 0.871, 0.393, Math.cos(a) * 0.871, a)
    beam(
      pier,
      m.frame,
      0.034,
      [0.638 * Math.sin(a), 0.46, 0.638 * Math.cos(a)],
      [0.496 * Math.sin(a), 1.29, 0.496 * Math.cos(a)],
    )
  }
  joinParts(pier)
  const turret = group(root, 0, 1.56, 0)
  turret.name = '方位軸'
  const yoke = group(turret)
  wheel(yoke, m.brass, enamel, m.iron, 60, 0.821, 0, 0.115, false)
  cyl(yoke, enamel, 0.713, 0.187, 0, 0.124, 0, 56, 0.623)
  cyl(yoke, m.brass, 0.635, 0.062, 0, 0.224, 0, 48)
  const pivot = 1.15
  for (const k of [-1, 1]) {
    const x = k * 0.55
    const fork = group(yoke, x, 0, 0)
    box(fork, enamel, 0.166, 0.916, 0.339, 0, 0.692, 0)
    for (const s of [-1, 1]) {
      beam(fork, m.frame, 0.088, [0, 0.19, s * 0.45], [0, pivot, s * 0.113])
      beam(fork, m.brass, 0.03, [k * 0.1, 0.212, s * 0.355], [k * 0.1, pivot, s * 0.092])
    }
    const hub = group(fork, 0, pivot, 0)
    hub.rotation.z = (-k * Math.PI) / 2
    cyl(hub, m.frame, 0.249, 0.42, 0, -0.036, 0, 36)
    wheel(hub, m.brass, m.iron, m.frame, 42, 0.396, 0.16, 0.072, false)
    cyl(hub, enamel, 0.14, 0.256, 0, 0.235, 0, 32)
    cyl(hub, m.brass, 0.091, 0.037, 0, 0.367, 0, 32)
    for (let j = 0; j < 5; j++)
      screw(
        hub,
        m.brass,
        m.iron,
        0.019,
        0.166 * Math.cos((j * tau) / 5),
        0.174,
        0.166 * Math.sin((j * tau) / 5),
      )
  }
  joinParts(yoke)
  const tilt = group(turret, 0, pivot, 0)
  tilt.name = '仰角軸'
  const tube = group(tilt)
  tube.rotation.x = -Math.PI / 2
  const barrel = group(tube)
  lathe(barrel, enamel, [
    [0.218, -1.37],
    [0.275, -1.23],
    [0.356, -0.547],
    [0.358, 0.42],
    [0.417, 1.482],
    [0.489, 1.582],
    [0.494, 2.176],
    [0.449, 2.176],
    [0.449, 1.925],
  ])
  cyl(barrel, ivory, 0.28, 0.683, 0, -0.888, 0, 64, 0.36)
  cyl(barrel, ivory, 0.361, 1.044, 0, 0.948, 0, 64, 0.427)
  cyl(barrel, m.frame, 0.456, 0.169, 0, 1.875, 0, 64)
  // 前物鏡、消光罩、黃銅調焦器和尋星鏡
  cyl(barrel, lens, 0.437, 0.032, 0, 1.969, 0, 64)
  for (const [y, r, h] of [
    [-1.346, 0.259, 0.082],
    [-1.186, 0.319, 0.07],
    [-0.588, 0.381, 0.079],
    [-0.39, 0.393, 0.114],
    [0.373, 0.397, 0.114],
    [0.576, 0.394, 0.038],
    [1.456, 0.455, 0.067],
    [1.61, 0.514, 0.105],
    [1.799, 0.517, 0.042],
    [2.116, 0.524, 0.136],
    [2.217, 0.515, 0.032],
  ])
    band(barrel, m.brass, r - 0.076, r, y, h, 56)
  for (let i = 0; i < 12; i++) {
    const a = (tau * i) / 12
    screw(barrel, m.brass, m.frame, 0.019, 0.467 * Math.sin(a), 2.235, 0.467 * Math.cos(a), a)
  }
  cyl(barrel, m.frame, 0.112, 0.498, 0, -1.576, 0, 24, 0.174)
  cyl(barrel, m.brass, 0.084, 0.203, 0, -1.912, 0, 24)
  cyl(barrel, m.iron, 0.137, 0.105, 0, -2.041, 0, 32)
  cyl(barrel, lens, 0.086, 0.019, 0, -2.101, 0, 32)
  beam(barrel, m.brass, 0.024, [-0.263, -1.713, 0], [0.263, -1.713, 0])
  for (const k of [-1, 1])
    beam(barrel, m.brass, 0.074, [k * 0.209, -1.713, 0], [k * 0.259, -1.713, 0], 0.074, 16)
  for (const y of [-0.93, 0.13]) box(barrel, m.brass, 0.086, 0.058, 0.32, 0, y, 0.408)
  cyl(barrel, enamel, 0.062, 1.69, 0, -0.38, 0.542, 16, 0.099)
  for (const y of [-1.22, -0.922, 0.13, 0.454]) cyl(barrel, m.brass, 0.112, 0.065, 0, y, 0.542, 16)
  cyl(barrel, lens, 0.083, 0.011, 0, 0.49, 0.542)
  joinParts(barrel)
  const console = consoleDesk(scene, m)
  const pointTo = (yaw: number, alt: number) => {
    turret.rotation.y = yaw
    tilt.rotation.x = alt
  }
  return { root, console, tube, tilt, pointTo }
}
