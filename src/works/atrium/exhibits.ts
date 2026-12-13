import * as T from 'three'
import {
  batch,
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
function screenPrint(n: number) {
  const rng = random(n * 18)
  return paint(512, 768, (c, w, h) => {
    const colors = ['#efe5cb', '#d5582c', '#202f35', '#849382', '#f0a632', '#224051']
    c.fillStyle = colors[n % 2 ? 0 : 5]
    c.fillRect(0, 0, w, h)
    c.save()
    c.translate(w / 2, h / 2)
    c.rotate(n % 2 ? 0 : 0.23)
    const circle = (x: number, y: number, r: number, color: string) => {
      c.fillStyle = color
      c.beginPath()
      c.arc(x, y, r, 0, tau)
      c.fill()
    }
    circle(0, -99, 167, colors[n % 3 ? 1 : 4])
    circle(-100, 76, 107, n % 2 ? colors[2] : colors[0])
    for (let i = 0; i < 25; i++) {
      c.fillStyle = colors[n % 2 ? 2 : 4]
      c.fillRect(-83 + i * 11, 36, 5.8, 100 + 108 * sin(i * 0.121))
    }
    c.restore()
    for (let i = 0; i < 96000; i++) {
      c.fillStyle = rng() > 0.5 ? '#0000000e' : '#ffffff19'
      c.fillRect(rng() * w, rng() * h, 1.84, 2.32)
    }
  })
}
export function prints(parent: T.Object3D) {
  const black = mat('#201517', 0.53, 0.42)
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
      new T.MeshLambertMaterial({ map: screenPrint(i) }),
      0,
      0,
      0.048,
    )
    art.castShadow = false
    box(g, black, 0.21, 0.12, 0.025, 1.16, -0.89, 0)
  }
}

export function furnishing(parent: T.Object3D) {
  const walnut = mat('#936343', 0.65, 0, { map: timber() })
  const iron = mat('#292827', 0.4, 0.57)
  const leather = mat('#ac5931', 0.63)
  const g = group(parent)
  for (const z of [-3.74, 2.75]) {
    for (const side of [-1, 1]) {
      box(g, iron, 1.06, 0.42, 0.092, -4.32, 0.21, z + side * 1.158)
    }
    box(g, walnut, 1.067, 0.107, 2.78, -4.32, 0.465, z)
    for (let i = 0; i < 3; i++) box(g, leather, 0.94, 0.1, 0.854, -4.32, 0.555, z + 0.882 * (i - 1))
  }
  for (let i = 0; i < 19; i++) box(g, walnut, 0.267, 7.9, 0.229, -6.13 + i * 0.674, 3.95, 7.646)
  batch(g)
  const pots = [
    [-5.8, 0, -6.1],
    [-5.8, 0, 6.4],
    [5.6, 0, 6.4],
    [-5.45, 3.96, -6],
    [5.3, 3.96, -6],
  ]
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
