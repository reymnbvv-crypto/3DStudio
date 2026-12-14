import * as T from 'three'
import { ball, beam, box, cyl, group, mat, pipe } from '../../engine/art'
import type { XYZ } from '../../engine/artwork'
import { notify } from '../../store'
import { contact, joinParts, lathe, ring, round, type Craft } from './craft'
import { plume } from './breeze'
import { china } from './housewares'
import { house, smooth, PI, clamp, sin } from './island'
import { coffeeName, warmth } from './life'
import {
  anchor,
  brewing,
  drink,
  setDown,
  spots,
  stove,
  surface,
  take,
  vessel,
  type Vessel,
} from './routine'
import type { Interactions } from './interact'
import type { Sections } from './sections'

function pitcher(p: T.Group, m: Craft) {
  const milk = group(p)
  lathe(
    milk,
    m.porcelain,
    [
      [0, 0.001],
      [0.047, 0.001],
      [0.057, 0.006],
      [0.066, 0.045],
      [0.065, 0.082],
      [0.048, 0.119],
      [0.049, 0.165],
      [0.056, 0.193],
      [0.053, 0.197],
      [0.046, 0.19],
      [0.044, 0.128],
      [0.042, 0.021],
      [0, 0.021],
    ],
    0,
    0,
    0,
    25,
  )
  for (const h of [0.01, 0.118, 0.124, 0.188])
    ring(milk, m.sage, h < 0.014 ? 0.055 : h > 0.15 ? 0.053 : 0.049, 0.002, 0, h, 0)
  pipe(
    milk,
    m.porcelain,
    0.009,
    [
      [0.049, 0.163, 0],
      [0.086, 0.17, 0],
      [0.103, 0.14, 0],
      [0.092, 0.091, 0],
      [0.059, 0.072, 0],
    ],
    13,
  )
  for (const k of [-1, 1])
    beam(milk, m.porcelain, 0.007, [-0.039, 0.173, 0.024 * k], [-0.079, 0.199, 0], 0.006)
  for (let i = -2; i <= 2; i++) {
    const f = group(milk)
    f.rotation.y = 0.659 * i
    box(f, m.sage, 0.008, 0.018, 0.003, 0, 0.069, 0.065).rotation.z = 0.684
    ball(f, m.blue, 0.003, 0, 0.082, 0.064, 7)
  }
  return joinParts(milk)
}
const cooker: XYZ = [-8.929, house + 0.985, 5.846]
const brown = '#462413'
function moka(p: T.Group, m: Craft) {
  const maker = group(p, ...cooker)
  maker.name = '八角摩卡壺'
  const metal = m.tint('#bdbaa9', 0.293, 0.557)
  const pot = group(maker)
  cyl(pot, metal, 0.091, 0.103, 0, 0.053, 0, 8, 0.073)
  cyl(pot, m.black, 0.074, 0.013, 0, 0.109, 0, 8)
  cyl(pot, metal, 0.061, 0.026, 0, 0.126, 0, 8, 0.075)
  cyl(pot, metal, 0.076, 0.108, 0, 0.192, 0, 8, 0.083)
  cyl(pot, metal, 0.086, 0.021, 0, 0.251, 0, 8, 0.021)
  cyl(pot, m.black, 0.023, 0.028, 0, 0.274, 0, 8, 0.028)
  cyl(pot, m.brass, 0.014, 0.019, 0, 0.065, -0.086, 10).rotation.x = PI / 2
  beam(pot, metal, 0.027, [-0.061, 0.18, 0], [-0.105, 0.248, 0], 0.018, 6)
  round(pot, m.black, 0.101, 0.023, 0.023, 0.108, 0.212, 0, 0.008).rotation.z = -0.158
  pipe(
    pot,
    m.black,
    0.014,
    [
      [0.148, 0.207, 0],
      [0.158, 0.192, 0],
      [0.147, 0.145, 0],
      [0.127, 0.083, 0],
    ],
    11,
  )
  joinParts(pot)
  const burner = mat('#451914', 0.43, 0.56, { emissive: '#ff4b04' })
  const eye = group(p, ...cooker)
  for (let i = 0; i < 3; i++) ring(eye, burner, 0.147 - 0.031 * i, 0.007, 0, -0.006, 0, 24)
  joinParts(eye)
  const steam = plume(maker, [-0.106, 0.259, 0])
  const pour = cyl(p, m.tint(brown, 0.223), 0.004, 1, 0, 0, 0, 7)
  const source = new T.Vector3(),
    end = new T.Vector3()
  const grip = { left: new T.Vector3(), right: new T.Vector3(), amount: 0 }
  const heading = new T.Euler(0, 0, 0, 'YXZ')
  const dest = new T.Vector3(),
    handOffset = new T.Vector3()
  const rest = new T.Vector3(...cooker)
  const up = new T.Vector3(0, 1, 0)
  return (time: number, f: number, camera: T.PerspectiveCamera, cup: T.Group, playing: boolean) => {
    eye.visible = f >= 0
    const a = smooth(0.242, 0.475, f) * (1 - smooth(0.827, 0.987, f))
    const tilt = smooth(0.415, 0.56, f) * (1 - smooth(0.764, 0.856, f))
    burner.emissiveIntensity = 1.533 * (1 - smooth(0.27, 0.446, f))
    maker.position.copy(rest)
    maker.rotation.set(0, 0.049, 0.827 * tilt, 'YXZ')
    if (playing && f >= 0.122) {
      const { x, y } = heading.setFromQuaternion(camera.quaternion, 'YXZ')
      const v = clamp(-x, -0.157, 0.72)
      const h = -0.206 - 0.303 * v
      const d = -0.489 + 0.056 * v
      const pose = (out: T.Vector3, i: number, j: number) =>
        out.set(i, j, d).applyAxisAngle(up, y).add(camera.position)
      pose(dest, 0.151, h)
      maker.position.lerp(dest, a)
      maker.rotation.y = 0.049 + a * Math.atan2(sin(y - 0.049), Math.cos(y - 0.049))
      pose(dest, -0.109, h - 0.173)
      cup.position.lerp(dest, a)
      cup.rotation.y = PI + a * y
      grip.amount = smooth(0.132, 0.331, f) * (1 - smooth(0.906, 1, f))
      handOffset.set(0, 0, 0.089).applyAxisAngle(up, y)
      grip.right.copy(maker.localToWorld(source.set(0.15, 0.15, 0))).add(handOffset)
      grip.right.x += 0.024 * Math.cos(y)
      grip.right.z -= 0.024 * sin(y)
      grip.left.copy(cup.localToWorld(source.set(0.104, 0.056, 0))).add(handOffset)
    } else {
      grip.amount = 0
      maker.position.set(rest.x - 0.368 * a, rest.y + 0.244 * a, rest.z - 0.148 * a)
    }
    pour.visible = f > 0.526 && f < 0.794
    if (pour.visible) {
      maker.localToWorld(source.set(-0.105, 0.248, 0))
      cup.localToWorld(end.set(0, 0.016 + 0.073 * smooth(0.511, 0.799, f), 0))
      pour.position.copy(end).lerp(source, 0.5)
      pour.scale.y = source.sub(end).length()
      pour.quaternion.setFromUnitVectors(up, source.normalize())
    }
    steam(time, f < 0 ? 0 : smooth(0, 0.23, f) * 0.94)
    return grip.amount > 0 ? grip : undefined
  }
}

