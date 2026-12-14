import * as T from 'three'
import {
  beam,
  box,
  cyl,
  group,
  instances,
  mat,
  mesh,
  paint,
  random,
  shadow,
  shadowMap,
  tau,
} from '../../engine/art'
import type { XYZ } from '../../engine/artwork'
import { noiseTexture } from '../../engine/surfaces'
import { circle, type World } from '../../explore/world'
import { bench, joinParts, lantern, railing, stairs, type Workshop } from '../../models/architecture'
import { cloudSea } from '../../nature/cloudSea'
import { conifers, meadow } from '../../nature/garden'
import type { Outdoors } from '../../nature/outdoors'
import { ridges } from '../../nature/ridges'
import { approach, footpath, gardens, posts } from './site'
import { compass } from './decals'

function clifftop(p: T.Group, world: World, env: Outdoors) {
  const rng = random(4013)
  const lawn = noiseTexture(324, 512)
  lawn.repeat.set(19, 26)
  const geo = new T.PlaneGeometry(30, 54, 20, 54).rotateX(-Math.PI / 2)
  const pos = geo.attributes.position
  for (let i = 0; i < pos.count; i++) pos.setY(i, footpath(pos.getZ(i) + 11) - 0.042)
  geo.computeVertexNormals()
  mesh(p, geo, mat('#58633b', 1, 0, { map: lawn }), 0, 0, 11).castShadow = false
  const cliffs = instances(
    p,
    new T.DodecahedronGeometry(1),
    new T.MeshLambertMaterial({ color: '#787269', flatShading: true }),
    235,
    (i, o, c) => {
      const flank = i % 2 === 1
      const x = flank ? (i % 4 === 1 ? -1 : 1) * (14.8 + rng() * 1.8) : rng() * 30 - 15
      const z = flank ? rng() * 52 - 15 : i % 4 === 0 ? -15.7 - rng() : 37 + rng()
      const v = rng() * 3.4 + 6
      o.scale.set(1.39 + rng() * 3, v, 1.2 + rng() * 3)
      o.position.set(x, footpath(z) - v * 0.93 - 1.37 + rng() * 2.43, z)
      o.rotation.set(rng() * 0.23, rng() * tau, rng() * 0.17)
      c.setRGB(0.83, 0.89, 0.92).multiplyScalar(0.4 + rng())
    },
  )
  cliffs.name = '斷崖'
  box(p, mat('#493e38'), 29.93, 11.8, 53.85, 0, -7.5, 11)
  const trees: Parameters<typeof conifers>[2] = []
  for (let i = 0; i < 375; i++) {
    const x = (rng() < 0.5 ? -1 : 1) * (i < 223 ? 3.65 + rng() * 11 : 10.74 + rng() * 4)
    const z = i < 223 ? 18.78 + rng() * 19 : -12.68 + rng() * 31.5
    if ((z > 32 && Math.abs(x) < 3.8) || trees.some((t) => Math.hypot(t.x - x, t.z - z) < 1.36)) continue
    const h = (3.8 + rng() ** 1.34 * 10) * (z < -5 ? 0.44 : 1)
    trees.push({ x, z, y: footpath(z), h, w: h * (0.44 + rng() * 0.24) })
    if (Math.abs(x) < 13.86 && z < 34.8)
      world.colliders.push(circle(x, z, h * 0.016 + 0.035, footpath(z) - 0.42, footpath(z) + h * 0.53))
  }
  const forest = conifers(p, env, trees)
  if (forest.pines.material instanceof T.MeshLambertMaterial) forest.pines.material.color.set('#dfe7d8')
  const boulders = instances(
    p,
    new T.DodecahedronGeometry(0.91),
    new T.MeshLambertMaterial({ color: '#696461', flatShading: true }),
    252,
    (_, o, c) => {
      const z = rng() * 47 - 11
      const x = (rng() < 0.5 ? -1 : 1) * (z > 17 ? 2.26 + rng() * 8.73 : 9.3 + rng() * 4)
      const r = 0.09 + rng() ** 3 * 0.88
      o.scale.set(r * 1.19, r, r)
      o.rotation.set(rng() * 0.57, rng() * tau, rng() * 0.4)
      o.position.set(x, footpath(z) - r * 0.3 - 0.044, z)
      c.setScalar(0.58 + rng() * 0.73)
      if (r > 0.37) world.colliders.push(circle(x, z, r * 0.78, footpath(z) - 0.4, footpath(z) + r * 0.69))
    },
  )
  boulders.name = '風化岩'
  const field: XYZ[] = []
  for (let i = 0; i < 10900; i++) {
    const z = rng() * 46 - 10.5
    const x = (rng() < 0.5 ? -1 : 1) * (z > 16.92 ? 1.88 + rng() * 12.4 : 8.52 + rng() * 5.69)
    field.push([x, footpath(z) - 0.028, z])
  }
  for (const [x, z] of gardens)
    for (let i = 0; i < 140; i++) {
      const a = tau * rng(),
        r = Math.sqrt(rng()) * 0.91
      field.push([x + Math.cos(a) * r, 0.42, z + Math.sin(a) * r])
    }
  return meadow(p, env, field)
}

