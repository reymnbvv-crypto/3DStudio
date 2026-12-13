import type { Encounter } from '../../explore/world'
import { pots, benches } from './layout'
import * as T from 'three'
import {
  batch,
  beam,
  box,
  cos,
  cyl,
  group,
  instances,
  mat,
  mesh,
  paint,
  random,
  sin,
  tau,
} from '../../engine/art'
import { timber } from '../../engine/surfaces'

/** 壓克力套色版畫。 */
function screenPrint(n: number, grain: HTMLCanvasElement) {
  return paint(512, 768, (c, w, h) => {
    const colors = ['#efe5cb', '#d5582c', '#202f35', '#849382', '#f0a632', '#224051']
    c.fillStyle = colors[n % 2 ? 0 : 5]
    c.fillRect(0, 0, w, h)
    c.save()
    c.translate(w / 2, h / 2)
    const phase = (n + 0.5) / 10
    c.rotate(0.24 - phase * 0.5 + (n % 2 ? -0.13 : 0.08))
    const circle = (x: number, y: number, r: number, color: string) => {
      c.fillStyle = color
      c.beginPath()
      c.arc(x, y, r, 0, tau)
      c.fill()
    }
    // 在十張版畫間移動太陽，線影的長度和傾角隨太陽高度變化。
    const azimuth = (phase - 0.5) * Math.PI
    const x = 83 * sin(azimuth),
      y = -49 - 116 * cos(azimuth)
    const ink = n % 2 ? colors[2] : colors[0]
    const radius = 128 + 44 * cos(azimuth)
    circle(x, y, radius, colors[n % 3 ? 1 : 4])
    circle(-1.25 * x, 88, 78 + 34 * sin(phase * Math.PI), ink)
    c.strokeStyle = ink
    c.lineWidth = 1.5
    c.beginPath()
    c.arc(x, y, radius + 23, Math.PI * (0.78 + phase), Math.PI * (1.54 + phase))
    c.stroke()
    c.translate(-x, 52)
    c.rotate(0.43 * sin(azimuth))
    const strokes = 17 + n
    for (let i = 0; i < strokes; i++) {
      c.fillStyle = n % 2 ? colors[2] : colors[4]
      c.fillRect(
        -115 + (230 * i) / strokes,
        0,
        139 / strokes,
        80 + 89 * Math.abs(sin(azimuth)) + 76 * sin((Math.PI * i) / strokes),
      )
    }
    c.restore()
    c.fillStyle = n % 2 ? colors[2] : colors[0]
    c.font = 'italic 18px serif'
    c.fillText('Gnomon     /     ' + String(n + 1).padStart(2, '0'), 37, h - 37)
    c.fillStyle = colors[1]
    c.fillRect(w - 54, h - 53, 16, 16)
    c.drawImage(grain, 0, 0)
  })
}
export function prints(parent: T.Object3D) {
  const works: Encounter[] = []
  const black = mat('#201517', 0.53, 0.42)
  const brass = mat('#bb853e', 0.42, 0.76)
  const grain = paint(512, 768, (c, w, h) => {
    const rng = random(317)
    for (let i = 0; i < 96000; i++) {
      c.fillStyle = rng() > 0.5 ? '#00000010' : '#ffffff1c'
      c.fillRect(rng() * w, rng() * h, 1.84, 2.32)
    }
  })
  for (let i = 0; i < 10; i++) {
    const left = i < 3,
      rear = i >= 6
    const g = rear
      ? group(parent, -4.35 + (i - 6) * 2.9, 6.14, -7.775)
      : group(parent, left ? -6.79 : 6.79, left ? 2.17 : 5.66, -4.52 + 4.25 * (i % 3))
    if (!rear) g.rotation.y = left ? Math.PI / 2 : -Math.PI / 2
    box(g, black, 1.89, 2.78, 0.083, 0, 0, 0)
    const art = mesh(
      g,
      new T.PlaneGeometry(1.8, 2.69),
      new T.MeshLambertMaterial({ map: screenPrint(i, grain.image) }),
      0,
      0,
      0.048,
    )
    art.castShadow = false
    for (const side of [-1, 1]) {
      box(g, black, 0.054, 2.78, 0.075, side * 0.921, 0, 0.034)
      box(g, black, 1.79, 0.046, 0.075, 0, 1.367 * side, 0.034)
      box(g, brass, 0.07, 0.126, 0.02, side * 0.744, 0.819, -0.053)
      beam(g, brass, 0.006, [0.744 * side, 0.821, -0.066], [0, 1.163, -0.069])
    }
    batch(g)
    const tag = box(parent, black, 0.25, 0.142, 0.025, 0, 0, 0)
    tag.position.set(1.16, -0.89, 0).applyQuaternion(g.quaternion).add(g.position)
    tag.quaternion.copy(g.quaternion)
    const number = String(i + 1).padStart(2, '0')
    const title = '日晷 · ' + number
    const edition = paint(512, 360, (c, w, h) => {
      c.fillStyle = '#f3e4be'
      c.fillRect(0, 0, w, h)
      c.fillStyle = '#362819'
      c.font = 'bold 39px serif'
      c.fillText(title, 38, 77)
      c.fillRect(38, 108, 432, 2)
      c.font = '24px serif'
      c.fillText('壓克力套色版畫　2026', 38, 166)
      c.font = 'italic 23px serif'
      c.fillText('3D Studio  /  Sundial', 38, 276)
      c.fillStyle = '#c53d27'
      c.fillRect(408, 234, 62, 62)
      c.fillStyle = '#fff'
      c.font = 'bold 34px serif'
      c.fillText(number, 422, 278)
    })
    const label = new T.MeshLambertMaterial({ map: edition })
    const face = mesh(tag, new T.PlaneGeometry(0.218, 0.132), label, 0, 0, 0.014)
    face.castShadow = false
    const back = mesh(g, new T.PlaneGeometry(1.51, 1.06), label, 0, 0.14, -0.043)
    back.rotation.y = Math.PI
    works.push({
      id: 'study',
      at: g.position.toArray(),
      width: 1.15,
      reach: 3.15,
      label: '取下《' + title + '》',
      cue: 'pick',
      item: {
        object: g,
        title,
        description:
          '日晷系列的第 ' +
          (i + 1) +
          ' 張套色版畫。圓盤記錄太陽的位置，疏密相間的線條留下影子。翻面可查看版次。',
      },
    })
  }
  grain.dispose()
  return works
}

