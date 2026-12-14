import * as T from 'three'
import { ball, box, cyl, group, mat, mesh, paint, random } from '../../engine/art'
import { panel, type Craft } from './craft'
import { PI, cos, sin, tau } from './island'

type Canvas = CanvasRenderingContext2D
export function salt(c: Canvas, w: number, h: number, seed: number) {
  const r = random(seed)
  for (let i = 0; i < w * h * 0.193; i++) {
    c.fillStyle = r() > 0.56 ? '#59371a22' : '#ffedca22'
    c.fillRect(r() * w, r() * h, 1 + r() * 1.58, 0.5 + r() * 1.647)
  }
}
export function seascape(c: Canvas, w: number, h: number, seed: number) {
  const r = random(seed)
  const warm = seed % 2
  c.fillStyle = warm ? '#e5b683' : '#92b4b7'
  c.fillRect(0, 0, w, h)
  c.fillStyle = '#fff0cc'
  c.beginPath()
  c.arc(w * 0.73, h * 0.257, h * 0.136, 0, tau)
  c.fill()
  c.fillStyle = '#fce3bd98'
  for (let i = 0; i < 27; i++) {
    c.beginPath()
    c.ellipse(w * r(), h * (0.14 + 0.271 * r()), r() * 0.2 * w, h * 0.017 * r(), 0, 0, tau)
    c.fill()
  }
  c.fillStyle = warm ? '#547779' : '#397080'
  c.fillRect(0, 0.526 * h, w, h)
  for (let i = 0; i < 283; i++) {
    c.fillStyle = r() > 0.5 ? '#375e5d99' : '#fbf3c8aa'
    c.fillRect(w * r(), h * (0.553 + r() * 0.45), w * r() * 0.109, 1.16 + r() * 0.36)
  }
  for (let j = 0; j < 3; j++) {
    c.fillStyle = ['#72867f', '#415a50', '#2c4544'][j]
    c.beginPath()
    c.moveTo(0, h)
    for (let i = 0; i <= 48; i++) {
      const u = i / 48
      c.lineTo(
        u * w * (0.65 - 0.141 * j),
        h * (0.34 + j * 0.156 + 0.182 * u + 0.029 * sin(i * 0.341) + r() * 0.032),
      )
    }
    c.lineTo(w * (0.668 - 0.14 * j), h * (0.618 + 0.138 * j))
    c.lineTo(0, h * (0.616 + 0.149 * j))
    c.closePath()
    c.fill()
  }
  if (warm) {
    c.fillStyle = '#ede2c7'
    c.beginPath()
    c.moveTo(w * 0.292, h * 0.454)
    c.lineTo(w * 0.34, h * 0.454)
    c.lineTo(w * 0.329, h * 0.147)
    c.lineTo(w * 0.304, h * 0.147)
    c.fill()
    c.fillStyle = '#833a25'
    c.fillRect(w * 0.291, h * 0.127, w * 0.051, h * 0.043)
    c.fillStyle = '#2c4242'
    c.fillRect(w * 0.307, h * 0.075, w * 0.021, h * 0.055)
  } else {
    c.fillStyle = '#e7cd97'
    c.beginPath()
    c.moveTo(w * 0.68, h * 0.721)
    c.lineTo(w * 0.814, h * 0.696)
    c.lineTo(w * 0.774, h * 0.362)
    c.closePath()
    c.fill()
    c.fillStyle = '#242e30'
    c.fillRect(w * 0.661, h * 0.727, w * 0.192, h * 0.039)
  }
  for (let i = 0; i < 6; i++) {
    const x = (0.45 + r() * 0.235) * w,
      y = (0.105 + r() * 0.169) * h
    c.beginPath()
    c.moveTo(x - 9, y - 4)
    c.quadraticCurveTo(x - 3, y - 5, x, y)
    c.quadraticCurveTo(x + 2, y - 7, x + 9, y - 7)
    c.strokeStyle = '#37473d'
    c.lineWidth = 1.52
    c.stroke()
  }
  salt(c, w, h, seed)
}

