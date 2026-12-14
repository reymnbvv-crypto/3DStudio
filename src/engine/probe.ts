import * as T from 'three'
import type { Context } from './artwork'

/** 只在被要求時重拍。取樣期間暫時隱藏反射主體，防止讀寫同一張貼圖。 */
export function localProbe(
  { scene, renderer, onDispose }: Context,
  object: T.Object3D,
  size = 128,
  far = 500,
) {
  const target = new T.WebGLCubeRenderTarget(size, {
    type: renderer.extensions.has('EXT_color_buffer_float') ? T.HalfFloatType : T.UnsignedByteType,
    generateMipmaps: true,
    minFilter: T.LinearMipmapLinearFilter,
  })
  const camera = new T.CubeCamera(0.04, far, target)
  onDispose(() => target.dispose())
  return {
    map: target.texture,
    capture: () => {
      object.getWorldPosition(camera.position)
      const visible = object.visible,
        override = scene.overrideMaterial
      const previous = renderer.getRenderTarget()
      const xr = renderer.xr.enabled
      try {
        object.visible = false
        scene.overrideMaterial = null
        camera.update(renderer, scene)
      } finally {
        object.visible = visible
        scene.overrideMaterial = override
        renderer.xr.enabled = xr
        renderer.setRenderTarget(previous)
      }
    },
  }
}
