import * as T from 'three'
import { beam, box, cyl, group, mesh, pipe, random } from '../../engine/art'
import { dye, panel, type Craft } from './craft'
import { PI, cos, sin } from './island'

export function gable(p: T.Object3D, m: Craft, d: number, h: number, level: number, color: string) {
  const shape = new T.Shape()
  shape.moveTo(-d / 2, 0)
  shape.lineTo(d / 2, 0)
  shape.lineTo(0, h)
  shape.closePath()
  const tri = new T.ExtrudeGeometry(shape, { depth: 0.24, bevelEnabled: false })
  dye(mesh(p, tri, m.lime, 0, level, -0.14), color, 0.1)
}

export function pitched(
  p: T.Object3D,
  m: Craft,
  w: number,
  d: number,
  level: number,
  rise: number,
  slate = true,
) {
  const rand = random(3001 + w * 30)
  const a = Math.atan2(rise, d / 2)
  const l = (d / 2 + 0.378) / cos(a)
  const eave = level + rise - sin(a) * l
  const finish = slate ? '#283335' : '#3d4941'
  const blue = new T.Color('#394147'),
    grey = new T.Color('#666964')
  const ridge = level + rise
  for (const k of [-1, 1]) {
    const side = group(p, 0, ridge, 0)
    side.rotation.y = k > 0 ? 0 : PI
    const slope = group(side)
    slope.rotation.x = a
    panel(slope, m.wood, finish, w + 0.66, 0.132, l, 0, 0, l / 2)
    for (let i = 0; i < 2; i++) {
      panel(
        slope,
        m.wood,
        i ? '#8b8d75' : '#dee0c5',
        w + 0.724,
        0.088,
        0.124,
        0,
        -0.025 - i * 0.075,
        l - 0.043 - i * 0.017,
      )
      panel(slope, m.wood, '#c8c2a7', 0.076, 0.189, l, (i ? 1 : -1) * (w * 0.5 + 0.347), 0.017, l / 2, 0.21)
    }
    for (let i = 0; i < w / 0.62; i++)
      panel(slope, m.wood, finish, 0.082, 0.131, 0.628, 0.192 + i * 0.62 - w / 2, -0.116, l - 0.409, 0.31)
    if (slate) {
      const rows = Math.round(l / 0.282)
      for (let j = 0; j < rows; j++) {
        const z = ((j + 0.5) * l) / rows
        const width = w + 0.671
        const h = l / rows
        let x = -width / 2
        while (x < width / 2 - 0.04) {
          let b = (x < -0.49 * width && j % 2 === 0 ? 0.14 : 0.305) + rand() * 0.168
          if (width / 2 - x < b + 0.163) b = width / 2 - x
          const c = blue.clone().lerp(grey, 0.5 * rand() + 0.25 * (0.5 + 0.5 * cos(x * 1.75 - z)))
          c.multiplyScalar(0.88 + rand() * 0.24)
          const tile = panel(
            slope,
            m.slate,
            c,
            b - 0.005,
            0.036,
            h + 0.041,
            x + b / 2,
            0.103 + 0.008 * rand(),
            z + rand() * 0.011,
          )
          tile.rotation.set(-0.108 + (rand() - 0.5) * 0.013, 0.019 * (rand() - 0.5), 0.016 * (rand() - 0.5))
          x += b
        }
      }
    } else {
      panel(slope, m.iron, '#455c53', w + 0.68, 0.045, l, 0, 0.085, l / 2)
      for (let i = 0; i < w / 0.487 + 2; i++)
        panel(slope, m.iron, finish, 0.035, 0.066, l, i * 0.487 - w / 2 - 0.328, 0.116, l / 2)
    }
    for (const n of [-1, 1]) {
      const x = n * (w / 2 + 0.168)
      panel(slope, m.iron, '#3d4744', 0.202, 0.047, l + 0.04, x, 0.13, l / 2)
    }
    beam(
      side,
      m.black,
      0.078,
      [-w / 2 - 0.27, eave - ridge - 0.03, d / 2 + 0.434],
      [w / 2 + 0.27, eave - ridge - 0.03, d / 2 + 0.434],
      0.078,
      10,
    )
    const x = k * (w / 2 - 0.516)
    pipe(
      p,
      m.black,
      0.057,
      [
        [x, eave, (d / 2) * k + 0.435 * k],
        [x, eave - 0.26, (d / 2) * k + 0.435 * k],
        [x, eave - 0.56, (d / 2 + 0.32) * k],
        [x, 0.37, (d / 2 + 0.28) * k],
        [x, 0.036, (d / 2 + 0.53) * k],
      ],
      18,
    )
    for (const y of [0.432, 1.96]) {
      cyl(p, m.bronze, 0.066, 0.046, x, y, (d / 2 + 0.286) * k, 9)
      box(p, m.black, 0.146, 0.039, 0.115, x, y, (d / 2 + 0.204) * k)
    }
  }
  for (let i = 0; i < (w + 0.73) / 0.43; i++) {
    const x = -w / 2 - 0.356 + i * 0.43
    const end = Math.min(w / 2 + 0.356, x + 0.428)
    const cover = beam(p, m.slate, 0.183, [x, ridge + 0.029, 0], [end, ridge + 0.029, 0], 0.169, 12)
    dye(cover, finish, 0.2)
  }
}

export function stack(p: T.Object3D, m: Craft, x: number, z: number, bottom: number) {
  const g = group(p, x, bottom, z),
    r = random(1679)
  panel(g, m.stone, '#5a4f48', 1.183, 1.905, 0.917, 0, 0.944, 0)
  for (let i = 0; i < 12; i++) {
    const y = 0.079 + i * 0.158
    for (const k of [-1, 1]) {
      const n = i % 2 ? 4 : 3
      for (let j = 0; j < n; j++) {
        const col = new T.Color('#874d38').lerp(new T.Color('#4c4340'), r() * 0.65)
        panel(
          g,
          m.stone,
          col,
          1.24 / n - 0.008,
          0.147,
          0.154,
          ((j + 0.5) * 1.24) / n - 0.62,
          y,
          0.405 * k,
          0.19,
        )
      }
      for (let j = 0; j < 2; j++)
        panel(
          g,
          m.stone,
          r() > 0.5 ? '#90543a' : '#88523d',
          0.184,
          0.149,
          0.306,
          k * 0.525,
          y,
          (j - 0.5) * 0.326,
          0.19,
        )
    }
  }
  for (let i = 0; i < 2; i++)
    panel(g, m.stone, '#817a6f', 1.31 + 0.09 * i, 0.098, 1.02 + 0.102 * i, 0, 1.907 + i * 0.1, 0, 0.24)
  for (const k of [-1, 1]) {
    const x = k * 0.292
    for (const [h, y, rad] of [
      [0.24, 2.125, 0.22],
      [0.35, 2.33, 0.178],
      [0.085, 2.499, 0.208],
    ]) {
      dye(cyl(g, m.stone, rad, h, x, y, 0, 16, rad * 0.96), '#a45b36', 0.36)
    }
    cyl(g, m.black, 0.154, 0.025, x, 2.536, 0, 16)
  }
}
