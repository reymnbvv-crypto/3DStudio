import * as T from 'three'
import { box, cyl, mesh, tau, group, batch } from '../engine/art'

/** 車削截面由低到高。關閉截面可用於帶孔的圓環。 */
export function lathe(
  parent: T.Object3D,
  material: T.Material,
  profile: [number, number][],
  segments = 64,
) {
  const geometry = new T.LatheGeometry(
    profile.map(([x, y]) => new T.Vector2(x, y)),
    segments,
  )
  return mesh(parent, geometry, material)
}
export function band(
  parent: T.Object3D,
  material: T.Material,
  inside: number,
  outside: number,
  y: number,
  height: number,
  steps = 96,
) {
  const a = y - height / 2,
    b = y + height / 2
  const bevel = Math.min(height * 0.21, (outside - inside) * 0.21, 0.018)
  return lathe(
    parent,
    material,
    [
      [inside, a + bevel],
      [inside + bevel, a],
      [outside - bevel, a],
      [outside, a + bevel],
      [outside, b - bevel],
      [outside - bevel, b],
      [inside + bevel, b],
      [inside, b - bevel],
      [inside, a + bevel],
    ],
    steps,
  )
}
export function screw(
  parent: T.Object3D,
  metal: T.Material,
  slot: T.Material,
  r: number,
  x: number,
  y: number,
  z: number,
  angle = 0,
) {
  const m = cyl(parent, metal, r, 0.49 * r, x, y, z, 16, r * 0.87)
  box(parent, slot, r * 1.54, r * 0.055, r * 0.2, x, y + r * 0.245, z).rotation.y = angle
  return m
}
export function shaft(
  parent: T.Object3D,
  metal: T.Material,
  collar: T.Material,
  r: number,
  x: number,
  y: number,
  z: number,
  length: number,
  segments = 16,
) {
  cyl(parent, metal, r, length, x, y, z, segments)
  for (const sign of [-1, 1]) {
    const end = y + sign * (length / 2 - r * 0.63)
    cyl(parent, collar, r * 1.52, r * 1.29, x, end, z, segments)
    cyl(parent, metal, r * 1.55, r * 0.21, x, end + sign * r * 0.31, z, segments)
  }
}
/** 水平齒圈，齒頂在 +Z。平面與齒側各自擁有法線，減少小型金屬齒的暗面。 */
export function gearRim(teeth: number, pitchRadius: number, depth: number, rimWidth: number, bevel = true) {
  const shape = new T.Shape()
  const arc = tau / teeth
  const tooth = (pitchRadius / teeth) * 1.79
  for (let i = 0; i < teeth; i++) {
    for (const [u, m] of [
      [-0.5, -1],
      [-0.295, -1],
      [-0.166, 1],
      [0.166, 1],
      [0.295, -1],
    ]) {
      const angle = (u + i) * arc
      const radius = pitchRadius + m * tooth
      const x = Math.sin(angle) * radius,
        y = -Math.cos(angle) * radius
      if (i === 0 && u === -0.5) shape.moveTo(x, y)
      else shape.lineTo(x, y)
    }
  }
  shape.closePath()
  const hole = new T.Path()
  hole.absarc(0, 0, pitchRadius - rimWidth, 0, tau, true)
  shape.holes.push(hole)
  const size = bevel ? Math.min(tooth * 0.12, depth * 0.14) : 0
  return new T.ExtrudeGeometry(shape, {
    depth: depth - 2 * size,
    curveSegments: Math.max(12, Math.round(teeth * 0.55)),
    bevelEnabled: bevel,
    bevelSegments: 1,
    bevelThickness: size,
    bevelSize: size,
  })
    .translate(0, 0, -depth / 2 + size)
    .rotateX(-Math.PI / 2)
}
export function wheel(
  parent: T.Object3D,
  metal: T.Material,
  axle: T.Material,
  slot: T.Material,
  teeth: number,
  radius: number,
  y: number,
  depth: number,
  detail = true,
) {
  const g = group(parent, 0, y, 0)
  g.name = teeth + ' 齒傳動輪'
  const inner = radius * 0.76
  mesh(g, gearRim(teeth, radius, depth, radius - inner, detail), metal)
  const spokes = teeth > 46 ? 8 : 6
  const h = depth * 0.72
  for (let i = 0; i < spokes; i++) {
    const a = (i * tau) / spokes
    box(
      g,
      metal,
      radius * 0.116,
      h,
      inner * 0.9,
      Math.sin(a) * inner * 0.56,
      0,
      Math.cos(a) * inner * 0.56,
    ).rotation.y = a
    if (detail)
      screw(
        g,
        axle,
        slot,
        0.04 * radius,
        Math.sin(a) * radius * 0.854,
        depth * 0.52,
        Math.cos(a) * radius * 0.854,
        a - 0.5,
      )
  }
  cyl(g, metal, radius * 0.259, depth * 1.3, 0, 0, 0, 24)
  cyl(g, axle, radius * 0.157, depth * 1.53, 0, 0, 0, 24)
  if (detail) band(g, axle, inner, inner + radius * 0.032, depth * 0.48, depth * 0.23, 48)
  batch(g)
  return g
}
