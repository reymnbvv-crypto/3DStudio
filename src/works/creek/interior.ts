import * as T from 'three'
import { ball, batch, box, cyl, group, mat, mesh, paint, random } from '../../engine/art'
import { timber } from '../../engine/surfaces'
import { bend, width } from './land'

/** 用溪谷相同的河道中心與河寬，繪製木屋牆上的手繪地圖。 */
function valleyMap() {
  return paint(1152, 810, (c, w, h) => {
    const rnd = random(458)
    const mx = (x: number) => w * 0.5 + x * 32
    const mz = (z: number) => h * 0.5 + z * 32
    c.fillStyle = '#f0d5a1'
    c.fillRect(0, 0, w, h)
    for (let i = 0; i < 75000; i++) {
      c.fillStyle = rnd() < 0.48 ? '#7e3a1a13' : '#fffbc13b'
      c.fillRect(rnd() * w, rnd() * h, 2, 2)
    }
    c.strokeStyle = '#5e572132'
    c.lineWidth = 1
    for (let i = -10; i < 11; i++) {
      c.beginPath()
      c.moveTo(mx(i * 2), 0)
      c.lineTo(mx(i * 2), h)
      c.stroke()
      c.beginPath()
      c.moveTo(0, mz(i * 2))
      c.lineTo(w, mz(i * 2))
      c.stroke()
    }
    c.beginPath()
    for (let i = -140; i <= 140; i++) {
      const z = i / 10
      c.lineTo(mx(bend(z) - width(z)), mz(z))
    }
    for (let i = 140; i >= -140; i--) {
      const z = i / 10
      c.lineTo(mx(bend(z) + width(z)), mz(z))
    }
    c.closePath()
    c.fillStyle = '#61999d'
    c.fill()
    c.strokeStyle = '#445747'
    c.lineWidth = 3
    c.stroke()
    for (let i = 0; i < 425; i++) {
      const x = rnd() * 31 - 15.5,
        z = rnd() * 22 - 11
      if (
        Math.abs(x - bend(z)) < width(z) + 1.35 ||
        (Math.abs(x) < 8 && z > -7) ||
        Math.abs(z - 2.8) < 1 ||
        (x < -6 && z < -6) ||
        (x > 11 && z < -4.5)
      )
        continue
      c.save()
      c.translate(mx(x), mz(z))
      const s = 0.48 + rnd() * 0.69
      c.scale(s, s)
      c.beginPath()
      c.moveTo(0, -31)
      c.lineTo(-11, 0)
      c.lineTo(11, 0)
      c.fillStyle = i % 3 ? '#445943' : '#738052'
      c.fill()
      c.fillRect(-1.5, 0, 3, 8)
      c.restore()
    }
    c.setLineDash([8, 7])
    c.lineWidth = 5
    c.strokeStyle = '#95482c'
    c.beginPath()
    c.moveTo(mx(-13.55), mz(2.8))
    c.lineTo(mx(5.8), mz(2.8))
    c.lineTo(mx(5.8), mz(-2))
    c.stroke()
    c.setLineDash([])
    for (let i = -4; i < 4; i += 0.41) {
      c.fillStyle = '#73502e'
      c.fillRect(mx(i), mz(2.02), 10, 50)
    }
    c.fillStyle = '#842f19'
    c.fillRect(mx(4.6), mz(-3.95), 83, 62)
    c.beginPath()
    c.moveTo(mx(4.18), mz(-3.9))
    c.lineTo(mx(5.87), mz(-5.33))
    c.lineTo(mx(7.57), mz(-3.9))
    c.fill()
    c.fillStyle = '#ffd489'
    c.fillRect(mx(5.58), mz(-2.98), 21, 32)
    c.fillStyle = '#3e3b28'
    c.font = 'bold 52px serif'
    c.fillText('靜 謐 之 境', 74, 114)
    c.font = '19px serif'
    c.fillText('S T I L L W A T E R    /    0 1', 76, 155)
    c.font = 'bold 29px serif'
    c.fillText('杉林步道', mx(-10), mz(1.76))
    c.fillText('木屋', mx(5), mz(-0.67))
    c.fillText('拱木橋', mx(-0.97), mz(5.26))
    c.fillText('N', 1000, 99)
    c.beginPath()
    c.moveTo(1011, 112)
    c.lineTo(985, 202)
    c.lineTo(1011, 180)
    c.lineTo(1037, 202)
    c.fill()
    c.fillStyle = '#9b3726'
    c.fillRect(964, 665, 81, 81)
    c.fillStyle = '#fff5d2'
    c.font = 'bold 42px serif'
    c.fillText('杉', 983, 721)
    c.strokeStyle = '#6f502e'
    c.lineWidth = 3
    for (const inset of [30, 39]) c.strokeRect(inset, inset, w - inset * 2, h - inset * 2)
  })
}

