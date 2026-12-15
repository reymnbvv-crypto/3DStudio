import * as T from 'three'
import { group } from '../../engine/art'
import type { Session } from './session'
import type { Life } from './life'
import type { View } from '../../engine/artwork'
import type { Sections } from './sections'
import type { Craft } from './craft'
import { clamp, cos, sin, house, smooth, mix, tau } from './island'
import { socksBody } from './socksBody'
import { secondsSince } from './crossing'

const porchX = -5.243,
  porchZ = 7.976

function position(l: Life) {
  const t = l.d1_socks_met ? secondsSince(l, l.socksAt) : -1
  const side = l.socksWest ? -1 : 1
  const endX = side === 1 ? -1.23 : -10.08
  const run = smooth(0.63, 4.18, t)
  const x = mix(porchX, endX, run),
    z = porchZ - 0.279 * sin(run * Math.PI)
  return { t, side, endX, run, x, z }
}

// 從步行切到鏡位時仍然找得到牠，觀賞模式不觸發或重演初見。
export function portrait(l: Life): View {
  const { x, z, side, run } = position(l)
  const turn = smooth(0.42, 1, run)
  return {
    name: '襪子的白腳掌',
    eye: [x + side * mix(0.473, -1.36, turn), 10.552, z + mix(1.271, 0.778, turn)],
    at: [x, 10.318 - 0.085 * turn, z + 0.01],
    fov: 28,
  }
}

/** 初見只出現在前廊外側。沿石板內緣從柱後繞過，最後在矮牆旁回望。 */
export function socks(parts: Sections, m: Craft, sim: Session) {
  const area = parts.near('襪子・白前掌虎斑貓', [porchX, 10.3, porchZ], 23)
  const cat = group(area)
  const pose = socksBody(cat, m)
  const l = sim.life
  return (camera: T.PerspectiveCamera, time: number, dt: number) => {
    const p = camera.position
    const range = Math.hypot(p.x - porchX, p.z - porchZ)
    if (!area.visible) return
    if (
      sim.player &&
      dt > 0 &&
      !l.d1_socks_met &&
      range < 3.5 &&
      p.z > 6.54 &&
      Math.abs(p.y - house) < 2.6
    ) {
      l.d1_socks_met = true
      l.socksAt = l.minutes
      l.socksWest = p.x > porchX + 0.85
      sim.record('socks', true, 'socks')
      sim.player.save()
    }
    const { t, side, endX, run, x, z } = position(l)
    const yaw = mix(-0.167, side * 1.631, smooth(0.36, 1.17, t)) - side * 3.13 * smooth(3.81, 4.79, t)
    const height = (xx: number) => house - 0.08 - 0.08 * smooth(2.23, 2.39, Math.abs(xx + 6))
    const front = height(x + sin(yaw) * 0.147),
      rear = height(x - sin(yaw) * 0.147)
    cat.position.set(x, (front + rear) / 2, z)
    cat.rotation.y = yaw
    const stand = smooth(0.27, 0.87, t) * smooth(5.37, 4.67, t)
    const speed = smooth(0.63, 1.26, t) * smooth(4.18, 3.68, t)
    const alert = smooth(0, 0.39, t) * smooth(4.98, 3.86, t)
    const dx = p.x - x,
      dz = p.z - z
    const distance = Math.hypot(dx, dz)
    const attentive = (1 - smooth(6, 12, distance)) * (1 - smooth(0.23, 0.82, t) + smooth(3.84, 4.76, t))
    const toPlayer = Math.atan2(dx, dz) - yaw
    const glance = clamp(Math.atan2(sin(toPlayer), cos(toPlayer)), -1.01, 1.01) * attentive
    const tilt = clamp(Math.atan2(p.y - cat.position.y - 0.373, distance), -0.21, 0.65) * attentive
    const lead =
      0.77 * side * (smooth(0.14, 0.56, t) - smooth(0.36, 1.17, t)) -
      0.93 * side * (smooth(3.58, 4.19, t) - smooth(4.17, 4.75, t))
    const gait = (tau * run * Math.abs(endX - porchX)) / 0.54
    pose(time, stand, speed, gait, (rear - front) / 2, glance + lead, tilt, alert)
  }
}
