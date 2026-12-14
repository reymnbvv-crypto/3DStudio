import * as T from 'three'

export const memoryLabel = (n: number) =>
  n > 1048576 ? (n / 1048576).toFixed(1) + ' MiB' : (n / 1024).toFixed(1) + ' KiB'
export function meshTriangles(obj: T.Mesh) {
  const g = obj.geometry
  const elements = g.index?.count ?? g.attributes.position?.count ?? 0
  return (
    Math.floor(Math.min(elements, g.drawRange.count) / 3) * (obj instanceof T.InstancedMesh ? obj.count : 1)
  )
}
function textureBytes(t: T.Texture) {
  const bytes =
    t.type === T.FloatType ? 4 : t.type === T.HalfFloatType || t.type === T.UnsignedShortType ? 2 : 1
  const channels =
    t.format === T.RedFormat || t.format === T.DepthFormat ? 1 : t.format === T.RGFormat ? 2 : 4
  const images = Array.isArray(t.image) ? t.image : [t.image]
  let size = 0
  for (const image of images) size += (image?.width ?? 0) * (image?.height ?? 0) * (image?.depth ?? 1)
  return Math.ceil(size * channels * bytes * (t.generateMipmaps ? 4 / 3 : 1))
}
/** 計算可追蹤的幾何緩衝與貼圖。共用貼圖和幾何只計一次，不含驅動、快取與畫布。 */
export function profileScene(root: T.Scene) {
  const geos = new Set<T.BufferGeometry>(),
    buffers = new Set<ArrayBufferLike>()
  const textures = new Set<T.Texture>(),
    materials = new Set<T.Material>()
  const add = (v: unknown) => {
    if (v instanceof T.Texture) textures.add(v)
  }
  add(root.environment)
  add(root.background)
  let meshes = 0,
    instances = 0,
    lights = 0,
    nodes = 0,
    triangles = 0
  const buffer = (a: T.BufferAttribute | T.InterleavedBufferAttribute | undefined | null) => {
    if (a?.array) buffers.add(a.array.buffer)
  }
  const heavy: { name: string; triangles: number }[] = []
  root.traverse((o) => {
    nodes++
    if (o instanceof T.Light) lights++
    if (o instanceof T.Mesh) {
      meshes++
      const n = meshTriangles(o)
      triangles += n
      heavy.push({ name: o.name || o.parent?.name || o.geometry.type, triangles: n })
      if (o instanceof T.InstancedMesh) {
        instances += o.count
        buffer(o.instanceMatrix)
        buffer(o.instanceColor)
      }
    }
    if (o instanceof T.Mesh || o instanceof T.Line || o instanceof T.Points || o instanceof T.Sprite) {
      geos.add(o.geometry)
      for (const mat of Array.isArray(o.material) ? o.material : [o.material]) materials.add(mat)
    }
  })
  for (const g of geos) {
    buffer(g.index)
    for (const a of Object.values(g.attributes)) buffer(a)
    for (const attributes of Object.values(g.morphAttributes)) for (const a of attributes ?? []) buffer(a)
  }
  for (const m of materials) {
    for (const value of Object.values(m)) add(value)
    if (m instanceof T.ShaderMaterial) {
      for (const u of Object.values(m.uniforms)) add(u.value)
    }
  }
  const geometryBytes = Array.from(buffers).reduce((n, b) => n + b.byteLength, 0)
  const mapBytes = Array.from(textures).reduce((n, t) => n + textureBytes(t), 0)
  return {
    nodes,
    meshes,
    lights,
    instances,
    triangles,
    geometries: geos.size,
    materials: materials.size,
    textures: textures.size,
    geometryBytes,
    mapBytes,
    largest: heavy.sort((a, b) => b.triangles - a.triangles).slice(0, 8),
  }
}
