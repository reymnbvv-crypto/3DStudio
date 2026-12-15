import * as T from 'three'
import { mat, paint, random } from '../../engine/art'
import { sin, tau } from './island'

type Ink = CanvasRenderingContext2D

// 同一張皮毛依身體部位生長方向下筆，斑紋先畫在底毛上，再讓短毛越過邊緣。
function fur(seed: number, draw: (c: Ink) => void, face = false) {
  const map = paint(512, 512, (c, w, h) => {
    draw(c)
    const r = random(seed)
    const pixels = c.getImageData(0, 0, w, h).data
    c.lineCap = 'round'
    for (let i = 0; i < 44000; i++) {
      const x = r() * w,
        y = r() * h
      const offset = 4 * (Math.floor(y) * w + Math.floor(x))
      const shade = 0.67 + r() * 0.69
      c.strokeStyle =
        'rgba(' + [0, 1, 2].map((j) => Math.floor(pixels[offset + j] * shade)).join(',') + ',0.57)'
      c.lineWidth = 0.48 + r() * 1.14
      const k = x / 256 - 1,
        v = y / 512
      const a = face ? Math.atan2(v - 0.5, k * 1.19) : -1.22 - k * 1.81
      const angle = a + 0.68 * (r() - 0.5)
      const length = 1.96 + r() * (face ? 5.6 : 10.2)
      c.beginPath()
      c.moveTo(x, y)
      c.lineTo(x + Math.cos(angle) * length, y + sin(angle) * length)
      c.stroke()
    }
  })
  const coat = mat('#ffffff', 0.96, 0, { map, bumpMap: map, bumpScale: 0.00032 })
  coat.name = '襪子・虎斑短毛'
  return coat
}

function flank(c: Ink) {
  const r = random(122)
  const g = c.createLinearGradient(0, 0, 512, 0)
  for (const [u, color] of [
    [0, '#ead7ac'],
    [0.12, '#ccb389'],
    [0.24, '#a68562'],
    [0.45, '#806247'],
    [0.5, '#43342a'],
    [0.57, '#927554'],
    [0.78, '#b3926a'],
    [0.9, '#d3b88e'],
    [1, '#ead7ac'],
  ] as const)
    g.addColorStop(u, color)
  c.fillStyle = g
  c.fillRect(0, 0, 512, 512)
  for (const k of [-1, 1]) {
    c.save()
    c.translate(256, 0)
    c.scale(k, 1)
    for (let i = 0; i < 10; i++) {
      const x = 14 + r() * 28,
        y = i * 44 + 13 * r()
      const len = 101 + 44 * r()
      const sag = 29 * sin(i * 0.75) + 17
      c.fillStyle = i % 3 === 0 ? '#45362c' : '#503c2c'
      c.beginPath()
      c.moveTo(x, y)
      c.bezierCurveTo(x + 41, y + 24, len - 16, y - sag, len + 21, y + 8 - sag)
      c.bezierCurveTo(len - 22, y - sag + 19, x + 24, y + 58, x, y)
      c.fill()
      if (i % 3 === 1) {
        c.fillStyle = '#564333'
        c.beginPath()
        c.ellipse(len + 17, y + 23, 19, 6, -0.26, 0, tau)
        c.fill()
      }
    }
    for (let i = 0; i < 3; i++) {
      const a = 393 + i * 41
      c.fillStyle = '#43342d'
      c.beginPath()
      c.moveTo(19, a)
      c.bezierCurveTo(68, a - 38, 112, a + 7, 227, a + 22)
      c.bezierCurveTo(88, a + 30, 67, a - 17, 19, a)
      c.fill()
    }
    c.restore()
  }
}

