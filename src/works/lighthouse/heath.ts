import * as T from 'three'
import { group, instances, paint, random } from '../../engine/art'
import { partition } from '../../engine/regions'
import { crossed } from '../../nature/foliage'
import { sway } from '../../nature/garden'
import type { Outdoors } from '../../nature/outdoors'
import { cos, ground, openGround, path, sin, slope, smooth, tau, hypot } from './island'
import type { land, Shade } from './land'

type LOD = ReturnType<typeof land>['lod']
type Tuft = [number, number, number, number, number, number]
const shade = (hex: string) => new T.Color(hex)
const grass = shade('#687336'),
  dry = shade('#bba354'),
  deep = shade('#4b592b'),
  summer = shade('#9ca64c')
const pink = shade('#963e71'),
  violet = shade('#94577b'),
  gorse = shade('#ecb433')

/** 同一叢的每片葉尖各自向外彎。紋理縱座標亦是受風權重，根部不動。 */
function blades(num: number, seed: number) {
  const rand = random(seed)
  const v: number[] = [],
    normals: number[] = [],
    idx: number[] = [],
    uv: number[] = [],
    hue: number[] = []
  for (let i = 0; i < num; i++) {
    const a = tau * (i / num + rand() * 0.127),
      r = 0.514 * rand()
    const x = sin(a) * r,
      z = cos(a) * r
    const rise = (0.62 + rand() * 0.68) * (1 - 0.45 * r)
    const bend = 0.164 + rand() * 0.47
    const width = (0.029 + 0.052 * rand()) * (num <= 4 ? 1.92 : 1)
    const n = v.length / 3
    const k = 0.8 + rand() * 0.33
    for (let j = 0; j < 3; j++) {
      const t = j === 0 ? 0 : j === 1 ? 0.537 : 1
      const dx = x + bend * sin(a) * t * t,
        dz = z + bend * cos(a) * t * t
      const y = t * rise - 0.076
      const bright = [0.312, 0.933, 1.54][j] * k
      for (let s = 0; s < (j === 2 ? 1 : 2); s++) {
        const d = width * (1 - t) * (s === 0 ? -1 : 1)
        v.push(dx + d * cos(a), y, dz - d * sin(a))
        normals.push(0.19 * sin(a), 0.95, 0.19 * cos(a))
        uv.push(s, t)
        hue.push(bright * (0.95 + 0.16 * t), bright, bright * (0.93 - 0.11 * t))
      }
    }
    idx.push(n, n + 1, n + 3, n, n + 3, n + 2, n + 2, n + 3, n + 4)
  }
  const g = new T.BufferGeometry()
  for (const [name, data, size] of [
    ['position', v, 3],
    ['normal', normals, 3],
    ['uv', uv, 2],
    ['color', hue, 3],
  ] as const)
    g.setAttribute(name, new T.Float32BufferAttribute(data, size))
  g.setIndex(idx)
  return g
}

function blossoms(type: 'heather' | 'gorse' | 'daisy' | 'seed') {
  const r = random({ heather: 3271, gorse: 2021, daisy: 661, seed: 312 }[type])
  return paint(288, 288, (c, w, h) => {
    c.lineCap = 'round'
    for (let i = 0; i < (type === 'seed' ? 16 : 38); i++) {
      const x = w * (0.27 + 0.46 * r()),
        end = x + (x - w / 2) * 0.637 + (r() - 0.46) * 72
      const y = h * (0.081 + 0.61 * r())
      const base = r() < 0.5 ? '#454e24' : '#726f36'
      c.lineWidth = type === 'seed' ? 1.6 : 3 + r() * 3.1
      c.strokeStyle = base
      c.beginPath()
      c.moveTo(x, h)
      c.quadraticCurveTo(x + 0.29 * (end - x), y, end, y)
      c.stroke()
      if (type === 'seed') {
        c.strokeStyle = r() < 0.5 ? '#e9c470' : '#c69953'
        c.lineWidth = 2 + r() * 2
        for (let j = 0; j < 7; j++) {
          c.beginPath()
          c.moveTo(end - j * 1.37, y + j * 3)
          c.lineTo(end + 2.7 - j * 1.37, y - 7 + j * 3)
          c.stroke()
        }
        continue
      }
      for (let j = 0; j < 11; j++) {
        const t = r() * 0.82
        const xx = x + (1 - t) * (end - x)
        c.fillStyle = r() > 0.6 ? '#70833d' : '#4c6331'
        c.beginPath()
        c.ellipse(xx, y + t * (h - y), 1.57 + r() * 3, 5 + r() * 11, (r() - 0.5) * 2, 0, tau)
        c.fill()
      }
      if (type === 'daisy' && i % 3 === 0) {
        for (let k = 0; k < 6; k++) {
          const a = (k * tau) / 6
          c.fillStyle = '#f6ebc8'
          c.beginPath()
          c.ellipse(end + 5 * cos(a), y + 5 * sin(a), 5, 2, a, 0, tau)
          c.fill()
        }
        c.fillStyle = '#efa531'
        c.beginPath()
        c.arc(end, y, 3, 0, tau)
        c.fill()
      } else if (type !== 'daisy') {
        const base = type === 'gorse' ? gorse : r() > 0.6 ? pink : violet
        for (let j = 0; j < 13; j++) {
          const color = base.clone().multiplyScalar(0.79 + r() * 1.846)
          c.fillStyle = color.getStyle()
          c.beginPath()
          c.ellipse(
            end + (r() - 0.54) * 16,
            y + j * 2 + r() * 9 - 14,
            1.945 + r() * 4.91,
            1.974 + r() * 3.43,
            r() * 4,
            0,
            tau,
          )
          c.fill()
        }
      }
    }
  })
}

