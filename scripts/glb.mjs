import { readFileSync, realpathSync, statSync } from 'node:fs'
import { extname, isAbsolute, relative, resolve, sep } from 'node:path'

// 匯入單一檔案時只接受資料完整的 GLB，避免部署後遺失旁邊的貼圖或解碼器。
const compression = ['EXT_meshopt_compression', 'KHR_meshopt_compression']

export function readGLB(bytes) {
  if (bytes.length < 20 || bytes.readUInt32LE(0) !== 0x46546c67 || bytes.readUInt32LE(4) !== 2)
    throw Error('請提供 glTF 2.0 的 .glb 模型。')
  if (bytes.readUInt32LE(8) !== bytes.length) throw Error('GLB 長度不符，檔案可能不完整。')
  let document,
    binary,
    extra = false
  for (let offset = 12; offset < bytes.length;) {
    if (offset + 8 > bytes.length) throw Error('GLB 區段標頭不完整。')
    const length = bytes.readUInt32LE(offset),
      type = bytes.readUInt32LE(offset + 4)
    const end = offset + 8 + length
    if (length % 4 || end > bytes.length) throw Error('GLB 區段長度無效。')
    if (offset === 12) {
      if (type !== 0x4e4f534a) throw Error('GLB 缺少 JSON 標頭。')
      try {
        document = JSON.parse(bytes.toString('utf8', offset + 8, end))
      } catch {
        throw Error('GLB 的 JSON 資料損壞。')
      }
    } else if (type === 0x004e4942) {
      if (binary) throw Error('GLB 重複包含二進位資料。')
      binary = bytes.subarray(offset + 8, end)
    } else if (type === 0x4e4f534a) throw Error('GLB 重複包含 JSON。')
    else extra = true
    offset = end
  }
  if (
    document?.asset?.version !== '2.0' ||
    !Array.isArray(document.scenes) ||
    !document.scenes[document.scene ?? 0] ||
    !Array.isArray(document.meshes) ||
    !document.meshes.length
  )
    throw Error('GLB 必須包含 glTF 2.0 場景及網格。')
  for (const field of [
    'images',
    'buffers',
    'bufferViews',
    'animations',
    'extensionsUsed',
    'extensionsRequired',
  ]) {
    if (document[field] !== undefined && !Array.isArray(document[field]))
      throw Error('GLB 內的 ' + field + ' 格式不正確。')
  }
  const geometry = document.meshes.some(
    (mesh) =>
      Array.isArray(mesh?.primitives) &&
      mesh.primitives.some((primitive) => {
        const index = primitive?.attributes?.POSITION
        const positions = document.accessors?.[index]
        return Number.isInteger(index) && positions?.type === 'VEC3' && positions.count > 0
      }),
  )
  if (!geometry) throw Error('GLB 網格缺少頂點位置。')
  for (const resource of [...(document.images ?? []), ...(document.buffers ?? [])]) {
    if (
      !resource ||
      (resource.uri !== undefined && (typeof resource.uri !== 'string' || !/^data:/i.test(resource.uri)))
    )
      throw Error('模型引用外部檔案，請把材質、貼圖和幾何資料一併內嵌到 GLB。')
  }
  // Meshopt 模型可用無 URI 的第二緩衝區描述解碼後大小。
  // 只放行所有引用都能由內嵌資料重建的區域。
  const used = new Set()
  const packed = new Set()
  const plain = new Set()
  const valid = (v) => Number.isSafeInteger(v) && v >= 0
  for (const view of document.bufferViews ?? []) {
    const encodings = compression.filter((k) => view?.extensions?.[k])
    if (encodings.length > 1) throw Error('GLB 重複指定 Meshopt 壓縮格式。')
    const name = encodings[0]
    if (!name) {
      plain.add(view?.buffer)
      continue
    }
    const ext = view.extensions[name]
    const storage = document.buffers?.[ext.buffer]
    const target = document.buffers?.[view.buffer]
    const offset = ext.byteOffset ?? 0
    const stride = ext.byteStride
    const okStride =
      ext.mode === 'ATTRIBUTES'
        ? stride % 4 === 0 && stride >= 4 && stride <= 256
        : ['INDICES', 'TRIANGLES'].includes(ext.mode) && (stride === 2 || stride === 4)
    if (
      !storage ||
      !target ||
      !valid(ext.buffer) ||
      !valid(view.buffer) ||
      !valid(ext.count) ||
      !ext.count ||
      !valid(stride) ||
      !okStride ||
      !valid(offset) ||
      !valid(ext.byteLength) ||
      !ext.byteLength ||
      (ext.mode === 'TRIANGLES' && ext.count % 3) ||
      view.byteLength !== stride * ext.count ||
      !valid(view.byteOffset ?? 0) ||
      (view.byteOffset ?? 0) + view.byteLength > target.byteLength ||
      offset + ext.byteLength > storage.byteLength ||
      (ext.buffer !== 0 && !storage.uri) ||
      !document.extensionsUsed?.includes(name)
    )
      throw Error('GLB 的 ' + name + ' 區段範圍或格式無效。')
    used.add(name)
    if (document.extensionsRequired?.includes(name)) packed.add(view.buffer)
    else plain.add(view.buffer)
  }
  for (const [index, buffer] of (document.buffers ?? []).entries()) {
    if (!Number.isSafeInteger(buffer.byteLength) || buffer.byteLength <= 0)
      throw Error('GLB 的緩衝區長度無效。')
    if (
      buffer.uri === undefined &&
      (index === 0 ? !binary || buffer.byteLength > binary.length : !packed.has(index) || plain.has(index))
    )
      throw Error('GLB 的二進位資料不完整。')
  }
  for (const name of document.extensionsRequired ?? []) {
    if (compression.includes(name) && !used.has(name)) throw Error('GLB 缺少有效的 ' + name + ' 壓縮區段。')
    if (['KHR_draco_mesh_compression', 'KHR_texture_basisu'].includes(name))
      throw Error('這個模型需要 ' + name + ' 解碼器，請改用一般或 Meshopt 壓縮的 GLB。')
  }
  return { document, binary, extra }
}
export function inspectGLB(bytes) {
  const { document } = readGLB(bytes)
  return { meshes: document.meshes.length, animations: document.animations?.length ?? 0 }
}

function inside(root, filename) {
  const path = relative(root, filename)
  return !isAbsolute(path) && path !== '..' && !path.startsWith('..' + sep)
}

export function importGLB(filename) {
  const root = realpathSync('.')
  const path = resolve(filename)
  const error = () => new Error('請指定專案內的 .glb 模型檔案。')
  if (extname(path).toLowerCase() !== '.glb' || !inside(root, path)) throw error()
  let source
  try {
    source = realpathSync(path)
  } catch {
    throw error()
  }
  if (!inside(root, source) || !statSync(source).isFile()) throw error()
  const bytes = readFileSync(source)
  return { ...inspectGLB(bytes), bytes }
}
