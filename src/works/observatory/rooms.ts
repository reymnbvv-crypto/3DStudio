import * as T from 'three'
import { box, cyl, group, mat, mesh, shadow, shadowMap } from '../../engine/art'
import type { XYZ } from '../../engine/artwork'
import { beam } from '../../engine/beams'
import { section } from '../../engine/residency'
import { desk, joinParts, lantern, type Workshop } from '../../models/architecture'
import { chandelier, shelves, sofa, tableLamp } from '../../models/furniture'
import { wheel } from '../../models/mechanics'
import { orrery } from '../../models/orrery/orrery'
import { chart } from '../../models/orrery/plates'
import { carpet, compass, logbook, print, sign } from './decals'
import { hearth } from './hearth'

function mount(
  p: T.Object3D,
  m: Workshop,
  tex: T.Texture,
  w: number,
  h: number,
  x: number,
  y: number,
  z: number,
) {
  const g = group(p, x, y, z)
  box(g, m.dark, w + 0.238, h + 0.238, 0.117, 0, 0, 0)
  box(g, m.brass, w + 0.168, h + 0.168, 0.121, 0, 0, 0.011)
  box(g, m.sandstone, w + 0.139, h + 0.139, 0.103, 0, 0, 0.025)
  const picture = mesh(
    g,
    new T.PlaneGeometry(w, h),
    mat('white', 0.632, 0.05, { map: tex, emissiveMap: tex, emissive: '#fff4ca', emissiveIntensity: 0.27 }),
    0,
    0,
    0.079,
  )
  picture.castShadow = false
  return g
}

function artifacts(p: T.Group, m: Workshop) {
  const model = section(p, '桌上星軌儀', (parent) => orrery(parent, true))
  model.root.scale.setScalar(0.143)
  model.root.position.set(-5.05, 2.022, -5.9)
  const notes = group(p, -2.62, 1.928, -4.665)
  notes.name = '前任觀測員的手札'
  notes.rotation.set(-Math.PI / 2, 0, Math.PI / 2 - 0.119, 'YXZ')
  box(notes, m.wood, 0.841, 0.529, 0.031, 0, 0, 0)
  box(notes, m.sandstone, 0.825, 0.511, 0.051, 0, 0, 0.035)
  const pages = logbook()
  const pageMat = mat('#fff9e7', 0.77, 0, {
    map: pages,
    emissiveMap: pages,
    emissive: '#ffe5bd',
    emissiveIntensity: 0.272,
  })
  for (const k of [-1, 1]) {
    const leaf = new T.PlaneGeometry(0.402, 0.501)
    const u = leaf.attributes.uv
    for (let i = 0; i < u.count; i++) u.setX(i, 0.5 * u.getX(i) + (k === 1 ? 0.5 : 0))
    mesh(notes, leaf, pageMat, k * 0.201, 0, 0.084).rotation.y = -k * 0.084
  }
  box(notes, m.brass, 0.042, 0.558, 0.031, 0, 0.005, 0.019)
  const hidden = group(p, -6.72, 1.951, -14.17)
  hidden.name = '北極星紀念銘牌'
  box(hidden, m.frame, 0.946, 0.312, 0.055, 0, 0, 0)
  sign(hidden, 'P O L A R I S', 'FIRST LIGHT   ✦   14.XII.1931', 0.909, 0.219).position.z = 0.029
  const small = wheel(p, m.brass, m.frame, m.iron, 36, 0.204, 2.88, 0.067, true)
  small.name = '仰角傳動輪'
  small.position.set(-4.059, 2.064, -5.697)
  return { model, hidden, notes, small }
}

