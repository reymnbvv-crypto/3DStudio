import { readFileSync, realpathSync, statSync } from 'node:fs'
import { extname, isAbsolute, relative, resolve, sep } from 'node:path'

// 匯入單一檔案時只接受資料完整的 GLB，避免部署後遺失旁邊的貼圖或解碼器。
export function inspectGLB(bytes) {
  if (bytes.length < 20 || bytes.readUInt32LE(0) !== 0x46546c67 || bytes.readUInt32LE(4) !== 2)
    throw Error('請提供 glTF 2.0 的 .glb 模型。')
  if (bytes.readUInt32LE(8) !== bytes.length) throw Error('GLB 長度不符，檔案可能不完整。')
  let document, binaryLength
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
      if (binaryLength !== undefined) throw Error('GLB 重複包含二進位資料。')
      binaryLength = length
    } else if (type === 0x4e4f534a) throw Error('GLB 重複包含 JSON。')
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
  for (const field of ['images', 'buffers', 'animations', 'extensionsRequired']) {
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
  for (const [index, buffer] of (document.buffers ?? []).entries()) {
    if (!Number.isSafeInteger(buffer.byteLength) || buffer.byteLength <= 0)
      throw Error('GLB 的緩衝區長度無效。')
    if (
      buffer.uri === undefined &&
      (index !== 0 || binaryLength === undefined || buffer.byteLength > binaryLength)
    )
      throw Error('GLB 的二進位資料不完整。')
  }
  for (const name of document.extensionsRequired ?? []) {
    if (
      [
        'KHR_draco_mesh_compression',
        'EXT_meshopt_compression',
        'KHR_meshopt_compression',
        'KHR_texture_basisu',
      ].includes(name)
    )
      throw Error('這個模型需要 ' + name + ' 解碼器，請改用未壓縮的 GLB。')
  }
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
