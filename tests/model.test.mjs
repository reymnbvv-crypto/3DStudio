import test from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import * as T from 'three'
import { inspectGLB } from '../scripts/glb.mjs'
import { checkWork } from '../scripts/check.mjs'
import { exhibitView, fitModel, ModelClips } from '../src/engine/modelFit.ts'
import { disposeTree } from '../src/engine/renderer.ts'

const echo = readFileSync('src/works/atrium/echo.glb')
// 保留《回聲》的真實網格與二進位資料，只改動要測試的 glTF 欄位。
function modified(fields) {
  const start = 20 + echo.readUInt32LE(12)
  const source = JSON.parse(echo.toString('utf8', 20, start))
  const json = Buffer.from(JSON.stringify({ ...source, ...fields }))
  const length = Math.ceil(json.length / 4) * 4
  const target = Buffer.alloc(20 + length + echo.length - start, 0x20)
  echo.copy(target, 0, 0, 20)
  target.writeUInt32LE(target.length, 8)
  target.writeUInt32LE(length, 12)
  json.copy(target, 20)
  echo.copy(target, 20 + length, start)
  return target
}

test('匯入會檢查 GLB 版本、區段、頂點、外部相依和解碼器', () => {
  assert.deepEqual(inspectGLB(echo), { meshes: 1, animations: 0 })
  assert.throws(() => inspectGLB(echo.subarray(0, 10)), /2.0/)
  assert.throws(() => inspectGLB(echo.subarray(0, -4)), /長度/)
  const version = Buffer.from(echo)
  version.writeUInt32LE(1, 4)
  assert.throws(() => inspectGLB(version), /2.0/)
  assert.throws(() => inspectGLB(modified({ scenes: [] })), /場景/)
  assert.throws(() => inspectGLB(modified({ meshes: [{ primitives: [] }] })), /頂點/)
  assert.throws(() => inspectGLB(modified({ images: [{ uri: 'material.png' }] })), /外部檔案/)
  assert.throws(() => inspectGLB(modified({ buffers: [{ uri: 'mesh.bin', byteLength: 4 }] })), /外部檔案/)
  assert.throws(() => inspectGLB(modified({ buffers: [{ byteLength: echo.length + 1 }] })), /二進位/)
  for (const name of ['KHR_draco_mesh_compression', 'EXT_meshopt_compression', 'KHR_texture_basisu']) {
    assert.throws(() => inspectGLB(modified({ extensionsRequired: [name] })), new RegExp(name))
  }
})

test('單檔匯入可重複檢查，拒絕越界、損壞與覆寫，不留下空作品', () => {
  mkdirSync('.cache', { recursive: true })
  const cwd = mkdtempSync('.cache/models-')
  const create = (id, filename) =>
    spawnSync(process.execPath, [resolve('scripts/new.mjs'), id, 'world', '一件作品', '--glb', filename], {
      cwd,
      encoding: 'utf8',
    })
  const dir = join(cwd, 'src/works/show')
  writeFileSync(join(cwd, 'invalid.glb'), Buffer.from('invalid'))
  for (const filename of ['invalid.glb', 'missing.glb', '../../src/works/atrium/echo.glb']) {
    assert.notEqual(create('show', filename).status, 0)
    assert.equal(existsSync(dir), false)
  }
  const input = '來源 01.GLB'
  writeFileSync(join(cwd, input), echo)
  const result = create('show', input)
  assert.equal(result.status, 0, result.stderr)
  assert.match(readFileSync(join(dir, 'scene.ts'), 'utf8'), /modelExhibit/)
  assert.deepEqual(readFileSync(join(dir, 'model.glb')), echo)
  assert.notEqual(create('show', input).status, 0)
  for (const cover of ['cover.webp', 'hero.webp']) {
    writeFileSync(join(dir, cover), readFileSync('src/works/atrium/' + cover))
  }
  const item = checkWork(dir, 'show')
  assert.ok(item.tags.includes('GLB'))
  assert.ok(item.modes.includes('walk'))
  writeFileSync(join(dir, 'model.glb'), modified({ images: [{ uri: 'missing.png' }] }))
  assert.throws(() => checkWork(dir, 'show'), /model.glb.*外部檔案/)
  assert.deepEqual(readFileSync(join(cwd, input)), echo)
})

