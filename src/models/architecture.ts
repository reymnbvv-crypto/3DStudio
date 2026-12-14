import * as T from 'three'
import { batch, beam, box, cyl, group, mat, mesh, pipe } from '../engine/art'
import type { XYZ } from '../engine/artwork'
import { finishes } from '../engine/materials'

export function workshop() {
  const wood = finishes.walnut(),
    dark = wood.clone(),
    floor = wood.clone(),
    ash = finishes.concrete(),
    sandstone = ash.clone()
  dark.color.set('#44271e')
  floor.color.set('#9b6944')
  sandstone.color.set('#dfbd8e')
  const frame = mat('#24414a', 0.38, 0.65),
    brass = mat('#e0a762', 0.303, 0.75),
    iron = mat('#152738', 0.46, 0.65)
  const pane = new T.MeshStandardMaterial({
    color: '#83c2dc',
    roughness: 0.12,
    metalness: 0.64,
    transparent: true,
    opacity: 0.18,
    depthWrite: false,
    side: T.DoubleSide,
  })
  pane.forceSinglePass = true
  const bronze = finishes.verdigris()
  return { wood, dark, floor, ash, sandstone, frame, brass, iron, pane, bronze, light: finishes.lamp() }
}
export type Workshop = ReturnType<typeof workshop>

/** 將固定小零件移至共同的局部座標系。同材質合併後仍保留分區和可操作的物件。 */
export function joinParts(root: T.Group) {
  root.updateWorldMatrix(true, true)
  const inverse = root.matrixWorld.clone().invert()
  const parts: T.Mesh[] = []
  root.traverse((o) => {
    if (o instanceof T.Mesh && o.parent !== root) parts.push(o)
  })
  const groups = root.children.filter((o) => o instanceof T.Group)
  for (const m of parts) {
    const local = inverse.clone().multiply(m.matrixWorld)
    root.add(m)
    local.decompose(m.position, m.quaternion, m.scale)
  }
  if (groups.length) root.remove(...groups)
  batch(root, true)
  return root
}

/** 局部 +Z 面朝室外。 */
export function sash(parent: T.Object3D, m: Workshop, w: number, h: number, leafCount = 2, rows = 3) {
  const g = group(parent)
  const face = mesh(g, new T.PlaneGeometry(w, h), m.pane)
  face.castShadow = false
  for (const k of [-1, 1]) {
    box(g, m.frame, 0.057, h, 0.091, (k * (w - 0.057)) / 2, 0, 0)
    box(g, m.frame, w, 0.066, 0.1, 0, (k * (h - 0.066)) / 2, 0)
  }
  for (let j = 1; j < rows; j++) box(g, m.brass, w, 0.025, 0.042, 0, -h / 2 + (j * h) / rows, 0)
  for (let i = 1; i < leafCount; i++) box(g, m.frame, 0.04, h, 0.057, -w / 2 + (i * w) / leafCount, 0, 0)
  return g
}
/** 可開雙扇窗。以 0 到 1 的開啟量控制外推角。 */
export function casement(parent: T.Object3D, m: Workshop, w: number, h: number) {
  const root = group(parent)
  root.name = '雙扇窗'
  const leaves = [-1, 1].map((k) => {
    const pivot = group(root, (k * w) / 2)
    sash(pivot, m, w / 2, h).position.x = (-k * w) / 4
    box(pivot, m.brass, 0.036, 0.19, 0.045, -k * (w / 2 - 0.05), -0.08, -0.062)
    return joinParts(pivot)
  })
  return {
    root,
    open: (t: number) => leaves.forEach((leaf, i) => (leaf.rotation.y = (i ? -1 : 1) * -1.28 * t)),
  }
}

