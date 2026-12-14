import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { batch, instances } from '../src/engine/art.ts'
import { distances, gridIndices, partition } from '../src/engine/regions.ts'
import { disposeTree } from '../src/engine/renderer.ts'
import { section } from '../src/engine/residency.ts'

test('合批保留索引、混合頂點順序、UV 與原始法線', () => {
  const root = new T.Group()
  const material = new T.MeshBasicMaterial()
  const a = new T.Mesh(new T.TorusGeometry(2, 0.2, 12, 32), material)
  const b = new T.Mesh(new T.BoxGeometry(1, 2, 3).toNonIndexed(), material)
  a.position.set(2, 0, -1)
  b.rotation.z = 0.36
  root.add(a, b)
  const before = root.children.map((m) => {
    m.updateMatrix()
    return (m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone()).applyMatrix4(m.matrix)
  })
  batch(root)
  assert.equal(root.children.length, 1)
  const g = root.children[0].geometry
  assert.ok(g.attributes.position.count < g.index.count / 2)
  const flat = g.toNonIndexed()
  for (const name of ['position', 'normal', 'uv'])
    assert.deepEqual(
      [...flat.attributes[name].array],
      before.flatMap((p) => [...p.attributes[name].array]),
    )
  disposeTree(root)
})

test('分區保持實例顏色、座標、陰影及負軸邊界，降階有遲滯且拍照復原', () => {
  const root = new T.Group()
  const geometry = new T.BoxGeometry(1, 2, 1)
  const basic = new T.PlaneGeometry(1, 1)
  const coords = [-11, -10, -2, 0, 1, 10]
  const cloud = instances(root, geometry, new T.MeshBasicMaterial(), coords.length, (i, o, c) => {
    o.position.set(coords[i], 1, 0)
    c.setRGB(i, 1, 0)
  })
  cloud.castShadow = false
  const pieces = partition(cloud, 10)
  assert.deepEqual(
    pieces.map((p) => p.count),
    [1, 2, 2, 1],
  )
  const found = []
  let release
  const lod = distances({ onDispose: (fn) => (release = fn) })
  for (const piece of pieces) {
    assert.equal(piece.castShadow, false)
    assert.equal(piece.receiveShadow, true)
    for (let i = 0; i < piece.count; i++) {
      const matrix = new T.Matrix4(),
        color = new T.Color()
      piece.getMatrixAt(i, matrix)
      piece.getColorAt(i, color)
      const x = matrix.elements[12]
      assert.equal(coords[color.r], x)
      assert.ok(piece.boundingSphere.containsPoint(new T.Vector3(x, 1, 0)))
      found.push(x)
    }
    lod.add(piece, basic, 10)
  }
  assert.deepEqual(found, coords)
  const camera = new T.PerspectiveCamera(50)
  const test = pieces.at(-1)
  camera.position.set(10, 1, 13)
  lod.detail('standard')
  assert.ok(lod.update(camera))
  assert.equal(test.geometry, basic)
  camera.position.z = 10.5
  lod.update(camera)
  assert.equal(test.geometry, basic)
  camera.position.z = 9.1
  lod.update(camera)
  assert.equal(test.geometry, geometry)
  camera.position.z = 10.5
  lod.update(camera)
  assert.equal(test.geometry, geometry)
  lod.detail('low')
  lod.update(camera)
  assert.equal(test.geometry, basic)
  camera.position.z = 80
  lod.detail('photo')
  lod.update(camera)
  assert.ok(pieces.every((p) => p.geometry === geometry))
  let freed = 0
  basic.addEventListener('dispose', () => freed++)
  release()
  assert.equal(freed, 1)
  disposeTree(root)
})

test('相鄰地塊升降細節時，網格外圈一致，內部無缺口、重疊或反面', () => {
  const stride = 189,
    w = 46,
    h = 48
  const contour = (coarse) => {
    const indices = gridIndices(stride, 46, 94, w, h, coarse)
    const edges = new Map()
    let area = 0
    const [x, y] = [(i) => i % stride, (i) => Math.floor(i / stride)]
    for (let i = 0; i < indices.length; i += 3) {
      const [a, b, c] = indices.slice(i, i + 3)
      const sign = (y(b) - y(a)) * (x(c) - x(a)) - (y(c) - y(a)) * (x(b) - x(a))
      assert.ok(sign > 0)
      area += sign / 2
      for (const [u, v] of [
        [a, b],
        [b, c],
        [c, a],
      ]) {
        const k = Math.min(u, v) + '/' + Math.max(u, v)
        edges.set(k, (edges.get(k) ?? 0) + 1)
      }
    }
    assert.equal(area, w * h)
    assert.ok([...edges.values()].every((n) => n === 1 || n === 2))
    const boundary = [...edges.entries()]
      .filter(([, n]) => n === 1)
      .map(([k]) => k)
      .sort()
    assert.equal(boundary.length, 2 * w + 2 * h)
    return boundary
  }
  assert.deepEqual(contour(true), contour(false))
  assert.throws(() => gridIndices(stride, 0, 0, 1, 2, true), /偶數/)
})

test('場景分區可按需建造、釘選、離開後延遲卸載及重新使用原互動點', () => {
  const scene = new T.Scene()
  let built = 0,
    freed = 0
  const exhibit = section(
    scene,
    '模型',
    (parent) => {
      built++
      const g = new T.BoxGeometry()
      g.addEventListener('dispose', () => freed++)
      parent.add(new T.Mesh(g))
      return { id: built }
    },
    3,
  )
  const root = exhibit.root
  assert.equal(exhibit.update(false, 8), undefined)
  assert.equal(built, 0)
  assert.equal(exhibit.update(true, 0).id, 1)
  exhibit.update(false, 2)
  exhibit.pin(true)
  exhibit.update(false, 4)
  assert.equal(freed, 0)
  assert.equal(exhibit.update(true, 0).id, 1)
  exhibit.pin(false)
  exhibit.update(false, 3)
  assert.equal(freed, 1)
  assert.equal(root.children.length, 0)
  assert.equal(exhibit.update(true, 0).id, 2)
  assert.equal(exhibit.root, root)
  disposeTree(scene)
  assert.equal(freed, 2)
})
