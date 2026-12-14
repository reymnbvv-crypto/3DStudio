import * as T from 'three'
import type { SceneState } from '../../engine/artwork'
import { tau, cos, sin, ball, batch, box, cyl, group, mat, mesh, paint, random } from '../../engine/art'
import { band, shaft } from '../mechanics'
import { cabinet, dialAssembly, materials, mechanism, meridian } from './frame'
import { planets, revolution } from './motion'
import { sphereMap, saturnBelt } from './surfaces'
import { polarMap } from './plates'

function halo() {
  const map = paint(256, 256, (c, w, h) => {
    const bg = c.createRadialGradient(w * 0.5, h * 0.5, 0, w * 0.5, h * 0.5, w * 0.5)
    const r = random(838)
    bg.addColorStop(0, '#fff1c8')
    bg.addColorStop(0.241, '#ffbd65ad')
    bg.addColorStop(0.305, '#ff9c4273')
    bg.addColorStop(0.46, '#ff83252e')
    bg.addColorStop(1, '#dd5b1300')
    c.fillStyle = bg
    c.fillRect(0, 0, w, h)
    c.translate(w * 0.5, h * 0.5)
    for (let i = 0; i < 168; i++) {
      c.rotate(tau * r())
      c.fillStyle = 'rgba(255,193,81,' + (0.036 + r() * 0.096) + ')'
      c.beginPath()
      c.moveTo(-0.21, 28)
      c.lineTo(0.6, 33)
      c.lineTo(0, 40 + r() ** 2 * 34)
      c.fill()
    }
  })
  const sprite = new T.Sprite(
    new T.SpriteMaterial({ map, transparent: true, blending: T.AdditiveBlending, depthWrite: false }),
  )
  sprite.name = '日冕'
  sprite.scale.setScalar(4.6)
  sprite.raycast = () => {}
  return sprite
}

