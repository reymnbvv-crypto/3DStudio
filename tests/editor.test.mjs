import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { profileScene } from '../src/editor/profile.ts'
import { sceneNode, fields, worldEntries } from '../src/editor/fields.ts'
import { Draft } from '../src/editor/draft.ts'
import { wall } from '../src/explore/world.ts'

test('共用緩衝和紋理只計一次，實例面數按實際使用的數量計算', () => {
  const scene = new T.Scene(),
    box = new T.BoxGeometry(),
    material = new T.MeshBasicMaterial()
  material.map = new T.DataTexture(new Uint8Array(16), 2, 2)
  scene.add(new T.Mesh(box, material), new T.Mesh(box, material), new T.InstancedMesh(box, material, 5))
  const stats = profileScene(scene)
  assert.equal(stats.meshes, 3)
  assert.equal(stats.geometries, 1)
  assert.equal(stats.triangles, 84)
  assert.equal(stats.mapBytes, 16)
  assert.equal(stats.geometryBytes, 24 * 8 * 4 + 36 * 2 + 5 * 16 * 4)
})
test('編輯器會還原共享材質、物件位置、光源、動態互動中心和碰撞體', () => {
  const scene = new T.Scene(),
    o = new T.Mesh(new T.BoxGeometry(), new T.MeshStandardMaterial()),
    l = new T.PointLight()
  const before = () => [1, 2, 3]
  const target = { id: 'a', at: before, label: '測試', width: 1, reach: 1.5 }
  const collider = wall(1, 2, 4, 5)
  const world = { start: { x: 0, y: 0, z: 0, yaw: 0 }, encounters: [target], colliders: [collider] }
  scene.add(o, l)
  const mock = { work: { id: 'test', version: '1' }, stage: { scene, art: { world } }, invalidate() {} }
  const edit = new Draft(mock, () => {})
  const [, encounter, volume] = worldEntries(world)
  const change = (s, k, v) => {
    edit.select(s)
    edit.edit(
      fields(s).find((f) => f.key === k),
      v,
    )
  }
  for (const [k, v] of [
    ['position.x', 2],
    ['position.x', 4],
    ['material.color', '#cc5566'],
    ['material.roughness', 1.5],
  ])
    change(sceneNode(o), k, v)
  change(sceneNode(l), 'intensity', 2.3)
  change(encounter, 'at[0]', 3)
  change(encounter, 'at[1]', 7)
  change(volume, 'halfZ', -1)
  assert.equal(o.material.roughness, 1)
  assert.equal(o.material.color.getHexString(), 'cc5566')
  assert.ok(collider.halfZ > 0)
  assert.deepEqual(target.at, [3, 7, 3])
  assert.equal(edit.count, 7)
  assert.equal(edit.snapshot().changes[0].value, 4)
  o.position.x = 8
  edit.apply()
  assert.equal(o.position.x, 4)
  edit.dispose()
  assert.equal(o.position.x, 0)
  assert.equal(o.material.color.getHexString(), 'ffffff')
  assert.equal(l.intensity, 1)
  assert.equal(target.at, before)
  assert.equal(collider.halfZ, 1.5)
})
