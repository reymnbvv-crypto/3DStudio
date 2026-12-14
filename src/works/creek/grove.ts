import * as T from 'three'
import { cos, instances, paint, random, sin, tau } from '../../engine/art'
import { distances, partition } from '../../engine/regions'
import type { Coating } from '../../nature/coating'
import { bank, dwelling, height, path } from './land'

import { crossed, firMap, grassMap, type Tree } from '../../nature/foliage'
export type { Tree } from '../../nature/foliage'
export function grove(scene: T.Object3D, lod: ReturnType<typeof distances>, coat: Coating) {
  const r = random(382)
  const trees: Tree[] = []
  const add = (x: number, z: number, h: number, w: number) => {
    const y = height(x, z)
    trees.push({ x, y, z, h, w })
  }
  for (let i = 0; i < 950; i++) {
    const x = r() * 79 - 39,
      z = r() * 72 - 44
    if (
      (Math.abs(x + 5) < 3 && z < -12 && z > -25) ||
      bank(x, z) < 1.45 ||
      path(x, z) < 1.72 ||
      dwelling(x, z) < 1.27 ||
      (Math.abs(x) < 9 && z > -8 && z < 17)
    )
      continue
    const d = Math.hypot(x, z)
    if (d < 18 && trees.some((t) => Math.hypot(x - t.x, z - t.z) < 2.55)) continue
    const h = 4.2 + r() ** 1.22 * 10.2
    add(x, z, h, h * (0.32 + r() * 0.21))
  }
  for (const [x, z, h, w] of [
    [-8, 3.65, 12, 5.9],
    [-6.4, 0.5, 7, 3.4],
    [-6.2, -6, 11, 4.7],
    [-10, 8.3, 13, 4.8],
    [9.4, 1.9, 11.3, 4.3],
    [11.91, -3.5, 13, 5.7],
    [3.7, -7.9, 9, 3],
    [6.4, -8.7, 13.8, 5.3],
    [0.8, -10.7, 8.5, 3],
    [2, -12.8, 11, 4.6],
    [-4.9, 8, 9.8, 3.7],
    [7.73, 7, 11, 3.3],
    [8.6, 6, 7, 3.1],
  ])
    add(x, z, h, w)

  const distant = trees.filter((t) => Math.hypot(t.x, t.z) > 21)
  const nearby = trees.filter((t) => Math.hypot(t.x, t.z) <= 21)
  const map = firMap(27)
  for (const list of [nearby, distant]) {
    const near = list === nearby
    const m = new T.MeshBasicMaterial({ map, side: T.DoubleSide, alphaTest: 0.39 })
    const pines = instances(scene, crossed(1, 1, near ? 3 : 2), m, list.length, (i, obj, c) => {
      const { x, y, z, h, w } = list[i]
      obj.position.set(x, y - 0.12, z)
      obj.scale.set(w, h, w)
      obj.rotation.set((r() - 0.5) * 0.08, tau * r(), (r() - 0.5) * 0.081)
      c.setRGB(0.56, 0.79, 0.92)
        .lerp(new T.Color('#92884c'), r() * 0.46)
        .multiplyScalar(0.44 + r() * 0.95)
    })
    pines.castShadow = near
    pines.receiveShadow = false
    pines.name = near ? '杉林近冠' : '杉林遠冠'
    coat.foliage(pines, 0.035)
    {
      const trunks = instances(
        scene,
        new T.CylinderGeometry(0.39, 1, 1, 7),
        new T.MeshLambertMaterial({ color: '#69432c' }),
        list.length,
        (i, obj, c) => {
          const { x, y, z, h } = list[i]
          obj.position.set(x, y + 0.174 * h - 0.21, z)
          obj.scale.set(h * (near ? 0.018 : 0.024), 0.39 * h, h * (near ? 0.018 : 0.024))
          c.setScalar(r() * 0.7 + 0.52)
        },
      )
      trunks.name = near ? '近杉' : '遠杉'
      const basic = new T.CylinderGeometry(0.39, 1, 1, 4, 1, true)
      for (const cell of partition(trunks, near ? 22 : 21)) lod.add(cell, basic, 19)
    }
  }
  return nearby
}

export function undergrowth(scene: T.Object3D, coat: Coating) {
  const r = random(912)
  const locations = []
  for (let j = 0; j < 8100; j++) {
    const x = r() * 32 - 15,
      z = r() * 32 - 16
    if (bank(x, z) < 0.155 || path(x, z) < r() * 0.46 + 0.31 || dwelling(x, z) < 0.18) continue
    locations.push([x, z])
  }
  const flowers = locations.splice(0, 650)
  const clumps: T.InstancedMesh[] = []
  for (const pts of [locations, flowers]) {
    const wild = pts === flowers
    const m = new T.MeshLambertMaterial({
      map: grassMap(87, wild),
      side: T.DoubleSide,
      alphaTest: 0.47,
      emissive: '#302c09',
      emissiveIntensity: 0.35,
    })
    const grass = instances(scene, crossed(1, 1, 2, 0.095), m, pts.length, (i, obj, c) => {
      const [x, z] = pts[i]
      obj.position.set(x, height(x, z) - 0.077, z)
      const h = (wild ? 0.4 : 0.21) + r() ** 2 * 0.36
      obj.scale.set(h * 1.42, h, h * 1.42)
      obj.rotation.y = r() * tau
      c.setRGB(0.84 + r() * 0.15, 0.74 + r() * 0.24, 0.66 + r() * 0.31).multiplyScalar(0.6 + 0.64 * r())
    })
    grass.castShadow = false
    coat.foliage(grass, 0.16)
    grass.name = wild ? '野花' : '草叢'
    if (wild) clumps.push(grass)
    else clumps.push(...partition(grass, 16, 0.21))
  }
  return (factor: number) => {
    for (const g of clumps) g.count = Math.floor(g.instanceMatrix.count * factor)
  }
}