export function picture(
  p: T.Object3D,
  m: Craft,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  angle: number,
  seed: number,
) {
  const g = group(p, x, y, z)
  g.rotation.y = angle
  const border = Math.min(0.059, w * 0.082)
  panel(g, m.wood, '#4c3023', w, h, 0.054, 0, 0, 0, 0.24)
  box(g, m.cream, w - border, h - border, 0.019, 0, 0, 0.027)
  const map = paint(374, 256, (c, w, h) => seascape(c, w, h, seed))
  mesh(
    g,
    new T.PlaneGeometry(w - border * 2, h - border * 2),
    mat('#fff7eb', 0.745, 0, { map }),
    0,
    0,
    0.038,
  )
  for (const k of [-1, 1]) {
    panel(g, m.wood, '#775335', w, border * 0.61, 0.031, 0, (k * (h - border * 0.613)) / 2, 0.035, 0.27)
    panel(
      g,
      m.wood,
      '#775335',
      border * 0.61,
      h - border,
      0.031,
      (k * (w - border * 0.613)) / 2,
      0,
      0.035,
      0.22,
    )
  }
  return g
}

export function calendar(p: T.Object3D, m: Craft, x: number, y: number, z: number, angle: number) {
  const g = group(p, x, y, z)
  g.rotation.y = angle
  const map = paint(416, 584, (c, w, h) => {
    c.fillStyle = '#f0e4c7'
    c.fillRect(0, 0, w, h)
    seascape(c, w, 237, 517)
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.font = 'bold 31px Georgia,serif'
    c.fillStyle = '#3c554c'
    c.fillText('SEPTEMBER   1998', w / 2, 273)
    c.lineWidth = 2
    for (let i = 0; i < 7; i++) {
      c.fillStyle = i === 6 ? '#a34431' : '#393826'
      c.font = 'bold 15px Georgia,serif'
      const x = 46 + i * 54
      c.fillText(['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'][i], x, 313)
      c.font = '24px Georgia,serif'
      for (let j = 0; j < 5; j++)
        if (j || i) {
          const day = j * 7 + i
          if (day > 30) break
          const y = 355 + j * 46
          c.fillText(String(day), x, y)
          if (day === 7 || day === 15 || day === 26) {
            c.strokeStyle = '#bb3f2c'
            c.beginPath()
            c.ellipse(x, y, 21, 18, 0.26, 0, tau)
            c.stroke()
          }
        }
    }
    c.fillStyle = '#374468'
    c.font = 'italic 20px Georgia,serif'
    c.fillText('apples  •  thyme  •  milk', 286, 555)
    salt(c, w, h, 991)
  })
  box(g, m.cream, 0.516, 0.724, 0.012, 0, 0, 0)
  mesh(g, new T.PlaneGeometry(0.511, 0.716), mat('#faf1df', 0.818, 0, { map }), 0, 0, 0.011)
  box(g, m.blue, 0.546, 0.019, 0.027, 0, 0.36, 0.006)
  ball(g, m.brass, 0.017, 0, 0.413, 0, 10)
  for (let i = 0; i < 13; i++) box(g, m.black, 0.006, 0.044, 0.034, (i - 6) * 0.037, 0.355, 0)
  g.rotation.z = 0.032
  return g
}

export function clockFace(p: T.Group, m: Craft, x: number, y: number, z: number, a: number) {
  const g = group(p, x, y, z)
  g.rotation.y = a
  const face = group(g)
  const map = paint(300, 300, (c, w, h) => {
    c.fillStyle = '#f3e2b9'
    c.fillRect(0, 0, w, h)
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.fillStyle = '#382521'
    c.font = 'bold 28px Georgia,serif'
    for (let i = 1; i <= 60; i++) {
      const b = (i * tau) / 60
      c.fillRect(150 + 135 * sin(b), 150 - 135 * cos(b), i % 5 ? 2 : 5, i % 5 ? 2 : 5)
      if (i % 5 === 0) c.fillText(String(i / 5), 150 + 109 * sin(b), 150 - 109 * cos(b))
    }
    c.font = '12px Georgia,serif'
    c.fillText('NORTH  QUAY', 150, 87)
    salt(c, w, h, 342)
  })
  cyl(face, m.bronze, 0.256, 0.078, 0, 0, 0, 36).rotation.x = PI / 2
  cyl(face, m.dark, 0.242, 0.089, 0, 0, 0, 36).rotation.x = PI / 2
  mesh(face, new T.CircleGeometry(0.229, 40), mat('#f9eddb', 0.53, 0, { map }), 0, 0, 0.046)
  const hands = [0, 1].map((i) => {
    const h = group(g, 0, 0, 0.052 + i * 0.007)
    box(h, m.black, i ? 0.009 : 0.016, i ? 0.197 : 0.136, 0.006, 0, i ? 0.087 : 0.055, 0)
    return h
  })
  ball(g, m.brass, 0.016, 0, 0, 0.064)
  return (hour: number) => {
    hands[0].rotation.z = (-hour * PI) / 6
    hands[1].rotation.z = -hour * tau
  }
}