function cheeks(c: Ink) {
  const color = c.createLinearGradient(0, 0, 0, 512)
  color.addColorStop(0, '#71583e')
  color.addColorStop(0.42, '#a68961')
  color.addColorStop(0.58, '#c19863')
  color.addColorStop(0.72, '#f1dcbc')
  color.addColorStop(1, '#dac79d')
  c.fillStyle = color
  c.fillRect(0, 0, 512, 512)
  for (const k of [-1, 1]) {
    c.save()
    c.translate(256, 0)
    c.scale(k, 1)
    c.fillStyle = '#45362b'
    c.fill(
      new Path2D(
        'M1 0 Q5 86 3 126 L8 194 Q22 135 28 153 Q39 160 44 193 Q50 139 43 104 Q23 84 20 132 Q16 153 13 120 L18 0Z',
      ),
    )
    c.fill(new Path2D('M32 1 Q54 83 63 139 Q78 174 57 215 Q90 184 78 138 L49 0Z'))
    c.fill(new Path2D('M80 38 Q120 151 141 164 Q177 191 223 109 L230 126 Q168 230 123 181 Q95 159 80 38Z'))
    c.fill(new Path2D('M56 246 Q83 231 95 209 Q114 248 214 206 Q154 252 103 236 Q80 250 56 246Z'))
    c.fill(new Path2D('M48 277 C78 251 110 288 171 248 Q136 284 103 284 Q67 297 48 277Z'))
    c.fill(new Path2D('M60 301 Q103 329 174 287 Q132 341 87 333Z'))
    c.fillStyle = '#ffe6b8'
    c.fill(new Path2D('M18 209 Q36 184 67 199 Q39 196 18 221Z'))
    c.fill(new Path2D('M8 254 Q37 275 55 257 Q19 298 8 254Z'))
    c.fillStyle = '#74503b'
    c.fill(new Path2D('M12 224 Q17 272 7 315 L22 312 L23 238Z'))
    c.restore()
  }
}
function bands(c: Ink, tail: boolean) {
  const g = c.createLinearGradient(0, 0, 512, 512)
  g.addColorStop(0, '#907555')
  g.addColorStop(1, tail ? '#78583e' : '#c9a474')
  c.fillStyle = g
  c.fillRect(0, 0, 512, 512)
  const r = random(tail ? 772 : 812)
  for (let i = 0; i < (tail ? 8 : 5); i++) {
    c.fillStyle = tail ? (i % 2 ? '#4e3b31' : '#3e3028') : i % 2 ? '#614c37' : '#4d3d2f'
    const y = tail ? 15 + 61 * i : 28 + 91 * i
    const h = (tail ? 26 : 15) + r() * 14
    c.beginPath()
    c.moveTo(0, y)
    const arch = tail ? 19 : 20 + 47 * r()
    c.bezierCurveTo(121, y + arch * 0.49, 296, y - arch, 512, y)
    c.lineTo(512, y + h)
    c.bezierCurveTo(314, y + h - arch * 0.61, 109, y + h + arch * 0.94, 0, y + h)
    c.fill()
  }
  if (tail) c.fillRect(0, 461, 512, 51)
  else {
    for (let i = 0; i < 14; i++) {
      const a = 40 + 426 * r(),
        b = 56 + r() * 208
      c.beginPath()
      c.ellipse(a, b, 6 + r() * 24, 3 + r() * 4, -0.22 + r() * 0.32, 0, tau)
      c.fill()
    }
    const g = c.createLinearGradient(0, 0, 512, 0)
    g.addColorStop(0, '#8b6844')
    g.addColorStop(0.15, '#b28c5a1a')
    g.addColorStop(0.8, '#cc9a6200')
    g.addColorStop(1, '#8b6844')
    c.fillStyle = g
    c.fillRect(0, 0, 512, 512)
  }
}
export function tabby() {
  return {
    body: fur(1109, flank),
    head: fur(2115, cheeks, true),
    leg: fur(456, (c) => bands(c, false)),
    sock: fur(456, (c) => {
      bands(c, false)
      c.fillStyle = '#fff7dd'
      c.fill(new Path2D('M0 341 Q123 320 212 332 Q303 344 401 312 Q457 311 512 341 L512 512 L0 512Z'))
    }),
    tail: fur(198, (c) => bands(c, true)),
  }
}

export function iris() {
  const map = paint(192, 156, (c, w, h) => {
    const r = random(75331)
    const g = c.createRadialGradient(w / 2, 74, 8, w / 2, 74, 86)
    g.addColorStop(0, '#d39e35')
    g.addColorStop(0.47, '#e1bd61')
    g.addColorStop(0.81, '#899446')
    g.addColorStop(1, '#302a19')
    c.fillStyle = g
    c.fillRect(0, 0, w, h)
    c.translate(w / 2, h / 2)
    for (let i = 0; i < 150; i++) {
      c.rotate(tau / 150)
      c.strokeStyle = i % 3 === 1 ? '#ffffda59' : '#41331b5c'
      c.lineWidth = r() * 1.6 + 0.5
      c.beginPath()
      c.moveTo(37 + r() * 26, 0)
      c.lineTo(65 + 35 * r(), r() * 9)
      c.stroke()
    }
    c.fillStyle = '#0a0c09'
    c.beginPath()
    c.ellipse(0, 0, 34, 78, 0, 0, tau)
    c.fill()
    const shadow = c.createLinearGradient(0, -70, 0, 35)
    shadow.addColorStop(0, '#281714d6')
    shadow.addColorStop(1, '#231b0d00')
    c.fillStyle = shadow
    c.fillRect(-96, -78, 192, 156)
    c.fillStyle = '#fffcf1'
    for (const [x, y, radius] of [
      [-28, -27, 12],
      [18, -37, 4],
    ]) {
      c.beginPath()
      c.arc(x, y, radius, 0, tau)
      c.fill()
    }
  })
  return mat('#fff4d2', 0.34, 0, {
    map,
    emissiveMap: map,
    emissive: '#c9c9a2',
    emissiveIntensity: 0.29,
    side: T.DoubleSide,
  })
}
