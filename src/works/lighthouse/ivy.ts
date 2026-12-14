import * as T from 'three'
import { mesh, pipe, random } from '../../engine/art'
import type { XYZ } from '../../engine/artwork'
import type { Craft } from './craft'
import { sin, cos } from './island'

/** 沿落水管分枝。葉尖轉向光線，較老的下層偏暗，入秋留幾片黃葉。 */
export function ivy(parent: T.Group, m: Craft) {
  const r = random(2971)
  const positions: number[] = [],
    colors: number[] = [],
    indices: number[] = []
  const deep = new T.Color('#243b24'),
    pale = new T.Color('#84964a'),
    fall = new T.Color('#b28229')
  const color = new T.Color()
  const leaf = (x: number, y: number, z: number, a: number, size: number, top: number) => {
    const start = positions.length / 3
    const tilt = 0.23 + r() * 0.81
    color.copy(deep).lerp(pale, top * 0.47 + r() * 0.5)
    if (r() < 0.044) color.lerp(fall, 0.62 + r() * 0.32)
    const v = (u: number, t: number, h: number, k: number) => {
      positions.push(
        x + size * (u * cos(a) + t * sin(a)),
        y + Math.abs(size) * (u * sin(a) - t * cos(a)),
        z + size * (h + t * tilt),
      )
      colors.push(k * color.r, k * color.g, k * color.b)
    }
    v(0, 0.39, 0.29, 1.43)
    v(0, 0, 0, 0.76)
    v(0.59, -0.17, 0.066, 0.59)
    v(0.49, 0.224, 0.143, 0.76)
    v(0.86, 0.391, 0.096, 0.877)
    v(0.31, 0.55, 0.067, 0.962)
    v(0, 1.22, -0.064, 0.73)
    v(-0.345, 0.597, 0.075, 0.71)
    v(-0.851, 0.432, 0.166, 0.921)
    v(-0.493, 0.218, 0.119, 0.77)
    v(-0.516, -0.124, 0.084, 0.681)
    for (let i = 1; i <= 10; i++) indices.push(start, start + (i % 10) + 1, start + i)
  }
  function trail(at: XYZ, end: XYZ, light: number) {
    const [x, y, z] = at
    const steps = Math.max(6, Math.floor(Math.hypot(x - end[0], y - end[1]) / 0.08))
    const path: XYZ[] = []
    const sign = end[2] > 0 ? 1 : -1
    for (let i = 0; i <= steps; i++) {
      const f = i / steps,
        sway = sin(Math.PI * f)
      const u = x + (end[0] - x) * f + sway * (0.127 * sin(y * 24 + f * 7.79) + r() * 0.041)
      const v = y + (end[1] - y) * f + sway * 0.095 * cos(x * 31 + f * 4.9)
      const w = z + (end[2] - z) * f + sign * (r() - 0.49) * 0.028
      path.push([u, v, w])
      const n = 3 + Math.round(3 * r())
      for (let j = 0; j < n; j++) {
        const a = r() * 4.78 - 2.39,
          spread = r() * 0.119
        leaf(
          u + spread * sin(a),
          v - spread * cos(a),
          w + sign * spread * 0.363,
          a * (sign > 0 ? 1 : -1),
          (0.053 + r() * 0.072) * (1 - 0.417 * f * f) * sign,
          (light + f) * 0.5,
        )
      }
    }
    pipe(parent, m.dark, 0.012, path, steps * 2, false, 4)
  }
  trail([0.291, 9.98, 6.786], [0.552, 12.993, 6.878], 0.21)
  trail([0.322, 10.472, 6.795], [-0.428, 12.516, 6.774], 0.38)
  trail([0.398, 11.247, 6.839], [0.995, 11.904, 6.791], 0.45)
  trail([0.066, 11.56, 6.79], [-0.456, 11.281, 6.751], 0.59)
  trail([0.438, 12.47, 6.838], [-1.753, 12.927, 6.767], 0.84)
  trail([-0.25, 12.782, 6.756], [-0.852, 12.257, 6.759], 0.78)
  trail([0.425, 10.143, 6.818], [-1.092, 10.469, 6.777], 0.17)
  trail([-8.585, 10.019, 6.783], [-8.953, 11.547, 6.777], 0.18)
  trail([-8.693, 10.372, 6.806], [-9.959, 10.819, 6.76], 0.35)
  trail([-12.802, 9.98, -2.811], [-12.726, 12.876, -2.788], 0.18)
  trail([-12.703, 12.355, -2.81], [-11.271, 12.946, -2.786], 0.51)
  trail([-12.761, 10.268, -2.797], [-10.631, 10.689, -2.769], 0.27)
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  g.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  g.setIndex(indices)
  g.computeVertexNormals()
  const material = new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: 0.84 })
  mesh(parent, g, material)
}
