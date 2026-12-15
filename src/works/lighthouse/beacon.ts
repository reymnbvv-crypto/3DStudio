import * as T from 'three'
import { ball, beam, box, cyl, group, mat, mesh, paint, pipe } from '../../engine/art'
import type { Action, XYZ } from '../../engine/artwork'
import { beam as scatter } from '../../engine/beams'
import { gearRim } from '../../models/mechanics'
import { cos, sin, PI, tau, tower, smooth } from './island'
import { summit, type Site } from './site'
import { dye, joinParts, lathe, lettering, panel, ring, type Craft } from './craft'
import type { Session } from './session'
import type { Keeper } from './keeper'
import type { Sections } from './sections'

export function aura(p: T.Object3D, color: string, x: number, y: number, z: number, size: number) {
  const map = paint(128, 128, (c, w, h) => {
    const fade = c.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2)
    fade.addColorStop(0, '#ffffffff')
    fade.addColorStop(0.21, '#ffffff89')
    fade.addColorStop(0.54, '#ffffff21')
    fade.addColorStop(1, '#ffffff00')
    c.fillStyle = fade
    c.fillRect(0, 0, w, h)
  })
  const g = new T.Sprite(
    new T.SpriteMaterial({
      map,
      color,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
  )
  g.position.set(x, y, z)
  g.scale.set(size, size, 1)
  p.add(g)
  return g
}

const height = 1.977
function optic(g: T.Group, m: Craft, crystal: T.MeshStandardMaterial, core: T.Material) {
  cyl(g, m.brass, 0.726, 0.121, 0, 0.794, 0, 48)
  mesh(g, gearRim(69, 0.826, 0.078, 0.193, false), m.bronze, 0, 0.831, 0)
  cyl(g, m.black, 0.775, 0.107, 0, 0.919, 0, 48)
  cyl(g, m.brass, 0.921, 0.042, 0, 0.974, 0, 56)
  for (const k of [-1, 1]) {
    const h = height + k * 0.785
    cyl(g, m.brass, 0.787, 0.047, 0, h, 0, 48)
    cyl(g, m.black, 0.304, 0.195, 0, height + k * 0.704, 0, 24)
    cyl(g, m.brass, 0.213, 0.117, 0, height + k * 0.55, 0, 24)
    for (const sign of [-1, 1]) {
      const x = k * 0.694,
        z = sign * 0.391
      cyl(g, m.brass, 0.028, 1.961, x, height, z, 10)
      for (const y of [-0.73, -0.587, -0.354, 0.354, 0.587, 0.718])
        cyl(g, m.bronze, 0.047, 0.041, x, height + y, z, 10)
    }
  }
  // 玻璃稜鏡的鋸齒截面在掠射角保留獨立高光，再疊兩枚同心牛眼透鏡。
  const profile: number[][] = []
  for (let i = 0; i < 22; i++) {
    const y = i * 0.069 - 0.756,
      bend = 1 - Math.abs(y) * 0.298
    profile.push(
      [0.712 * bend, y],
      [0.836 * bend, y + 0.016],
      [0.843 * bend, y + 0.031],
      [0.723 * bend, y + 0.066],
    )
  }
  lathe(g, crystal, profile, 0, height, 0, 48).castShadow = false
  for (const sign of [-1, 1]) {
    const lens = group(g, 0, height, sign * 0.804)
    lens.rotation.x = (sign * PI) / 2
    const refractions: number[][] = []
    for (let i = 8; i > 0; i--) {
      const r = i * 0.071,
        y = 0.028 + i * -0.015
      refractions.push([r, y], [r - 0.008, y + 0.074], [r - 0.025, y + 0.078], [r - 0.069, y + 0.021])
    }
    lathe(lens, crystal, refractions, 0, 0, 0, 48).castShadow = false
    for (const r of [0.577, 0.596]) ring(lens, m.brass, r, 0.014, 0, -0.021, 0, 40)
    for (const k of [-1, 1]) {
      beam(lens, m.brass, 0.018, [k * 0.562, -0.035, 0], [k * 0.694, -0.419, 0], 0.018, 8)
      for (const z of [-1, 1])
        beam(lens, m.brass, 0.018, [k * 0.406, -0.037, 0.412 * z], [k * 0.64, -0.319, 0.73 * z], 0.018, 8)
    }
  }
  ball(g, core, 0.344, 0, height, 0, 24).scale.y = 1.521
  for (let i = 0; i < 8; i++) {
    const a = (tau * i) / 8
    beam(
      g,
      m.brass,
      0.037,
      [0.892 * sin(a), 1.003, 0.892 * cos(a)],
      [0.714 * sin(a), 1.301, 0.714 * cos(a)],
      0.022,
      8,
    )
  }
  for (const y of [1.068, 1.176, 2.67, 2.779, 2.879]) {
    ring(g, m.brass, y < 1.1 ? 0.869 : 0.793, 0.029, 0, y, 0, 48)
  }
  dye(
    lathe(
      g,
      m.iron,
      [
        [0.852, 2.943],
        [0.81, 2.997],
        [0.437, 3.178],
        [0.115, 3.216],
        [0, 3.216],
      ],
      0,
      0,
      0,
      40,
    ),
    '#375556',
    0.19,
  )
  cyl(g, m.brass, 0.089, 0.554, 0, 3.43, 0, 16)
  joinParts(g)
}
function pedestal(p: T.Object3D, m: Craft) {
  const g = group(p)
  const green = '#3c6059'
  const base = [
    [0.942, 0],
    [0.964, 0.077],
    [0.901, 0.124],
    [0.837, 0.163],
    [0.778, 0.586],
    [0.833, 0.625],
    [0.863, 0.737],
    [0.731, 0.755],
  ]
  dye(lathe(g, m.iron, base, 0, 0, 0, 48), green, 0.27)
  for (const y of [0.166, 0.634, 0.752]) ring(g, m.brass, 0.856, 0.021, 0, y, 0, 48)
  for (let i = 0; i < 24; i++) {
    const a = (i * tau) / 24
    cyl(g, m.bronze, 0.032, 0.043, 0.914 * sin(a), 0.101, 0.914 * cos(a), 6)
    if (i % 3 === 0)
      box(g, m.black, 0.081, 0.54, 0.134, 0.827 * sin(a), 0.353, 0.827 * cos(a)).rotation.y = a
  }
  const housing = group(g, -0.512, 0.944, 1.077)
  housing.rotation.y = -0.413
  panel(housing, m.iron, green, 0.497, 0.644, 0.276, 0, 0, 0, 0.44)
  panel(housing, m.iron, '#60847a', 0.458, 0.591, 0.066, 0, 0, 0.152, 0.45)
  const halfSpan = 0.134
  const pivotY = -0.08
  const pivotZ = 0.253
  for (const k of [-1, 1]) {
    beam(g, m.black, 0.033, [-0.539 + k * 0.173, 0.022, 1.046], [-0.539 + k * 0.173, 0.739, 1.046])
    const x = k * halfSpan
    cyl(housing, m.brass, 0.044, 0.014, x, pivotY, 0.19, 16).rotation.x = PI / 2
    beam(housing, m.bronze, 0.03, [x, pivotY, 0.19], [x, pivotY, pivotZ], 0.035, 16)
    cyl(housing, m.brass, 0.034, 0.055, x, pivotY, pivotZ, 20).rotation.z = PI / 2
    for (const j of [-1, 1]) ball(housing, m.brass, 0.017, 0.202 * k, 0.254 * j, 0.194, 8)
  }
  lettering(housing, ['MAIN LIGHT', 'ON  /  OFF'], [0.333, 0.139], [0, 0.158, 0.188], '#eed7aa', '#323c39')
  pipe(
    g,
    m.black,
    0.028,
    [
      [-0.577, 0.592, 0.914],
      [-0.725, 0.558, 0.936],
      [-0.794, 0.23, 0.804],
      [-0.477, 0.286, 0.516],
    ],
    14,
  )
  const dial = group(g, 0.452, 0.386, 0.718)
  dial.rotation.y = 0.561
  cyl(dial, m.brass, 0.148, 0.066, 0, 0, 0, 32).rotation.x = PI / 2
  cyl(dial, m.cream, 0.121, 0.068, 0, 0, 0.006, 32).rotation.x = PI / 2
  for (let i = 0; i < 15; i++) {
    const a = i * 0.277 - 1.911
    box(dial, m.black, 0.007, 0.026, 0.005, 0.094 * sin(a), 0.094 * cos(a), 0.043).rotation.z = -a
  }
  beam(dial, m.red, 0.009, [0, 0, 0.048], [0.044, 0.071, 0.048], 0.003, 6)
  joinParts(g)
  // 合併固定零件後保留面板座標系，讓拉桿只繞兩個軸座共用的局部 X 軸轉動。
  g.add(housing)
  const axle = beam(housing, m.brass, 0.021, [-0.17, pivotY, pivotZ], [0.17, pivotY, pivotZ], 0.021, 16)
  axle.name = '塔燈主開關・轉軸'
  const toggle = group(housing, 0, pivotY, pivotZ)
  toggle.name = '塔燈主開關・拉桿'
  const length = 0.153
  for (const x of [-halfSpan, halfSpan]) {
    beam(toggle, m.bronze, 0.014, [x, 0, 0], [x, 0, length], 0.016, 12)
  }
  joinParts(toggle)
  const grip = beam(toggle, m.red, 0.033, [-0.171, 0, length], [0.171, 0, length], 0.033, 16)
  grip.name = '塔燈主開關・握把'
  return { g, toggle, grip }
}

export function beacon(
  scene: T.Scene,
  m: Craft,
  sim: Session,
  site: Site,
  actions: Action[],
  keeper: Keeper,
  parts: Sections,
) {
  const { x, z } = tower
  const base = group(scene, x, summit, z)
  base.name = '燈器・旋轉菲涅耳稜鏡'
  const { g, toggle, grip } = pedestal(base, m)
  const target = new T.Vector3()
  const lever = (): XYZ => grip.getWorldPosition(target).toArray()
  const rotor = group(base)
  const lenses = group(rotor)
  const core = mat('#fcddaa', 0.17, 0.12, { emissive: '#ffe29a', emissiveIntensity: 0 })
  const crystal = mat('#8fcaab', 0.12, 0.54, {
    transparent: true,
    opacity: 0.475,
    depthWrite: false,
    emissive: '#ffb344',
    side: T.DoubleSide,
  })
  crystal.forceSinglePass = true
  optic(lenses, m, crystal, core)
  const center: XYZ = [x, summit + height, z]
  for (const part of [lenses, g]) parts.limit(part, center, 29)
  const distant = group(base)
  cyl(distant, m.bronze, 0.684, 0.991, 0, 0.482, 0, 10)
  cyl(distant, crystal, 0.812, 1.706, 0, height, 0, 12)
  cyl(distant, core, 0.349, 1.013, 0, height, 0, 10)
  joinParts(distant)
  parts.limit(distant, center, 29, true)
  // 只讓近景透鏡受距離裁切。雙束光保留各自的局部朝向，隨同一轉盤繞燈芯掃動。
  const focus = group(rotor, 0, height, 0)
  const light = new T.PointLight(0xffbf69, 0, 8, 1.7)
  focus.add(light)
  const rays = [-1, 1].map((k) => {
    const cone = scatter(scene, [0, 0, 0], [0, 0, 103 * k], 2.755, '#ffe2ad', 0.86)
    focus.add(cone.node)
    const glow = aura(focus, '#ffb151', 0, 0, k * 0.837, 6.2)
    const glint = aura(focus, '#ffdd86', 0, 0, k * 3.526, 3.5)
    glint.name = '掃過外窗的燈器反光'
    return { cone, glow, glint, k }
  })
  let lastTime = 0
  actions.push({
    id: 'beacon',
    label: '白塔主燈',
    object: g,
    active: () => sim.life.beacon,
    run() {
      keeper.use(lever)
      const l = sim.life
      l.rotor = rotor.rotation.y
      l.beacon = !l.beacon
      l.beaconAt = sim.player ? l.elapsed : lastTime
      if (sim.player && l.beacon) l.d1_beacon_lit = true
      sim.record('beacon', l.beacon)
    },
  })
  site.world.encounters?.push({
    id: 'beacon',
    label: () => (sim.life.beacon ? '關閉塔燈' : '開啟塔燈'),
    at: lever,
    width: 0.26,
    reach: 2.697,
    cue: 'switch',
  })
  const delta = new T.Vector3()
  const reflection = mesh(
    base,
    new T.CylinderGeometry(3.17, 3.17, 2.744, 40, 1, true),
    new T.MeshBasicMaterial({
      color: '#ffb034',
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
    0,
    2.225,
    0,
  )
  reflection.name = '燈室內映上玻璃的金光'
  reflection.castShadow = reflection.receiveShadow = false
  const haze = aura(base, '#ffd374', 0, height, 0, 10)
  return function update(t: number, day: number, camera: T.PerspectiveCamera) {
    const { beaconAt, rotor: rest, reduced } = sim.life
    const beacon = sim.player?.holdSaves || sim.life.beacon
    lastTime = t
    const angle = rest + (beacon ? (t - beaconAt) * 0.436 : 0)
    rotor.rotation.y = angle
    toggle.rotation.x = beacon ? -0.994 : 1.014
    core.emissiveIntensity = beacon ? (reduced ? 2.215 : 6.892) : 0
    crystal.emissiveIntensity = beacon ? (reduced ? 0.629 : 1.38) : 0
    light.intensity = beacon ? (reduced ? 12 : 22) * (1 - 0.524 * day) : 0
    delta.copy(camera.position).sub(base.position)
    delta.y -= height
    const distance = delta.length()
    delta.normalize()
    const lit = beacon ? smooth(7.5, 22, distance) * (1 - 0.83 * day) : 0
    const alignment = delta.x * sin(angle) + delta.z * cos(angle)
    const facing = Math.abs(alignment) ** 6
    reflection.visible = haze.visible = lit > 0
    reflection.material.opacity = lit * (reduced ? 0.365 : 0.419 + 0.343 * facing)
    const k = 3.64 / Math.max(0.015, Math.hypot(delta.x, delta.z))
    haze.position.set(delta.x * k, height, delta.z * k)
    haze.material.opacity = lit * (reduced ? 0.257 : 0.399 + 0.491 * facing)
    haze.scale.setScalar(5.97 + smooth(16, 126, distance) * (5.98 + 3.23 * facing))
    for (const { cone, glow, glint, k } of rays) {
      cone.intensity = beacon ? (reduced ? 0.066 : 0.21) * (1 - 0.73 * day) : 0
      glow.visible = beacon
      const toward = Math.max(0, k * alignment)
      glint.visible = beacon && distance > 7.8
      glint.material.opacity =
        smooth(7.8, 25, distance) *
        (1 - day * 0.712) *
        (reduced ? 0.43 : 0.93) *
        (0.54 + 0.46 * toward ** 5)
      glint.scale.setScalar(3.433 + smooth(20, 115, distance) * (2.791 + 2.533 * toward ** 5))
      glow.material.opacity = (reduced ? 0.295 : 0.654) * (0.43 + 0.54 * toward ** 6)
      glow.scale.setScalar(Math.min(7.86, 2.763 + distance * 0.063))
    }
  }
}
