import * as T from 'three'
import { mat, mesh, paint, random, tau } from '../../engine/art'

type Canvas = CanvasRenderingContext2D
function weathering(c: Canvas, w: number, h: number) {
  const r = random(669)
  for (let i = 0; i < w * h * 0.077; i++) {
    c.fillStyle = r() < 0.5 ? '#140e0c2b' : '#f2de9732'
    c.fillRect(r() * w, r() * h, 1 + r() * 1.4, 0.44 + r())
  }
}

export function compass(parent: T.Object3D, x: number, y: number, z: number, radius: number) {
  const tex = paint(1024, 1024, (c, w, h) => {
    c.save()
    c.fillStyle = '#c69b5b'
    c.fillRect(0, 0, w, h)
    c.translate(w / 2, h / 2)
    const ink = '#113240',
      bronze = '#b78b4e',
      gold = '#ebc482'
    const disk = (r: number, color: string) => {
      c.fillStyle = color
      c.beginPath()
      c.arc(0, 0, r, 0, tau)
      c.fill()
    }
    disk(500, ink)
    disk(486, bronze)
    disk(482, ink)
    for (let i = 0; i < 180; i++) {
      c.fillStyle = i % 5 ? bronze : gold
      c.fillRect(i % 5 ? -1 : -2, 434, i % 5 ? 2 : 4, i % 5 ? 24 : 38)
      c.rotate(tau / 180)
    }
    disk(430, gold)
    disk(423, '#174451')
    disk(363, bronze)
    disk(357, ink)
    for (let i = 0; i < 12; i++) {
      c.rotate(Math.PI / 6)
      c.fillStyle = gold
      c.textAlign = 'center'
      c.font = 'bold 36px Georgia, serif'
      c.fillText(['30', '60', 'E', '120', '150', 'S', '210', '240', 'W', '300', '330', 'N'][i], 0, -384)
    }
    for (let i = 0; i < 24; i++) {
      c.rotate(Math.PI / 12)
      c.fillStyle = bronze
      c.beginPath()
      c.arc(0, 322, 5, 0, tau)
      c.fill()
    }
    disk(266, bronze)
    disk(263, ink)
    for (let s = 0; s < 3; s++) {
      c.save()
      c.rotate([Math.PI / 8, Math.PI / 4, 0][s])
      const n = [197, 275, 353][s],
        k = s * 17 + 26
      for (let i = 0; i < (s > 0 ? 4 : 8); i++) {
        for (const d of [-1, 1]) {
          c.fillStyle = d === 1 ? '#997044' : gold
          c.beginPath()
          c.moveTo(0, 0)
          c.lineTo(k * d, -k)
          c.lineTo(0, -n)
          c.closePath()
          c.fill()
        }
        c.rotate(s > 0 ? Math.PI / 2 : Math.PI / 4)
      }
      c.restore()
    }
    disk(65, bronze)
    disk(52, ink)
    disk(30, gold)
    c.restore()
    weathering(c, w, h)
  })
  const plaque = mesh(
    parent,
    new T.CircleGeometry(radius, 88),
    mat('white', 0.47, 0.31, { map: tex }),
    x,
    y,
    z,
  )
  plaque.rotation.x = -Math.PI / 2
  plaque.castShadow = false
  plaque.name = '風向星盤'
  return plaque
}
export function sign(parent: T.Object3D, name: string, sub: string, w: number, h: number) {
  const tex = paint(1280, 256, (c, x, y) => {
    c.fillStyle = '#0f2834'
    c.fillRect(0, 0, x, y)
    c.strokeStyle = '#e8b979'
    c.lineWidth = 4
    c.strokeRect(12, 12, x - 24, y - 24)
    c.lineWidth = 2
    c.strokeRect(21, 21, x - 42, y - 42)
    c.fillStyle = '#fff1c1'
    c.textAlign = 'center'
    c.font = 'bold 84px Georgia,serif'
    c.fillText(name, x / 2, 133, x - 130)
    c.font = '37px Georgia,serif'
    c.fillStyle = '#e9bc7e'
    c.fillText(sub, x / 2, 201, x - 111)
    for (const dx of [62, x - 62]) {
      c.save()
      c.translate(dx, y / 2)
      c.rotate(Math.PI * 0.25)
      c.fillRect(-10, -10, 20, 20)
      c.restore()
    }
    weathering(c, x, y)
  })
  const board = mesh(
    parent,
    new T.PlaneGeometry(w, h),
    mat('#fff5d9', 0.47, 0.15, {
      map: tex,
      emissive: '#ffe8c7',
      emissiveMap: tex,
      emissiveIntensity: 0.42,
    }),
  )
  board.name = name
  board.castShadow = false
  return board
}

