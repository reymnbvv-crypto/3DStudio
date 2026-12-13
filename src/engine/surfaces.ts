import * as T from 'three'
import { paint, random, sin } from './art'

export function noiseTexture(seed = 82, res = 512) {
  return paint(res, res, (c, w, h) => {
    const rng = random(seed)
    const img = c.createImageData(w, h)
    for (let i = 0; i < w * h; i++) {
      const v = rng() * 75 + 175
      img.data.set([v, v, v, 255], i * 4)
    }
    c.putImageData(img, 0, 0)
    for (const size of [3, 9, 24, 49, 128]) {
      for (let i = 0; i < ((w * h) / size ** 2) * 4; i++) {
        const x = rng() * w,
          y = rng() * h
        const gradient = c.createRadialGradient(x, y, 0, x, y, size)
        const color = rng() < 0.5 ? '0,0,0' : '255,255,255'
        gradient.addColorStop(0, 'rgba(' + color + ',.105)')
        gradient.addColorStop(1, 'rgba(' + color + ',0)')
        c.fillStyle = gradient
        c.fillRect(x - size, y - size, size * 2, size * 2)
      }
    }
  })
}
export function timber(seed = 23) {
  return paint(1024, 256, (c, w, h) => {
    const rng = random(seed)
    c.fillStyle = '#e3ba8a'
    c.fillRect(0, 0, w, h)
    for (let i = 0; i < 1070; i++) {
      const x = rng() * w - w * 0.5,
        y = rng() * h
      c.strokeStyle = rng() < 0.6 ? '#511c0838' : '#ffe3b330'
      c.lineWidth = rng() ** 3 * 2.6 + 0.33
      c.beginPath()
      for (let j = 0; j <= 70; j++)
        c.lineTo(
          x + j * 24,
          y + sin(j * 0.18 + y * 0.068) * 3 + sin(y * 0.86 + j * 0.4) * 0.8 + rng() * 0.72,
        )
      c.stroke()
    }
    for (let i = 0; i < 7; i++) {
      const x = rng() * w,
        y = rng() * h
      c.fillStyle = '#4c251a85'
      c.beginPath()
      c.ellipse(x, y, 8, 3, 0.13, 0, Math.PI * 2)
      c.fill()
      for (let k = 0; k < 7; k++) {
        c.strokeStyle = '#4b1e0938'
        c.lineWidth = rng() + 0.3
        c.beginPath()
        c.ellipse(x, y, 10 + k * 6, 4 + k, 0, 0, Math.PI * 2)
        c.stroke()
      }
    }
  })
}
export function glowTexture() {
  return paint(128, 128, (c) => {
    const grad = c.createRadialGradient(64, 64, 0, 64, 64, 64)
    grad.addColorStop(0, 'white')
    grad.addColorStop(0.08, '#ffffff9b')
    grad.addColorStop(0.45, '#ffffff28')
    grad.addColorStop(1, '#ffffff00')
    c.fillStyle = grad
    c.fillRect(0, 0, 128, 128)
  })
}
export function glow(
  parent: T.Object3D,
  map: T.Texture,
  color: string,
  x: number,
  y: number,
  z: number,
  size: number,
  intensity: number,
) {
  const sprite = new T.Sprite(
    new T.SpriteMaterial({
      map,
      color,
      transparent: true,
      opacity: intensity,
      depthWrite: false,
      blending: T.AdditiveBlending,
      fog: false,
    }),
  )
  sprite.position.set(x, y, z)
  sprite.scale.setScalar(size)
  parent.add(sprite)
  return sprite
}
