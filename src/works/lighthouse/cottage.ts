import * as T from 'three'
import { ball, box, cyl, group, pipe, random } from '../../engine/art'
import type { Action } from '../../engine/artwork'
import { contact, joinParts, lettering, panel, ring, type Craft } from './craft'
import { masonry } from './masonry'
import { cottage, house, PI, clamp } from './island'
import { doorAt, fixed, frame, kitchenWindow, planks, runs, west, windowAt, type Hole } from './joinery'
import { gable, pitched, stack } from './roofs'
import { portals, type Site } from './site'
import type { Keeper } from './keeper'
import type { Session } from './session'
import type { Sections } from './sections'

function lining(
  p: T.Group,
  m: Craft,
  w: number,
  h: number,
  depth: number,
  holes: Hole[],
  outer: boolean,
  color: string,
  seed: number,
) {
  const r = random(seed)
  const skirt = '#394941',
    plaster = '#e5d7b9'
  const brick = masonry(p, m, r, (x, y) => {
    let shade = 0.98 - 0.247 * Math.exp(-3.85 * y) - 0.196 * Math.exp(-6.8 * (h - y))
    for (const o of holes) {
      const below = o.bottom - y
      if (below < 0) continue
      const dx = Math.abs(x - o.x) - o.w / 2
      // 滴水在窗檻兩側留下長痕，窗台下有較短的遮蔭。
      if (dx < 0.26)
        shade -= 0.21 * Math.exp(-7 * below) + 0.269 * Math.exp(-Math.abs(dx) * 9 - below * 1.34)
    }
    return shade
  })
  runs(w, h, holes, (a, b, y, t) => {
    const span = b - a,
      x = (a + b) / 2
    panel(p, m.lime, outer ? '#796f62' : plaster, span, t - y, depth, x, (t + y) / 2, 0, 0.28)
    if (outer) {
      brick.fill(a, b, y, t, 0.149)
      panel(p, m.lime, plaster, span, t - y, 0.038, x, (t + y) / 2, -depth / 2, 0.21)
      if (y === 0) panel(p, m.stone, '#625e55', span, 0.355, 0.463, x, -0.045, 0.014, 0.53)
    }
    const z = -depth / 2 - 0.027
    if (y === 0) {
      const height = Math.min(t - 0.071, 0.928)
      panel(p, m.wood, skirt, span, height, 0.04, x, height / 2, z, 0.32)
      const n = Math.ceil(span / 0.152)
      const tint = new T.Color(color)
      for (let i = 0; i < n; i++) {
        const c = tint.clone().multiplyScalar(0.86 + 0.244 * r())
        panel(
          p,
          m.wood,
          c,
          span / n - 0.004,
          height,
          0.019,
          a + ((i + 0.5) * span) / n,
          height / 2,
          z - 0.026,
          0.32,
        )
      }
      for (const [y1, ht, d] of [
        [0.085, 0.165, 0.078],
        [0.183, 0.023, 0.067],
        [height, 0.074, 0.095],
        [height + 0.033, 0.015, 0.108],
      ])
        panel(p, m.wood, color, span, ht, d, x, y1, z - 0.016, 0.18)
    }
    if (t === h) {
      panel(p, m.wood, '#5b5545', span, 0.126, 0.071, x, h - 0.067, z - 0.013, 0.27)
      panel(p, m.wood, '#a39a74', span, 0.032, 0.044, x, h - 0.147, z - 0.022)
    }
  })
  if (outer) {
    brick.finish()
    for (const o of holes) {
      if (o.west) frame(p, m, o, 0.434)
      else if (o.bottom > 0) fixed(p, m, o, 0.434)
    }
  }
}

