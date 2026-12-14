import { MeshoptEncoder } from 'meshoptimizer/encoder'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import sharp from 'sharp'
import { readGLB } from './glb.mjs'

const meshopt = 'EXT_meshopt_compression'
const webp = 'EXT_texture_webp'
const padded = (n) => Math.ceil(n / 4) * 4
function requireFormat(doc, format) {
  for (const field of ['extensionsUsed', 'extensionsRequired']) {
    doc[field] ??= []
    if (!doc[field].includes(format)) doc[field].push(format)
  }
}

// 保留法線、UV、頂點以及每個三角形的原始索引順序。略過不適用的交錯或稀疏資料。
function layout(view, accessors) {
  if (!accessors.length || view.byteLength < 2048 || accessors.some((a) => a.sparse)) return
  const first = accessors[0]
  const width = { 5120: 1, 5121: 1, 5122: 2, 5123: 2, 5125: 4, 5126: 4 }[first.componentType]
  const components = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[first.type]
  if (!width || !components) return
  const stride = view.byteStride ?? width * components
  if (!Number.isSafeInteger(stride) || stride < 1 || view.byteLength % stride !== 0) return
  const count = view.byteLength / stride
  if (!Number.isSafeInteger(count) || !count) return
  if (view.target === 34963 && [2, 4].includes(stride) && components === 1 && !view.byteStride)
    return { count, byteStride: stride, mode: 'INDICES' }
  if (view.target === 34962 && stride % 4 === 0 && stride <= 256)
    return { count, byteStride: stride, mode: 'ATTRIBUTES' }
}

async function compressMesh(block, format) {
  await Promise.all([MeshoptEncoder.ready, MeshoptDecoder.ready])
  const { count, byteStride, mode } = format
  const bytes = MeshoptEncoder.encodeGltfBuffer(block, count, byteStride, mode, 0)
  if (bytes.length + 180 >= block.length) return
  const check = Buffer.alloc(block.length)
  MeshoptDecoder.decodeGltfBuffer(check, count, byteStride, bytes, mode)
  if (!check.equals(block)) throw Error('Meshopt 壓縮後的幾何資料不一致。')
  return bytes
}

async function losslessTexture(block) {
  const source = sharp(block, { limitInputPixels: 16777216 })
  const info = await source.metadata()
  if (
    info.format !== 'png' ||
    info.space !== 'srgb' ||
    info.depth !== 'uchar' ||
    info.hasProfile ||
    info.orientation ||
    info.pages > 1 ||
    info.width > 16383 ||
    info.height > 16383
  )
    return
  const bytes = await source.clone().webp({ lossless: true, effort: 3 }).toBuffer()
  if (bytes.length + 120 >= block.length) return
  const raw = (img) => img.ensureAlpha().raw().toBuffer()
  const a = await raw(source)
  const b = await raw(sharp(bytes))
  // 完全透明處的 RGB 也要相同，避免法線或取樣邊界失真。
  if (a.equals(b)) return bytes
}

export function encodeGLB(document, binary) {
  const header = Buffer.from(JSON.stringify(document))
  const jsonSize = padded(header.length)
  const binSize = padded(binary.length)
  const file = Buffer.alloc(28 + jsonSize + binSize)
  file.write('glTF')
  file.writeUInt32LE(2, 4)
  file.writeUInt32LE(file.length, 8)
  file.writeUInt32LE(jsonSize, 12)
  file.write('JSON', 16)
  header.copy(file, 20)
  file.fill(32, 20 + header.length, 20 + jsonSize)
  file.writeUInt32LE(binSize, 20 + jsonSize)
  file.writeUInt32LE(0x004e4942, 24 + jsonSize)
  binary.copy(file, 28 + jsonSize)
  return file
}

/** 僅處理單一內嵌 BIN 的標準配置，保留來源檔。遇到未知儲存格式直接沿用原本內容。 */
export async function optimizeModel(original) {
  const { document: doc, binary, extra } = readGLB(original)
  if (
    extra ||
    !binary ||
    !doc.bufferViews?.length ||
    doc.buffers?.length !== 1 ||
    doc.buffers[0].uri ||
    doc.buffers[0].extensions ||
    doc.bufferViews.some((v) => v.buffer !== 0 || v.extensions) ||
    doc.extensionsUsed?.some(
      (e) =>
        !/^KHR_materials_|^KHR_lights_punctual$|^KHR_texture_transform$|^KHR_mesh_quantization$|^EXT_texture_webp$/.test(
          e,
        ),
    )
  )
    return original
  const refs = new Map()
  for (const a of doc.accessors ?? []) {
    if (a.bufferView == null) continue
    if (!refs.has(a.bufferView)) refs.set(a.bufferView, [])
    refs.get(a.bufferView).push(a)
  }
  const blocks = []
  let used = 0,
    virtual = 0
  const append = (bytes) => {
    blocks.push(bytes)
    const padding = padded(bytes.length) - bytes.length
    if (padding) blocks.push(Buffer.alloc(padding))
    used += bytes.length + padding
  }
  for (const [i, view] of doc.bufferViews.entries()) {
    const start = view.byteOffset ?? 0
    if (
      !Number.isSafeInteger(start) ||
      start < 0 ||
      !Number.isSafeInteger(view.byteLength) ||
      view.byteLength < 1 ||
      start + view.byteLength > doc.buffers[0].byteLength
    )
      return original
    const block = binary.subarray(start, start + view.byteLength)
    const images = (doc.images ?? []).filter((image) => image.bufferView === i)
    const format = !images.length ? layout(view, refs.get(i) ?? []) : undefined
    if (format) {
      const packed = await compressMesh(block, format)
      if (packed) {
        requireFormat(doc, meshopt)
        view.buffer = 1
        view.byteOffset = virtual
        view.extensions = {
          [meshopt]: { buffer: 0, byteOffset: used, byteLength: packed.length, ...format },
        }
        virtual += padded(view.byteLength)
        append(packed)
        continue
      }
    }
    view.byteOffset = used
    if (images.length === 1 && !refs.has(i) && images[0].mimeType === 'image/png' && block.length >= 1024) {
      const image = images[0]
      const idx = doc.images.indexOf(image)
      const textures = (doc.textures ?? []).filter((t) => t.source === idx)
      if (
        textures.length &&
        textures.every((t) => !t.extensions) &&
        !doc.textures.some((t) => t.extensions?.[webp]?.source === idx)
      ) {
        const packed = await losslessTexture(block).catch(() => undefined)
        if (packed) {
          requireFormat(doc, webp)
          for (const t of textures) {
            t.extensions = { [webp]: { source: idx } }
            delete t.source
          }
          image.mimeType = 'image/webp'
          view.byteLength = packed.length
          append(packed)
          continue
        }
      }
    }
    append(block)
  }
  if (virtual) doc.buffers.push({ byteLength: virtual, extensions: { [meshopt]: { fallback: true } } })
  doc.buffers[0].byteLength = used
  const packed = encodeGLB(doc, Buffer.concat(blocks))
  // 首次使用的解碼器也要計入成本。節省量不足就原樣發布。
  if (packed.length + (virtual ? 32000 : 512) >= original.length) return original
  readGLB(packed)
  return packed
}