export function coffee(scene: T.Scene, parts: Sections, m: Craft, { sim, use, hand }: Interactions) {
  const l = sim.life
  const area = parts.near('咖啡・八角壺與爐圈', cooker, 22)
  const brew = moka(area, m)
  const coffee = m.tint(brown, 0.173, 0.036)
  const root = group(scene)
  root.name = '隨身器物'
  const cup = china(root, m, 0, 0, 0, m.blue, false)
  cup.name = '藍花瓷杯'
  joinParts(cup)
  const liquid = group(cup)
  cyl(liquid, coffee, 0.043, 0.003, 0, 0, 0, 24)
  ring(liquid, m.tint('#925520'), 0.041, 0.0018, 0, 0.001, 0, 21)
  for (let j = 0; j < 13; j++) {
    const a = 0.07 * j + 0.77
    ball(
      liquid,
      m.tint('#cb9559'),
      0.0013 * (1 + 0.4 * sin(j * 5)),
      0.039 * sin(a),
      0.001,
      0.039 * Math.cos(a),
      6,
    )
  }
  joinParts(liquid)
  const steam = plume(cup, [0, 0.093, 0])
  const jug = pitcher(root, m)
  jug.name = '青藤紋奶壺'
  const objects = { cup, jug }
  const names = { cup: '藍花瓷杯', jug: '奶壺' }
  const shadows = {
    cup: contact(root, m, 0.235, 0.208, 0, 0, 0),
    jug: contact(root, m, 0.272, 0.241, 0, 0, 0),
  }
  let moving: { item: Vessel; t: number; from: T.Vector3; taking: boolean } | undefined
  let sipping = 0
  const poseName = (id: Vessel) => (id === 'cup' ? coffeeName(l) : names[id])
  const target = () => vessel(l) ?? 'cup'
  for (const item of ['cup', 'jug'] as const) {
    use(
      {
        id: item,
        label: () => '拿起' + poseName(item),
        at: () => anchor(l, item),
        cue: 'ceramic',
        width: 0.185,
        reach: 2.035,
        available: () => !l.carrying && !l.burner && !l.pail,
      },
      () => {
        if (!take(l, item)) return
        hand.use(anchor(l, item), 'pick')
        moving = { item, t: 0, from: objects[item].position.clone(), taking: true }
        sim.record(item + '.take', l[item])
      },
    )
  }
  for (const [index, spot] of spots.entries()) {
    use(
      {
        id: 'place.' + spot.id,
        at: () => {
          const [x, y, z] = spot[target()]
          return [x, y + 0.069, z]
        },
        width: 0.336,
        reach: 2.32,
        cue: 'ceramic',
        label: () => '放在' + spot.name,
        available: () => !!l.carrying,
      },
      () => {
        const item = target()
        if (!setDown(l, index)) return
        hand.use(anchor(l, item), 'pick')
        moving = { item, t: 0, from: objects[item].position.clone(), taking: false }
        sim.record(item + '.place', index)
      },
    )
  }
  use(
    {
      id: 'coffee',
      at: [cooker[0], cooker[1] + 0.126, cooker[2]],
      width: 0.313,
      reach: 2.25,
      cue: 'switch',
      label: () => (l.burner ? '停止沖煮' : '沖一杯咖啡'),
      guard: () => {
        if (l.burner) return
        if (l.coffee >= 0) return '杯裡還有' + coffeeName(l) + '，喝完再沖吧。'
        if (l.pail || l.carrying === 2) return '先把壺放好。'
        if (!l.carrying && l.cup) return '請帶空杯過來。杯子在' + surface(l, 'cup').name + '。'
      },
    },
    () => {
      if (!stove(l)) return
      moving = undefined
      hand.use([cooker[0], cooker[1] - 0.218, cooker[2] - 0.414])
      sim.record('stove', l.burner)
    },
  )
  function sip() {
    if (!drink(l)) return
    hand.use([0, 0, 0], 'drink')
    moving = undefined
    sipping = 1.36
    sim.record('drink', true)
  }
  function cancel() {
    const item = target()
    if (!setDown(l)) return
    moving = undefined
    hand.use(anchor(l, item), 'pick')
    sim.record(item + '.return', l[item])
    notify('已把' + names[item] + '放回' + surface(l, item).name + '。')
  }
  function reset() {
    moving = undefined
    sipping = 0
  }
  const center = new T.Vector3()
  const nearStove = (camera: T.Camera) => {
    const x = cooker[0] - camera.position.x,
      z = cooker[2] - camera.position.z
    const direction = camera.getWorldDirection(center)
    return x * x + z * z <= 2.35 ** 2 && x * direction.x + z * direction.z >= -0.06
  }
  return {
    sip,
    cancel,
    reset,
    tick(camera: T.PerspectiveCamera, time: number, dt: number, can: T.Object3D, watering: number) {
      // 轉身離開或改到其他地點時，停止手沖，讓壺與空杯留在原本的檯面。
      if (sim.player && l.burner && !sim.player.reading && !nearStove(camera)) {
        stove(l)
        sim.record('stove', false)
        sim.player.save()
        notify('離開爐邊時已關火。壺和空杯放回檯面了。')
      }
      const f = l.burner ? clamp((l.minutes - l.brewAt) / brewing) : -1
      if (l.burner) {
        cup.position.set(...spots[0].cup)
        cup.rotation.set(0, PI, 0)
      }
      const pouring = brew(time, f, camera, cup, !!sim.player)
      sipping = sim.player?.studio.paused ? 0 : Math.max(0, sipping - dt)
      liquid.visible = l.coffee >= 0 || sipping > 0.678 || f > 0.511
      liquid.position.y = l.burner ? 0.016 + 0.073 * smooth(0.511, 0.799, f) : 0.088
      liquid.rotation.x = -0.76 * sin((PI * sipping) / 1.36)
      steam(time, warmth(l) * 1.08)
      const held = sim.player ? vessel(l) : undefined
      hand.tick(camera, dt, l.pail ? can : held && objects[held], pouring, watering)
      for (const id of ['cup', 'jug'] as const) {
        const o = objects[id],
          shadow = shadows[id]
        const spot = surface(l, id)
        center.set(...spot[id])
        if (id !== held && !(id === 'cup' && l.burner)) {
          o.position.copy(center)
          o.rotation.set(0, spot.rotation, 0)
        }
        shadow.visible = held !== id && moving?.item !== id && !(id === 'cup' && pouring)
        if (shadow.visible) {
          shadow.position.copy(center).y += 0.003
          shadow.position.x += 0.017
        }
        if (moving?.item === id) {
          moving.t += sim.player?.studio.paused ? 1 : dt
          const u = moving.t
          if (u >= 0.724) moving = undefined
          else {
            const v = moving.taking ? smooth(0.182, 0.66, u) : smooth(0.014, 0.422, u)
            o.position.lerp(moving.from, 1 - v)
            o.position.y += sin(PI * v) * 0.104
          }
        }
        o.visible = camera.position.distanceToSquared(o.position) < 26 ** 2
        shadow.visible &&= o.visible
      }
    },
  }
}
export type Coffee = ReturnType<typeof coffee>