function porch(p: T.Object3D, m: Craft) {
  const g = group(p, 0, 0, 4.5)
  const c = '#385d53',
    cream = '#d6d0b0'
  panel(g, m.stone, '#655d52', 4.682, 0.226, 2.299, 0, -0.225, 1.134, 0.29)
  const r = random(921)
  for (let j = 0; j < 4; j++) {
    const n = 5 + (j % 2)
    for (let i = 0; i < n; i++)
      panel(
        g,
        m.stone,
        new T.Color('#868477').multiplyScalar(0.88 + r() * 0.22),
        4.6 / n - 0.008,
        0.062,
        0.561,
        ((i + 0.5) * 4.6) / n - 2.3,
        -0.111,
        j * 0.57 + 0.285,
        0.35,
      )
  }
  for (const k of [-1, 1]) {
    const x = k * 2.04
    panel(g, m.wood, c, 0.192, 2.758, 0.192, x, 1.296, 1.97, 0.36)
    panel(g, m.stone, '#777566', 0.291, 0.378, 0.291, x, 0.111, 1.97, 0.36)
    for (const [y, b] of [
      [0.29, 0.271],
      [0.38, 0.221],
      [2.35, 0.22],
      [2.51, 0.273],
    ]) {
      panel(g, m.wood, cream, b, 0.087, b, x, y, 1.97, 0.21)
    }
    panel(g, m.wood, c, 0.108, 0.871, 0.133, x - k * 0.339, 2.304, 1.97, 0.12).rotation.z = 0.778 * k
    panel(g, m.wood, c, 0.147, 0.127, 2.53, x, 2.601, 1.182).rotation.x = 0.198
  }
  panel(g, m.wood, c, 4.654, 0.186, 0.17, 0, 2.56, 1.97, 0.13)
  const roof = group(g, 0, 3.013, 0)
  roof.rotation.x = 0.194
  panel(roof, m.wood, cream, 4.714, 0.139, 2.454, 0, 0, 1.22, 0.42)
  for (let i = 0; i < 11; i++) {
    panel(roof, m.iron, '#426157', 0.426, 0.039, 2.518, (i - 5) * 0.428, 0.079, 1.25)
    panel(roof, m.iron, '#364c4a', 0.022, 0.063, 2.514, (i - 5) * 0.428 + 0.211, 0.106, 1.25)
  }
  const light = group(g, -1.125, 2.072, 0.423)
  pipe(
    light,
    m.black,
    0.021,
    [
      [0, 0, -0.185],
      [0, 0.185, -0.182],
      [0, 0.208, 0.009],
      [0, 0.089, 0.015],
    ],
    9,
  )
  cyl(light, m.black, 0.18, 0.119, 0, 0.085, 0, 8, 0.032)
  cyl(light, m.glow, 0.096, 0.249, 0, -0.096, 0, 8, 0.12)
  cyl(light, m.black, 0.133, 0.053, 0, -0.233, 0, 8)
  for (const k of [-1, 1]) box(light, m.black, 0.022, 0.284, 0.023, k * 0.104, -0.098, 0.057)
  const mail = group(g, 1.16, 1.238, 0.271)
  panel(mail, m.iron, '#315962', 0.476, 0.375, 0.18, 0, 0, 0, 0.357)
  panel(mail, m.iron, '#326675', 0.447, 0.338, 0.009, 0, -0.004, 0.091, 0.249)
  panel(mail, m.iron, '#294952', 0.531, 0.042, 0.232, 0, 0.19, 0.022, 0.27).rotation.x = 0.187
  panel(mail, m.iron, '#427784', 0.524, 0.009, 0.231, 0, 0.214, 0.026).rotation.x = 0.187
  box(mail, m.bronze, 0.351, 0.061, 0.021, 0, 0.101, 0.106)
  box(mail, m.black, 0.327, 0.044, 0.019, 0, 0.1, 0.114)
  box(mail, m.brass, 0.294, 0.082, 0.018, 0, -0.036, 0.104)
  lettering(mail, ['LETTERS'], [0.278, 0.071], [0, -0.036, 0.114], '#e2cb96', '#343229')
  cyl(mail, m.brass, 0.019, 0.028, 0, -0.123, 0.11, 12).rotation.x = PI / 2
  box(mail, m.black, 0.004, 0.016, 0.004, 0, -0.125, 0.124)
  for (const s of [-1, 1]) {
    for (const y of [-0.154, 0.145]) {
      cyl(mail, m.bronze, 0.008, 0.008, 0.199 * s, y, 0.099, 8).rotation.x = PI / 2
      box(mail, m.dark, 0.012, 0.002, 0.002, 0.199 * s, y, 0.103).rotation.z = y * 14
    }
    cyl(mail, m.bronze, 0.011, 0.064, 0.102 * s, -0.181, 0.093, 8).rotation.z = PI / 2
  }
  const fleck = random(128)
  for (let i = 0; i < 23; i++) {
    const x = 0.443 * (fleck() - 0.5)
    panel(
      mail,
      m.iron,
      i % 3 ? '#a78051' : '#7ca0a0',
      0.002 + 0.019 * fleck(),
      0.001 + 0.003 * fleck(),
      0.001,
      x,
      -0.171 + 0.049 * fleck() ** 3,
      0.096,
    )
  }
  const mat = group(g, 0.064, -0.074, 0.638)
  mat.rotation.y = -0.043
  panel(mat, m.cloth, '#3f3730', 1.164, 0.023, 0.576, 0, 0, 0, 0.38)
  for (let i = 0; i < 32; i++)
    panel(
      mat,
      m.cloth,
      i % 8 < 2 ? '#645343' : '#a47b47',
      0.029,
      0.014,
      0.491,
      (i - 15.5) * 0.035,
      0.014,
      0,
      0.23,
    )
  contact(g, m, 2.08, 1.24, 0, -0.079, 0.46)
  for (const k of [-1, 1]) {
    const boot = group(g, -1.374 + k * 0.131, -0.078, 0.636 + 0.087 * k)
    boot.rotation.y = PI + k * 0.218
    const green = m.tint('#485335')
    ball(boot, m.rubber, 0.178, 0, 0.036, 0.069, 10).scale.set(0.54, 0.215, 0.999)
    ball(boot, green, 0.151, 0, 0.112, 0.053, 12).scale.set(0.566, 0.58, 1.22)
    cyl(boot, green, 0.072, 0.359, 0, 0.283, 0, 14, 0.117).scale.z = 1.15
    ring(boot, m.dark, 0.109, 0.01, 0, 0.452, 0, 14).scale.y = 1.15
    cyl(boot, m.rubber, 0.101, 0.012, 0, 0.456, 0, 14).scale.z = 1.14
    box(boot, m.cream, 0.057, 0.032, 0.012, 0, 0.391, 0.124)
    contact(boot, m, 0.338, 0.563, 0, 0.001, 0.05)
  }
}