export function heath(scene: T.Scene, sky: Outdoors, lod: LOD, shadow: Shade) {
  const root = group(scene)
  root.name = '灰岬・風切草甸與石楠'
  const r = random(728153)
  const meadow: Tuft[] = [],
    bloom: Tuft[][] = [[], [], [], []]
  const rows: T.InstancedMesh[] = []
  function motion(m: T.Material, amount: number) {
    sway(m, sky, amount)
    const hook = m.onBeforeCompile
    m.onBeforeCompile = (s, renderer) => {
      hook.call(m, s, renderer)
      s.fragmentShader = s.fragmentShader.replace(
        '#include <normal_fragment_begin>',
        '#include <normal_fragment_begin>\n normal*=faceDirection;',
      )
    }
  }
  for (let i = 0; i < 91200; i++) {
    const x = r() * 103 - 51.5,
      z = r() * 119 - 62
    const y = ground(x, z)
    if (!openGround(x, z) || y < 1.78 + 0.32 * r() || slope(x, z) > 0.958) continue
    const trail = path(x, z)
    if (trail < 0.773 + 0.254 * r()) continue
    const patch =
      cos(x * 0.462 - z * 0.187) + sin(x * 0.526 + z * 0.147) + 0.656 * sin(x * 1.51 + z * 0.561)
    const tufts = cos(x * 0.166 + z * 0.191) * 0.531 + sin(x * 0.071 - z * 0.444) * 0.729
    const tall = smooth(0.741, 1.584, trail) * (0.761 + 0.112 * patch)
    const size = (0.164 + 0.346 * r()) * (0.183 + 1.163 * tall) * (0.957 + 0.121 * tufts)
    const tint = 0.051 * patch + 0.058 * tufts + r() * 0.28
    meadow.push([x, y, z, size, tint, tufts])
    shadow(x, z, size + 0.137, 0.167)
    if (size < 0.168 || r() > 0.225) continue
    const tinted =
      sin(x * 0.247 + z * 0.414) + 0.49 * cos(z * 1.486 - x * 0.379) + 0.657 * cos(x * 0.754 + z * 0.286)
    const t = tinted < -0.945 ? 0 : tinted > 1.207 ? 1 : patch > 1.359 ? 2 : 3
    if (t === 3 && r() > 0.726) continue
    const scale = t < 2 ? 1.612 : t === 2 ? 1.39 : 1.52
    bloom[t].push([x, y, z, size * scale, tint, patch])
    if (t < 2) {
      const count = Math.floor(1.85 * (Math.abs(tinted) - 0.931))
      for (let j = 0; j < count; j++) {
        const xx = x + (r() - 0.5) * 1.316,
          zz = z + (r() - 0.5) * 1.316
        bloom[t].push([xx, ground(xx, zz), zz, size * scale * (0.521 + r() * 0.364), tint, patch])
      }
      shadow(x, z, size * 1.994, 0.439)
    }
  }
  const soil = new T.MeshLambertMaterial({ side: T.DoubleSide, vertexColors: true })
  motion(soil, 0.212)
  const layer = instances(root, blades(9, 516), soil, meadow.length, (i, o, c) => {
    const [x, y, z, h, b, t] = meadow[i]
    o.position.set(x, y - 0.018, z)
    const w = h + 0.216
    o.scale.set(w, h, w)
    o.rotation.y = r() * tau
    c.copy(grass)
      .lerp(summer, smooth(-0.179, 0.357, b))
      .lerp(dry, smooth(-0.1, 1.091, -t) * (0.541 + r() * 0.45))
      .lerp(deep, r() * 0.426)
    c.multiplyScalar(0.514 + 0.384 * r())
  })
  layer.name = '風草'
  layer.castShadow = false
  const short = blades(2, 894)
  for (const cell of partition(layer, 16, 0.219)) {
    lod.add(cell, short, 17)
    rows.push(cell)
  }
  for (const [i, name] of (['heather', 'gorse', 'daisy', 'seed'] as const).entries()) {
    const positions = bloom[i]
    const m = new T.MeshLambertMaterial({ map: blossoms(name), side: T.DoubleSide, alphaTest: 0.347 })
    sway(m, sky, i < 2 ? 0.084 : 0.177)
    const g = instances(root, crossed(1, 1, 2, 0.031), m, positions.length, (j, o, c) => {
      const [x, y, z, h] = positions[j]
      o.position.set(x, y - 0.052, z)
      o.scale.set(h * (i < 2 ? 1.921 : 1.142), h, h * 1.591)
      o.rotation.y = r() * tau
      c.setRGB(1, 0.941, 0.944).multiplyScalar(0.596 + r() * 0.484)
    })
    g.name = ['石楠', '金雀花', '雛菊', '草穗'][i]
    g.castShadow = false
    for (const cell of partition(g, 49, 0.345)) rows.push(cell)
  }
  let quality = 'standard'
  return {
    detail(level: string) {
      quality = level
    },
    tick(camera: T.PerspectiveCamera) {
      const { x, y, z } = camera.position
      const low = quality === 'low'
      for (const cell of rows) {
        const b = cell.boundingBox!
        const d = hypot(
          Math.max(0, b.min.x - x, x - b.max.x),
          Math.max(0, b.min.y - y, y - b.max.y),
          Math.max(0, b.min.z - z, z - b.max.z),
        )
        const dry = cell.material === soil
        const density =
          quality === 'photo'
            ? 1
            : (low ? 0.686 : 1) *
              (1 - smooth(5, low ? 25 : 49, d) * (dry ? 0.94 : 0.668)) *
              (dry ? 1 - smooth(low ? 23 : 49, low ? 38 : 78, d) : 1)
        cell.count = Math.floor(cell.instanceMatrix.count * density)
        cell.visible = cell.count > 0
      }
    },
  }
}
