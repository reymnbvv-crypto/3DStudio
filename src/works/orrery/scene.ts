import * as T from 'three'
import type { Build, View } from '../../engine/artwork'
import { mat, mesh, paint, random, shadow, shadowMap, sunlight } from '../../engine/art'
import { studioHDR } from '../../engine/softbox'

import { orrery } from '../../models/orrery/orrery'

function alcove(scene: T.Scene) {
  const rng = random(3471)
  const paper = paint(2560, 1024, (c, w, h) => {
    const gradient = c.createLinearGradient(0, 0, 0, h)
    for (const [n, color] of [
      [0, '#040c1b'],
      [0.25, '#08162b'],
      [0.54, '#0e2439'],
      [0.65, '#081b2c'],
      [0.86, '#040916'],
      [1, '#03050d'],
    ] as const)
      gradient.addColorStop(n, color)
    c.fillStyle = gradient
    c.fillRect(0, 0, w, h)
    for (let i = 0; i < 5800; i++) {
      const x = w * rng(),
        y = h * rng()
      const k = rng()
      const r = k > 0.991 ? 9 + rng() ** 4 * 25 : k > 0.92 ? 2 + rng() * 5 : rng() * 1.8 + 0.23
      const color = rng() < 0.4 ? '255,189,129' : '168,213,255'
      const opacity = (r > 8 ? 0.124 : 0.6) * rng() ** 2 + 0.08
      const grad = c.createRadialGradient(x, y, 0, x, y, r)
      grad.addColorStop(0, 'rgba(' + color + ',' + opacity + ')')
      grad.addColorStop(0.83, 'rgba(' + color + ',' + opacity * 0.63 + ')')
      grad.addColorStop(1, 'rgba(' + color + ',0)')
      c.fillStyle = grad
      c.fillRect(x - r, y - r, r * 2, r * 2)
    }
  })
  const sky = mesh(
    scene,
    new T.SphereGeometry(23, 56, 36),
    new T.MeshBasicMaterial({ map: paper, side: T.BackSide, toneMapped: false }),
    0,
    1.65,
    0,
  )
  sky.receiveShadow = sky.castShadow = false
  sky.name = '天幕'
  const fabric = paint(1024, 1024, (c, w) => {
    const g = c.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2)
    g.addColorStop(0, '#1b2632')
    g.addColorStop(0.44, '#1a2f43')
    g.addColorStop(0.56, '#122239ef')
    g.addColorStop(0.94, '#0c182200')
    c.fillStyle = g
    c.fillRect(0, 0, w, w)
    c.globalCompositeOperation = 'source-atop'
    for (let i = 0; i < 141000; i++) {
      c.fillStyle = rng() < 0.5 ? '#ffffff09' : '#00000019'
      c.fillRect(rng() * w, rng() * w, rng() * 6, 0.61)
    }
  })
  const ground = mat('#9ea1b7', 0.965, 0.0, { map: fabric, transparent: true, depthWrite: false })
  const table = mesh(scene, new T.CircleGeometry(10, 112), ground, 0, -0.002, 0)
  table.rotation.x = -Math.PI / 2
  table.renderOrder = -9
  table.castShadow = false
  table.name = '午夜藍絨布'
  const stamp = shadowMap()
  shadow(scene, stamp, 14, 12, 0, 0.002, 0.16, 0.93)
  shadow(scene, stamp, 10.6, 10.6, 0, 0.004, 0, 0.87)
}
const build: Build = (ctx) => {
  const { scene, report } = ctx
  report(0.08, '布置恆星燈')
  scene.background = new T.Color('#070e1d')
  studioHDR(ctx)
  scene.environmentIntensity = 0.343
  alcove(scene)
  const key = sunlight(scene, [-4.6, 8, 5.21], '#ffdfb9', 1.61, 5.68, [0, 1.3, 0])
  key.name = '琥珀主光'
  key.shadow.normalBias = 0.004
  const rim = new T.DirectionalLight('#86b4f3', 0.944)
  rim.name = '藍色輪廓光'
  rim.position.set(-5.75, 2.5, -3.15)
  const side = new T.PointLight('#ffbd76', 9.3, 12)
  side.position.set(5.1, 2.55, 0.76)
  side.name = '側光'
  scene.add(rim, side, new T.HemisphereLight('#9bc7ed', '#9e664a', 0.271))
  report(0.35, '組裝傳動輪與黃道盤')
  const machine = orrery(scene)
  const { state: s } = machine
  const overall: View = { name: '星軌全貌', eye: [2.32, 6.5, 12.62], at: [0, 2.01, 0], fov: 41 }
  const movement: View = { name: '拆解機座', eye: [1.24, 2.09, 5.81], at: [0.85, 1.065, 2.63], fov: 34 }
  const saturn: View = { name: '土星環', eye: [-2.51, 3.91, 1.26], at: [-2.94, 2.86, -0.54], fov: 32 }
  const earth: View = { name: '地月同行', eye: [-0.82, 2.84, 2.3], at: [-0.94, 2.36, 1.17], fov: 31 }
  const jupiter: View = { name: '木星大紅斑', eye: [3.05, 2.65, 2.15], at: [2.19, 2.26, 0.848], fov: 32 }
  const close: View = { name: '擺輪與游絲', eye: [1.75, 1.633, 3.31], at: [1.2, 1.16, 2.045], fov: 42 }
  const overhead: View = { name: '黃道十二宮', eye: [0, 13.92, 1.65], at: [0, 1.23, 0], fov: 43 }
  const dial: View = { name: '黃道銘刻', eye: [0.16, 2.03, 5.07], at: [0.81, 1.29, 3.92], fov: 34 }
  let cheap = false
  let previous = ''
  return {
    views: [overall, earth, saturn, overhead, movement, dial, jupiter, close],
    hero: { ...overall, name: '橫幅', eye: [0.98, 6.36, 12.65], at: [-4.01, 1.87, 0.69], fov: 40 },
    cover: { ...overall, name: '封面', eye: [1.21, 6.27, 12.76], at: [0, 2.07, 0], fov: 37.5 },
    near: 0.007,
    far: 72,
    minDistance: 0.069,
    maxDistance: 17,
    speed: 2.16,
    detail: (q) => {
      cheap = q === 'low'
      key.shadow.needsUpdate = true
    },
    onView: (i) => {
      if (i < 0) return
      if (i === 1 || i === 2 || i === 6)
        machine.restore({ ...machine.save(), running: false, opened: false, angle: 0 })
      else {
        s.opened = i === 4 || i === 7
        if (i === 0 || i === 3) s.ring = i === 0
      }
    },
    actions: [
      {
        id: 'motor',
        label: '連動公轉',
        active: () => s.running,
        object: machine.arms[4].a,
        run: () => {
          s.running = !s.running
        },
      },
      {
        id: 'reverse',
        label: '逆向演示',
        active: () => s.direction,
        run: () => {
          s.direction = !s.direction
        },
      },
      {
        id: 'sun',
        label: '恆星燈',
        object: machine.sun,
        active: () => s.lit,
        run: () => {
          s.lit = !s.lit
        },
      },
      {
        id: 'open',
        label: '拆開機座',
        object: machine.base,
        active: () => s.opened,
        run: () => {
          s.opened = !s.opened
        },
      },
      {
        id: 'arch',
        label: '子午環',
        object: machine.arc,
        active: () => s.ring,
        run: () => {
          s.ring = !s.ring
        },
      },
      {
        id: 'crystal',
        label: '玻璃護罩與軌道',
        object: machine.dial,
        active: () => s.glass,
        run: () => {
          s.glass = !s.glass
        },
      },
      {
        id: 'home',
        label: '還原星位',
        run: () => {
          s.angle = 0
        },
      },
    ],
    parameters: [
      {
        kind: 'range',
        label: '運轉速度',
        min: 0.125,
        max: 8,
        step: 0.125,
        unit: '×',
        get: () => s.speed,
        set: (n) => {
          s.speed = n
        },
        presets: { 慢速: 0.25, 標準: 1, 快速: 4, 極速: 8 },
      },
      {
        kind: 'range',
        label: '公轉相位',
        min: 0,
        max: 365,
        step: 1,
        unit: ' 日',
        photo: true,
        get: () => Math.round(((((s.angle / 96) % 1) + 1) % 1) * 365.25),
        set: (n) => {
          s.running = false
          s.angle = (n * 96) / 365.25
        },
      },
    ],
    state: machine.save,
    restore: machine.restore,
    tick: ({ dt }) => {
      machine.tick(dt)
      const current = [s.angle, s.ring, s.glass, machine.dial.position.y].join(',')
      if (current !== previous && (!cheap || dt === 0)) key.shadow.needsUpdate = true
      previous = current
    },
  }
}
export default build
