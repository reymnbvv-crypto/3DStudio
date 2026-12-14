import * as T from 'three'
import { beam } from '../engine/beams'
import { localProbe } from '../engine/probe'
import type { Build, Parameter, XYZ } from '../engine/artwork'
import {
  ball,
  batch,
  box,
  cyl,
  group,
  mat,
  mesh,
  paint,
  random,
  shadow,
  shadowMap,
  tau,
} from '../engine/art'
import { studioHDR } from '../engine/softbox'
import { finishes, swatches } from '../engine/materials'
import { outdoors } from '../nature/outdoors'
import { currents, water } from '../nature/water'
import { conifers, meadow } from '../nature/garden'
import { ridges } from '../nature/ridges'
import type { Tree } from '../nature/foliage'

const build: Build = (ctx) => {
  const { scene, report } = ctx
  report(0.1, '架設戶外光源')
  const sky = outdoors(ctx, {
    defaults: { hour: 17.17, mist: 35, wind: 41, scatter: 0 },
    span: 16,
    fog: 0.009,
  })
  studioHDR(ctx)
  const lake = water(ctx, { width: 430, length: 430, y: -0.39, kind: 1 })
  ridges(scene, 84, -2, 727, 1.23, 0.265)
  const r = random(186)
  const stone = finishes.concrete(),
    bronze = finishes.brass(),
    dark = finishes.enamel(),
    light = finishes.lamp()
  const platform = group(scene)
  platform.name = '環形校色台'
  cyl(platform, stone, 5.13, 0.47, 0, -0.28, 0, 120)
  cyl(platform, dark, 5.16, 0.04, 0, -0.068, 0, 120)
  cyl(platform, stone, 5.1, 0.052, 0, -0.027, 0, 120)
  const stamp = shadowMap()
  for (const radius of [1.76, 1.79, 4.47, 4.57, 4.91]) {
    mesh(platform, new T.TorusGeometry(radius, 0.012, 6, 190), bronze, 0, 0.001, 0).rotation.x = Math.PI / 2
  }
  for (let j = 0; j < 96; j++) {
    const t = (tau * j) / 96
    box(
      platform,
      bronze,
      0.023,
      0.011,
      j % 4 ? 0.08 : 0.22,
      4.71 * Math.sin(t),
      0.003,
      4.71 * Math.cos(t),
    ).rotation.y = t
  }
  for (const s of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      const h = 2.35 + i * 0.64
      const x = s * (4.45 - 0.47 * i),
        z = -0.3 - i * 0.98
      box(platform, stone, 0.42, h, 0.68, x, h * 0.5, z)
      box(platform, bronze, 0.445, 0.08, 0.705, x, h - 0.06, z)
      box(platform, light, 0.034, h * 0.78, 0.04, x, h * 0.5, z + 0.342)
      if (i === 3) {
        const axis = new T.Vector3(-s * 0.48, -0.63, 0.67).normalize()
        const lens = group(platform, x, h + 0.095, z + 0.19)
        lens.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), axis)
        cyl(lens, bronze, 0.162, 0.35, 0, 0, 0, 32, 0.2)
        cyl(lens, dark, 0.204, 0.06, 0, 0.17, 0)
        cyl(lens, light, 0.174, 0.041, 0, 0.21, 0)
        batch(lens)
      }
    }
  }
  const halo = group(platform, 0, 1.75, 0)
  halo.name = '黃銅子午環'
  for (const [rad, width] of [
    [1.28, 0.034],
    [1.36, 0.014],
    [1.39, 0.008],
  ]) {
    mesh(halo, new T.TorusGeometry(rad, width, 8, 132), bronze)
  }
  for (let i = 0; i < 60; i++) {
    const t = (tau * i) / 60
    box(
      halo,
      bronze,
      i % 5 ? 0.009 : 0.021,
      i % 5 ? 0.035 : 0.08,
      0.019,
      Math.sin(t) * 1.323,
      Math.cos(t) * 1.323,
      0,
    ).rotation.z = -t
  }
  batch(halo)
  const collection = Object.values(finishes).map((create) => create())
  const labels = Object.keys(finishes).map((key) => swatches[key as keyof typeof finishes])
  collection.forEach((m, i) => (m.name = labels[i]))
  const selected = [9, 1, 0, 2, 5],
    spheres: T.Mesh[] = []
  let local = false,
    probeStamp = -1,
    reflectedSurface: T.MeshStandardMaterial | undefined
  const choose = (n: number) => {
    reflectedSurface?.dispose()
    reflectedSurface = undefined
    selected[2] = n
    reflectedSurface = collection[n].clone()
    if (local) {
      reflectedSurface.envMap = probe.map
      reflectedSurface.envMapIntensity = 1.24
    }
    spheres[2].material = reflectedSurface
  }
  for (let i = 0; i < 5; i++) {
    const main = i === 2
    const x = (i - 2) * 1.57,
      y = main ? 0.74 : 0.62,
      z = main ? 0 : 1.26 - (i - 2) ** 2 * 0.38,
      rad = main ? 0.99 : 0.48
    const body = group(platform, x, 0, z)
    body.name = '試樣座 ' + (i + 1)
    cyl(body, dark, rad, y, 0, y / 2, 0, 72)
    cyl(body, bronze, rad + 0.025, 0.07, 0, 0.07, 0, 72)
    cyl(body, bronze, rad + 0.01, 0.042, 0, y - 0.079, 0, 72)
    cyl(body, light, rad * 0.94, 0.04, 0, y + 0.009, 0, 72)
    cyl(body, dark, rad * 0.9, 0.04, 0, y + 0.027, 0, 72)
    cyl(body, bronze, rad * 0.72, 0.035, 0, y + 0.064, 0, 72)
    shadow(body, stamp, rad * 3.7, rad * 3.7, 0, 0.007, 0, 0.77)
    shadow(body, stamp, rad * 1.69, rad * 1.69, 0, y + 0.083, 0, 0.8)
    const number = paint(256, 96, (c, w, h) => {
      c.fillStyle = '#152837'
      c.fillRect(0, 0, w, h)
      c.fillStyle = '#ffe0a3'
      c.font = '500 46px serif'
      c.textAlign = 'center'
      c.fillText(['I', 'II', 'III', 'IV', 'V'][i], w / 2, 64)
    })
    box(body, bronze, rad * 0.95, 0.183, 0.04, 0, y * 0.53, rad)
    mesh(
      body,
      new T.PlaneGeometry(rad * 0.87, 0.14),
      mat('white', 0.28, 0.25, { map: number }),
      0,
      y * 0.53,
      rad + 0.023,
    )
    batch(body)
    const sample = ball(
      scene,
      collection[selected[i]],
      rad * 0.889,
      x,
      y + rad * 0.889 + 0.085,
      z,
      main ? 80 : 48,
    )
    sample.castShadow = !sample.material.transparent
    sample.name = main ? '主材質球' : labels[selected[i]]
    spheres.push(sample)
  }
  // 未選取的試樣可能未掛入場景，仍要在離開時回收。
  ctx.onDispose(() => {
    const used = new Set(spheres.map((s) => s.material))
    for (const m of collection)
      if (!used.has(m)) {
        if (m.map !== reflectedSurface?.map) m.map?.dispose()
        if (m.normalMap !== reflectedSurface?.normalMap) m.normalMap?.dispose()
        m.dispose()
      }
  })
  report(0.55, '佈置湖岸')
  const trees: Tree[] = [],
    locations: XYZ[] = []
  const rock = finishes.rock()
  for (let i = 0; i < 14; i++) {
    const side = i % 2 === 0 ? 1 : -1
    const x = side * (6.3 + r() * 18),
      z = -13 + r() * 23
    const radius = 2 + r() * 2.4
    const hill = mesh(platform, new T.IcosahedronGeometry(1, 3), rock, x, -1.6, z)
    hill.scale.set(radius, 2.45, radius * 0.88)
    for (let j = 0; j < 6; j++) {
      const h = 2.3 + r() * 5.5
      trees.push({ x: x + (r() - 0.5) * radius, z: z + (r() - 0.5) * radius, y: 0.18, h, w: h * 0.42 })
    }
    for (let j = 0; j < 125; j++) {
      const a = tau * r(),
        b = 0.82 * Math.sqrt(r())
      locations.push([
        x + radius * b * Math.sin(a),
        -1.68 + 2.45 * Math.sqrt(1 - b * b),
        z + radius * b * 0.88 * Math.cos(a),
      ])
    }
  }
  conifers(platform, sky, trees)
  const plants = meadow(platform, sky, locations)
  const probe = localProbe(ctx, spheres[2])
  choose(selected[2])
  const shafts = [-1, 1].map((s) =>
    beam(scene, [3.1 * s, 4.35, -3.16], [0.55 * s, 0.32, 1.09], 0.47, '#ffcb7b', 0.12),
  )
  batch(platform)
  let mirror = true,
    rotate = true,
    last = -1
  const params: Parameter[] = [
    {
      kind: 'choice',
      section: '中央試樣',
      label: '表面材質',
      choices: labels,
      get: () => selected[2],
      set: choose,
    },
    {
      kind: 'toggle',
      label: '緩慢旋轉',
      get: () => Number(rotate),
      set: (n) => {
        rotate = !!n
      },
    },
    {
      kind: 'range',
      label: '表面粗糙度',
      min: 0,
      max: 100,
      unit: '%',
      get: () => Math.round(reflectedSurface!.roughness * 100),
      set: (n) => {
        reflectedSurface!.roughness = n / 100
      },
    },
    {
      kind: 'toggle',
      label: '中央局部反射',
      get: () => Number(local),
      set: (n) => {
        local = !!n
        probeStamp = -1
        reflectedSurface!.envMap = local ? probe.map : null
        reflectedSurface!.envMapIntensity = local ? 1.24 : 1
        reflectedSurface!.needsUpdate = true
      },
    },
    ...sky.parameters,
    {
      kind: 'choice',
      section: '水面',
      label: '水體',
      choices: currents,
      get: () => lake.flow.value,
      set: (n) => {
        lake.flow.value = n
      },
    },
    {
      kind: 'toggle',
      label: '平面倒影',
      get: () => Number(mirror),
      set: (n) => {
        mirror = !!n
      },
    },
  ]
  return {
    views: [
      { name: '環形展台', eye: [1.27, 2.66, 8.48], at: [0, 1.5, 0], fov: 40 },
      { name: '中央試樣', eye: [1.37, 2.27, 3.32], at: [0, 1.71, 0], fov: 38 },
      { name: '水面與樹影', eye: [-1.81, 0.87, -5.65], at: [-5.4, 0.68, -9.92], fov: 58 },
      { name: '湖上日落', eye: [1.12, 0.64, -5.8], at: [-1.12, 1.08, -10.14], fov: 42 },
      { name: '星空', eye: [0, 2.65, 3.4], at: [-1, 7, -6], fov: 66 },
      { name: '全景', eye: [6, 4.8, 11], at: [0, 0.8, 0], fov: 46 },
    ],
    near: 0.04,
    far: 380,
    maxDistance: 65,
    parameters: params,
    detail: (level) => {
      sky.detail(level)
      plants(level === 'low' ? 0.48 : 1)
      lake.resize(level === 'low' ? 384 : 1024)
    },
    actions: spheres.map((s, i) => ({
      id: 'test-' + i,
      object: s,
      label: i === 2 ? '下一種材質' : '採用' + labels[selected[i]],
      run: () => choose(i === 2 ? (selected[i] + 1) % collection.length : selected[i]),
    })),
    tick: ({ time, dt }) => {
      sky.update({ time, dt })
      const w = sky.state
      if (rotate) spheres[2].rotation.y += dt * 0.29
      spheres[2].castShadow = !(spheres[2].material as T.Material).transparent
      scene.environmentIntensity = 0.18 + 0.64 * sky.day
      light.emissiveIntensity = 4.4 - sky.day * 2.1
      lake.wind.value = w.wind * 0.01
      lake.drizzle.value = w.sky === 3 ? 1 : 0
      lake.sunPower.value = sky.day
      lake.direction.value.copy(sky.sun.position)
      lake.tint.value.copy(sky.horizon)
      const hour = w.cycle ? Math.floor(w.hour * 16) / 16 : w.hour
      const next = hour + w.sky * 32 + w.mist * 320 + w.wind * 32000 + selected[2] * 3200000
      if (next !== last || lake.reflected.value !== mirror) {
        lake.invalidate()
        last = next
        sky.sun.shadow.needsUpdate = true
      }
      lake.reflected.value = mirror
      lake.animate(time)
      for (const shaft of shafts) shaft.intensity = 0.159 - 0.106 * sky.day + w.mist * 0.00061
      // 限制日夜循環時六面反射的更新率，避免每幀繪製七次。
      const stamp = (w.cycle ? Math.floor(w.hour * 2) / 2 : w.hour) + w.sky * 32 + w.mist * 320
      if (local && stamp !== probeStamp) {
        lake.reflected.value = false
        try {
          probe.capture()
          probeStamp = stamp
        } finally {
          lake.reflected.value = mirror
          lake.invalidate()
          sky.sun.shadow.needsUpdate = true
        }
      }
    },
  }
}
export default build