export function carpet(parent: T.Object3D) {
  const pattern = paint(768, 768, (c, w, h) => {
    c.fillStyle = '#511c1c'
    c.fillRect(0, 0, w, h)
    c.translate(w / 2, h / 2)
    const borders = ['#a4864f', '#24393b', '#c68646', '#c68646', '#1d313c']
    borders.forEach((color, i) => {
      const a = 378 - i * 9
      c.strokeStyle = color
      c.lineWidth = i % 2 ? 9 : 4
      c.strokeRect(-a, -a, 2 * a, 2 * a)
    })
    const diamond = (x: number, y: number, r: number, color: string) => {
      c.fillStyle = color
      c.beginPath()
      c.moveTo(x - r, y)
      c.lineTo(x, y + r)
      c.lineTo(x + r, y)
      c.lineTo(x, y - r)
      c.closePath()
      c.fill()
    }
    for (let i = -6; i <= 6; i++)
      for (let j = -6; j <= 6; j++) {
        const x = i * 50,
          y = j * 50
        diamond(x, y, 19, (i + j) % 2 ? '#842d28' : '#a16b39')
        diamond(x, y, 14, '#342a27')
        diamond(x, y, 8, '#b49b68')
      }
    diamond(0, 0, 312, '#bf9251')
    diamond(0, 0, 303, '#612225')
    diamond(0, 0, 282, '#bd8f44')
    diamond(0, 0, 267, '#183336')
    for (let i = 0; i < 16; i++) {
      c.rotate(Math.PI / 8)
      diamond(0, 135, 39, '#9e662d')
      diamond(0, 135, 28, '#842825')
      diamond(0, 135, 8, '#d2af6e')
      c.fillStyle = '#c5a36b'
      c.fillRect(0, 0, 3, 91)
    }
    c.setTransform(1, 0, 0, 1, 0, 0)
    weathering(c, w, h)
  })
  const obj = mesh(
    parent,
    new T.PlaneGeometry(3.97, 4.67),
    mat('#e7cbaa', 0.97, 0, { map: pattern }),
    -5.56,
    1.017,
    1.52,
  )
  obj.rotation.x = -Math.PI / 2
  obj.castShadow = false
  return obj
}

export const noteLines = [
  '給接班的你，',
  '',
  '傍晚，風從溪谷推上來。',
  '你還記得木橋那一頭的屋子嗎？',
  '從這裡往下，只能看見雲。',
  '',
  '樓上的銅製控制台可以開天窗。',
  '等月亮升起，靠近望遠鏡，',
  '按下「尋找月亮」，',
  '替我看看那道彎彎的明暗交界。',
  '',
  '第一夜的紀念牌留在露台的西角。',
  '',
  '紀   手記',
]

export function logbook() {
  return paint(1536, 954, (c, w, h) => {
    c.fillStyle = '#efdfbc'
    c.fillRect(0, 0, w, h)
    c.lineWidth = 1
    c.strokeStyle = '#9680646c'
    for (let i = 0; i < 15; i++) {
      c.beginPath()
      c.moveTo(56, 165 + 50 * i)
      c.lineTo(w - 56, 165 + 50 * i)
      c.stroke()
    }
    c.fillStyle = '#2a323f'
    c.font = 'bold 49px Georgia, serif'
    c.fillText('JOURNAL    ·    14 / XII', 76, 115)
    c.font = '35px serif'
    noteLines.forEach((line, i) => c.fillText(line, i === noteLines.length - 1 ? 470 : 76, 207 + i * 50))
    c.fillStyle = '#944c34'
    c.font = 'bold 38px Georgia, serif'
    c.fillText('LUNA   /   22 h', 859, 121)
    c.save()
    c.translate(1142, 488)
    c.strokeStyle = '#363d48'
    c.fillStyle = '#56463526'
    c.lineWidth = 2.1
    c.beginPath()
    c.arc(0, 0, 248, 0, tau)
    c.fill()
    c.stroke()
    c.beginPath()
    c.ellipse(0, 0, 167, 248, 0, -Math.PI / 2, Math.PI / 2)
    c.stroke()
    const r = random(413)
    for (let i = 0; i < 145; i++) {
      const x = r() * 435 - 218,
        y = r() * 431 - 219
      if (Math.hypot(x, y) > 198) continue
      c.beginPath()
      c.ellipse(x, y, r() ** 3 * 28 + 4, r() ** 3 * 22 + 5, r(), 0, tau)
      c.fill()
      c.lineWidth = r() * 2
      c.stroke()
    }
    c.strokeStyle = '#87482c'
    for (const v of [-1, 1]) {
      c.beginPath()
      c.moveTo(0, 228 * v)
      c.lineTo(0, 281 * v)
      c.stroke()
      c.beginPath()
      c.moveTo(228 * v, 0)
      c.lineTo(281 * v, 0)
      c.stroke()
    }
    c.restore()
    c.font = '29px Georgia,serif'
    c.fillText('ALTA SPECULA      •      3 286  m', 914, 851)
    const g = c.createLinearGradient(711, 0, 831, 0)
    g.addColorStop(0, '#37221800')
    g.addColorStop(0.46, '#37221849')
    g.addColorStop(0.49, '#3c281bca')
    g.addColorStop(0.51, '#3722187f')
    g.addColorStop(1, '#37221800')
    c.fillStyle = g
    c.fillRect(711, 0, 120, h)
    weathering(c, w, h)
  })
}
export async function print(url: string) {
  const image = new Image()
  image.src = url
  await image.decode()
  return paint(900, 506, (c, w, h) => {
    c.fillStyle = '#caac7f'
    c.fillRect(0, 0, w, h)
    c.globalAlpha = 0.86
    c.filter = 'grayscale(1) sepia(.63) contrast(1.18)'
    c.drawImage(image, 0, 0, w, h)
    c.filter = 'none'
    weathering(c, w, h)
  })
}
