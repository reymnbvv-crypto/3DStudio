import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import sharp from 'sharp'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { readGLB, inspectGLB } from '../scripts/glb.mjs'
import { encodeGLB, optimizeModel } from '../scripts/optimize.mjs'

const echo = readFileSync('src/works/atrium/echo.glb')
const ext = 'EXT_meshopt_compression'

test('發布模型以瀏覽器同款解碼器讀回，保留所有索引、材質及頂點', async () => {
  const original = Buffer.from(echo)
  const packed = await optimizeModel(echo)
  assert.ok(packed.length + 32000 < echo.length)
  assert.deepEqual(echo, original)
  assert.deepEqual(inspectGLB(packed), inspectGLB(echo))
  assert.deepEqual(await optimizeModel(packed), packed)
  async function read(bytes) {
    const scene = (
      await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(new Uint8Array(bytes).buffer, '')
    ).scene
    const parts = []
    scene.traverse((item) => {
      if (!item.isMesh) return
      const geometry = item.geometry
      parts.push({
        name: item.name,
        color: item.material.color.toArray(),
        metal: item.material.metalness,
        index: geometry.index.array,
        attributes: Object.fromEntries(
          Object.entries(geometry.attributes).map(([key, value]) => [key, value.array]),
        ),
      })
    })
    return parts
  }
  const expected = await read(echo)
  assert.ok(expected.length)
  assert.deepEqual(await read(packed), expected)
})

test('拒絕不完整的壓縮區段、錯誤的解碼尺寸和沒有後備資料的普通緩衝區', async () => {
  const packed = await optimizeModel(echo)
  for (const change of [
    (e) => e.count++,
    (e) => (e.byteStride = 3),
    (e) => (e.byteOffset = packed.length),
    (e) => (e.buffer = 1),
    (e) => (e.mode = 'INVALID'),
    (_, doc) => delete doc.bufferViews[0].extensions,
    (_, doc) => delete doc.extensionsRequired,
  ]) {
    const { document: doc, binary } = readGLB(packed)
    change(doc.bufferViews[0].extensions[ext], doc)
    assert.throws(() => inspectGLB(encodeGLB(doc, binary)), /無效|不完整/)
  }
})

test('內嵌的 PNG 只在每個色版可還原且檔案縮小時才轉 WebP，保留其餘資料', async () => {
  const { document: doc, binary } = readGLB(echo)
  const png = await sharp({ create: { width: 256, height: 128, channels: 4, background: '#63ecffa0' } })
    .png({ compressionLevel: 0 })
    .toBuffer()
  doc.images = [{ bufferView: doc.bufferViews.length, mimeType: 'image/png' }]
  doc.bufferViews.push({ buffer: 0, byteOffset: binary.length, byteLength: png.length })
  const bytes = Buffer.concat([binary, png])
  doc.buffers[0].byteLength = bytes.length
  doc.textures = [{ source: 0 }, { source: 0, sampler: 0 }]
  doc.samplers = [{}]
  doc.materials[0].pbrMetallicRoughness.baseColorTexture = { index: 1 }
  const packed = await optimizeModel(encodeGLB(doc, bytes))
  const { document: result, binary: bin } = readGLB(packed)
  const image = result.images[0]
  const view = result.bufferViews[image.bufferView]
  assert.equal(image.mimeType, 'image/webp')
  assert.equal(result.textures[1].sampler, 0)
  assert.ok(
    result.textures.every((t) => t.source === undefined && t.extensions.EXT_texture_webp.source === 0),
  )
  assert.ok(result.extensionsRequired.includes('EXT_texture_webp'))
  assert.deepEqual(result.materials, doc.materials)
  const raw = (b) => sharp(b).ensureAlpha().raw().toBuffer()
  assert.deepEqual(
    await raw(bin.subarray(view.byteOffset, view.byteOffset + view.byteLength)),
    await raw(png),
  )
  doc.extensionsUsed = ['CUSTOM_payload']
  const untouched = encodeGLB(doc, bytes)
  assert.equal(await optimizeModel(untouched), untouched)
})
