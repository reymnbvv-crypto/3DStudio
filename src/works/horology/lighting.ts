import * as T from 'three'
import { paint, random, tau } from '../../engine/art'
import type { Context } from '../../engine/artwork'

/** 將燈箱和輪廓光繪製成 HDR 全景，保留黃銅的深色反射。 */
export function softbox({ scene, onDispose }: Context) {
  const width = 512,
    height = 256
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
  const texture = new T.DataTexture(data, width, height, T.RGBAFormat, T.HalfFloatType)
  texture.mapping = T.EquirectangularReflectionMapping
  texture.needsUpdate = true
  scene.environment = texture
  onDispose(() => texture.dispose())
  const rng = random(7234)
  const bg = paint(3072, 768, (c, w, h) => {
    const bg = c.createLinearGradient(0, 0, 0, h)
    bg.addColorStop(0, '#040710')
    bg.addColorStop(0.68, '#0d1726')
    bg.addColorStop(1, '#02050a')
    c.fillStyle = bg
    c.fillRect(0, 0, w, h)
    for (let i = 0; i < 114; i++) {
      const x = rng() * w,
        y = rng() * h * 0.97
      const r = rng() ** 3 * 29 + 3
      const color = rng() > 0.46 ? '255,179,89' : '115,180,255'
      const b = c.createRadialGradient(x, y, 0, x, y, r)
      const alpha = 0.028 + 0.23 * rng() ** 3
      b.addColorStop(0, 'rgba(' + color + ',' + alpha + ')')
      b.addColorStop(0.79, 'rgba(' + color + ',' + alpha * 1.3 + ')')
      b.addColorStop(1, 'rgba(' + color + ',0)')
      c.fillStyle = b
      c.fillRect(x - r, y - r, r * 2, r * 2)
    }
  })
  const curtain = new T.Mesh(
    new T.CylinderGeometry(6.95, 6.95, 9, 96, 1, true),
    new T.MeshBasicMaterial({ map: bg, side: T.BackSide, toneMapped: false }),
  )
  curtain.position.y = 3.3
  curtain.rotation.y = tau * 0.32
  scene.add(curtain)
}
