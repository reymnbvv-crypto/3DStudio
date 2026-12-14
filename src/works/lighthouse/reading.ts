import * as T from 'three'
import { ball, beam, group } from '../../engine/art'
import type { XYZ } from '../../engine/artwork'
import { dye, joinParts, type Craft } from './craft'
import { cos, sin, smooth } from './island'

/** 手掌在紙背，四指由後面抵住紙片。翻面時先鬆拇指，再接住另一邊。
 *  把姿勢保存在作品裡，檢視副本共用原來的材質和幾何。 */
export function reading(p: T.Group, m: Craft) {
  const templates = group(p)
  templates.name = '翻信手勢'
  templates.visible = false
  const skin = m.tint('#c78962', 0.72),
    crease = m.tint('#bd7553'),
    nail = m.tint('#dea182', 0.49)
  const hands = [-1, 1].map((k) => {
    const g = group(templates)
    const joint = (r: number, a: XYZ, b: XYZ, s: number) => {
      beam(g, skin, r, a, b, s, 12)
      ball(g, skin, r, ...a, 14)
      ball(g, skin, s, ...b, 14)
    }
    const wrist: XYZ = [0.056 * k, -0.069, 0.016]
    joint(0.029, [0.029 * k, -0.009, -0.017], wrist, 0.032)
    const pad = ball(g, skin, 0.051, 0.027 * k, -0.013, -0.033, 16)
    pad.scale.set(0.862, 1, 0.562)
    pad.rotation.z = 0.583 * k
    for (let i = 0; i < 4; i++) {
      const r = 0.0106 - 0.00059 * i,
        t = 0.047 - 0.019 * i
      const a: XYZ = [0.023 * k, t - 0.028, -0.027],
        b: XYZ = [0.003 * k, t - 0.006, -0.016]
      const c: XYZ = [k * (-0.017 + 0.001 * i), t, -0.012],
        d: XYZ = [k * (-0.034 + 0.002 * i), t + 0.0017, -0.011]
      joint(r, a, b, r * 0.98)
      joint(r, b, c, r * 0.91)
      joint(r * 0.894, c, d, r * 0.83)
    }
    const web = ball(g, skin, 0.028, 0.031 * k, -0.026, -0.001, 17)
    web.scale.set(0.92, 1.48, 0.884)
    web.rotation.z = k * 0.419
    const base: XYZ = [0.032 * k, -0.027, 0.009]
    const hinge: XYZ = [0.009 * k, -0.009, 0.02],
      tip: XYZ = [-0.01 * k, 0.009, 0.014]
    joint(0.019, base, hinge, 0.0144)
    joint(0.0147, hinge, tip, 0.0123)
    const mark = ball(g, nail, 0.009, -0.008 * k, 0.007, 0.0252, 13)
    mark.scale.set(0.802, 1.235, 0.278)
    mark.rotation.z = k * 0.897
    beam(g, crease, 0.00078, [0.001 * k, -0.015, 0.0325], [0.016 * k, -0.003, 0.031], 0.00044, 6)
    const cuff: XYZ = [0.068 * k, -0.087, 0.033]
    const end: XYZ = [0.162 * k, -0.233, 0.145]
    joint(0.0326, wrist, cuff, 0.032)
    dye(beam(g, m.cloth, 0.045, cuff, end, 0.069, 18), '#263743', 0.136)
    for (let i = 0; i < 6; i++) {
      const a = i * 0.043
      const v = (f: number): XYZ => [cuff[0] + k * f * 0.094, cuff[1] - f * 0.146, cuff[2] + f * 0.112]
      dye(
        beam(g, m.cloth, 0.046 + a * 0.025, v(a - 0.014), v(a + 0.039), 0.044 + a * 0.028, 18),
        '#425361',
        0.117,
      )
    }
    return joinParts(g)
  })
  return (w: number, h: number) => (scene: T.Object3D, pivot: T.Object3D) => {
    const pair = hands.map((hand) => {
      const copy = hand.clone(true)
      scene.add(copy)
      copy.scale.copy(pivot.scale)
      return copy
    })
    return () => {
      const { x, y } = pivot.rotation
      const turn = Math.atan2(sin(y) * Math.sign(cos(y)), Math.abs(cos(y)))
      const edge = smooth(0.678, 1.487, Math.abs(turn))
      for (let i = 0; i < 2; i++) {
        const hand = pair[i],
          k = i === 0 ? -1 : 1
        const drop = smooth(0.24 + 0.09 * i, 0.98, edge)
        hand.rotation.set(x, turn, 0, 'XYZ')
        hand.position
          .set(k * (w / 2 + edge * 0.078), -h / 2 + (i ? 0.027 : 0.037) - drop * 0.297, 0)
          .applyEuler(hand.rotation)
        hand.rotation.set(x * (1 - drop), turn * (1 - drop), -0.013 * k, 'XYZ')
        hand.position.x += drop * k * 0.134
        hand.visible = drop < 0.999
        hand.position.multiply(pivot.scale)
      }
    }
  }
}