function study(parent: T.Group, m: Workshop) {
  const g = group(parent)
  g.name = '星圖研究室'
  const green = mat('#213b3d', 0.86)
  box(g, green, 0.221, 3.71, 7.222, -1.856, 2.854, -4.927)
  for (const [x, w] of [
    [-6.98, 2.621],
    [-2.619, 1.749],
  ]) {
    box(g, green, w, 3.71, 0.239, x, 2.854, -1.26)
    box(g, m.wood, w, 0.856, 0.289, x, 1.429, -1.26)
    box(g, m.brass, w, 0.042, 0.316, x, 1.866, -1.26)
    box(g, m.dark, w, 0.095, 0.316, x, 4.56, -1.26)
  }
  for (const x of [-5.67, -3.48]) box(g, m.wood, 0.152, 3.66, 0.292, x, 2.844, -1.26)
  box(g, m.dark, 2.309, 0.712, 0.264, -4.575, 4.36, -1.26)
  sign(g, 'A R C H I V E', 'STELLAR   CHARTS', 1.712, 0.344).position.set(-4.575, 4.267, -1.118)
  box(g, m.wood, 0.258, 0.948, 7.106, -1.862, 1.507, -4.87)
  for (const z of [-7.815, -5.79, -3.877, -1.94]) box(g, m.dark, 0.267, 3.53, 0.075, -1.862, 2.758, z)
  box(g, m.brass, 0.282, 0.044, 7.106, -1.862, 2.005, -4.87)
  shelves(g, m, 5.477, 7, 63).position.set(-5.03, 1, -8.148)
  const bookcase = shelves(g, m, 3.723, 6, 41)
  bookcase.position.set(-7.874, 1, -5.992)
  bookcase.rotation.y = Math.PI / 2
  for (let i = 0; i < 18; i++)
    box(g, i % 2 ? m.floor : m.wood, 6.08, 0.021, 0.377, -5.014, 1.001, -8.07 + i * 0.383)
  desk(g, m, 2.92, 1.01, 1.59).position.set(-5.05, 1.01, -5.9)
  box(g, green, 2.312, 0.009, 1.404, -5.05, 2.017, -5.9)
  tableLamp(g, m).position.set(-6.188, 2.026, -6.037)
  const side = desk(g, m, 3.852, 0.896, 0.921)
  side.rotation.y = -Math.PI / 2
  side.position.set(-2.479, 1.014, -4.984)
  for (let i = 0; i < 6; i++)
    box(
      g,
      i % 2 ? m.sandstone : m.wood,
      0.426,
      0.067,
      0.378,
      -2.468,
      1.949 + i * 0.068,
      -5.627,
    ).rotation.y = i * 0.084
  tableLamp(g, m).position.set(-2.459, 1.927, -3.474)
  const map = mount(g, m, chart(false), 1.804, 1.804, -2.056, 3.249, -4.635)
  map.rotation.y = -Math.PI / 2
  const sun = wheel(g, m.brass, m.frame, m.iron, 60, 0.369, 2.955, 0.059, false)
  sun.position.set(-2.087, 3.06, -6.569)
  sun.rotation.z = Math.PI / 2
  const drive = wheel(g, m.brass, m.frame, m.iron, 26, 0.16, 2.667, 0.077, false)
  drive.position.set(-2.083, 2.668, -6.217)
  drive.rotation.z = Math.PI / 2
  chandelier(g, m, 5, 0.808).position.set(-4.977, 4.625, -4.02)
  sign(g, 'O R R E R Y', 'I   ✦   VIII', 0.926, 0.221).position.set(-5.034, 1.863, -5.079)
  joinParts(g)
}

function collection(p: T.Group, m: Workshop) {
  const g = group(p)
  g.name = '傳動部件展櫃'
  desk(g, m, 2.108, 0.749, 1.026).position.set(2.428, 1, -0.88)
  box(g, m.frame, 2.034, 0.088, 0.909, 2.428, 1.76, -0.88)
  for (const k of [-1, 1])
    for (const j of [-1, 1])
      box(g, m.brass, 0.028, 0.544, 0.028, 2.428 + k * 1.008, 2.045, -0.88 + j * 0.442)
  box(g, m.brass, 2.089, 0.042, 0.97, 2.428, 2.308, -0.88)
  box(g, m.pane, 2.048, 0.509, 0.911, 2.428, 2.047, -0.88).castShadow = false
  for (let i = 0; i < 3; i++) {
    const x = 1.802 + 0.627 * i
    const cog = wheel(g, m.brass, m.frame, m.iron, 24 + i * 8, 0.205 + 0.023 * i, 2.058, 0.054, false)
    cog.position.set(x, 2.039, -0.832)
    cog.rotation.x = 0.94
    cyl(g, m.iron, 0.033, 0.249, x, 1.946, -0.874, 10)
  }
  sign(g, 'M E R I D I A N', 'DRIVE   GEAR   SERIES', 0.956, 0.182).position.set(2.428, 1.622, -0.343)
  joinParts(g)
}