export function slidingDoor(parent: T.Object3D, m: Workshop, w: number, h: number) {
  const root = group(parent)
  const panels = [-1, 1].map((k) => {
    const leaf = group(root)
    box(leaf, m.wood, w / 2, h, 0.114, 0, h / 2, 0)
    for (const d of [-1, 1]) {
      for (const i of [-1, 1]) {
        box(leaf, m.dark, 0.103, h, 0.035, i * (w / 4 - 0.075), h / 2, d * 0.073)
        box(leaf, m.brass, 0.016, h - 0.15, 0.029, i * (w / 4 - 0.142), h / 2, d * 0.077)
      }
      for (const y of [0.086, h * 0.344, h - 0.086])
        box(leaf, m.dark, w / 2 - 0.17, 0.102, 0.038, 0, y, d * 0.074)
      for (const y of [h * 0.178, h * 0.664]) {
        const upper = y > 0.4 * h
        const ph = upper ? h * 0.568 : h * 0.249
        box(leaf, m.frame, w / 2 - 0.408, ph, 0.019, 0, y, d * 0.071)
        for (const i of [-1, 1]) {
          box(leaf, m.brass, w / 2 - 0.425, 0.02, 0.015, 0, y + i * (ph / 2 - 0.02), d * 0.09)
          box(leaf, m.brass, 0.02, ph - 0.04, 0.015, i * (w / 4 - 0.225), y, d * 0.09)
        }
        if (upper) {
          const rosette = mesh(leaf, new T.TorusGeometry(0.186, 0.022, 5, 32), m.brass, 0, y, d * 0.097)
          rosette.scale.y = 1.77
          for (let j = 0; j < 4; j++)
            box(leaf, m.brass, 0.034, j % 2 ? 0.37 : 0.55, 0.022, 0, y, d * 0.095).rotation.z =
              (j * Math.PI) / 4
        }
      }
      const x = -k * (w / 4 - 0.18)
      cyl(leaf, m.brass, 0.029, 0.46, x, 1.25, d * 0.162, 12)
      for (const y of [1.05, 1.455]) box(leaf, m.brass, 0.055, 0.046, 0.086, x, y, d * 0.121)
    }
    return joinParts(leaf)
  })
  const open = (n: number) =>
    panels.forEach((leaf, i) => (leaf.position.x = (i ? 1 : -1) * w * (0.25 + 0.5 * n)))
  open(0)
  return { root, open }
}

