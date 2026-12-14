import * as T from 'three'
import { tau, cos, sin, batch, box, cyl, mesh, ball, group, mat, shadowMap, shadow } from '../../engine/art'
import { finishes } from '../../engine/materials'
import { band, lathe, screw, shaft, wheel } from '../mechanics'
import { chart, engravedArch, plaque, zodiac } from './plates'
import { meshed, planets } from './motion'

export function materials() {
  const brass = mat('#dca45c', 0.257, 0.915),
    bronze = mat('#9c4c27', 0.36, 0.89)
  const pale = mat('#f5cb82', 0.205, 0.94),
    steel = mat('#b4c4d4', 0.27, 0.91)
  const midnight = mat('#0d2132', 0.245, 0.32)
  const ebony = mat('#171a20', 0.45, 0.39)
  const wood = finishes.walnut()
  for (const tex of [wood.map, wood.normalMap]) tex?.repeat.set(3, 0.8)
  const glass = new T.MeshPhysicalMaterial({
    color: '#91dfed',
    roughness: 0.15,
    metalness: 0.2,
    opacity: 0.058,
    clearcoat: 1,
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    forceSinglePass: true,
  })
  return { brass, bronze, pale, steel, ebony, midnight, wood, glass }
}
type Materials = ReturnType<typeof materials>

export function cabinet(root: T.Object3D, m: Materials, mini: boolean) {
  const { brass, pale, bronze, wood, ebony } = m
  const steps = mini ? 72 : 152
  const base = group(root)
  base.name = '胡桃木機座'
  for (let j = 0; j < 6; j++) {
    const a = ((j + 0.5) * tau) / 6
    const x = sin(a) * 3.42,
      z = cos(a) * 3.42
    const foot = lathe(
      base,
      bronze,
      [
        [0, 0],
        [0.265, 0],
        [0.296, 0.048],
        [0.255, 0.103],
        [0.168, 0.146],
        [0.235, 0.26],
        [0, 0.26],
      ],
      mini ? 10 : 28,
    )
    foot.position.set(x, 0, z)
    if (!mini) {
      cyl(base, pale, 0.274, 0.033, x, 0.089, z, 28)
      cyl(base, ebony, 0.197, 0.034, x, 0.155, z, 28)
    }
  }
  lathe(
    base,
    wood,
    [
      [0, 0.208],
      [3.96, 0.208],
      [4.17, 0.242],
      [4.276, 0.298],
      [4.28, 0.357],
      [4.19, 0.397],
      [4.09, 0.44],
      [4.07, 0.605],
      [4.164, 0.65],
      [4.12, 0.703],
      [0, 0.703],
    ],
    steps,
  )
  for (const [radius, h, y, metal] of [
    [4.263, 0.047, 0.29, bronze],
    [4.281, 0.019, 0.351, pale],
    [4.093, 0.021, 0.46, brass],
    [4.096, 0.016, 0.606, brass],
    [4.194, 0.084, 0.679, bronze],
    [4.217, 0.012, 0.721, pale],
  ] as const) {
    cyl(base, metal, radius, h, 0, y, 0, steps)
  }
  const plate = mat('#f7f4eb', 0.51, 0.3, { map: chart(mini) })
  const atlas = mesh(base, new T.CircleGeometry(4.086, steps), plate, 0, 0.734, 0)
  atlas.rotation.x = -Math.PI / 2
  if (!mini) {
    for (let i = 0; i < 120; i++) {
      const a = (tau * i) / 120
      if (Math.cos(a) > 0.953) continue
      box(
        base,
        brass,
        0.04,
        i % 5 ? 0.052 : 0.098,
        0.015,
        sin(a) * 4.093,
        0.534,
        cos(a) * 4.093,
      ).rotation.y = a
    }
    const gild = mat('#fff5d8', 0.38, 0.42, { map: plaque() })
    const label = mesh(
      base,
      new T.CylinderGeometry(4.119, 4.119, 0.171, 72, 1, true, -0.245, 0.49),
      gild,
      0,
      0.536,
      0,
    )
    label.name = '銘牌'
    mesh(base, new T.CylinderGeometry(4.106, 4.106, 0.197, 72, 1, true, -0.25, 0.5), pale, 0, 0.536, 0)
    for (const s of [-1, 1]) ball(base, pale, 0.048, s * 1.079, 0.535, 3.952, 12)
  }
  for (let j = 0; j < 18; j++) {
    const a = ((j + 0.5) * tau) / 18
    const x = sin(a) * 3.885,
      z = cos(a) * 3.885
    if (!mini) shaft(base, brass, bronze, 0.069, x, 0.996, z, 0.559, 16)
    else cyl(base, brass, 0.063, 0.55, x, 1, z, 10)
  }
  batch(base)
  return base
}

