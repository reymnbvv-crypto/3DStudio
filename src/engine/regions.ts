import * as T from 'three'
import type { Artwork, Context } from './artwork'

/**
 * 將尚未渲染、位於原點的靜態實例按地面座標分組。
 * 各區共用幾何和材質，主鏡頭、水面反射、光源各自判定可見性。
 */
export function partition(source: T.InstancedMesh, span: number, margin = 0) {
  const parent = source.parent
  if (!parent || !(span > 0)) throw Error('請指定父節點與正的分區大小。')
  const bins = new Map<string, number[]>()
  const matrix = new T.Matrix4()
  const color = new T.Color()
  for (let i = 0; i < source.count; i++) {
    source.getMatrixAt(i, matrix)
    const key = Math.floor(matrix.elements[12] / span) + ',' + Math.floor(matrix.elements[14] / span)
    if (!bins.has(key)) bins.set(key, [])
    bins.get(key)!.push(i)
  }
  if (bins.size < 2) return [source]
  const regions: T.InstancedMesh[] = []
  for (const [key, members] of bins) {
    const cell = new T.InstancedMesh(source.geometry, source.material, members.length)
    cell.name = (source.name || '分區') + ' [' + key + ']'
    cell.castShadow = source.castShadow
    cell.receiveShadow = source.receiveShadow
    for (const [i, index] of members.entries()) {
      source.getMatrixAt(index, matrix)
      cell.setMatrixAt(i, matrix)
      if (source.instanceColor) {
        source.getColorAt(index, color)
        cell.setColorAt(i, color)
      }
    }
    cell.computeBoundingBox()
    cell.boundingBox!.expandByScalar(margin)
    cell.boundingSphere = cell.boundingBox!.getBoundingSphere(new T.Sphere())
    regions.push(cell)
    parent.add(cell)
  }
  source.removeFromParent()
  source.dispose()
  return regions
}

type Detail = Parameters<NonNullable<Artwork['detail']>>[0]

/** 切換近景和遠景網格，保留同一個場景節點、材質與 F3 編輯。 */
export function distances(ctx: Pick<Context, 'onDispose'>) {
  const parts: {
    mesh: T.Mesh
    fine: T.BufferGeometry
    coarse: T.BufferGeometry
    bounds: T.Box3
    range: number
  }[] = []
  const bounds = new T.Box3()
  let quality: Detail = 'photo'
  function add(mesh: T.Mesh, coarse: T.BufferGeometry, range = 18) {
    mesh.updateWorldMatrix(true, false)
    const area = mesh instanceof T.InstancedMesh ? mesh : mesh.geometry
    if (!area.boundingBox) area.computeBoundingBox()
    parts.push({ mesh, fine: mesh.geometry, coarse, bounds: area.boundingBox!, range })
  }
  function update(camera: T.PerspectiveCamera) {
    let changed = false
    const angle = Math.tan((Math.PI * camera.getEffectiveFOV()) / 360) / 0.4663
    for (const { mesh, fine, coarse, bounds: local, range } of parts) {
      mesh.updateWorldMatrix(true, false)
      bounds.copy(local).applyMatrix4(mesh.matrixWorld)
      const distance = angle * bounds.distanceToPoint(camera.position)
      const threshold = range * (quality === 'low' ? 0.51 : 1)
      // 保留一小段遲滯，避免跨越分界時來回跳動。拍照永遠取原始幾何。
      const near = distance < threshold * (mesh.geometry === fine ? 1.08 : 0.92)
      const geometry = quality === 'photo' || near ? fine : coarse
      changed ||= mesh.geometry !== geometry
      mesh.geometry = geometry
    }
    return changed
  }
  ctx.onDispose(() => {
    const low = new Set<T.BufferGeometry>()
    for (const { mesh, fine, coarse } of parts) {
      mesh.geometry = fine
      low.add(coarse)
    }
    for (const g of low) g.dispose()
  })
  return { add, update, detail: (level: Detail) => (quality = level) }
}

/** 地形的低解析度網格。保留每條邊的全部頂點，兩側採用不同細節也不會裂開。 */
export function gridIndices(stride: number, x: number, z: number, w: number, h: number, coarse: boolean) {
  const indices: number[] = []
  if (coarse && (w % 2 || h % 2)) throw Error('降階地塊的寬高須為偶數。')
  const step = coarse ? 2 : 1
  for (let j = 0; j < h; j += step)
    for (let i = 0; i < w; i += step) {
      const a = (z + j) * stride + x + i,
        b = a + stride * step,
        c = b + step,
        d = a + step
      if (!coarse || (i && j && i < w - step && j < h - step)) {
        indices.push(a, b, d, b, c, d)
        continue
      }
      const ring = [a]
      if (!i) ring.push(a + stride)
      ring.push(b)
      if (j === h - step) ring.push(b + 1)
      ring.push(c)
      if (i === w - step) ring.push(d + stride)
      ring.push(d)
      if (!j) ring.push(a + 1)
      for (let k = 0; k < ring.length; k++)
        indices.push(a + stride + 1, ring[k], ring[(k + 1) % ring.length])
    }
  return indices
}

export function tiledGround(
  parent: T.Object3D,
  source: T.PlaneGeometry,
  material: T.Material,
  lod: ReturnType<typeof distances>,
  cuts: number[],
) {
  const stride = cuts.at(-1)! + 1
  if (stride * stride !== source.attributes.position.count) throw Error('地形尺寸與分區不符。')
  const v = new T.Vector3()
  for (let j = 0; j < cuts.length - 1; j++)
    for (let i = 0; i < cuts.length - 1; i++) {
      const x = cuts[i],
        z = cuts[j],
        w = cuts[i + 1] - x,
        h = cuts[j + 1] - z
      const bounds = new T.Box3()
      for (let row = z; row <= z + h; row++)
        for (let col = x; col <= x + w; col++)
          bounds.expandByPoint(v.fromBufferAttribute(source.attributes.position, row * stride + col))
      function patch(coarse: boolean) {
        const g = new T.BufferGeometry()
        for (const [name, attr] of Object.entries(source.attributes)) g.setAttribute(name, attr)
        g.setIndex(gridIndices(stride, x, z, w, h, coarse))
        g.boundingBox = bounds
        g.boundingSphere = bounds.getBoundingSphere(new T.Sphere())
        return g
      }
      const tile = new T.Mesh(patch(false), material)
      tile.name = '地形 [' + i + ',' + j + ']'
      tile.receiveShadow = true
      parent.add(tile)
      lod.add(tile, patch(true), 17)
    }
  source.dispose()
}
