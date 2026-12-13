import * as T from 'three'
import type { Artwork, Build, Context, View } from './artwork'

export function createRenderer(canvas: HTMLCanvasElement, antialias = true) {
  if (!canvas.getContext('webgl2', { antialias, alpha: false, powerPreference: 'high-performance' })) {
    throw new Error('此裝置無法啟用 WebGL 2。請開啟瀏覽器的硬體加速，或改用支援 WebGL 2 的瀏覽器。')
  }
  const renderer = new T.WebGLRenderer({ canvas, antialias, powerPreference: 'high-performance' })
  renderer.toneMapping = T.ACESFilmicToneMapping
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFShadowMap
  return renderer
}
export function placeCamera(camera: T.PerspectiveCamera, view: View, aspect: number) {
  camera.position.set(...view.eye)
  camera.up.set(0, 1, 0)
  camera.lookAt(...view.at)
  if (view.roll) camera.rotateZ(view.roll)
  camera.aspect = aspect
  camera.fov = view.fov ?? 50
  camera.updateProjectionMatrix()
  camera.updateMatrixWorld()
}
/** 過濾隱藏群組和不寫入深度的光暈，讓雙擊、動作和攝影對焦落在同一個表面。 */
export function solidHit({ object, face }: T.Intersection) {
  if (!(object instanceof T.Mesh)) return false
  const material = Array.isArray(object.material)
    ? object.material[face?.materialIndex ?? 0]
    : object.material
  if (!material?.visible || !material.depthWrite) return false
  for (let p: T.Object3D | null = object; p; p = p.parent) if (!p.visible) return false
  return true
}
export function disposeTree(scene: T.Object3D) {
  const assets = new Set<{ dispose: () => void }>()
  scene.traverse((obj) => {
    if (
      obj instanceof T.Mesh ||
      obj instanceof T.Points ||
      obj instanceof T.Line ||
      obj instanceof T.Sprite
    ) {
      if (obj instanceof T.InstancedMesh) assets.add(obj)
      if (obj instanceof T.SkinnedMesh && obj.skeleton) assets.add(obj.skeleton)
      if (obj.geometry) assets.add(obj.geometry)
      for (const mat of Array.isArray(obj.material) ? obj.material : [obj.material]) {
        assets.add(mat)
        for (const t of Object.values(mat))
          if (t instanceof T.Texture && !t.isRenderTargetTexture) assets.add(t)
        if (mat instanceof T.ShaderMaterial) {
          for (const u of Object.values(mat.uniforms)) {
            if (u.value instanceof T.Texture && !u.value.isRenderTargetTexture) assets.add(u.value)
          }
        }
      }
    }
    if (obj instanceof T.DirectionalLight || obj instanceof T.PointLight || obj instanceof T.SpotLight)
      assets.add(obj.shadow)
  })
  if (scene instanceof T.Scene && scene.background instanceof T.Texture) assets.add(scene.background)
  for (const asset of assets) asset.dispose()
  scene.clear()
}
export interface Prepared {
  art: Artwork
  scene: T.Scene
  camera: T.PerspectiveCamera
  dispose: () => void
}
export async function prepare(
  renderer: T.WebGLRenderer,
  build: Build,
  signal: AbortSignal,
  report: Context['report'] = () => {},
): Promise<Prepared> {
  const scene = new T.Scene()
  const releases: (() => void)[] = []
  const dispose = () => {
    releases
      .splice(0)
      .reverse()
      .forEach((fn) => fn())
    disposeTree(scene)
    renderer.renderLists.dispose()
  }
  try {
    signal.throwIfAborted()
    const art = await build({ scene, renderer, signal, report, onDispose: (fn) => releases.push(fn) })
    signal.throwIfAborted()
    const camera = new T.PerspectiveCamera(50, 1, art.near ?? 0.02, art.far ?? 300)
    placeCamera(camera, art.views[0], 1)
    return { art, scene, camera, dispose }
  } catch (e) {
    dispose()
    throw e
  }
}
