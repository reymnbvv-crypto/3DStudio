import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import type { Context, XYZ } from './artwork'

export const tau = Math.PI * 2
export const sin = Math.sin,
  cos = Math.cos
export const vec = (...v: XYZ) => new T.Vector3(...v)
export function random(seed: number) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    return seed / 4294967296
  }
}
export const mat = (
  color: T.ColorRepresentation,
  roughness = 0.65,
  metalness = 0,
  params: T.MeshStandardMaterialParameters = {},
) => new T.MeshStandardMaterial({ color, roughness, metalness, ...params })
export function group(parent: T.Object3D, x = 0, y = 0, z = 0) {
  const obj = new T.Group()
  parent.add(obj)
  obj.position.set(x, y, z)
  return obj
}
export function mesh<M extends T.Material>(
  parent: T.Object3D,
  geo: T.BufferGeometry,
  material: M,
  x = 0,
  y = 0,
  z = 0,
) {
  const m = new T.Mesh(geo, material)
  m.position.set(x, y, z)
  m.castShadow = m.receiveShadow = true
  parent.add(m)
  return m
}
export const box = (
  p: T.Object3D,
  m: T.Material,
  w: number,
  h: number,
  d: number,
  x: number,
  y: number,
  z: number,
) => mesh(p, new T.BoxGeometry(w, h, d), m, x, y, z)
export const cyl = (
  p: T.Object3D,
  m: T.Material,
  r: number,
  h: number,
  x: number,
  y: number,
  z: number,
  s = 32,
  top = r,
) => mesh(p, new T.CylinderGeometry(top, r, h, s), m, x, y, z)
export const ball = (
  p: T.Object3D,
  m: T.Material,
  r: number,
  x: number,
  y: number,
  z: number,
  steps = 16,
) => mesh(p, new T.SphereGeometry(r, steps, Math.max(6, steps / 2)), m, x, y, z)
export function pipe(
  p: T.Object3D,
  m: T.Material,
  r: number,
  points: XYZ[],
  segments = 32,
  closed = false,
  sides = 8,
) {
  const curve = new T.CatmullRomCurve3(
    points.map((v) => vec(...v)),
    closed,
  )
  return mesh(p, new T.TubeGeometry(curve, segments, r, sides, closed), m)
}
export function beam(p: T.Object3D, m: T.Material, r: number, a: XYZ, b: XYZ, r2 = r, sides = 8) {
  const v = vec(...b).sub(vec(...a))
  const mid = vec(...a).addScaledVector(v, 0.5)
  const obj = cyl(p, m, r, v.length(), mid.x, mid.y, mid.z, sides, r2)
  obj.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), v.normalize())
  return obj
}
export function paint(
  width: number,
  height: number,
  draw: (c: CanvasRenderingContext2D, w: number, h: number) => void,
) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  draw(canvas.getContext('2d')!, width, height)
  const texture = new T.CanvasTexture(canvas)
  texture.userData.staticPainting = true
  texture.colorSpace = T.SRGBColorSpace
  texture.wrapS = texture.wrapT = T.RepeatWrapping
  texture.anisotropy = 4
  return texture
}
/** 將同材質的靜態幾何合批，僅作用於直接子物件，保留可動群組。 */
export function batch(parent: T.Object3D, mergeWindowPanes = false) {
  const sets = new Map<T.Material, T.Mesh[]>()
  for (const child of parent.children) {
    if (
      !(child instanceof T.Mesh) ||
      child instanceof T.InstancedMesh ||
      Array.isArray(child.material) ||
      (child.material.transparent &&
        !(mergeWindowPanes && child.material.forceSinglePass && !child.material.depthWrite))
    )
      continue
    if (!sets.has(child.material)) sets.set(child.material, [])
    sets.get(child.material)!.push(child)
  }
  for (const [material, list] of sets) {
    if (list.length < 2) continue
    // 圓環、錶圈等共用大量頂點，展開所有三角形會讓緩衝區膨脹數倍。
    // 混合批次只為無索引的部分補上順序索引，不焊接法線或 UV 接縫。
    const indexed = list.some((m) => m.geometry.index)
    const parts = list.map((m) => {
      m.updateMatrix()
      const g = m.geometry.clone()
      if (indexed && !g.index) {
        const n = g.attributes.position.count
        const index = n > 65535 ? new Uint32Array(n) : new Uint16Array(n)
        for (let i = 0; i < n; i++) index[i] = i
        g.setIndex(new T.BufferAttribute(index, 1))
      }
      return g.applyMatrix4(m.matrix)
    })
    const geometry = mergeGeometries(parts)
    for (const g of parts) g.dispose()
    if (!geometry) continue
    const combined = mesh(parent, geometry, material)
    combined.castShadow = list.some((m) => m.castShadow)
    combined.receiveShadow = list.some((m) => m.receiveShadow)
    for (const m of list) {
      m.removeFromParent()
      m.geometry.dispose()
    }
  }
}
export function sunlight(
  scene: T.Object3D,
  position: XYZ,
  color: string,
  power: number,
  span: number,
  target: XYZ = [0, 0, 0],
) {
  const light = new T.DirectionalLight(color, power)
  light.position.set(...position)
  light.target.position.set(...target)
  light.castShadow = true
  Object.assign(light.shadow.camera, {
    left: -span,
    right: span,
    top: span,
    bottom: -span,
    near: 0.05,
    far: light.position.distanceTo(light.target.position) + span * 2,
  })
  light.shadow.camera.updateProjectionMatrix()
  light.shadow.mapSize.setScalar(2048)
  light.shadow.bias = -0.00015
  light.shadow.normalBias = 0.0012 * span
  light.shadow.autoUpdate = false
  light.shadow.needsUpdate = true
  scene.add(light, light.target)
  return light
}
export function studioLighting(ctx: Context, intensity = 1) {
  const gen = new T.PMREMGenerator(ctx.renderer)
  const room = new RoomEnvironment()
  const target = gen.fromScene(room, 0.025)
  ctx.scene.environment = target.texture
  ctx.scene.environmentIntensity = intensity
  gen.dispose()
  room.dispose()
  ctx.onDispose(() => target.dispose())
}
/** 靜態漸層接觸陰影，適合不需要逐格更新的物件。 */
export function shadow(
  parent: T.Object3D,
  texture: T.Texture,
  w: number,
  d: number,
  x: number,
  y: number,
  z: number,
  strength = 0.6,
) {
  const m = new T.MeshBasicMaterial({
    map: texture,
    transparent: true,
    depthWrite: false,
    opacity: strength,
  })
  const obj = mesh(parent, new T.PlaneGeometry(w, d), m, x, y, z)
  obj.rotation.x = -Math.PI / 2
  obj.castShadow = obj.receiveShadow = false
  return obj
}
export const shadowMap = () =>
  paint(128, 128, (c) => {
    const gradient = c.createRadialGradient(64, 64, 0, 64, 64, 64)
    gradient.addColorStop(0, '#000')
    gradient.addColorStop(0.45, 'rgba(0,0,0,.52)')
    gradient.addColorStop(1, 'rgba(0,0,0,0)')
    c.fillStyle = gradient
    c.fillRect(0, 0, 128, 128)
  })
export function instances<M extends T.Material>(
  parent: T.Object3D,
  g: T.BufferGeometry,
  m: M,
  count: number,
  make: (index: number, object: T.Object3D, color: T.Color) => void,
) {
  const obj = new T.Object3D(),
    color = new T.Color()
  const items = new T.InstancedMesh(g, m, count)
  items.castShadow = items.receiveShadow = true
  for (let i = 0; i < count; i++) {
    make(i, obj, color)
    obj.updateMatrix()
    items.setMatrixAt(i, obj.matrix)
    items.setColorAt(i, color)
  }
  parent.add(items)
  return items
}
