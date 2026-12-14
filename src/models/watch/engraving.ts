import { cos, sin, paint, random, tau } from '../../engine/art'
import { pitch } from './train'

type Brush = CanvasRenderingContext2D
const gold = '#f4d79b'
function ring(c: Brush, r: number, width = 1.5, color = gold) {
  c.lineWidth = width
  c.strokeStyle = color
  c.beginPath()
  c.arc(0, 0, r, 0, tau)
  c.stroke()
}
function radial(c: Brush, n: number, draw: (index: number) => void) {
  for (let i = 0; i < n; i++) {
    c.save()
    c.rotate((tau * i) / n)
    draw(i)
    c.restore()
  }
}
function star(c: Brush, r: number, width: number) {
  c.beginPath()
  for (let i = 0; i < 8; i++) {
    const a = (tau * i) / 8,
      d = i % 2 ? width : r
    c.lineTo(sin(a) * d, cos(a) * d)
  }
  c.closePath()
  c.fill()
}
function guilloche(c: Brush, r: number, n: number, amp: number) {
  c.strokeStyle = 'rgba(225,184,105,.5)'
  c.lineWidth = 0.9
  for (let i = 0; i < 24; i++) {
    c.beginPath()
    for (let j = 0; j <= 1440; j++) {
      const a = (tau * j) / 1440,
        d = r + sin(a * n + i * 0.18) * amp + i * 1.1
      c.lineTo(cos(a) * d, sin(a) * d)
    }
    c.stroke()
  }
}
function enamel(c: Brush, indigo: boolean) {
  c.translate(1024, 1024)
  const color = c.createRadialGradient(-310, -500, 0, 0, 0, 1080)
  color.addColorStop(0, indigo ? '#235576' : '#e4a750')
  color.addColorStop(0.58, indigo ? '#0a2b46' : '#7a411b')
  color.addColorStop(0.96, indigo ? '#030e1e' : '#452509')
  c.fillStyle = color
  c.fillRect(-1024, -1024, 2048, 2048)
  const rng = random(450)
  c.lineWidth = 1
  radial(c, 4700, () => {
    c.strokeStyle = rng() < 0.5 ? '#bee3fb1a' : '#000b141a'
    c.beginPath()
    c.moveTo(0, rng() * 300)
    c.lineTo(0, 1024)
    c.stroke()
  })
  for (let i = 10; i < 1010; i += 5) ring(c, i, 0.75, '#ffffff14')
  c.fillStyle = gold
  c.textAlign = 'center'
  c.textBaseline = 'middle'
}
export function dialMap(size = 2048) {
  return paint(size, size, (c) => {
    c.scale(size / 2048, size / 2048)
    enamel(c, true)
    const romans = ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI']
    for (const r of [995, 958, 922, 895, 660, 650, 586, 578]) ring(c, r, r === 895 || r === 650 ? 5 : 2)
    guilloche(c, 605, 60, 16)
    radial(c, 300, (i) => {
      const strong = i % 25 === 0
      c.fillStyle = strong ? '#fff0b6' : gold
      const w = strong ? 12 : i % 5 === 0 ? 4 : 1.8
      c.fillRect(-w / 2, -955, w, strong ? 57 : i % 5 === 0 ? 48 : 18)
      if (i % 25 === 0) {
        c.translate(0, -775)
        c.font = '168px "Times New Roman",serif'
        c.fillText(romans[i / 25], 0, 8, 318)
        c.translate(0, 237)
        c.rotate(Math.PI / 4)
        c.fillRect(-9, -9, 18, 18)
      }
    })
    c.save()
    c.translate(0, -398)
    star(c, 68, 10)
    c.rotate(0.785)
    star(c, 38, 7)
    c.restore()
    c.font = 'bold 56px Georgia,serif'
    c.fillText('A S T R A', 0, -272)
    c.font = '28px Georgia,serif'
    c.fillText('M É C A N I Q U E', 0, -210)
    c.font = '24px Georgia,serif'
    c.fillText('Nº  0 1', -385, 170)
    c.fillText('M M X X V I', 385, 170)
    c.translate(0, 345)
    ring(c, 205, 4)
    ring(c, 218)
    radial(c, 48, () => {
      c.fillRect(-2, 220, 4, 7)
    })
  })
}
export function lidMap(front: boolean, size = 2048) {
  return paint(size, size, (c) => {
    c.scale(size / 2048, size / 2048)
    enamel(c, !front)
    const rng = random(664)
    guilloche(c, 824, 48, 55)
    for (const r of [985, 947, 925, 760, 742, 607, 601, 378, 373]) ring(c, r)
    radial(c, 72, (i) => {
      c.fillRect(-1, -740, 2, i % 3 === 0 ? 52 : 26)
      if (i % 6 === 0) {
        c.translate(0, -655)
        star(c, 24, 5)
      }
    })
    for (let i = 0; i < 370; i++) {
      const d = 620 * Math.sqrt(rng()),
        angle = rng() * tau
      c.save()
      c.translate(cos(angle) * d, sin(angle) * d)
      star(c, 3 + rng() ** 4 * 16, 2)
      c.restore()
    }
    radial(c, 16, (i) => {
      const tip = i % 4 === 0 ? 675 : i % 2 === 0 ? 562 : 367
      c.fillStyle = gold
      c.strokeStyle = gold
      c.beginPath()
      c.moveTo(0, -tip)
      c.lineTo(71, -120)
      c.lineTo(0, 0)
      c.closePath()
      c.fill()
      c.beginPath()
      c.moveTo(0, -tip)
      c.lineTo(-71, -120)
      c.lineTo(0, 0)
      c.closePath()
      c.stroke()
    })
    c.fillStyle = front ? '#553014' : '#071524'
    c.beginPath()
    c.arc(0, 0, 151, 0, tau)
    c.fill()
    ring(c, 132, 4)
    ring(c, 118)
    c.fillStyle = gold
    star(c, 98, 16)
  })
}

