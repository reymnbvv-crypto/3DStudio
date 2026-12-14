import * as T from 'three'
import { cos, random, sin, tau } from '../engine/art'

/** 閉合的山脈環帶，讓轉身和水面反射都有連續的地平線。 */
export function ridges(
  parent: T.Object3D,
  radius: number,
  base: number,
  seed = 837,
  scale = 1,
  snow = 0.8,
) {
  const r = random(seed)
  const root = new T.Group()
  root.name = '遠山'
  parent.add(root)
  for (let layer = 0; layer < 3; layer++) {
    const distance = radius * (1 + 0.42 * layer)
    const geometry = new T.PlaneGeometry(1, 1, 396, 14)
    const p = geometry.getAttribute('position'),
      colors = new Float32Array(p.count * 3)
    const hill = new T.Color(['#304347', '#506069', '#747b85'][layer])
    const ice = new T.Color('#f2ede1')
    const phase = r() * tau,
      crags: number[] = []
    for (let i = 0; i < 396; i++) {
      const a = (i * tau) / 396
      const high =
        0.17 +
        0.047 * sin(5 * a + phase) +
        0.036 * sin(a * 11 + phase) +
        0.021 * sin(23 * a + 1.35) +
        0.015 * cos(a * 44) +
        0.012 * r()
      const gap = 0.15 + 0.85 * (1 - Math.exp(-Math.pow((a - 3.61) * 2.38, 2)))
      crags.push(distance * scale * ((high + layer * 0.035) * gap))
    }
    const tone = new T.Color()
    for (let j = 0; j < p.count; j++) {
      const col = j % 397
      if (col === 396) {
        p.setXYZ(j, p.getX(j - 396), p.getY(j - 396), p.getZ(j - 396))
        tone.fromArray(colors, (j - 396) * 3).toArray(colors, j * 3)
        continue
      }
      const a = (tau * col) / 396,
        t = p.getY(j) + 0.5
      const height = crags[col]
      const b = distance * (0.6 + 0.39 * t + 0.04 * cos(24 * a + phase) + 0.019 * r())
      p.setXYZ(j, b * sin(a), base - 6 + (height + 6) * t, b * cos(a))
      const white = T.MathUtils.smoothstep(
        (height * t) / (distance * scale) + 0.036 * r() + 0.016 * sin(32 * a - t * 7),
        snow - 0.04,
        snow,
      )
      tone
        .copy(hill)
        .lerp(ice, white)
        .multiplyScalar(0.63 + 0.32 * t + 0.28 * r())
        .toArray(colors, 3 * j)
    }
    geometry.computeVertexNormals()
    geometry.setAttribute('color', new T.BufferAttribute(colors, 3))
    const mountains = new T.Mesh(
      geometry,
      new T.MeshLambertMaterial({ vertexColors: true, flatShading: true, side: T.DoubleSide }),
    )
    root.add(mountains)
  }
  return root
}