export async function rooms(scene: T.Scene, m: Workshop) {
  const root = group(scene)
  root.name = '本館內部'
  const photos = Promise.all([
    print(new URL('../creek/cover.webp', import.meta.url).href),
    print(new URL('../atrium/cover.webp', import.meta.url).href),
  ])
  const g = group(root)
  g.name = '休憩大廳'
  const shade = shadowMap()
  carpet(g)
  const seat = sofa(g, m)
  seat.rotation.y = -Math.PI / 2
  seat.position.set(-4.46, 1.017, 1.549)
  desk(g, m, 1.238, 0.484, 0.947).position.set(-5.963, 1.025, 1.532)
  for (let i = 0; i < 3; i++) {
    box(g, i === 1 ? m.frame : m.wood, 0.342, 0.054, 0.434, -5.766, 1.537 + i * 0.054, 1.632).rotation.y =
      -0.18 + i * 0.215
  }
  cyl(g, m.sandstone, 0.091, 0.135, -6.275, 1.587, 1.346, 24, 0.104)
  cyl(g, m.dark, 0.092, 0.007, -6.275, 1.655, 1.346, 24)
  mesh(g, new T.TorusGeometry(0.049, 0.012, 6, 14), m.sandstone, -6.377, 1.586, 1.346)
  for (const [x, z, w, d] of [
    [-4.47, 1.549, 2.02, 3.356],
    [-5.963, 1.532, 2.413, 1.988],
    [-7.431, 1.517, 3.381, 4.773],
    [2.41, -0.844, 3.281, 1.888],
    [-5.05, -5.9, 4.771, 2.748],
  ])
    shadow(g, shade, w, d, x, 1.023, z, 0.91)
  for (const x of [-1.057, 1.057]) {
    box(g, m.frame, 0.059, 0.009, 11.971, x, 1.005, -1.572)
    box(g, m.brass, 0.024, 0.009, 11.972, x * 1.06, 1.005, -1.572)
  }
  compass(g, 0, 1.017, 1.82, 0.933)
  chandelier(g, m, 7, 0.955).position.set(-0.043, 4.578, 1.758)
  chandelier(g, m, 6, 0.894).position.set(2.073, 4.578, -4.951)
  shelves(g, m, 3.447, 6, 123).position.set(6.147, 1, -8.124)
  for (const z of [-1.971, -5.561]) lantern(g, m, [5.186, 3.381, z], 0.932)
  for (const z of [-1.971, -5.561]) cyl(g, m.brass, 0.022, 1.051, 5.186, 4.081, z, 10)
  const fire = hearth(root, m)
  study(root, m)
  collection(root, m)
  const exhibits = artifacts(root, m)
  const [creek, atrium] = await photos
  mount(g, m, creek, 1.884, 1.061, -6.966, 3.166, -1.039)
  mount(g, m, atrium, 1.108, 0.623, -2.62, 3.129, -1.05)
  mount(g, m, chart(true), 1.153, 1.153, -7.602, 3.232, 1.54).rotation.y = Math.PI / 2
  joinParts(g)
  const light = (at: XYZ, power: number, range: number, color = '#ffbb64') => {
    const lamp = new T.PointLight(color, power, range, 1.76)
    lamp.position.set(...at)
    scene.add(lamp)
    return { lamp, power }
  }
  const bulbs = [
    light([-0.044, 3.753, 1.778], 14.59, 7.39),
    light([-4.92, 3.547, -4.864], 10.6, 5.833, '#ffcc84'),
    light([1.771, 3.402, -5.183], 10.43, 7.28),
    light([1.822, 7.957, 0.86], 13.78, 8.31, '#ffc07d'),
    light([-0.44, 3.089, 5.834], 4.16, 4.213),
  ]
  const shafts = [
    beam(scene, [-8.31, 3.29, -2.813], [-4.63, 1, -2.388], 0.47, '#ffc788', 0.048),
    beam(scene, [1.69, 3.128, -8.717], [3.849, 1, -4.71], 0.633, '#ffd79e', 0.09),
  ]
  return {
    ...exhibits,
    fire,
    root,
    illuminate: (day: number, lights: boolean, window: number, terrace: number) => {
      for (const { lamp, power } of bulbs) lamp.intensity = lights ? power * (1.07 - 0.19 * day) : 0
      m.light.emissiveIntensity = lights ? 4.83 : 0
      shafts[0].intensity = day * (0.035 + window * 0.064)
      shafts[1].intensity = day * terrace * 0.117
    },
  }
}