const near = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-8, actual + ' ≠ ' + expected)
test('模型尺寸與原點差異大時保留本地變換，四面取景仍涵蓋包圍盒', () => {
  const root = new T.Group()
  const mesh = new T.Mesh(new T.BoxGeometry(23, 6, 0.8))
  root.add(mesh)
  root.position.set(175, -380, 227)
  mesh.position.y = 53
  root.scale.set(34, 0.2, 44)
  root.rotation.y = 0.65
  const original = root.position.clone()
  const { pivot, height } = fitModel(root, 1.4, 0.39)
  const bounds = new T.Box3().setFromObject(pivot, true)
  const center = bounds.getCenter(new T.Vector3())
  near(center.x, 0)
  near(center.z, 0)
  near(center.y, pivot.position.y)
  near(bounds.min.y, 0.39)
  near(bounds.getSize(new T.Vector3()).length(), 2.8)
  near(bounds.max.y - bounds.min.y, height)
  assert.deepEqual(root.position, original)
  for (const [yaw, elevation] of [
    [0, 0.12],
    [0.62, 0.35],
    [Math.PI, 0.16],
    [-0.27, 1.24],
  ]) {
    const view = exhibitView('鏡位', center.y, 1.4, yaw, elevation)
    const camera = new T.PerspectiveCamera(view.fov, 16 / 9, 0.01, 80)
    camera.position.set(...view.eye)
    camera.lookAt(...view.at)
    camera.updateMatrixWorld()
    for (const x of [bounds.min.x, bounds.max.x])
      for (const y of [bounds.min.y, bounds.max.y])
        for (const z of [bounds.min.z, bounds.max.z]) {
          const point = new T.Vector3(x, y, z).project(camera)
          assert.ok(point.toArray().every((v) => Math.abs(v) <= 1))
        }
  }
  assert.throws(() => fitModel(new T.Group(), 1, 0), /空間範圍/)
  assert.throws(() => fitModel(root, 0, 0), /空間範圍/)
  disposeTree(pivot)
})

test('動畫切換、暫停和重返取景時還原同一幀，清理後恢復原始姿勢', () => {
  const root = new T.Group()
  const clip = (axis, delta) =>
    new T.AnimationClip(axis, 1, [new T.NumberKeyframeTrack('.position[' + axis + ']', [0, 1], [0, delta])])
  const clips = new ModelClips(root, [clip('x', 2), clip('y', 3)])
  clips.advance(1.25)
  near(root.position.x, 0.5)
  const saved = clips.time
  clips.toggle(0)
  clips.advance(0.3)
  near(root.position.x, 0.5)
  near(clips.time, saved)
  clips.toggle(1)
  clips.advance(0.5)
  near(root.position.x, 0)
  near(root.position.y, 1.5)
  clips.select(0, saved)
  near(root.position.x, 0.5)
  near(root.position.y, 0)
  clips.select(88, NaN)
  assert.equal(clips.index, 0)
  near(clips.time, 0)
  clips.advance(0.25)
  clips.dispose()
  near(root.position.x, 0)
  const still = new ModelClips(root, [])
  still.advance(9)
  near(still.time, 0)
  still.dispose()
})

test('釋放共用骨架時只回收一次骨骼紋理', () => {
  const root = new T.Group()
  const skeleton = new T.Skeleton([new T.Bone()])
  skeleton.computeBoneTexture()
  let released = 0
  skeleton.boneTexture.addEventListener('dispose', () => released++)
  for (let i = 0; i < 2; i++) {
    const mesh = new T.SkinnedMesh()
    mesh.bind(skeleton)
    root.add(mesh)
  }
  disposeTree(root)
  assert.equal(released, 1)
  assert.equal(skeleton.boneTexture, null)
  assert.equal(root.children.length, 0)
})