function system(parent: T.Object3D, m: ReturnType<typeof materials>, mini: boolean) {
  const { brass, bronze, steel, pale, midnight } = m
  const head = group(parent)
  head.name = '中央軸與八組行星臂'
  const center = group(head)
  center.name = '恆星燈'
  center.position.y = 1.54
  const lightMap = sphereMap(8, mini)
  const lightSurface = mat('#ffbe6a', 0.36, 0.16, {
    map: lightMap,
    emissive: '#ffac62',
    emissiveMap: lightMap,
    emissiveIntensity: 2.7,
  })
  const sun = ball(center, lightSurface, 0.551, 0, 0, 0, mini ? 20 : 72)
  sun.name = '太陽'
  sun.castShadow = false
  const glow = halo()
  center.add(glow)
  const lamp = mini ? null : new T.PointLight('#ffb653', 17.3, 7, 2)
  if (lamp) {
    lamp.name = '恆星核心'
    center.add(lamp)
  }
  const spindle = group(head)
  spindle.name = '中軸'
  cyl(spindle, bronze, 0.127, 1.2, 0, 0.55, 0, mini ? 16 : 48)
  for (let i = 0; i < 6; i++)
    cyl(spindle, i % 2 ? pale : brass, 0.21 - 0.015 * i, 0.033, 0, 0.824 + i * 0.035, 0, mini ? 16 : 48)
  band(spindle, brass, 0.107, 0.396, 0.064, 0.065, mini ? 24 : 72)
  if (!mini)
    for (let i = 0; i < 12; i++)
      ball(spindle, pale, 0.026, 0.329 * sin((i * tau) / 12), 0.103, 0.329 * cos((i * tau) / 12), 8)
  batch(spindle)
  const arms = planets.map((planet, i) => {
    const a = group(head)
    a.name = planet.name + '傳動臂'
    const { orbit: d, radius: r, tilt } = planet
    const h = planet.altitude - 1.25
    const y = 0.151 + (7 - i) * 0.09
    const metal = i % 2 === 0 ? brass : bronze
    const axis = group(a)
    cyl(axis, metal, 0.238 + i * 0.005, 0.077, 0, y, 0, mini ? 16 : 40)
    cyl(axis, pale, 0.248 + i * 0.005, 0.012, 0, y + 0.03, 0, mini ? 16 : 40)
    box(axis, metal, 0.067, 0.058, d + 0.44, 0, y, (d - 0.44) / 2)
    if (!mini) {
      box(axis, pale, 0.021, 0.006, d - 0.24, 0, y + 0.029, (d + 0.24) / 2)
      cyl(axis, midnight, 0.067, 0.081, 0, y, -0.465, 20)
      cyl(axis, pale, 0.049, 0.095, 0, y, -0.465, 16)
    }
    const l = h - y - r * 0.84
    shaft(axis, brass, metal, i < 4 ? 0.025 : 0.034, 0, y + l / 2, d, l, mini ? 8 : 16)
    cyl(axis, metal, 0.073, 0.106, 0, y, d, mini ? 10 : 26)
    cyl(axis, pale, 0.049, 0.135, 0, y, d, mini ? 10 : 22)
    const holder = group(a, 0, h, d)
    holder.rotation.z = tilt
    if (i === 5) holder.rotation.set(0, -1.05, tilt, 'YXZ')
    const map = sphereMap(i, mini)
    const surface = mat('#fff4e6', 0.43, 0.095, { map })
    const body = ball(holder, surface, r, 0, 0, 0, mini ? 16 : r < 0.16 ? 36 : 56)
    body.name = surface.name = planet.name
    if (!mini) for (const sign of [-1, 1]) ball(holder, steel, 0.018, 0, r * sign, 0, 10)
    if (i === 5) {
      const ring = polarMap(0.332, 0.514, mini ? 40 : 136)
      const uv = ring.attributes.uv
      for (let j = 0; j < uv.count; j++) uv.setXY(j, uv.getY(j), 0.5)
      const rings = mesh(
        holder,
        ring,
        mat('#fff4e0', 0.47, 0.25, {
          map: saturnBelt(),
          transparent: true,
          side: T.DoubleSide,
          depthWrite: false,
        }),
      )
      rings.rotation.x = -Math.PI / 2
      rings.castShadow = false
      rings.name = '土星環'
    }
    let luna: T.Group | undefined
    if (i === 2) {
      luna = group(a, 0, h, d)
      luna.name = '月相儀'
      cyl(luna, brass, 0.012, 0.247, 0.153, -0.211, 0, 8).rotation.z = Math.PI / 2
      cyl(luna, brass, 0.012, 0.21, 0.287, -0.108, 0, 8)
      ball(
        luna,
        mat('white', 0.783, 0.013, { map: sphereMap(9, mini) }),
        0.049,
        0.287,
        0,
        0,
        mini ? 10 : 28,
      ).name = '月球'
      batch(luna)
    }
    batch(axis)
    return { a, body, luna }
  })
  function update(time: number, on: boolean) {
    sun.rotation.y = time * 0.047
    lightSurface.emissiveIntensity = on ? 2.35 : 0
    if (lamp) lamp.intensity = on ? 7.51 : 0
    glow.visible = on
    arms.forEach(({ a, body, luna }, i) => {
      a.rotation.y = revolution(i, time)
      body.rotation.y =
        (i === 2 ? 0.93 : i === 4 ? -0.79 : 0) + time * (i === 1 || i === 6 ? -0.25 : 0.166 + 0.012 * i)
      if (luna) luna.rotation.y = 0.568 + time * 0.88
    })
  }
  return { update, arms, sun, head }
}
export function orrery(parent: T.Object3D, mini = false) {
  const root = group(parent)
  root.name = '星軌儀'
  const m = materials()
  const base = cabinet(root, m, mini)
  const { g: drive, update: turn } = mechanism(root, m, mini)
  const { dial, cover } = dialAssembly(root, m, mini)
  const { head, sun, update: orbit, arms } = system(root, m, mini)
  const arc = meridian(root, m, mini)
  const shaft = cyl(root, m.brass, 0.125, 1, 0, 1, 0, mini ? 16 : 48)
  const state = {
    running: true,
    direction: false,
    speed: 1,
    opened: false,
    lit: true,
    ring: true,
    glass: true,
    angle: 0,
  }
  let lift = 0
  function tick(dt: number) {
    if (state.running) state.angle += dt * state.speed * (state.direction ? -1 : 1)
    const to = state.opened ? 1 : 0
    lift = T.MathUtils.clamp(lift + Math.sign(to - lift) * dt * 0.87, 0, 1)
    const eased = T.MathUtils.smootherstep(lift, 0, 1)
    drive.position.y = 0.906 + 0.256 * eased
    dial.position.y = arc.position.y = head.position.y = 1.25 + eased * 1.164
    shaft.position.y = (0.737 + head.position.y) / 2
    shaft.scale.y = head.position.y - 0.737
    cover.visible = state.glass
    arc.visible = state.ring
    orbit(state.angle, state.lit)
    turn(state.angle)
  }
  const save = (exact = false) => ({ ...state, ...(exact ? { lift } : {}) })
  const restore = (s: SceneState) => {
    state.opened = s.opened === true
    state.running = s.running !== false
    state.direction = s.direction === true
    state.lit = s.lit !== false
    state.glass = s.glass !== false
    state.ring = s.ring !== false
    state.speed =
      typeof s.speed === 'number' && Number.isFinite(s.speed) ? T.MathUtils.clamp(s.speed, 0.125, 8) : 1
    state.angle = typeof s.angle === 'number' && Number.isFinite(s.angle) ? s.angle : 0
    lift =
      typeof s.lift === 'number' && Number.isFinite(s.lift)
        ? T.MathUtils.clamp(s.lift, 0, 1)
        : Number(state.opened)
    tick(0)
  }
  tick(0)
  return { root, base, arc, sun, dial, head, cover, drive, arms, state, tick, save, restore }
}
