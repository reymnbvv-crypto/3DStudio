import * as T from 'three'
import type { Context } from './artwork'

const width = 512,
  height = 256
let panorama: Uint16Array | undefined

function bake() {
  const data = new Uint16Array(width * height * 4)
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const u = x / width,
        v = y / height
      const panel = (cx: number, cy: number, w: number, h: number, skew = 0) =>
        Math.exp(-(((u - cx + (v - cy) * skew) / w) ** 10 + ((v - cy) / h) ** 10))
      const top = panel(0.56, 0.755, 0.33, 0.065) * 3.4
      const warm =
        panel(0.35, 0.53, 0.045, 0.28, 0.16) * 4.2 +
        panel(0.41, 0.52, 0.006, 0.18, 0.16) * 7.7 +
        panel(0.86, 0.58, 0.029, 0.21, -0.14) * 8.8 +
        panel(0.7, 0.8, 0.06, 0.032) * 8
      const cool =
        panel(0.12, 0.51, 0.055, 0.19, -0.25) * 4 +
        panel(0.085, 0.72, 0.035, 0.07) * 6 +
        panel(0.56, 0.39, 0.095, 0.02) * 2
      const wall = 0.024 + 0.13 * v + top + panel(0.75, 0.35, 0.19, 0.079) * 0.15
      const rgb = [wall + warm + cool * 0.58, wall + 0.89 * warm + cool * 0.8, wall + 0.72 * warm + cool, 1]
      for (let c = 0; c < 4; c++) data[4 * (x + y * width) + c] = T.DataUtils.toHalfFloat(rgb[c])
    }
  }
  return data
}

/** 只快取 1 MiB 的唯讀像素。各展間的 GPU 貼圖仍獨立釋放。 */
export function studioHDR({ scene, onDispose }: Context) {
  panorama ??= bake()
  const texture = new T.DataTexture(panorama, width, height, T.RGBAFormat, T.HalfFloatType)
  texture.mapping = T.EquirectangularReflectionMapping
  texture.needsUpdate = true
  scene.environment = texture
  onDispose(() => texture.dispose())
}
