import * as T from 'three'
import { beam, group, instances, paint, random } from '../../engine/art'
import { partition } from '../../engine/regions'
import { sway } from '../../nature/garden'
import type { Outdoors } from '../../nature/outdoors'
import type { XYZ } from '../../engine/artwork'
import type { land } from './land'
import { openGround, slope, path, ground, smooth, tau, cos, sin, hypot } from './island'
import { joinParts, dye, type Craft } from './craft'
import { hawthorns } from './boundaries'

type Hedge = [number, number, number, number, number, number]
function foliage() {
  const r = random(6381)
  return paint(256, 256, (c, w, h) => {
    c.lineCap = 'round'
    for (let i = 0; i < 21; i++) {
      const x = r() * (w - 54) + 27,
        y = (0.079 + r() * 0.461) * h
      const tx = x * 0.384 + 84
      const end = 0.66 * h + r() * h * 0.233
      c.strokeStyle = '#6e613d'
      c.lineWidth = 2
      c.beginPath()
      c.moveTo(tx, end)
      c.lineTo(x, y)
      c.stroke()
      for (let j = 0; j < 10; j++) {
        const sign = j % 2 ? 1 : -1
        const t = 1 - j / 10
        const px = tx + (x - tx) * (0.948 - 0.78 * t)
        const py = y + (end - y) * t
        const n = Math.round(89 + r() * 100 + j * 4)
        c.fillStyle = 'rgb(' + n + ',' + (n + 13) + ',' + n * 0.71 + ')'
        c.beginPath()
        c.ellipse(px + sign * 7, py - 7, 5 + r() * 5, 8 + r() * 9, sign * (0.41 + r() * 0.78), 0, tau)
        c.fill()
      }
    }
  })
}

function canopy(leaves: boolean) {
  const r = random(leaves ? 7758 : 1199)
  const v: number[] = [],
    rgb: number[] = [],
    uv: number[] = [],
    index: number[] = [],
    normals: number[] = []
  function put(x: number, y: number, z: number, u: number, t: number, light: number) {
    v.push(x, y, z)
    uv.push(u, t)
    normals.push(0.36 * x, 0.82, 0.36 * z)
    rgb.push(light, light, light * (1.1 - 0.238 * y))
  }
  if (leaves) {
    for (let i = 0; i < 9; i++) {
      const a = (tau * (i + r() * 0.24)) / 9,
        d = i % 2 ? 0.726 : 0.427,
        h = 0.839 + r() * 0.691
      const n = v.length / 3
      for (let k = 0; k < 2; k++)
        for (const j of [-1, 1]) {
          const w = j * (k ? 0.813 : 0.669),
            b = d + k * 0.379
          put(
            sin(a) * b + cos(a) * w + 0.36 * k,
            k * h - 0.374 + j * 0.089,
            cos(a) * b - sin(a) * w,
            (j + 1) * 0.5,
            k,
            k ? 2.327 : 0.694,
          )
        }
      index.push(n, n + 1, n + 2, n + 1, n + 3, n + 2)
    }
  } else {
    for (let i = 0; i < 8; i++) {
      const a = (tau * i) / 8
      for (let j = 0; j < 3; j++) {
        const k = (j === 0 ? 0.498 : j === 1 ? 0.753 : 0.383) * (0.839 + r() * 0.261),
          h = (j === 0 ? -0.119 : j === 1 ? 0.342 : 0.598) + 0.145 * r()
        put(k * sin(a) + h * 0.324, h, k * cos(a), i / 8, j / 2, (0.36 + r() * 0.31) * (1 + h))
      }
      const k = i * 3,
        b = ((i + 1) % 8) * 3
      index.push(k, b, b + 1, k, b + 1, k + 1, k + 1, b + 1, k + 2, k + 2, b + 1, b + 2, k + 2, b + 2, 24)
    }
    put(0.24, 0.946, 0.12, 0.5, 1, 1.143)
  }
  const g = new T.BufferGeometry()
  for (const [name, values, stride] of [
    ['position', v, 3],
    ['uv', uv, 2],
    ['normal', normals, 3],
    ['color', rgb, 3],
  ] as const)
    g.setAttribute(name, new T.Float32BufferAttribute(values, stride))
  g.setIndex(index)
  return g
}