export function mechanism(root: T.Object3D, m: Materials, mini: boolean) {
  const g = group(root)
  g.name = '同節距傳動系統'
  const { brass, bronze, pale, steel, ebony } = m
  const scale = 0.016
  const main = wheel(g, bronze, brass, ebony, 72, 72 * scale, 0, 0.128, !mini)
  const gears: { wheel: T.Group; angle: number; outer: boolean }[] = []
  const fixed = group(g)
  const contact = mini ? undefined : shadowMap()
  const balances: T.Group[] = []
  const ruby = mini ? null : mat('#8c111d', 0.13, 0.47, { emissive: '#32040a' })
  if (!mini) {
    for (const d of [1.728, 2.352, 2.976]) band(fixed, bronze, d - 0.065, d + 0.065, -0.133, 0.042, 96)
    for (let j = 0; j < 6; j++) {
      const a = (j * tau) / 6
      box(fixed, brass, 0.14, 0.036, 3.196, 1.59 * sin(a), -0.126, 1.59 * cos(a)).rotation.y = a
    }
  }
  if (contact) shadow(fixed, contact, 3.4, 3.4, 0, -0.161, 0, 0.94)
  for (let j = 0; j < 6; j++) {
    const a = (j * tau) / 6
    const x = sin(a),
      z = cos(a)
    for (const outer of [false, true]) {
      const teeth = outer ? 42 : 36
      const d = (72 + (outer ? 2 * 36 + 42 : 36)) * scale
      if (mini) {
        cyl(fixed, outer ? bronze : brass, teeth * scale, 0.106, d * x, 0, d * z, 20)
        cyl(fixed, steel, teeth * scale * 0.25, 0.2, d * x, 0, d * z, 12)
        continue
      }
      const w = wheel(
        g,
        outer ? brass : pale,
        outer ? bronze : steel,
        ebony,
        teeth,
        teeth * scale,
        0,
        0.119,
      )
      w.position.set(d * x, 0, d * z)
      gears.push({ wheel: w, angle: a, outer })
      shaft(fixed, bronze, brass, 0.068, x * d, 0.021, z * d, 0.352)
      screw(fixed, steel, ebony, 0.084, x * d, 0.212, z * d, a)
      if (contact) shadow(fixed, contact, 1.88, 1.88, d * x, -0.161, d * z, 0.85)
    }
    if (!mini) {
      const r = (72 + 36 + 39) * scale
      const k = a + Math.PI / 6
      const xx = sin(k) * r,
        zz = cos(k) * r
      const balance = group(fixed, xx, 0.023, zz)
      band(balance, bronze, 0.519, 0.539, 0, 0.064, 48)
      band(balance, pale, 0.434, 0.462, 0.024, 0.048, 48)
      cyl(balance, steel, 0.133, 0.169, 0, 0, 0, 18)
      for (let i = 0; i < 3; i++) {
        const a = (i * tau) / 3
        box(balance, brass, 0.078, 0.056, 0.456, 0.24 * sin(a), 0, 0.24 * cos(a)).rotation.y = a
      }
      cyl(balance, bronze, 0.069, 0.291, 0, -0.047, 0, 16)
      ball(balance, ruby!, 0.081, 0, 0.127, 0, 16).scale.y = 0.49
      const spring: T.Vector3[] = []
      for (let i = 0; i <= 92; i++) {
        const t = (i * tau) / 22,
          r = 0.124 + 0.00289 * i
        spring.push(new T.Vector3(sin(t) * r, 0.07, cos(t) * r))
      }
      mesh(balance, new T.TubeGeometry(new T.CatmullRomCurve3(spring), 96, 0.009, 5), steel)
      batch(balance)
      balances.push(balance)
      box(fixed, bronze, 0.126, 0.046, 2.74, x * 2.298, 0.158, z * 2.298).rotation.y = a
    }
  }
  batch(fixed)
  return {
    g,
    update: (t: number) => {
      main.rotation.y = t * 0.155
      balances.forEach((o, i) => (o.rotation.y = 0.54 * sin(t * 4.45 + (i * Math.PI) / 3)))
      for (const gear of gears) {
        const mid = meshed(main.rotation.y, 72, 36, gear.angle)
        gear.wheel.rotation.y = gear.outer ? meshed(mid, 36, 42, gear.angle) : mid
      }
    },
  }
}

