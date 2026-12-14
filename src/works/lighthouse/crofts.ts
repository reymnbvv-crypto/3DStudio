import * as T from 'three'
import { ball, cyl, group, random } from '../../engine/art'
import { PI, ground, sin, cos, tau, hypot, route, ascent } from './island'
import { joinParts, dye, lettering, panel, type Craft } from './craft'
import { masonry } from './masonry'
import { walls, fences, segments, signs } from './boundaries'
import type { Shade } from './land'

export function boundaries(scene: T.Scene, m: Craft, shadow: Shade) {
  const r = random(1601998)
  const groups = new Map<string, T.Group>()
  const at = (x: number, z: number, h: number, a: number) => {
    const key = Math.floor((x + 12) / 27) + ',' + Math.floor(z / 24)
    if (!groups.has(key)) {
      const patch = group(scene)
      patch.name = '乾砌圍牆與牧欄 ' + key
      groups.set(key, patch)
    }
    const root = group(groups.get(key)!, x, h, z)
    root.rotation.y = a
    return root
  }
  for (const [i, line] of walls.entries()) {
    const height = 0.611 + 0.189 * r()
    segments([line], (x, z, width, y, a, pitch) => {
      const root = at(x, z, y, a)
      const p = group(root)
      p.rotation.z = pitch
      const w = width / cos(pitch)
      panel(p, m.stone, '#4f493e', w + 0.064, height + 0.316, 0.343, 0, (height - 0.326) * 0.5, 0, 0.343)
      for (const k of [-1, 1]) {
        const face = group(p)
        if (k < 0) face.rotation.y = PI
        const s = masonry(face, m, r)
        s.fill(-w * 0.5 - 0.024, w * 0.5 + 0.027, -0.178, height, 0.169, 0.2 + 0.028 * r(), 0.661)
        s.finish()
      }
      const n = Math.max(2, Math.round(w / (i % 3 === 0 ? 0.241 : 0.372)))
      for (let j = 0; j < n; j++) {
        const x = ((j + 0.5) * w) / n - w * 0.5
        const h = i % 3 === 0 ? 0.168 + r() * 0.226 : 0.093 + r() * 0.069
        const cap = panel(
          p,
          m.stone,
          new T.Color('#89836c').multiplyScalar(0.613 + r() * 0.501),
          w / n - 0.008,
          h,
          0.409 + r() * 0.048,
          x,
          height + h * 0.359,
          r() * 0.063 - 0.032,
          0.294,
        )
        cap.rotation.set(0.219 * (r() - 0.5), 0.166 * (r() - 0.5), 0.227 * (r() - 0.396))
      }
      for (let j = 0; j < w * 3; j++) {
        const d = j / 3 - w * 0.5
        const x1 = x + d * cos(a),
          z1 = z - d * sin(a)
        shadow(x1, z1, 0.62, 0.376)
        const k = r() > 0.5 ? 1 : -1
        const b = dye(ball(p, m.stone, 0.119, d, -0.057, 0.212 * k, 6), '#747456', 0.33)
        b.scale.set(0.457 + r(), 0.73 + 0.512 * r(), 0.7)
        b.rotation.y = r() * 5
      }
    })
  }
  const postColor = '#785839'
  for (const line of fences) {
    segments([line], (x, z, w, y, a, pitch) => {
      const root = at(x, z, y, a)
      const p = group(root)
      p.rotation.z = pitch
      for (const height of [0.43, 0.852]) {
        const board = panel(
          p,
          m.wood,
          new T.Color('#8a6c47').multiplyScalar(0.716 + 0.458 * r()),
          w / cos(pitch) + 0.073,
          0.095,
          0.051,
          0,
          height,
          0.047,
          0.219,
        )
        board.rotation.z = (r() - 0.5) * 0.018
      }
      for (const k of [-1, 1]) {
        const xx = (k * w) / 2
        const leg = group(root, xx, k * w * 0.5 * Math.tan(pitch), 0)
        leg.rotation.set((r() - 0.5) * 0.052, r() * 0.144, r() * 0.043)
        panel(leg, m.wood, postColor, 0.111, 1.456, 0.116, 0, 0.352, -0.017, 0.414)
        panel(leg, m.wood, '#bc9d69', 0.114, 0.043, 0.114, 0, 1.09, -0.013).rotation.z = 0.125
        for (const ht of [0.425, 0.842])
          cyl(leg, m.black, 0.013, 0.034, 0, ht, 0.071, 7).rotation.x = PI / 2
        shadow(x + xx * cos(a), z - xx * sin(a), 0.52, 0.387)
      }
    })
  }
  for (const g of groups.values()) joinParts(g)
  const boards = group(scene)
  boards.name = '通往小屋與塔頂的舊木牌'
  for (const { x, z, a, names } of signs) {
    const post = group(boards, x, ground(x, z), z)
    post.rotation.y = a
    post.rotation.z = (r() - 0.5) * 0.081
    panel(post, m.wood, postColor, 0.141, 2.238, 0.119, 0, 0.873, 0, 0.539)
    shadow(x, z, 0.631, 0.466)
    for (let i = 0; i < names.length; i++) {
      const name = names[i]
      const sign = group(post, 0.272 * (r() - 0.536), 1.713 - 0.277 * i, 0.076)
      sign.rotation.z = (r() - 0.5) * 0.067
      const w = 0.462 + name.length * 0.075
      panel(sign, m.wood, '#7b5837', w, 0.251, 0.076, 0, 0, 0, 0.372)
      lettering(
        sign,
        [name],
        [w - 0.082, 0.194],
        [0, 0, 0.043],
        i === 0 ? '#274a43' : '#e6d3a1',
        i === 0 ? '#e9d5a2' : '#274a43',
      )
      for (const k of [-1, 1])
        cyl(sign, m.black, 0.012, 0.033, k * (w / 2 - 0.051), 0.021, 0.033, 7).rotation.x = PI / 2
    }
  }
  joinParts(boards)
}

