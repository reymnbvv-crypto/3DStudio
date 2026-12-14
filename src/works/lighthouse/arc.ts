import * as T from 'three'
import { mesh } from '../../engine/art'
import { sin, cos, tau } from './island'
import { dye } from './craft'

type Profile = [number, number][]

/** 在半徑／高度平面逆時針描截面，沿與步行相同的方位角掃掠。 */
export function arc(
  p: T.Object3D,
  m: T.Material,
  color: T.ColorRepresentation,
  profile: Profile,
  start = 0,
  end = tau,
  cut = 56,
  shade = 0.15,
) {
  const pos: number[] = [],
    uv: number[] = [],
    idx: number[] = []
  const pt = (a: number, i: number) => {
    const [r, h] = profile[i]
    pos.push(r * sin(a), h, r * cos(a))
    uv.push(a * r, h + r * 0.3)
  }
  const n = profile.length
  for (let j = 0; j < n; j++) {
    for (let i = 0; i <= cut; i++) {
      const a = start + ((end - start) * i) / cut
      const index = pos.length / 3
      pt(a, j)
      pt(a, (j + 1) % n)
      if (i) idx.push(index - 2, index, index + 1, index - 2, index + 1, index - 1)
    }
  }
  if (end - start < tau - 0.0001) {
    const tri = T.ShapeUtils.triangulateShape(
      profile.map(([x, y]) => new T.Vector2(x, y)),
      [],
    )
    for (const a of [start, end]) {
      const index = pos.length / 3
      for (let j = 0; j < n; j++) pt(a, j)
      for (const [x, y, z] of tri)
        idx.push(index + x, index + (a === start ? y : z), index + (a === start ? z : y))
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setIndex(idx)
  g.computeVertexNormals()
  return dye(mesh(p, g, m), color, shade)
}
export function course(
  p: T.Object3D,
  m: T.Material,
  color: T.ColorRepresentation,
  inner: number,
  outer: number,
  bottom: number,
  top: number,
  a = 0,
  b = tau,
  cut = 56,
  shade = 0.19,
) {
  return arc(
    p,
    m,
    color,
    [
      [inner, bottom],
      [outer, bottom],
      [outer, top],
      [inner, top],
    ],
    a,
    b,
    cut,
    shade,
  )
}