/** 魚鱗紋底板。每一圈窩紋由弧線組成，在軸心周圍保留刻線。 */
export function plateMap(axles: readonly { x: number; y: number; teeth: number }[]) {
  return paint(1024, 1024, (c, w, h) => {
    const rng = random(639)
    c.fillStyle = '#102033'
    c.fillRect(0, 0, w, h)
    c.translate(w / 2, h / 2)
    for (let j = -12; j <= 12; j++)
      for (let i = -12; i <= 12; i++) {
        c.save()
        c.translate(i * 49 + (j % 2) * 25, j * 43)
        const tan = c.createLinearGradient(-25, -28, 20, 36)
        tan.addColorStop(0, '#13263b')
        tan.addColorStop(0.47, '#374960')
        tan.addColorStop(1, '#092032')
        c.fillStyle = tan
        c.beginPath()
        c.arc(0, 0, 37, 0, tau)
        c.fill()
        for (let k = 0; k < 19; k++) ring(c, 2 * k + 1, 0.7, rng() > 0.5 ? '#bddfff24' : '#00021538')
        c.restore()
      }
    for (const r of [403, 409, 449, 494, 502]) ring(c, r, 2, '#cab473a8')
    const scale = 512 / 0.813
    c.font = '19px Georgia, serif'
    c.textAlign = 'center'
    c.fillStyle = gold
    for (const { x, y, teeth } of axles) {
      c.save()
      c.translate(x * scale, -y * scale)
      ring(c, 25, 1, '#f1d78eae')
      ring(c, 30, 1.4, '#f1d78eae')
      ring(c, teeth * scale * pitch, 1.6, '#d8a7686b')
      c.fillText(String(teeth) + ' T', 0, -38)
      c.restore()
    }
    c.save()
    c.translate(316, 108)
    star(c, 21, 5)
    c.rotate(Math.PI * 0.25)
    star(c, 12, 3)
    c.restore()
    c.translate(-134, 300)
    c.rotate(0.44)
    c.font = 'bold 22px Georgia,serif'
    c.fillText('A S T R A', 0, 0)
    c.font = '16px Georgia,serif'
    c.fillText('Nº   0 1', 0, 22)
  })
}
