import * as T from 'three'
import { cos, paint, random, sin, tau } from '../engine/art'

export function firMap(seed: number) {
  return paint(512, 1024, (c, w, h) => {
    const r = random(seed)
    c.translate(w / 2, 0)
    c.fillStyle = '#423e2d'
    c.beginPath()
    c.moveTo(0, 0)
    c.lineTo(-4, h)
    c.lineTo(4, h)
    c.closePath()
    c.fill()
    function sprig(
      x: number,
      y: number,
      length: number,
      angle: number,
      side: number,
      shade: number,
      depth: number,
    ) {
      c.save()
      c.translate(x, y)
      c.rotate(angle * side)
      const value = shade * (0.55 + 0.65 * r())
      c.strokeStyle = 'rgb(' + value * 0.61 + ',' + value + ',' + value * 0.83 + ')'
      c.lineCap = 'round'
      c.lineWidth = depth ? 1 + length * 0.054 : 1 + r() * 1.9
      c.beginPath()
      c.moveTo(0, 0)
      c.quadraticCurveTo(length * side * 0.73, length * 0.18, length * side, -length * 0.07)
      c.stroke()
      if (depth) {
        const n = Math.min(25, Math.floor(length * 0.42 + 4))
        for (let i = 0; i < n; i++) {
          const t = 0.046 + (0.96 * i) / n,
            k = i % 2 === 0 ? 1 : -1
          sprig(
            length * side * t,
            length * (t * 0.35 - t * t * 0.4),
            length * (0.32 - 0.17 * t) * (0.49 + r() * 0.81),
            k * (0.22 + r() * 0.9) - t * 0.31,
            side,
            shade * (k > 0 ? 0.83 : 1.15),
            depth - 1,
          )
        }
      } else {
        c.lineWidth = 0.95
        c.beginPath()
        for (let i = 0; i < 11; i++) {
          const x = length * r() * side
          c.moveTo(x, 0)
          c.lineTo(x + side * (1 + 6 * r()), (r() - 0.5) * 12)
        }
        c.stroke()
      }
      c.restore()
    }
    for (let n = 0; n < 37; n++) {
      const t = 1 - n / 37,
        y = t * 777 + 9
      for (const s of [-1, 1]) {
        const length = (0.04 + 0.96 * t ** 0.83) * 194 * (0.44 + 0.81 * r())
        sprig(
          0,
          y + r() * 21,
          length,
          -0.54 + t * 0.79 + r() * 0.77,
          s,
          (95 - t * 52) * (0.77 + r() * 0.7),
          2,
        )
      }
    }
  })
}

export function crossed(width: number, h: number, count = 3, tilt = 0) {
  const pos: number[] = [],
    uv: number[] = [],
    idx: number[] = []
  for (let i = 0; i < count; i++) {
    const a = (Math.PI * i) / count,
      x = cos(a) * width * 0.5,
      z = sin(a) * width * 0.5
    pos.push(-x, 0, -z, x, 0, z, -x + tilt, h, -z, x + tilt, h, z)
    uv.push(0, 0, 1, 0, 0, 1, 1, 1)
    const k = i * 4
    idx.push(k, k + 1, k + 2, k + 2, k + 1, k + 3)
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setIndex(idx)
  geo.computeVertexNormals()
  return geo
}
export type Tree = { x: number; y: number; z: number; h: number; w: number }
export function grassMap(seed: number, wild: boolean) {
  return paint(256, 256, (c, w, h) => {
    const r = random(seed)
    c.lineCap = 'round'
    for (let i = 0; i < (wild ? 19 : 66); i++) {
      const x = r() * (w * 0.7) + 0.15 * w
      const dx = (r() - 0.5) * 69 + (x - 128) * 0.24
      const y = h * (r() * 0.83 + 0.11)
      const grad = c.createLinearGradient(x, h, x + dx, y)
      grad.addColorStop(0, '#443207')
      grad.addColorStop(0.54, r() < 0.5 ? '#648349' : '#a9b352')
      grad.addColorStop(1, '#ecd05d')
      c.fillStyle = grad
      c.beginPath()
      c.moveTo(x, h)
      c.quadraticCurveTo(x + dx * 0.24, y, dx + x, y - 0.02 * h)
      c.quadraticCurveTo(x + dx * 0.24 + 6, y, x + 4 + r() * 4, h)
      c.fill()
      if (wild && y < 156) {
        c.fillStyle = r() < 0.35 ? '#fdb133' : '#fffae9'
        for (let k = 0; k < 6; k++) {
          const a = (k * tau) / 6
          c.beginPath()
          c.ellipse(x + dx + cos(a) * 4, y + sin(a) * 3, 4.2, 2, a, 0, tau)
          c.fill()
        }
        c.fillStyle = '#ee7800'
        c.beginPath()
        c.ellipse(x + dx, y, 4, 3, 0, 0, tau)
        c.fill()
      }
    }
  })
}
