import * as T from 'three'
import { ball, beam, box, cyl, group, mat, pipe } from '../../engine/art'
import type { XYZ } from '../../engine/artwork'
import { joinParts, lettering, panel, ring, round, type Craft } from './craft'
import { house, PI, sin, smooth } from './island'
import type { Sections } from './sections'
import type { Interactions } from './interact'

/** 老式瓷座撥桿和褐色膠木底板。兩個開關控制同一盞廚房燈。 */
function toggle(parent: T.Group, m: Craft, at: XYZ) {
  const p = group(parent, ...at)
  p.rotation.y = PI
  p.name = '廚房雙控開關'
  const plate = group(p)
  round(plate, m.dark, 0.174, 0.229, 0.041, 0, 0, -0.045, 0.019)
  round(plate, m.cream, 0.153, 0.216, 0.032, 0, 0, -0.024, 0.012)
  cyl(plate, m.bronze, 0.047, 0.028, 0, 0, 0, 20).rotation.x = PI / 2
  cyl(plate, m.brass, 0.033, 0.044, 0, 0, 0.008, 20).rotation.x = PI / 2
  for (const k of [-1, 1]) {
    cyl(plate, m.bronze, 0.006, 0.009, 0, 0.088 * k, -0.004, 9).rotation.x = PI / 2
    box(plate, m.black, 0.0015, 0.009, 0.003, 0, 0.088 * k, 0).rotation.z = k * 0.627
  }
  lettering(plate, ['LIGHT'], [0.083, 0.026], [0, 0.063, -0.006], '#f2e3c8', '#393127')
  pipe(
    plate,
    m.cream,
    0.014,
    [
      [0, 0.096, -0.053],
      [0, 0.159, -0.067],
      [0, 0.218, -0.116],
      [0, 1.53, -0.116],
    ],
    11,
  )
  joinParts(plate)
  const lever = group(p)
  beam(lever, m.brass, 0.009, [0, 0, 0], [0, 0, 0.079])
  ball(lever, m.black, 0.019, 0, 0, 0.077, 10)
  const mark = mat('#bc7041', 0.311, 0.334, { emissive: '#ffd279' })
  cyl(lever, mark, 0.006, 0.006, 0, 0, 0.096, 9).rotation.x = PI / 2
  return {
    p,
    at,
    update(on: boolean) {
      lever.rotation.x = on ? -0.658 : 0.658
      mark.emissiveIntensity = on ? 3 : 0.16
    },
  }
}
function keyring(parent: T.Group, m: Craft) {
  const keys = group(parent)
  keys.name = '值班鑰匙與編號牌'
  ring(keys, m.brass, 0.032, 0.003, 0, 0, 0, 24).rotation.x = 0
  for (const k of [-1, 1]) {
    const g = group(keys, 0.012 * k, -0.031, k * 0.008)
    g.rotation.z = k * 0.317
    const metal = k === 1 ? m.brass : m.tint('#998775', 0.286, 0.62)
    ring(g, metal, 0.017, 0.004, 0, -0.011, 0, 16).rotation.x = 0
    cyl(g, metal, 0.005, 0.086, 0, -0.068, 0, 12)
    for (let j = 0; j < 4; j++) {
      const w = [0.011, 0.016, 0.008, 0.022][k > 0 ? j : 3 - j]
      box(g, metal, w, 0.005, 0.005, 0.5 * w * k, -0.087 - j * 0.006, 0)
    }
    for (const y of [-0.034, -0.042, -0.081]) ring(g, metal, 0.006, 0.0017, 0, y, 0, 10)
  }
  const tag = group(keys, -0.021, -0.019, 0.012)
  tag.rotation.z = -0.41
  ring(tag, m.bronze, 0.007, 0.002, 0, -0.004, 0, 12).rotation.y = PI / 2
  round(tag, m.blue, 0.041, 0.069, 0.007, 0, -0.044, 0, 0.003)
  cyl(tag, m.brass, 0.004, 0.011, 0, -0.017, 0, 9).rotation.x = PI / 2
  lettering(tag, ['02'], [0.034, 0.027], [0, -0.049, 0.0041], '#d7c89a', '#264046')
  return joinParts(keys)
}

