import * as T from 'three'
import { ball, beam, box, cyl, group, mat, mesh, paint, pipe } from '../../engine/art'
import type { XYZ } from '../../engine/artwork'
import { notify } from '../../store'
import { contact, joinParts, lathe, lettering, panel, ring, round, type Craft } from './craft'
import { house, PI, sin, cos, tau, smooth, ground, quay } from './island'
import type { Interactions } from './interact'
import type { Sections } from './sections'
import { clothesLine, rows } from './layout'
import { beds, fresh, water } from './routine'
import { aura } from './beacon'

function radio(parent: T.Group, m: Craft) {
  const g = group(parent, -2.724, house + 0.886, 1.53)
  g.name = '起居室・短波收音機'
  g.rotation.y = -0.167
  const p = group(g)
  for (const k of [-1, 1]) {
    box(p, m.rubber, 0.042, 0.026, 0.145, k * 0.171, 0.014, 0)
    cyl(p, m.bronze, 0.023, 0.019, k * 0.226, 0.206, 0, 12).rotation.z = PI / 2
  }
  round(p, m.dark, 0.452, 0.266, 0.186, 0, 0.158, 0, 0.025)
  panel(p, m.wood, '#85502d', 0.431, 0.248, 0.036, 0, 0.155, 0.079, 0.31)
  round(p, m.cream, 0.395, 0.22, 0.018, 0, 0.157, 0.097, 0.009)
  box(p, m.black, 0.366, 0.061, 0.018, 0, 0.216, 0.107)
  pipe(
    p,
    m.dark,
    0.012,
    [
      [-0.231, 0.203, 0],
      [-0.217, 0.357, 0],
      [-0.147, 0.377, 0],
      [0.157, 0.377, 0],
      [0.218, 0.344, 0],
      [0.231, 0.203, 0],
    ],
    20,
  )
  round(p, m.bronze, 0.202, 0.029, 0.037, 0, 0.378, 0, 0.01)
  const switchAt: XYZ = [-2.588, house + 0.997, 1.694]
  const map = paint(412, 60, (c, w, h) => {
    c.fillStyle = '#214047'
    c.fillRect(0, 0, w, h)
    c.fillStyle = '#edd390'
    c.font = '14px monospace'
    for (let i = 0; i < 75; i++) {
      c.fillRect(16 + i * 5, 27, 1, i % 5 ? 6 : 12)
      if (i % 10 === 0) c.fillText(String(76 + i * 0.5), 7 + i * 5, 21)
    }
    c.fillText('SW    /    MW       LOCAL', 23, 55)
    c.fillStyle = '#d54d38'
    c.fillRect(197, 2, 3, 54)
  })
  const face = mat('#fff9dd', 0.331, 0.091, { map, emissive: '#ffc366', emissiveMap: map })
  mesh(p, new T.PlaneGeometry(0.341, 0.052), face, 0, 0.218, 0.117)
  box(p, m.dark, 0.184, 0.114, 0.018, -0.088, 0.113, 0.103)
  for (let j = 0; j < 17; j++) box(p, m.bronze, 0.006, 0.105, 0.012, -0.17 + j * 0.0102, 0.113, 0.114)
  for (let j = 0; j < 3; j++) box(p, m.bronze, 0.176, 0.002, 0.006, -0.088, 0.083 + 0.031 * j, 0.122)
  for (let j = 0; j < 2; j++) {
    const x = 0.047 + j * 0.089
    cyl(p, m.bronze, 0.036, 0.017, x, 0.116, 0.114, 16).rotation.x = PI / 2
    cyl(p, m.black, 0.03, 0.041, x, 0.116, 0.12, 16).rotation.x = PI / 2
    box(p, m.cream, 0.004, 0.019, 0.003, x, 0.132, 0.142).rotation.z = 0.452
  }
  beam(p, m.bronze, 0.007, [0.162, 0.263, -0.06], [0.332, 0.758, -0.06], 0.003)
  ball(p, m.black, 0.007, 0.332, 0.758, -0.06, 7)
  contact(p, m, 0.679, 0.342, 0, 0, 0)
  joinParts(p)
  const light = mat('#a3431e', 0.29, 0.14, { emissive: '#ff781d' })
  ball(g, light, 0.009, 0.018, 0.173, 0.114, 12)
  const glow = aura(g, '#ff951f', 0.018, 0.173, 0.127, 0.215)
  return { g, face, light, glow, at: switchAt }
}
function pack(parent: T.Group, m: Craft) {
  const g = group(parent, -1.16, quay + 0.471, 67.36)
  g.rotation.y = 0.09
  g.name = '南碼頭・每日補給'
  round(g, m.tint('#ad7945', 0.942), 0.48, 0.224, 0.378, 0, 0.112, 0, 0.016)
  for (const k of [-1, 1]) {
    panel(g, m.lime, '#cea067', 0.244, 0.005, 0.367, k * 0.113, 0.222, 0, 0.342)
    box(g, m.tint('#f5d595'), 0.005, 0.231, 0.382, k * 0.167, 0.113, 0)
  }
  box(g, m.cream, 0.485, 0.228, 0.005, 0, 0.113, 0.021)
  for (const k of [-1, 1]) {
    const loop = ring(g, m.cream, 0.038, 0.003, k * 0.035, 0.235, 0.025, 14)
    loop.scale.z = 0.44
    loop.rotation.z = k * 0.473
  }
  lettering(g, ['COASTAL STORES', 'DRY  GOODS'], [0.265, 0.134], [0, 0.113, 0.192], '#e7d9ae', '#51452f')
  lettering(g, ['06'], [0.09, 0.069], [0.076, 0.227, -0.076], '#7a4433', '#ebdcc1').rotation.x = -PI / 2
  return joinParts(g)
}
function wateringCan(parent: T.Group, m: Craft) {
  const q = group(parent)
  q.name = '溫室・鍍鋅澆花壺'
  const zinc = m.tint('#8a9f93', 0.453, 0.42)
  lathe(
    q,
    zinc,
    [
      [0, 0],
      [0.129, 0],
      [0.137, 0.013],
      [0.136, 0.213],
      [0.131, 0.226],
      [0.124, 0.221],
      [0.13, 0.039],
      [0, 0.039],
    ],
    0,
    0,
    0,
    24,
  )
  for (const y of [0.012, 0.037, 0.176, 0.218]) ring(q, m.bronze, 0.136, 0.004, 0, y, 0, 24)
  cyl(q, m.tint('#48615e', 0.182, 0.183), 0.128, 0.012, 0, 0.158, 0, 20)
  pipe(
    q,
    zinc,
    0.011,
    [
      [0.113, 0.18, 0],
      [0.18, 0.221, 0],
      [0.184, 0.148, 0],
      [0.174, 0.089, 0],
      [0.117, 0.056, 0],
    ],
    13,
  )
  pipe(
    q,
    zinc,
    0.009,
    [
      [0, 0.203, -0.129],
      [0, 0.305, -0.088],
      [0, 0.326, 0],
      [0, 0.303, 0.083],
      [0, 0.203, 0.129],
    ],
    14,
  )
  beam(q, zinc, 0.037, [-0.091, 0.051, 0], [-0.306, 0.266, 0], 0.019)
  beam(q, m.bronze, 0.023, [-0.295, 0.255, 0], [-0.334, 0.294, 0], 0.052, 14)
  beam(q, m.brass, 0.049, [-0.334, 0.294, 0], [-0.337, 0.297, 0], 0.048, 14)
  for (let i = 0; i < 18; i++) {
    const a = (tau * i) / 18
    ball(q, m.black, 0.0025, -0.338 + 0.023 * sin(a), 0.298 + 0.023 * sin(a), 0.033 * cos(a), 5)
  }
  lettering(q, ['1 gal.'], [0.083, 0.046], [0, 0.112, 0.136], '#2a5252', '#d9cfa3')
  return joinParts(q)
}

