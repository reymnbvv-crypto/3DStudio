import * as T from 'three'
import { mesh, random as generator } from '../../engine/art'
import type { XYZ } from '../../engine/artwork'
import type { Craft } from './craft'
import type { distances } from '../../engine/regions'

type Rand = () => number

/** 垂直面局部 +Z 為外側。以不規則八邊形做側壁及裂角，正面沿邊緣略收，石縫保留陰影。 */
export function masonry(p: T.Object3D, m: Craft, random: Rand, weather?: (x: number, y: number) => number) {
  const v: number[] = [],
    color: number[] = [],
    idx: number[] = [],
    uv: number[] = []
  const palette = [
    '#7f796d',
    '#b7ab91',
    '#867b6c',
    '#626363',
    '#73695f',
    '#a29580',
    '#8e8575',
    '#acac9b',
    '#666562',
    '#968976',
  ].map((s) => new T.Color(s))
  const c = new T.Color()
  // 同一面牆的岩層方向近似，劈開的每一塊各有自己的礦脈與缺角。
  // 不消耗砌牆的亂數序列，調石紋不會改變門窗兩側的排石。
  const strata = generator(8913)
  let u = 0,
    v0 = 0,
    cos = 1,
    sin = 0,
    ratio = 1
  function put(pt: XYZ, shade: number) {
    v.push(...pt)
    if (weather) shade *= weather(pt[0], pt[1])
    color.push(c.r * shade, c.g * shade, c.b * shade)
    const x = pt[0] + 0.462 * pt[2],
      y = pt[1] - 0.888 * pt[2]
    uv.push(u + x * cos - y * sin, v0 + ratio * (x * sin + y * cos))
  }
  function block(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    light = 1,
    base?: T.ColorRepresentation,
  ) {
    if (w < 0.035 || h < 0.035) return
    if (base) c.set(base)
    else c.copy(palette[Math.floor(random() * palette.length)])
    c.multiplyScalar(light * (0.9 + 0.22 * random()))
    const slope = (strata() - 0.47) * (strata() < 0.16 ? 2.56 : 0.73),
      scale = 0.61 + strata() * 0.83
    sin = Math.sin(slope) * scale
    cos = Math.cos(slope) * scale
    ratio = 1.27 + strata() * 1.32
    u = strata() * 83
    v0 = strata() * 59
    const cut = () => Math.min(w, h) * (0.046 + random() ** 2 * 0.29)
    const l = x - w / 2,
      r = x + w / 2,
      b = y - h / 2,
      t = y + h / 2
    const x1 = [l + cut(), r - cut(), r, r, l + w - cut(), l + cut(), l, l]
    const y1 = [b, b, b + cut(), t - cut(), t, t, t - cut(), b + cut()]
    const front: XYZ[] = [],
      bevel: XYZ[] = [],
      back: XYZ[] = []
    const bevelWidth = Math.min(0.021, w * 0.073, h * 0.081)
    for (let j = 0; j < 8; j++) {
      const xx = x1[j] + (random() - 0.5) * bevelWidth,
        yy = y1[j] + (random() - 0.5) * bevelWidth
      const a = (xx - x) / w,
        f = (yy - y) / h
      front.push([xx - a * bevelWidth * 2.31, yy - f * bevelWidth * 1.96, z + d / 2 + random() * 0.013])
      bevel.push([xx, yy, z + d / 2 - bevelWidth * (1.04 + 0.62 * random())])
      back.push([xx, yy, z - d / 2])
    }
    for (let j = 0; j < 8; j++) {
      const k = (j + 1) % 8,
        i = v.length / 3
      put(bevel[j], 0.53)
      put(back[j], 0.34)
      put(back[k], 0.34)
      put(bevel[k], 0.53)
      idx.push(i, i + 1, i + 2, i, i + 2, i + 3)
    }
    const origin = v.length / 3
    put([x, y, z + d / 2 + 0.009], 1)
    for (let j = 0; j < 8; j++) {
      const i = origin + 1 + 2 * j,
        k = origin + 1 + ((j + 1) % 8) * 2
      put(front[j], 0.92 + (0.24 * (front[j][1] - y)) / h)
      put(bevel[j], 0.68 + (0.26 * (bevel[j][1] - y)) / h)
      idx.push(origin, i, k, i, i + 1, k + 1, i, k + 1, k)
    }
  }
  function fill(x0: number, x1: number, y0: number, y1: number, z: number, course = 0.268, light = 1) {
    const n = Math.max(1, Math.round((y1 - y0) / course))
    let y = y0
    for (let i = 0; i < n; i++) {
      const h = ((y1 - y) / (n - i)) * (i + 1 === n ? 1 : 0.77 + 0.45 * random())
      let x = x0
      const room = x1 - x0
      while (x < x1 - 0.03) {
        let w = h * (1.19 + random() * 1.9)
        if (room < 0.65) w = room
        if (x1 - x < w + 0.182) w = x1 - x
        const parts = h > 0.21 && w > 0.32 && random() < 0.148 ? 2 : 1
        const part = h / parts
        for (let s = 0; s < parts; s++)
          block(
            x + w / 2,
            y + part * (s + 0.5),
            z + random() * 0.026,
            w - 0.011,
            part - 0.009,
            0.104,
            light * (0.77 + 0.23 * Math.min(1, y + 0.4)),
          )
        x += w
      }
      y += h
    }
  }
  function finish() {
    if (!v.length) return
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(v, 3))
    g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
    g.setAttribute('color', new T.Float32BufferAttribute(color, 3))
    g.setIndex(idx)
    g.computeVertexNormals()
    return mesh(p, g, m.laid)
  }
  return { block, fill, finish }
}

/** 批次合併仍保留每塊石的 8×4 個側壁點、中心和 8 對唇緣。遠處只取朝外的八角形，
 *  背後仍有整面灰漿，縫隙不會透光。兩種細節共用所有頂點與編輯器節點。 */
export function wallDistances(scene: T.Scene, m: Craft, lod: ReturnType<typeof distances>) {
  scene.traverse((o) => {
    if (!(o instanceof T.Mesh) || o.material !== m.laid) return
    const fine = o.geometry as T.BufferGeometry
    const count = fine.attributes.position.count
    if (count % 49) return
    const index: number[] = []
    for (let i = 33; i < count; i += 49) {
      for (let j = 1; j < 7; j++) index.push(i, i + 2 * j, i + 2 * j + 2)
    }
    const far = new T.BufferGeometry()
    for (const [name, a] of Object.entries(fine.attributes)) far.setAttribute(name, a)
    far.setIndex(index)
    lod.add(o, far, 18)
  })
}