export function latches(parts: Sections, m: Craft, { sim, use, hand }: Interactions) {
  const l = sim.life
  const area = parts.near('玄關・鑰匙與燈座', [-6.541, house + 1.39, 6.194], 20)
  const switches = [-4.977, -9.277].map((x) => toggle(area, m, [x, house + 1.39, 6.197]))
  switches.forEach(({ p, at }, i) => {
    use(
      {
        id: i ? 'stoveLight' : 'lamp',
        at,
        cue: 'switch',
        width: 0.256,
        reach: 2.237,
        zones: ['起居室', '廚房'],
        label: () => (l.lamp ? '關掉廚房燈' : '打開廚房燈'),
      },
      () => {
        hand.use(at)
        l.lamp = !l.lamp
        sim.record('lamp', l.lamp)
      },
      i === 0 ? { object: p, label: '廚房燈', active: () => l.lamp } : undefined,
    )
  })
  const x = -4.21,
    y = house + 1.45
  const plaque = group(area, x, y, 6.211)
  plaque.rotation.y = PI
  panel(plaque, m.wood, '#714533', 0.526, 0.241, 0.047, 0, 0, 0, 0.335)
  lettering(plaque, ['STATION  KEYS'], [0.29, 0.053], [0, 0.065, 0.024], '#dcc396', '#564027')
  for (const k of [-1, 1]) {
    cyl(plaque, m.brass, 0.009, 0.01, k * 0.233, 0.076, 0.024, 12).rotation.x = PI / 2
  }
  for (let j = -1; j < 2; j++) {
    const u = j * 0.163
    cyl(plaque, m.bronze, 0.023, 0.017, u, -0.024, 0.024, 14).rotation.x = PI / 2
    pipe(
      plaque,
      m.brass,
      0.006,
      [
        [u, -0.02, 0.026],
        [u, -0.051, 0.047],
        [u, -0.052, 0.083],
        [u, -0.019, 0.095],
      ],
      9,
    )
    ball(plaque, m.brass, 0.01, u, -0.016, 0.095, 9)
  }
  joinParts(plaque)
  const keys = keyring(area, m)
  const hook = new T.Vector3(x, y - 0.082, 6.144)
  const at: XYZ = [x, y - 0.103, 6.131]
  const end = new T.Vector3()
  let time = 1
  use(
    {
      id: 'key',
      at,
      width: 0.308,
      cue: 'keys',
      zones: ['起居室'],
      label: () => (l.key ? '掛回值班鑰匙' : '取下值班鑰匙'),
      guard: () => (l.carrying || l.pail || l.burner ? '先放下手裡的東西。' : undefined),
    },
    () => {
      time = 0
      l.key = !l.key
      hand.use(() => [at[0], at[1] + 0.079 * sin(PI * smooth(0.169, 0.629, time)), at[2] - 0.061], 'pick')
      sim.record('key', l.key)
    },
  )
  return {
    reset() {
      time = 1
    },
    tick(dt: number) {
      for (const s of switches) s.update(l.lamp)
      time = Math.min(1, time + dt / 0.91)
      const t = l.key ? smooth(0.265, 0.487, time) : 1 - smooth(0.186, 0.395, time)
      keys.visible = !l.key || time < 0.916
      keys.rotation.set(0.143 * sin(time * PI), PI, 0.206 * sin(time * PI * 3))
      keys.position.copy(hook).lerp(hand.grip(end), t)
      keys.position.y += 0.053 * sin(PI * t)
      keys.position.z -= 0.056 * sin(PI * t)
    },
  }
}