/** 初秋楓樹，每片葉叢使用帶透明遮罩的平面，枝幹為圓錐。 */
export function maples(scene: T.Object3D, lod: ReturnType<typeof distances>, coat: Coating) {
  const rng = random(712)
  const texture = paint(384, 384, (c, w) => {
    c.translate(w / 2, w / 2)
    for (let i = 0; i < 530; i++) {
      const a = rng() * tau,
        r = Math.sqrt(rng()) * 165
      const x = cos(a) * r,
        y = sin(a) * r
      if (r > 120 && sin(a * 7) + sin(a * 3) < -0.45) continue
      c.save()
      c.translate(x, y)
      c.rotate(rng() * tau)
      c.fillStyle = ['#c45318', '#ed9821', '#ffcb46', '#7d240b', '#d86917'][Math.floor(rng() * 5)]
      c.beginPath()
      const l = rng() * 8 + 7
      for (let k = 0; k < 10; k++) {
        const t = (tau * k) / 10,
          d = k % 2 ? l * 0.44 : l
        c.lineTo(sin(t) * d, cos(t) * d)
      }
      c.closePath()
      c.fill()
      c.restore()
    }
  })
  const group = new T.Group()
  scene.add(group)
  const bark = new T.MeshLambertMaterial({ color: '#402c24' })
  const points: T.Vector3[] = []
  const stems: T.Matrix4[] = []
  const obj = new T.Object3D()
  const branch = (p: T.Vector3, v: T.Vector3, radius: number, n: number) => {
    const end = p.clone().add(v)
    obj.position.copy(p).lerp(end, 0.5)
    obj.scale.set(radius, v.length(), radius)
    obj.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), v.clone().normalize())
    obj.updateMatrix()
    if (dwelling(obj.position.x, obj.position.z) > -0.53) stems.push(obj.matrix.clone())
    if (n === 0) {
      if (dwelling(end.x, end.z) > 0.54) points.push(end)
      return
    }
    for (let i = 0; i < 3; i++) {
      const a = tau * (i / 3 + rng() * 0.33)
      const dir = new T.Vector3(cos(a), rng() * 1.88 - 0.41, sin(a))
      dir
        .addScaledVector(v, 0.34)
        .normalize()
        .multiplyScalar(v.length() * (0.47 + rng() * 0.46))
      branch(end, dir, radius * 0.55, n - 1)
    }
  }
  const trunks = [
    [-5.88, -3, 2.65],
    [-5.46, 5.3, 2.5],
    [-9.8, -8.6, 2.8],
    [8.48, 4.12, 2.39],
    [2.26, -6.52, 1.79],
    [9.5, -6.3, 2.48],
    [-8, 10.64, 2.88],
    [-12, 1, 2.61],
    [13, -4, 2.96],
  ]
  for (const [x, z, h] of trunks) {
    branch(new T.Vector3(x, height(x, z) - 0.16, z), new T.Vector3((rng() - 0.5) * 0.9, h, 0), h * 0.068, 4)
  }
  const parts = new T.InstancedMesh(new T.CylinderGeometry(0.63, 1, 1, 6), bark, stems.length)
  stems.forEach((matrix, i) => parts.setMatrixAt(i, matrix))
  parts.castShadow = true
  parts.receiveShadow = true
  group.add(parts)
  parts.name = '楓樹枝幹'
  const simple = new T.CylinderGeometry(0.63, 1, 1, 4, 1, true)
  for (const cell of partition(parts, 11)) lod.add(cell, simple, 18)
  const m = new T.MeshBasicMaterial({ side: T.DoubleSide, map: texture, alphaTest: 0.48 })
  const leaves = instances(group, new T.PlaneGeometry(1, 1), m, points.length * 3, (i, obj, color) => {
    const p = points[Math.floor(i / 3)]
    obj.position.copy(p)
    obj.rotation.set((rng() - 0.5) * 2, (i * tau) / 3 + rng(), rng() * 3)
    obj.scale.setScalar(0.84 + 0.82 * rng())
    color.setScalar(0.113 + (p.y - 2.85) * 0.133 + rng() * 0.61)
  })
  leaves.name = '金楓葉叢'
  coat.foliage(leaves, 0.12)
  return trunks
}