export function buildHome(
  scene: T.Scene,
  m: Craft,
  sim: Session,
  site: Site,
  actions: Action[],
  keeper: Keeper,
  parts: Sections,
) {
  const { x, z, w, d } = cottage,
    h = 3.129
  const g = group(scene, x, house, z)
  g.name = '守塔人石屋・外牆、前廊與煙囪'
  const front = [windowAt(-4.62, 2.268), doorAt(0, portals.front.w), windowAt(3.751, 2.512)]
  const north = [
    windowAt(5.814, 1.51, 1.044, 2.61),
    windowAt(3.342, 1.314),
    windowAt(-0.37, 1.98),
    windowAt(-5.368, 1.134, 1.248, 2.506),
  ]
  const makeFace = (x: number, z: number, angle: number, width: number, holes: Hole[], seed: number) => {
    const side = group(g, x, 0, z)
    side.rotation.y = angle
    lining(side, m, width, h, 0.32, holes, true, seed % 2 ? '#72877a' : '#72887c', seed)
    return side
  }
  makeFace(0, d / 2, 0, w, front, 16)
  makeFace(0, -d / 2, PI, w, north, 517)
  gable(makeFace(-w / 2, 0, -PI / 2, d, [west, windowAt(-2.752, 1.684)], 921), m, d, 2.202, h, '#b4ab8c')
  gable(makeFace(w / 2, 0, PI / 2, d, [windowAt(-3.288, 1.386)], 16), m, d, 2.202, h, '#b4ab8c')
  for (const k of [-1, 1])
    for (const j of [-1, 1]) {
      const a = group(g, (w / 2) * k, 0, (d / 2) * j)
      for (let i = 0; i < 11; i++) {
        const c = new T.Color('#aaa38a').multiplyScalar(0.91 + Math.cos(i * 21 + k + j) * 0.12)
        panel(
          a,
          m.stone,
          c,
          i % 2 ? 0.395 : 0.575,
          0.277,
          i % 2 ? 0.571 : 0.398,
          i % 2 ? 0.044 * k : -0.054 * k,
          i * 0.284 + 0.14,
          i % 2 ? -0.06 * j : 0.046 * j,
          0.23,
        )
      }
    }
  pitched(g, m, w, d, h, 2.202)
  stack(g, m, 5.98, 0.28, 4.633)
  porch(g, m)
  joinParts(g)
  // 僅石砌外皮和屋瓦在室內完全不可見。門廊、門框、窗台等仍然保留。
  g.traverse((node) => {
    if (node instanceof T.Mesh && (node.material === m.laid || node.material === m.slate))
      parts.outside(node)
  })
  const inside = group(parts.near('屋內・橡木地板與隔牆', [x, house + 1, z], 43), x, house, z)
  planks(inside, m, w, d, 812)
  panel(g, m.lime, '#d9cdad', w + 0.1, 0.138, d + 0.1, 0, h + 0.016, 0)
  for (let i = -4; i <= 4; i++)
    panel(inside, m.wood, '#664a35', 0.164, 0.21, d - 0.346, 1.536 * i, 2.97, 0, 0.26)
  const partitions = (side: T.Group, width: number, holes: Hole[]) => {
    lining(side, m, width, h, 0.131, holes, false, '#778974', 499)
    const other = group(side, 0, 0, 0.002)
    other.rotation.y = PI
    lining(
      other,
      m,
      width,
      h,
      0.131,
      holes.map((o) => ({ ...o, x: -o.x })),
      false,
      '#8c876f',
      882,
    )
  }
  const inner = ['study', 'bedroom', 'bath'] as const
  const center = (-10.67 + 0.818) / 2
  partitions(
    group(inside, center - x, 0, -1),
    0.818 + 10.67,
    inner.map((id) => doorAt(portals[id].x - center, portals[id].w)),
  )
  for (const left of [-4.67, -2, 4]) {
    const room = group(inside, left, 0, -2.683)
    room.rotation.y = PI / 2
    partitions(room, 3.281, [])
  }
  joinParts(inside)
  const win = kitchenWindow(scene, m)
  const frameParts: T.Mesh[] = []
  win.root.traverse((o) => {
    if (o instanceof T.Mesh && o.material !== m.pane) frameParts.push(o)
  })
  const ray = new T.Raycaster()
  const point = new T.Vector3()
  // 僅在等候回應時檢查實際窗扇。轉頭、側身或窗扣擋住船窗都不算親見。
  function throughWest(camera: T.PerspectiveCamera, target: T.Vector3) {
    const eye = camera.position
    if (eye.x <= -13 || eye.x >= -8 || eye.z < 1 || eye.z > 6.5 || eye.y < house || eye.y > house + 3.06)
      return false
    camera.updateMatrixWorld()
    point.copy(target).project(camera)
    if (Math.abs(point.x) > 0.94 || Math.abs(point.y) > 0.92 || Math.abs(point.z) > 1) return false
    win.root.updateWorldMatrix(true, true)
    point.copy(eye).lerp(target, (win.root.position.x - eye.x) / (target.x - eye.x))
    if (
      Math.abs(point.z - win.root.position.z) > west.w / 2 - 0.158 ||
      point.y < house + west.bottom + 0.1 ||
      point.y > house + west.top - 0.1
    )
      return false
    ray.set(eye, point.sub(eye).normalize())
    return ray.intersectObjects(frameParts, false).length === 0
  }
  let swing = 0
  const target: [number, number, number] = [-12.972, house + 1.611, 3.66]
  actions.push({
    id: 'west',
    object: win.root,
    label: '廚房西窗',
    active: () => sim.life.window,
    run() {
      keeper.use(target)
      sim.life.window = !sim.life.window
      sim.record('window', sim.life.window)
    },
  })
  site.world.encounters?.push({
    id: 'west',
    label: () => (sim.life.window ? '闔上西窗' : '推開西窗'),
    at: target,
    reach: 2.92,
    width: 0.621,
    cue: 'door',
  })
  function set(v: number) {
    swing = v
    win.set(swing * swing * (3 - 2 * swing))
  }
  return {
    throughWest,
    match: () => set(Number(sim.life.window)),
    tick(dt: number) {
      set(clamp(swing + (sim.life.window ? 1 : -1) * dt * 1.24))
    },
  }
}
