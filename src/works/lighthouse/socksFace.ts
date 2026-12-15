import * as T from 'three'
import { ball, group, mat, mesh, pipe } from '../../engine/art'
import type { XYZ } from '../../engine/artwork'
import { joinParts } from './craft'
import { PI, sin, cos, tau, smooth, clamp } from './island'
import { iris } from './tabby'

// 眼角往上提。虹膜順著眼球曲率鋪開，外圍另留一圈深色眼線。
function lens(w: number, h: number) {
  const vertices: number[] = [],
    uv: number[] = [],
    faces: number[] = []
  const N = 18,
    rows = 8
  for (let i = 0; i <= N; i++)
    for (let j = 0; j <= rows; j++) {
      const u = i / N,
        x = u * 2 - 1,
        v = j / rows
      const y = sin(u * PI) ** 0.75 * (v * 2 - 1)
      vertices.push(w * x, h * y, 0.0041 * (1 - x * x - y * y))
      uv.push(u, 0.5 + 0.5 * y)
      const n = i * (rows + 1) + j
      if (i && j) faces.push(n - rows - 2, n - 1, n, n - rows - 2, n, n - rows - 1)
    }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setIndex(faces)
  g.computeVertexNormals()
  return g
}

/** 耳廓由外緣向內捲，尖端後仰。座標以單側耳根為原點。 */
function ear(k: number) {
  const points: number[] = [],
    colors: number[] = [],
    uv: number[] = [],
    indices: number[] = []
  const n = 28
  for (const [i, [s, z, color]] of (
    [
      [0.01, -0.019, '#513b2c'],
      [0.78, -0.011, '#8d6f51'],
      [1, 0, '#513f36'],
      [0.94, 0.006, '#765444'],
      [0.81, 0.008, '#e8cc9e'],
      [0.72, 0.004, '#ad7259'],
      [0.46, -0.006, '#915644'],
      [0.001, -0.013, '#563a2f'],
    ] as const
  ).entries()) {
    const rgb = new T.Color(color)
    for (let j = 0; j < n; j++) {
      const a = (j / n) * tau
      const y = cos(a)
      const x = sin(a) * (1 - 0.76 * y)
      points.push(k * (0.011 + y * 0.018 * s) + x * s * 0.024, 0.023 + y * s * 0.047, z - y * 0.007 * s)
      colors.push(rgb.r, rgb.g, rgb.b)
      uv.push(j / n, i / 7)
      if (i) {
        const b = i * n + j,
          c = i * n + ((j + 1) % n)
        indices.push(b - n, b, c, c, c - n, b - n)
      }
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  g.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setIndex(indices)
  g.computeVertexNormals()
  return g
}

export function socksFace(parent: T.Group, coat: T.Material) {
  const head = group(parent)
  head.name = '襪子・額紋與鬍鬚'
  const fur = group(head)
  const geo = new T.SphereGeometry(1, 48, 32, -PI / 2)
  const pos = geo.attributes.position
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i),
      y = pos.getY(i),
      z = pos.getZ(i)
    const cheek = 1 + 0.058 * Math.exp(-((y + 0.23) ** 2) * 16) - 0.15 * smooth(0.42, 1, -y)
    pos.setXYZ(i, 0.079 * x * cheek, 0.067 * y, 0.069 * z + 0.013 * smooth(0.1, 0.88, -y))
  }
  geo.computeVertexNormals()
  mesh(fur, geo, coat)
  const tan = mat('#c8a170'),
    cream = mat('#efdbb9'),
    lip = mat('#38251d'),
    liner = mat('#241a13', 0.7, 0, { side: T.DoubleSide })
  const eye = iris()
  const rim = mat('#ffffff', 0.86, 0, { vertexColors: true, side: T.DoubleSide })
  const hair = mat('#f7edd8')
  ball(fur, cream, 0.021, 0, -0.043, 0.061, 16).scale.set(1.09, 0.71, 0.94)
  ball(fur, tan, 0.017, 0, -0.014, 0.064, 16).scale.set(1.02, 1.46, 1)
  const nose = ball(fur, mat('#a95f51'), 0.0113, 0, -0.023, 0.083, 18)
  nose.scale.set(1, 0.63, 0.59)
  const n = nose.geometry.attributes.position
  for (let i = 0; i < n.count; i++) n.setX(i, n.getX(i) * (0.91 + n.getY(i) * 38))
  const sides = [-1, 1].map((k) => {
    const pad = ball(fur, cream, 0.021, 0.014 * k, -0.032, 0.069, 18)
    pad.scale.set(1, 0.808, 0.939)
    ball(fur, lip, 0.0027, 0.0065 * k, -0.0238, 0.0877, 8).scale.set(1, 0.58, 0.51)
    pipe(
      fur,
      lip,
      0.00088,
      [
        [0, -0.028, 0.086],
        [0, -0.038, 0.084],
        [0.009 * k, -0.045, 0.081],
        [0.018 * k, -0.044, 0.079],
      ],
      10,
      false,
      4,
    )
    for (let i = 0; i < 4; i++) {
      const y = -0.026 - 0.0036 * i
      const start: XYZ = [k * (0.023 + 0.002 * (i % 2)), y, 0.084 - 0.001 * i]
      ball(fur, lip, 0.0012, ...start, 6)
      pipe(
        fur,
        hair,
        0.00034,
        [
          start,
          [k * 0.052, y + 0.01 - i * 0.003, 0.095],
          [k * 0.088, y + 0.007 - i * 0.004, 0.091],
          [k * (0.12 - i * 0.003), y - i * 0.006, 0.081],
        ],
        8,
        false,
        3,
      )
    }
    const outer = group(head, 0.031 * k, 0.006, 0.064)
    outer.rotation.set(-0.07, k * 0.364, k * 0.084, 'YXZ')
    mesh(outer, lens(0.0191, 0.0145), liner)
    mesh(outer, lens(0.0165, 0.0116), eye, 0, 0, 0.0012)
    const pivot = group(head, 0.042 * k, 0.039, -0.009)
    mesh(pivot, ear(k), rim)
    return { outer, pivot, k }
  })
  joinParts(fur)
  return (t: number, yaw: number, tilt: number, alert: number) => {
    const close = Math.min(Math.abs((t % 5.17) - 1.54), Math.abs((t % 13.488) - 2.291))
    const blink = smooth(0.022, 0.142, close)
    head.rotation.set(
      -tilt + 0.024 * cos(2.1 * t),
      yaw + 0.03 * sin(1.72 * t),
      0.026 * cos(t * 1.52),
      'YXZ',
    )
    for (const { outer, pivot, k } of sides) {
      outer.scale.y = 0.085 + 0.915 * blink
      const twitch = Math.sin(t * 33) * smooth(0.29, 0, Math.abs(((t + k * 2) % (6.42 + k)) - 2))
      pivot.rotation.set(
        -0.03 + 0.1 * sin(t * 1.72 + k),
        k * (0.312 + 0.44 * alert + 0.32 * twitch) - clamp(yaw, -1, 1) * 0.16,
        -k * (0.11 + 0.09 * alert + 0.117 * twitch),
        'YXZ',
      )
    }
  }
}
