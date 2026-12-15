import * as T from 'three'
import { mat, mesh, paint, random } from '../../engine/art'
import type { XYZ } from '../../engine/artwork'
import { kettle } from './housewares'
import { house, PI, smooth, tau } from './island'
import { contact, joinParts, type Craft } from './craft'
import type { Interactions } from './interact'
import type { Sections } from './sections'

const sill = new T.Vector3(-12.773, house + 0.9065, 3.59)
const stove = new T.Vector3(-8.401, house + 0.984, 5.816)

function kettleMark(p: T.Group) {
  const map = paint(192, 192, (c, w, h) => {
    const r = random(8819)
    c.clearRect(0, 0, w, h)
    for (let i = 0; i < 13; i++) {
      c.lineWidth = 0.7 + r() * 3
      c.strokeStyle = i % 3 === 0 ? '#e6ddbe2c' : '#51231243'
      c.beginPath()
      const start = tau * r()
      c.arc(96 + r() * 3, 95 + r() * 3, 73 + r() * 7, start, start + 1.6 + 3.8 * r())
      c.stroke()
    }
    c.fillStyle = '#6535205e'
    for (let i = 0; i < 57; i++) {
      const a = r() * tau,
        radius = 72 + r() * 16
      c.beginPath()
      c.arc(96 + Math.cos(a) * radius, 96 + Math.sin(a) * radius, 0.38 + r() ** 2 * 1.9, 0, tau)
      c.fill()
    }
  })
  const ring = mesh(
    p,
    new T.PlaneGeometry(0.3, 0.3),
    mat('#dfb784', 0.91, 0, { map, transparent: true, depthWrite: false }),
  )
  ring.position.copy(sill)
  ring.position.y += 0.0015
  ring.rotation.x = -PI / 2
  ring.castShadow = false
}

export function enamelKettle(parts: Sections, m: Craft, { sim, use, hand }: Interactions) {
  const l = sim.life
  const p = parts.near('廚房・琺瑯壺和窗台舊印', [-11, house + 1.12, 4], 22, 'hall')
  kettleMark(p)
  const pot = joinParts(kettle(p, m, 0, 0, 0))
  const shadow = contact(p, m, 0.41, 0.423, sill.x, sill.y + 0.002, sill.z)
  const seat = () => (l.kettleSpot === 0 ? sill : stove)
  const pos = (): XYZ => [seat().x, seat().y + 0.151, seat().z]
  const grip = new T.Vector3()
  let time = 1
  use(
    {
      id: 'kettle',
      at: pos,
      width: 0.183,
      reach: 2.28,
      zones: ['廚房'],
      cue: 'ceramic',
      label: () => (l.kettleSpot ? '把紅水壺放回窗台' : '把紅水壺挪回爐上'),
      guard: () => (l.carrying || l.pail || l.burner ? '先騰出手來。' : undefined),
      available: () => time >= 1,
    },
    () => {
      hand.use(pos(), 'pick')
      l.kettleSpot = 1 - l.kettleSpot
      l.d1_kettle_moved = true
      time = sim.player?.studio.paused ? 1 : 0
      sim.record('kettle', l.kettleSpot)
    },
  )
  function tick(dt: number) {
    time = Math.min(1, time + dt / 0.91)
    // 先抬起提把再放低至視野下方，避免讓壺從桌椅和玩家身上穿過。
    const taking = time < 0.97
    const at = taking ? (l.kettleSpot ? sill : stove) : seat()
    const turn = smooth(0.25, 0.55, time)
    pot.position.copy(at)
    pot.rotation.y = at === sill ? -0.578 : PI - 0.422
    if (taking) {
      hand.grip(grip).y -= 0.293
      pot.position.lerp(grip, turn)
      pot.position.y += 0.15 * Math.sin(PI * turn)
      pot.rotation.z = 0.11 * Math.sin(time * PI)
    } else pot.rotation.z = 0
    shadow.visible = at === sill && (!taking || turn < 0.4)
  }
  return {
    tick,
    reset() {
      time = 1
      tick(0)
    },
  }
}