export function furnishing(parent: T.Object3D) {
  const walnut = mat('#936343', 0.65, 0, { map: timber() })
  const iron = mat('#292827', 0.4, 0.57)
  const leather = mat('#ac5931', 0.63)
  const g = group(parent)
  for (const z of benches) {
    for (const side of [-1, 1]) {
      box(g, iron, 1.06, 0.42, 0.092, -4.32, 0.21, z + side * 1.158)
    }
    box(g, walnut, 1.067, 0.107, 2.78, -4.32, 0.465, z)
    for (let i = 0; i < 3; i++) box(g, leather, 0.94, 0.1, 0.854, -4.32, 0.555, z + 0.882 * (i - 1))
  }
  for (let i = 0; i < 19; i++) box(g, walnut, 0.267, 7.9, 0.229, -6.13 + i * 0.674, 3.95, 7.646)
  batch(g)
  const pot = mat('#a28e7a', 0.87)
  const leaf = new T.SphereGeometry(1, 10, 6)
  const leaves = new T.MeshStandardMaterial({ color: '#355436', roughness: 0.54 })
  const r = random(122)
  for (const [x, y, z] of pots) {
    cyl(parent, pot, 0.38, 0.81, x, y + 0.41, z, 32, 0.52)
    cyl(parent, iron, 0.465, 0.01, x, y + 0.814, z)
  }
  instances(parent, leaf, leaves, pots.length * 42, (i, obj, c) => {
    const [x, y, z] = pots[Math.floor(i / 42)]
    const a = i * 2.4
    const t = (i % 42) / 42
    obj.position.set(x + 0.41 * t * cos(a), y + 1.12 + 0.54 * (1 - t), z + 0.41 * t * sin(a))
    obj.scale.set(0.092 + r() * 0.17, 0.56 + (1 - t) * 0.43, 0.028)
    obj.rotation.set(0, -a, -t * 1.56, 'YXZ')
    c.setScalar(0.72 + r() * 1.64)
  })
}