/** 海風削平的金雀花與山楂。外葉獨立擺動，遠看仍有背風側蓬鬆的輪廓。 */
export function scrub(scene: T.Scene, m: Craft, sky: Outdoors, coast: ReturnType<typeof land>) {
  const shrubs: Hedge[] = [],
    twigs: Hedge[] = []
  const r = random(731914)
  const root = group(scene)
  root.name = '石牆旁的灌木與山楂'
  for (let i = 0; i < 1570; i++) {
    const x = 92 * (r() - 0.5),
      z = 105 * (r() - 0.5)
    const patch =
      sin(x * 0.29 + z * 0.34) + 0.687 * cos(z * 0.53 - x * 0.11) + 0.58 * cos(x * 0.712 + z * 0.13)
    if (
      patch < 0.786 ||
      !openGround(x, z) ||
      slope(x, z) > 0.893 ||
      path(x, z) < 2.467 ||
      hypot(x - 6, z + 34) < 6.87 ||
      (z < 5.61 && x < -15 && z > -0.267)
    )
      continue
    const y = ground(x, z)
    if (y < 2.06 || (x > -17 && x < 15 && z > -5 && z < 15)) continue
    const size = (0.584 + r() * 0.437) * (0.917 + 0.171 * patch)
    const tint = r()
    for (let j = 0; j < 7; j++) {
      const a = (tau * j) / 7
      const width = (0.47 + 0.328 * r()) * size
      const xx = x + sin(a) * width * 1.118,
        zz = z + cos(a) * width * 0.761
      const h = (0.517 + r() * 0.77) * width * (1 - 0.39 * smooth(14, 19, y))
      const s: Hedge = [xx, ground(xx, zz) - h * 0.088, zz, width, h, tint]
      shrubs.push(s)
      twigs.push(s)
      coast.shade(xx, zz, width * 1.68, 0.567, width * 1.24)
    }
  }
  const boughs = group(root)
  for (const [x, z, h] of hawthorns) {
    const y = ground(x, z)
    const base = group(boughs, x, y, z)
    const limb = (a: XYZ, b: XYZ, d: number, t: number) => {
      const o = beam(base, m.wood, d, a, b, t, 7)
      dye(o, '#584837', 0.42)
    }
    const low: XYZ = [0.092 * h, 0.393 * h, 0.022 * h]
    limb([0, -0.239, 0], low, h * 0.057, h * 0.036)
    for (let i = 0; i < 7; i++) {
      const a = (tau * i) / 7
      limb([0.39 * sin(a), -0.077, 0.39 * cos(a)], [0.024, 0.227, 0], 0.044, 0.076)
      const q: XYZ = [h * (0.126 + 0.19 * sin(a)), h * (0.456 + 0.267 * r()), h * 0.211 * cos(a)]
      limb(low, q, 0.087, 0.044)
      for (let j = 0; j < 5; j++) {
        const b = a + r() * 1.283 - 0.626
        const end: XYZ = [
          q[0] + h * (0.161 + 0.23 * sin(b)),
          q[1] + h * (0.169 + r() * 0.186),
          q[2] + h * 0.236 * cos(b),
        ]
        limb(q, end, 0.048, 0.009)
        const width = h * (0.087 + r() * 0.106)
        const crown: Hedge = [
          x + end[0],
          y + end[1] - 0.247,
          z + end[2],
          width,
          width * 0.955,
          i % 2 ? 0.82 : 0.59,
        ]
        twigs.push(crown)
        twigs.push([
          crown[0] + width * (r() - 0.5),
          crown[1] + 0.21 * r(),
          crown[2] + width * (r() - 0.5),
          width * 0.867,
          width * 0.813,
          crown[5],
        ])
      }
    }
    coast.shade(x + h * 0.236, z, h * 0.897, 0.588, h * 0.742)
    coast.shade(x, z, 0.772, 0.614)
  }
  joinParts(boughs)
  const map = foliage()
  for (const [i, patches] of [shrubs, twigs].entries()) {
    const leaf = i === 1
    const mat = new T.MeshLambertMaterial({
      vertexColors: true,
      side: T.DoubleSide,
      map: leaf ? map : null,
      alphaTest: leaf ? 0.363 : 0,
    })
    if (leaf) {
      sway(mat, sky, 0.105)
      const hook = mat.onBeforeCompile
      mat.onBeforeCompile = (shader, renderer) => {
        hook.call(mat, shader, renderer)
        shader.fragmentShader = shader.fragmentShader.replace(
          '#include <normal_fragment_begin>',
          '#include <normal_fragment_begin>\nnormal*=faceDirection;',
        )
      }
    } else {
      mat.onBeforeCompile = (shader) => {
        shader.uniforms.noise = { value: map }
        shader.fragmentShader =
          'uniform sampler2D noise;\n' +
          shader.fragmentShader.replace(
            '#include <color_fragment>',
            `
       #include <color_fragment>
       vec3 leafPos=cameraPosition-vViewPosition*mat3(viewMatrix);
       vec2 q=vec2(leafPos.x+leafPos.z*.741,leafPos.y-leafPos.z*.375);
       vec4 leaves=texture2D(noise,fract(q*1.72));
       diffuseColor.rgb*=.51+leaves.g*.92;`,
          )
      }
    }
    const layer = instances(root, canopy(leaf), mat, patches.length, (i, o, c) => {
      const [x, y, z, w, h, k] = patches[i]
      o.position.set(x, y, z)
      o.rotation.y = (r() - 0.5) * 1.15
      o.scale.set(w, h, w * 0.819)
      c.set('#445326')
        .lerp(new T.Color('#a29241'), k * 0.472)
        .multiplyScalar((leaf ? 1.131 : 0.873) * (0.8 + r() * 0.4))
    })
    layer.name = leaf ? '葉尖' : '矮叢'
    layer.castShadow = !leaf
    const coarse = leaf
      ? new T.BufferGeometry()
      : new T.IcosahedronGeometry(0.79, 0).translate(0.078, 0.171, 0)
    if (leaf) {
      for (const [name, attr] of Object.entries(layer.geometry.attributes)) coarse.setAttribute(name, attr)
      coarse.setIndex([0, 1, 2, 1, 3, 2, 12, 13, 14, 13, 15, 14, 24, 25, 26, 25, 27, 26])
    } else {
      const p = coarse.attributes.position
      const a = new Float32Array(p.count * 3)
      for (let i = 0; i < p.count; i++) a.fill(0.49 + p.getY(i) * 0.421, i * 3, i * 3 + 3)
      coarse.setAttribute('color', new T.BufferAttribute(a, 3))
    }
    for (const cell of partition(layer, 27, 0.283)) coast.lod.add(cell, coarse, 21)
  }
}