export function dialAssembly(root: T.Object3D, m: Materials, mini: boolean) {
  const { brass, pale, bronze, midnight, steel, ebony, glass } = m
  const dial = group(root)
  dial.name = '黃道刻度盤'
  const steps = mini ? 72 : 192
  band(dial, bronze, 3.729, 4.408, -0.062, 0.142, steps)
  band(dial, brass, 3.752, 4.384, 0.017, 0.063, steps)
  band(dial, midnight, 3.775, 4.381, -0.069, 0.051, steps)
  band(dial, pale, 4.343, 4.385, 0.048, 0.045, steps)
  band(dial, pale, 3.751, 3.798, 0.048, 0.045, steps)
  const enamel = mat('#ffeed6', 0.57, 0.19, { map: zodiac(mini) })
  enamel.name = '蝕刻黃道琺瑯'
  mesh(dial, new T.RingGeometry(3.791, 4.352, steps), enamel, 0, 0.053, 0).rotation.x = -Math.PI / 2
  for (let j = 0; j < 24; j++) {
    const a = (tau * j) / 24
    const x = sin(a) * 4.122,
      z = cos(a) * 4.122
    if (!mini && j % 2 === 0) screw(dial, brass, ebony, 0.043, x, 0.064, z, a + 0.34)
    if (j % 2 === 0 && j !== 6 && j !== 18) {
      const stone = ball(dial, steel, 0.045, x, 0.086, z, mini ? 6 : 12)
      stone.scale.y = 0.68
    }
  }
  const cover = group(dial)
  cover.name = '防塵玻璃'
  const pane = mesh(cover, new T.CircleGeometry(3.752, steps), glass, 0, 0.019, 0)
  pane.rotation.x = -Math.PI / 2
  const rim = mesh(cover, new T.CylinderGeometry(4.11, 4.11, 0.548, steps, 1, true), glass, 0, -0.328, 0)
  pane.castShadow = rim.castShadow = false
  for (const p of planets) {
    const r = p.orbit - 0.045
    if (!mini)
      mesh(cover, new T.TorusGeometry(r, 0.006, 5, 152), bronze, 0, 0.026, 0).rotation.x = Math.PI / 2
  }
  batch(cover)
  batch(dial)
  return { dial, cover }
}

export function meridian(root: T.Object3D, m: Materials, mini: boolean) {
  const { brass, pale, bronze, ebony, midnight } = m
  const pivot = group(root)
  pivot.name = '子午環'
  const steps = mini ? 64 : 164
  for (const [radius, tube, metal] of [
    [4.145, 0.037, brass],
    [4.355, 0.049, brass],
    [4.428, 0.015, pale],
    [3.99, 0.014, bronze],
  ] as const) {
    mesh(pivot, new T.TorusGeometry(radius, tube, mini ? 5 : 10, steps, Math.PI), metal)
  }
  const { g, tex } = engravedArch()
  mesh(pivot, g, mat('#fff4df', 0.419, 0.45, { side: T.DoubleSide, map: tex }))
  for (let i = 0; i <= 90; i++) {
    if (mini && i % 5) continue
    const a = (Math.PI * i) / 90
    const r = 4.091
    box(
      pivot,
      i % 5 ? bronze : pale,
      0.015,
      i % 5 ? 0.062 : 0.148,
      0.023,
      r * sin(a - Math.PI / 2),
      r * cos(a - Math.PI / 2),
      0,
    ).rotation.z = Math.PI / 2 - a
  }
  for (const s of [-1, 1]) {
    const collar = group(pivot, 4.227 * s, 0, 0)
    collar.rotation.x = Math.PI * 0.5
    for (const [r, h, y, metal] of [
      [0.29, 0.31, 0, bronze],
      [0.246, 0.359, 0, brass],
      [0.19, 0.38, 0, midnight],
      [0.13, 0.4, 0, pale],
    ] as const)
      cyl(collar, metal, r, h, 0, y, 0, mini ? 14 : 36)
    screw(collar, bronze, ebony, 0.1, 0, 0.218, 0, 0.64)
    batch(collar)
  }
  const crown = group(pivot, 0, 4.236, 0.059)
  for (let i = 0; i < 8; i++) {
    const a = (i * tau) / 8
    const r = i % 2 ? 0.225 : 0.322
    const spike = mesh(
      crown,
      new T.ConeGeometry(0.077, r, 4),
      i % 2 ? bronze : pale,
      sin(a) * r * 0.74,
      cos(a) * r * 0.74,
      0,
    )
    spike.rotation.z = -a
  }
  mesh(crown, new T.TorusGeometry(0.164, 0.029, 8, 40), brass)
  ball(crown, midnight, 0.143, 0, 0, 0, mini ? 12 : 32)
  ball(crown, pale, 0.055, 0, 0, 0.134, 12)
  batch(crown)
  batch(pivot)
  pivot.rotation.x = -0.37
  return pivot
}
