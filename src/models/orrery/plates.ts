import * as T from 'three'
import { paint, random, tau, sin, cos } from '../../engine/art'
const houses = [
  'ARIES',
  'TAURUS',
  'GEMINI',
  'CANCER',
  'LEO',
  'VIRGO',
  'LIBRA',
  'SCORPIO',
  'SAGITTARIUS',
  'CAPRICORN',
  'AQUARIUS',
  'PISCES',
]
export function zodiac(mini: boolean) {
  const size = mini ? 768 : 2048
  return paint(size, size, (c, w) => {
    const r = random(988)
    c.scale(w / 2048, w / 2048)
    c.translate(1024, 1024)
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    const gradient = c.createRadialGradient(0, 0, 884, 0, 0, 1024)
    gradient.addColorStop(0, '#0a1422')
    gradient.addColorStop(0.32, '#1e465e')
    gradient.addColorStop(0.54, '#142e43')
    gradient.addColorStop(1, '#001527')
    c.fillStyle = gradient
    c.fillRect(-1024, -1024, 2048, 2048)
    for (let i = 0; i < 18000; i++) {
      const a = r() * tau,
        d = 870 + r() * 160
      c.fillStyle = r() < 0.5 ? '#89bbc033' : '#fbe4a82c'
      c.fillRect(cos(a) * d, sin(a) * d, r() * 2 + 1, r() * 2 + 1)
    }
    c.fillStyle = c.strokeStyle = '#e8bc79'
    for (const radius of [892, 897, 905, 944, 954, 999, 1017]) {
      c.beginPath()
      c.arc(0, 0, radius, 0, tau)
      c.lineWidth = [897, 954, 999].includes(radius) ? 3 : 1.3
      c.stroke()
    }
    for (let i = 0; i < 720; i++) {
      c.save()
      c.rotate((tau * i) / 720)
      c.fillRect(-0.8, 907, 1.6, i % 10 === 0 ? 32 : i % 2 === 0 ? 19 : 11)
      if (i % 2 === 0) c.fillRect(-1, 1003, 2, i % 6 === 0 ? 12 : 6)
      if (i % 60 === 0) {
        c.beginPath()
        c.moveTo(0, 948)
        c.lineTo(12, 976)
        c.lineTo(0, 1002)
        c.lineTo(-12, 976)
        c.closePath()
        c.fillStyle = i % 60 === 0 ? '#ffde9f' : '#ac8256'
        c.fill()
        c.fillStyle = '#082536'
        c.beginPath()
        c.arc(0, 976, 5, 0, tau)
        c.fill()
      }
      c.restore()
    }
    for (let i = 0; i < 12; i++) {
      c.save()
      c.rotate((tau * (i + 0.5)) / 12)
      c.fillStyle = '#ffde9c'
      const word = houses[i]
      c.font = 'bold 28px serif'
      for (let j = 0; j < word.length; j++) {
        c.save()
        c.rotate(-(j - (word.length - 1) / 2) * 0.0247)
        c.fillText(word[j], 0, 978)
        c.restore()
      }
      for (const dir of [-1, 1]) {
        c.save()
        c.rotate(0.184 * dir)
        c.font = '20px serif'
        c.fillText(String((360 + i * 30 + (dir === 1 ? 30 : 0)) % 360) + '°', 0, 977)
        c.restore()
      }
      c.restore()
    }
  })
}

export function chart(mini: boolean) {
  const n = mini ? 512 : 1024
  return paint(n, n, (c, w) => {
    c.scale(w / 1024, w / 1024)
    c.translate(512, 512)
    const bg = c.createLinearGradient(0, -512, 0, 512)
    bg.addColorStop(0, '#143749')
    bg.addColorStop(1, '#071224')
    c.fillStyle = bg
    c.fillRect(-512, -512, 1024, 1024)
    const r = random(67354)
    for (let i = 0; i < 1400; i++) {
      const x = (r() - 0.5) * 1024,
        y = (r() - 0.5) * 1024
      c.fillStyle = 'rgba(252,224,145,' + (0.17 + r() * 0.83) + ')'
      c.beginPath()
      c.arc(x, y, 0.34 + r() ** 3 * 1.94, 0, tau)
      c.fill()
    }
    c.strokeStyle = '#9fbfcb62'
    for (let i = 1; i < 15; i++) {
      c.beginPath()
      c.arc(0, 0, 33 * i, 0, tau)
      c.stroke()
    }
    c.strokeStyle = '#e3b565'
    for (let i = 0; i < 36; i++) {
      c.rotate(tau / 36)
      c.lineWidth = i % 3 === 0 ? 1 : 0.5
      c.beginPath()
      c.moveTo(0, 75)
      c.lineTo(0, 505)
      c.stroke()
    }
    for (let i = 0; i < 8; i++) {
      c.rotate(tau / 8)
      c.beginPath()
      c.moveTo(0, 321)
      c.lineTo(10, 70)
      c.lineTo(-10, 70)
      c.closePath()
      c.stroke()
    }
  })
}
export function plaque() {
  return paint(1024, 128, (c, w, h) => {
    c.fillStyle = '#0c232e'
    c.fillRect(0, 0, w, h)
    c.strokeStyle = c.fillStyle = '#efd39b'
    c.lineWidth = 3
    c.strokeRect(8, 8, w - 16, h - 16)
    c.textAlign = 'center'
    c.font = 'bold 60px serif'
    c.fillText('A S T R A     ·     M M X X V I', w / 2, 86)
    for (const s of [-1, 1]) {
      c.beginPath()
      c.arc(w * 0.5 + s * 447, 64, 10, 0, tau)
      c.fill()
    }
  })
}

/** 最外部的極座標環帶，讓環面上的短字沿著圓周排列。 */
export function polarMap(inner: number, outer: number, steps: number) {
  const g = new T.RingGeometry(inner, outer, steps)
  const uv = g.attributes.uv
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (i % (steps + 1)) / steps, i <= steps ? 0 : 1)
  return g
}
export function engravedArch() {
  const tex = paint(2048, 64, (c, w, h) => {
    c.fillStyle = '#10293b'
    c.fillRect(0, 0, w, h)
    c.fillStyle = '#edc07a'
    c.textAlign = 'center'
    c.font = 'bold 26px serif'
    for (let i = 0; i <= 180; i++) {
      const x = (i * w) / 180
      c.fillRect(x - 0.8, 0, 1.6, i % 10 === 0 ? 24 : i % 5 === 0 ? 17 : 10)
      c.fillRect(x - 0.7, 59, 1.4, 5)
      if (i % 10 === 0 && i > 0 && i < 180) c.fillText(String(90 - Math.abs(90 - i)), x, 49)
    }
  })
  const g = new T.RingGeometry(4.157, 4.344, 160, 1, 0, Math.PI)
  const uv = g.attributes.uv
  for (let i = 0; i < uv.count; i++) uv.setXY(i, 1 - (i % 161) / 160, i <= 160 ? 0 : 1)
  return { g, tex }
}