/** 沿任意一段斜坡或平台的護欄。 */
export function railing(p: T.Object3D, m: Workshop, a: XYZ, b: XYZ, height = 1) {
  const spans = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[2] - a[2]) / 1.87))
  const g = group(p, ...a)
  g.rotation.y = -Math.atan2(b[2] - a[2], b[0] - a[0])
  const length = Math.hypot(b[0] - a[0], b[2] - a[2])
  const rise = b[1] - a[1]
  for (let i = 0; i <= spans * 4; i++) {
    const fraction = i / (spans * 4),
      x = fraction * length,
      y = fraction * rise
    if (i % 4 === 0) {
      box(g, m.iron, 0.102, height + 0.035, 0.102, x, y + height * 0.5, 0)
      for (const k of [0.08, 0.83]) box(g, m.brass, 0.12, 0.044, 0.12, x, y + height * k, 0)
      cyl(g, m.brass, 0.073, 0.1, x, y + height + 0.041, 0, 4, 0.018)
    } else {
      box(g, m.frame, 0.037, height - 0.105, 0.037, x, y + height * 0.51, 0)
      if (i % 2 === 0) box(g, m.brass, 0.11, 0.11, 0.059, x, y + height * 0.477, 0).rotation.z = Math.PI / 4
    }
  }
  for (const h of [0.115, 0.784, 1]) {
    const y = h * height
    beam(g, h === 1 ? m.brass : m.frame, h === 1 ? 0.055 : 0.034, [0, y, 0], [length, y + rise, 0])
  }
  return g
}
export interface Stair {
  x: number
  z: number
  depth: number
  width: number
  steps: number
  rise: number
}
export function stairs(p: T.Object3D, m: Workshop, s: Stair, floor: number, stone = false) {
  const g = group(p, s.x, floor, s.z)
  const { width: w, steps: n, rise: h, depth: d } = s
  for (let i = 0; i < n; i++) {
    const y = (i + 1) * h,
      z = -(i + 0.5) * d
    box(g, stone ? m.ash : m.dark, w, y - 0.045, d, 0, (y - 0.045) * 0.5, z)
    box(g, stone ? m.sandstone : m.floor, w + 0.04, 0.045, d + 0.025, 0, y - 0.0225, z + 0.0125)
    box(g, m.brass, w - 0.081, 0.015, 0.014, 0, y - 0.025, z + d * 0.5 + 0.03)
  }
  for (const k of [-1, 1]) {
    const x = k * w * 0.5
    railing(g, m, [x, h, 0], [x, n * h, -n * d], 0.98)
    beam(g, m.frame, 0.1, [x, 0.072, 0], [x, n * h - 0.1, -n * d])
  }
  g.name = stone ? '門廊石階' : '樓梯'
  return joinParts(g)
}
export function arch(
  parent: T.Object3D,
  m: T.Material,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  r: number,
) {
  return pipe(
    parent,
    m,
    r,
    Array.from(
      { length: 21 },
      (_, i) => [x + Math.cos((i * Math.PI) / 20) * w, y + Math.sin((i * Math.PI) / 20) * h, z] as XYZ,
    ),
    24,
  )
}
export function bench(p: T.Object3D, m: Workshop, w = 1.89) {
  const g = group(p)
  for (const k of [-1, 1]) {
    const x = k * (w / 2 - 0.165)
    for (const j of [-1, 1]) box(g, m.iron, 0.08, 0.42, 0.075, x, 0.21, j * 0.245)
    box(g, m.frame, 0.083, 0.081, 0.68, x, 0.36, 0)
    box(g, m.iron, 0.076, 0.53, 0.07, x, 0.646, -0.293).rotation.x = -0.13
    box(g, m.brass, 0.09, 0.023, 0.09, x, 0.855, -0.32)
  }
  for (let j = -2; j < 3; j++) box(g, m.wood, w, 0.065, 0.122, 0, 0.433, j * 0.136)
  for (let i = 0; i < 3; i++)
    box(g, m.wood, w, 0.12, 0.052, 0, 0.58 + 0.138 * i, -0.238 - 0.019 * i).rotation.x = -0.13
  return g
}
export function desk(p: T.Object3D, m: Workshop, w: number, h: number, d: number) {
  const g = group(p)
  box(g, m.wood, w, 0.083, d, 0, h - 0.0415, 0)
  box(g, m.brass, w - 0.015, 0.021, d - 0.015, 0, h - 0.088, 0)
  box(g, m.dark, w - 0.1, 0.155, d - 0.1, 0, h - 0.167, 0)
  for (const k of [-1, 1])
    for (const j of [-1, 1]) {
      const x = k * (w / 2 - 0.14),
        z = j * (d / 2 - 0.14)
      cyl(g, m.dark, 0.047, h - 0.22, x, (h - 0.22) / 2, z, 10, 0.087)
      for (const y of [0.064, h - 0.33]) cyl(g, m.brass, 0.086, 0.033, x, y, z, 10)
      cyl(g, m.wood, 0.11, 0.051, x, 0.034, z, 10)
    }
  return g
}
export function lantern(parent: T.Object3D, m: Workshop, at: XYZ, scale = 1) {
  const g = group(parent, ...at)
  g.scale.setScalar(scale)
  cyl(g, m.light, 0.164, 0.4, 0, 0, 0, 6, 0.209).castShadow = false
  for (let i = 0; i < 6; i++) {
    const c = Math.sin((i * Math.PI) / 3),
      s = Math.cos((i * Math.PI) / 3)
    beam(g, m.iron, 0.019, [0.161 * c, -0.218, 0.161 * s], [0.214 * c, 0.231, 0.214 * s], 0.019, 5)
  }
  cyl(g, m.frame, 0.083, 0.1, 0, -0.267, 0, 6, 0.206)
  cyl(g, m.brass, 0.21, 0.035, 0, -0.205, 0, 6)
  cyl(g, m.iron, 0.277, 0.18, 0, 0.301, 0, 6, 0.061)
  cyl(g, m.brass, 0.29, 0.023, 0, 0.212, 0, 6)
  cyl(g, m.brass, 0.077, 0.124, 0, 0.412, 0, 6, 0.026)
  return g
}