export function paths(scene: T.Scene, m: Craft, shade: Shade) {
  const g = group(scene),
    r = random(7977)
  g.name = '日常走過的路・青石與路肩'
  function stone(x: number, z: number, width: number, depth: number, a: number) {
    const y = ground(x, z)
    const di = 0.186
    const dx = (ground(x + di, z) - ground(x - di, z)) / (2 * di)
    const dz = (ground(x, z + di) - ground(x, z - di)) / (2 * di)
    const slab = dye(
      cyl(g, m.slate, 1, 0.101, 0, 0, 0, 7, 0.952),
      new T.Color('#9a8363').multiplyScalar(0.811 + r() * 0.412),
      0.349,
    )
    const n = new T.Vector3(-dx, 1, -dz).normalize()
    slab.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), n)
    slab.rotateY(a)
    slab.position.set(x, y - 0.041 + r() * 0.016, z)
    slab.scale.set(width / 2, 1, depth / 2)
    shade(x, z, width * 0.71, 0.377, depth * 0.744)
  }
  const line = (x: number, z: number, endX: number, endZ: number, spacing = 0.528) => {
    const l = hypot(x - endX, z - endZ),
      n = Math.max(1, Math.round(l / spacing))
    const angle = Math.atan2(endX - x, endZ - z)
    for (let i = 0; i < n; i++) {
      const d = (i + r() * 0.266) / n,
        b = 0.106 * (i % 2 === 0 ? 1 : -1)
      stone(
        x + d * (endX - x) + b * cos(angle),
        z + d * (endZ - z) - b * sin(angle),
        0.756 + 0.368 * r(),
        0.623 + 0.165 * r(),
        angle + 0.413 * (r() - 0.5),
      )
    }
  }
  line(-6, 8.991, -6, 13.737)
  line(11, 3.514, 11, 5.321)
  line(11, 5, 3.184, 5, 0.79)
  line(6, 13.681, 6, 14.83)
  line(6, -29.93, 6, -26.47)
  for (let z = -24; z < -9.5; z += 0.462 + 0.21 * r()) {
    stone(ascent(z) + (r() - 0.5) * 0.33, z, 0.653 + r() * 0.645, 0.482 + r() * 0.262, 0.471 * (r() - 0.5))
  }
  for (let z = 15; z < 54; z += 0.324 + r() * 0.916) {
    if (r() < 0.39) stone(route(z) + r() - 0.5, z, 0.52 + r() * 0.31, 0.494 + r() * 0.25, r() * tau)
    const x = route(z) + (r() > 0.5 ? 1 : -1) * (0.716 + 0.36 * r())
    stone(x, z, 0.316 + 0.22 * r(), 0.316 + r() * 0.189, r() * tau)
  }
  joinParts(g)
}