const canRest: XYZ = [13.019, house + 0.895, 1.55]
const crops = ['番茄', '香草', '甘藍', '青蔥', '甜菜', '紅蘿蔔']

export function errands(
  parts: Sections,
  m: Craft,
  { sim, use, hand }: Interactions,
  soil: T.MeshStandardMaterial[],
) {
  const l = sim.life
  const inside = parts.near('起居室・收音機與爐具', [-1.372, house + 1, 1.742], 26)
  const set = radio(inside, m)
  use(
    {
      id: 'radio',
      at: set.at,
      width: 0.339,
      cue: 'switch',
      label: () =>
        l.radio ? '關掉收音機' : l.bulletinAt < 0 || l.d1_ruth_heard ? '打開收音機' : '開機，聽晚間播報',
    },
    () => {
      hand.use(set.at)
      l.radio = !l.radio
      sim.record('radio', l.radio)
      if (!l.radio) l.radioAt = -1
      else if (l.bulletinAt >= 0 && !l.d1_ruth_heard) sim.replay()
    },
    { object: set.g, label: '短波收音機', active: () => l.radio },
  )
  const fire: XYZ = [-0.032, house + 0.51, 3.142]
  use(
    { id: 'fire', at: fire, width: 0.472, cue: 'switch', label: () => (l.fire ? '熄滅壁爐' : '點亮壁爐') },
    () => {
      hand.use(fire)
      l.fire = !l.fire
      sim.record('fire', l.fire)
    },
  )
  const parcel = pack(parts.near('南碼頭・補給箱', [-1, quay + 0.603, 68], 35), m)
  const collect: XYZ = [-1.16, quay + 0.589, 67.36]
  use(
    {
      id: 'supply',
      label: '收下雜貨補給',
      at: collect,
      reach: 2.58,
      width: 0.256,
      available: () => l.collected < l.delivery,
    },
    () => {
      hand.use(collect, 'pick')
      l.collected = l.delivery
      sim.record('supply', l.delivery)
      notify('收下燕麥、李子果醬和咖啡。')
    },
  )
  const { x, z } = clothesLine
  const at = (): XYZ => (l.laundry ? [x, 11.547, z] : [x, 12.135, z])
  function clothes() {
    l.laundry = !l.laundry
    hand.use(at(), 'pick')
    sim.record('laundry', l.laundry)
  }
  const guard = (p: { x: number; z: number }) =>
    !l.laundry && Math.abs(p.x - x) < 2.877 && Math.abs(p.z - z) < 0.378
      ? '請退一步，留點空間掛衣服。'
      : undefined
  for (let i = -1; i <= 1; i++) {
    use(
      {
        id: 'line.' + (1 + i),
        label: () => (l.laundry ? '收下晾曬的布巾' : '重新晾起布巾'),
        at: () => [x + 1.68 * i, l.laundry ? 11.547 : 12.135, z],
        width: 0.723,
        guard,
      },
      clothes,
    )
  }
  use(
    {
      id: 'basket',
      at: [x - 2.946, 10.269, z + 0.72],
      width: 0.382,
      label: () => (l.laundry ? '將布巾收進籃子' : '把布巾晾回曬衣繩'),
      guard,
    },
    clothes,
  )

  const garden = parts.near('東院・澆花壺', canRest, 31)
  const can = wateringCan(garden, m)
  const shadow = contact(garden, m, 0.527, 0.373, ...canRest)
  const spot: XYZ = [canRest[0], canRest[1] + 0.143, canRest[2]]
  let pouring = 0
  const destination = new T.Vector3()
  function put() {
    if (!l.pail) return
    l.pail = false
    pouring = 0
    hand.use(spot, 'pick')
    sim.record('pail', false)
  }
  use(
    {
      id: 'can',
      label: () => (l.pail ? '把澆花壺放回架上' : '提起澆花壺'),
      at: spot,
      width: 0.296,
      zones: ['溫室'],
      guard: () => (l.carrying || l.burner ? '請先騰出手。' : undefined),
    },
    () => {
      if (l.pail) put()
      else {
        l.pail = true
        hand.use(spot, 'pick')
        sim.record('pail', true)
      }
    },
  )
  const plots = [[9.154, -0.391, 4.577], [11.486, -2.288, 0.96], ...rows.map(({ x, z, d }) => [x, z, d])]
  const source = new T.Vector3()
  const drops = group(garden)
  const aqua = mat('#aacbd1', 0.148, 0.177, { transparent: true, opacity: 0.713 })
  for (let i = 0; i < 43; i++) ball(drops, aqua, 0.004 + (i % 5) * 0.0005, 0, 0, 0, 5)
  for (const [i, bed] of beds.entries()) {
    const [x, z, d] = plots[i]
    const inside = i < 2
    const bottom = inside ? house : ground(x, z)
    const at = (): XYZ => {
      const feet = sim.player?.player.feet
      const s = feet ? Math.max(-d * 0.398, Math.min(d * 0.398, feet.z - z)) : 0
      const u = feet ? Math.max(-1.39, Math.min(1.39, feet.x - x)) : 0
      return [x + (i === 1 ? u : 0), bottom + 0.471, z + s]
    }
    const wet = () => fresh(l, bed)
    use(
      {
        id: 'water.' + bed,
        label: () => crops[i] + (wet() ? '・土壤濕潤' : '・澆水'),
        at,
        width: 0.679,
        reach: 2.657,
        cue: 'water',
        zones: [inside ? '溫室' : '菜園'],
        available: () => l.pail,
        guard: () => (wet() ? '泥土還濕著，晚點再來。' : undefined),
      },
      () => {
        if (!water(l, bed)) return
        pouring = 1.624
        destination.set(...at())
        sim.record('water.' + bed, true)
      },
    )
  }
  const wetSoil = new T.Color('#897c6e'),
    dry = new T.Color('#ecdfbd')
  return {
    can,
    put,
    reset() {
      pouring = 0
    },
    get angle() {
      return smooth(0, 0.37, pouring) * smooth(0, 0.49, 1.624 - pouring)
    },
    tick(dt: number, time: number) {
      const waiting = l.bulletinAt >= 0 && !l.d1_ruth_heard && l.radioAt < 0
      const glow = waiting
        ? l.reduced
          ? 0.7
          : 0.65 + 0.31 * sin(time * 2.33)
        : l.radioAt >= 0
          ? 1
          : l.radio
            ? 0.16
            : 0
      set.face.emissiveIntensity = l.radio ? 1.796 : 2.6 * glow
      set.light.emissiveIntensity = glow * 4.3
      set.glow.material.opacity = glow * 0.86
      parcel.visible = l.collected < l.delivery
      // 承載中的壺跟隨玩家穿過溫室和庭院，離開這個分區仍應看得見。
      if (l.pail && sim.player) garden.visible = true
      shadow.visible = !l.pail || !sim.player
      if (shadow.visible) {
        can.position.set(...canRest)
        can.rotation.set(0, -0.987, 0)
      }
      for (const [i, bed] of beds.entries()) {
        const watered = fresh(l, bed)
        soil[i].color.copy(watered ? wetSoil : dry)
        soil[i].roughness = watered ? 0.524 : 0.934
      }
      pouring = Math.max(0, pouring - dt)
      drops.visible = pouring > 0 && pouring < 1.295 && !!sim.player
      if (drops.visible) {
        can.localToWorld(source.set(-0.338, 0.298, 0))
        if (destination.distanceToSquared(source) > 5) {
          pouring = 0
          drops.visible = false
          return
        }
        drops.children.forEach((drop, j) => {
          const t = (time * 1.773 + j * 0.617) % 1,
            a = j * 7.621
          drop.position.copy(source).lerp(destination, t)
          drop.position.y += 0.426 * t * (1 - t)
          drop.position.x += sin(a) * (0.013 + 0.147 * t)
          drop.position.z += cos(a) * (0.019 + 0.128 * t)
          drop.scale.y = 1.73 + t
        })
      }
    },
  }
}
export type Errands = ReturnType<typeof errands>