export function mountain(scene: T.Scene, m: Workshop, world: World, env: Outdoors) {
  const root = group(scene)
  root.name = '山巔與林徑'
  ridges(root, 118, -13.42, 680, 1.13, 0.258)
  const clouds = cloudSea(root, env, -5.25, 276)
  const foliage = clifftop(root, world, env)
  const garden = group(root)
  garden.name = '庭院'
  const stone = m.ash.clone()
  stone.color.set('#918579')
  stone.roughness = 0.77
  const rng = random(45)
  const pavers = instances(garden, new T.BoxGeometry(1, 1, 1), stone, 16 * 12 + 4 * 25, (i, obj, c) => {
    if (i < 16 * 12) {
      obj.position.set(((i % 16) - 7.5) * 1.048, -0.081, 5.47 + Math.floor(i / 16))
      obj.scale.set(1.041, 0.162, 0.993)
    } else {
      const z = 17.375 + Math.floor((i - 192) / 4) * 0.75
      obj.position.set(((i % 4) - 1.5) * 0.922, footpath(z) - 0.081, z)
      obj.scale.set(0.915, 0.162, 0.745)
      obj.rotation.x = 0.07287
    }
    c.setScalar(0.72 + rng() * 0.49)
  })
  pavers.name = '石板'
  pavers.castShadow = false
  const shade = shadowMap()
  for (const k of [-1, 1]) {
    for (const x of [1.82, 7.93]) box(garden, m.frame, 0.112, 0.024, 11.94, k * x, 0, 11)
    const seat = bench(garden, m, 1.92)
    seat.position.set(k * 5.61, 0, 12.36)
    seat.rotation.y = (-k * Math.PI) / 2
    shadow(garden, shade, 2.9, 4.6, k * 5.61, 0.023, 12.36, 0.81)
    // 低矮圍欄讓山景和日落保持通透
    railing(garden, m, [k * 13.45, 0, -14.81], [k * 13.45, 0, 17], 0.94)
    railing(garden, m, [k * 13.45, 0, 17], [k * 13.45, footpath(34.55), 34.55], 0.94)
    railing(garden, m, [k * 13.45, 0, -14.81], [k * 7.44, 0, -14.81], 0.94)
  }
  railing(garden, m, [-13.45, footpath(34.55), 34.55], [13.45, footpath(34.55), 34.55], 1.02)
  const aura = paint(128, 128, (c) => {
    const grad = c.createRadialGradient(64, 64, 0, 64, 64, 64)
    for (const [t, color] of [
      [0, '#fff2c8'],
      [0.19, '#ffbd68bb'],
      [0.38, '#ffa35d56'],
      [0.73, '#ffb14b18'],
      [1, '#ff850000'],
    ] as const)
      grad.addColorStop(t, color)
    c.fillStyle = grad
    c.fillRect(0, 0, 128, 128)
  })
  const glow = new T.SpriteMaterial({
    map: aura,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
  })
  const pool = new T.MeshBasicMaterial({
    map: aura,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
  })
  for (const [x, z] of posts) {
    const y = z < 0 ? 1 : footpath(z)
    const l = group(garden, x, y, z)
    cyl(l, m.iron, 0.19, 0.36, 0, 0.18, 0, 8, 0.136)
    cyl(l, m.frame, 0.091, 2.55, 0, 1.3, 0, 8, 0.049)
    for (const h of [0.37, 0.56, 2.17, 2.24, 2.39]) cyl(l, m.brass, 0.107, 0.047, 0, h, 0, 8)
    beam(l, m.iron, 0.048, [-0.33, 2.32, 0], [0.33, 2.32, 0])
    lantern(l, m, [0, 2.78, 0], 1.34)
    const flare = new T.Sprite(glow)
    flare.position.set(x, y + 2.78, z)
    flare.scale.set(2.65, 2.65, 1)
    root.add(flare)
    const light = mesh(root, new T.PlaneGeometry(5.315, 5.315), pool, x, y + 0.025, z)
    light.rotation.x = -Math.PI / 2 + (z > 17 ? 0.07287 : 0)
    light.castShadow = light.receiveShadow = false
  }
  for (const [x, z] of gardens) {
    cyl(garden, m.ash, 1.03, 0.45, x, 0.225, z, 16, 1.12)
    cyl(garden, m.sandstone, 1.14, 0.086, x, 0.415, z, 16)
    cyl(garden, m.dark, 0.984, 0.032, x, 0.455, z, 16)
    shadow(garden, shade, 4.4, 4.4, x, 0.008, z, 0.75)
  }
  cyl(garden, m.frame, 3.17, 0.027, 0, 0.019, 12.41, 96)
  compass(garden, 0, 0.038, 12.41, 3.04)
  joinParts(garden)
  stairs(root, m, approach, 0, true)
  const porch = group(root)
  box(porch, m.ash, 7.7, 1, 0.01 + 7.2 - 4.6, 0, 0.47, 5.9)
  box(porch, m.sandstone, 7.86, 0.13, 2.71, 0, 0.935, 5.89)
  for (const k of [-1, 1]) {
    railing(porch, m, [k * 3.81, 1, 4.64], [k * 3.81, 1, 7.19])
    railing(porch, m, [k * 3.81, 1, 7.19], [k * 2.7, 1, 7.19])
  }
  box(porch, m.ash, 15.2, 0.88, 5.75, 0, 0.39, -11.46)
  box(porch, m.sandstone, 15.25, 0.19, 5.82, 0, 0.905, -11.46)
  for (let i = 1; i < 18; i++) box(porch, stone, 0.016, 0.016, 5.76, (i - 9) * 0.84, 1, -11.46)
  for (let i = 0; i < 7; i++) box(porch, stone, 15.09, 0.016, 0.018, 0, 1, -14.21 + i * 0.827)
  railing(porch, m, [-7.54, 1, -14.29], [7.54, 1, -14.29], 1.02)
  for (const k of [-1, 1]) railing(porch, m, [k * 7.54, 1, -14.29], [k * 7.54, 1, -8.57], 1.02)
  joinParts(porch).name = '門廊與落日露台'
  return {
    foliage,
    clouds,
    root,
    lamps: () => {
      const on = m.light.emissiveIntensity > 0
      glow.visible = pool.visible = on
      glow.opacity = 0.86 - env.day * 0.522
      pool.opacity = 0.385 - env.day * 0.277
    },
  }
}