export function interior(scene: T.Object3D) {
  const room = group(scene, 5.8, 1.24, 0),
    wood = timber()
  const walnut = mat('#683a21', 0.73, 0, { map: wood }),
    oak = mat('#b77443', 0.8, 0, { map: wood })
  const brass = mat('#c09853', 0.42, 0.35),
    iron = mat('#41291d', 0.7, 0.27)
  const linen = mat('#f3cd89', 0.92),
    moss = mat('#445535', 0.97),
    pine = mat('#204c44', 0.87)
  const colors = ['#313940', '#993c27', '#45533c', '#264451', '#995328', '#dd9550', '#79402b'].map((hex) =>
    mat(hex, 0.8),
  )
  const rng = random(178)
  // 立柱、屋架和吊燈的黃銅飾圈
  for (const z of [-5.24, -3.83, -1.94, -0.21]) {
    for (const s of [-1, 1]) box(room, walnut, 0.128, 2.75, 0.145, s * 2.565, 1.35, z)
    box(room, walnut, 5.3, 0.16, 0.164, 0, 2.66, z)
  }
  for (const y of [2.144, 2.245, 2.495])
    cyl(room, iron, y === 2.495 ? 0.179 : y === 2.245 ? 0.265 : 0.313, 0.035, 0, y, -2.65, 32)
  for (let i = 0; i < 10; i++) {
    const a = (i * Math.PI) / 5
    const rib = box(room, brass, 0.017, 0.405, 0.017, 0, 2.32, -2.65)
    rib.rotation.order = 'YXZ'
    rib.rotation.y = a
    rib.translateZ(0.242)
    rib.rotateX(-0.335)
  }
  cyl(room, brass, 0.08, 0.147, 0, 2.573, -2.65, 12)
  // 書櫃與不同裝幀的舊書
  for (const x of [-2.45, -1.056]) box(room, walnut, 0.093, 2.34, 0.39, x, 1.17, -5.02)
  for (let i = 0; i < 6; i++) box(room, oak, 1.47, 0.064, 0.402, -1.75, 0.088 + i * 0.44, -5.02)
  for (let i = 0; i < 5; i++) {
    let x = -2.38
    for (let j = 0; j < 17; j++) {
      const wide = 0.046 + 0.065 * rng(),
        high = 0.224 + rng() * 0.145
      if (x + wide > -1.11) break
      const z = -4.978 + rng() * 0.038
      const base = 0.122 + i * 0.44
      box(
        room,
        colors[Math.floor(rng() * colors.length)],
        wide,
        high,
        0.241,
        x + wide * 0.5,
        base + high / 2,
        z,
      )
      for (const offset of [0.037, high - 0.05])
        box(room, brass, wide * 0.82, 0.009, 0.008, x + wide * 0.5, base + offset, z + 0.121)
      x += wide + 0.009
    }
  }
  // 牆上的地圖與細框
  const chart = group(scene, 5.75, 2.96, -5.238)
  box(chart, walnut, 1.834, 1.318, 0.074, 0, 0, 0)
  box(chart, brass, 1.776, 1.254, 0.013, 0, 0, 0.039)
  mesh(
    chart,
    new T.PlaneGeometry(1.728, 1.215),
    new T.MeshLambertMaterial({ map: valleyMap() }),
    0,
    0,
    0.048,
  )
  const backing = mesh(chart, new T.PlaneGeometry(1.71, 1.18), walnut, 0, 0, -0.039)
  backing.rotation.y = Math.PI
  // 窗框、簾布和杯子
  for (const side of [-1, 1]) {
    box(room, oak, 0.32, 0.075, 2.31, side * 2.49, 0.622, -2.7)
    box(room, walnut, 0.062, 0.061, 2.51, side * 2.435, 2.219, -2.7)
    for (const edge of [-1, 1])
      for (let k = 0; k < 6; k++) {
        const z = -2.7 + edge * (0.776 + k * 0.06)
        box(
          room,
          k % 2 ? moss : pine,
          0.066,
          1.87,
          0.076,
          side * (2.43 + 0.047 * (k % 2)),
          1.27,
          z,
        ).rotation.y = (k % 2 ? 1 : -1) * 0.3
      }
  }
  const cup = cyl(room, linen, 0.061, 0.12, 0, 0, 0, 20, 0.072)
  cup.position.set(-1.72, 0.935, -1.628)
  cyl(room, walnut, 0.064, 0.004, -1.72, 0.997, -1.628, 24)
  mesh(room, new T.TorusGeometry(0.041, 0.013, 8, 20), linen, -1.652, 0.932, -1.628)
  // 床頭板、毯子滾邊、枕頭
  box(room, walnut, 1.45, 0.99, 0.075, 1.71, 0.5, -4.989)
  for (let j = 0; j < 12; j++) box(room, oak, 0.064, 0.69, 0.04, 1.107 + j * 0.11, 0.614, -4.938)
  for (const z of [-4.14, -4.084, -2.91, -2.833]) {
    box(room, linen, 1.444, 0.011, 0.028, 1.71, 0.662, z)
    for (const side of [-1, 1]) box(room, linen, 0.01, 0.16, 0.032, 1.71 + side * 0.721, 0.58, z)
  }
  const pillow = ball(room, linen, 0.348, 1.8, 0.704, -4.598, 20)
  pillow.scale.set(1.71, 0.34, 0.64)
  for (const x of [-0.92, 0.92]) box(room, linen, 0.032, 0.009, 2.81, x, 0.033, -2.61)
  for (const z of [-3.993, -1.223]) box(room, linen, 1.88, 0.009, 0.02, 0, 0.033, z)
  batch(room)
  return chart
}
