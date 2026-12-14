import * as T from 'three'
import { ball, batch, beam, box, cyl, group, mat, paint, random } from '../../engine/art'
import { glow, glowTexture, noiseTexture, timber } from '../../engine/surfaces'
import type { Coating } from '../../nature/coating'
import { deck } from './land'

export function cabin(scene: T.Scene, coat: Coating) {
  const oak = timber(),
    rng = random(624)
  const wood = (color: string) => mat(color, 0.83, 0, { map: oak })
  const log = wood('#8c5c40'),
    frame = wood('#704029'),
    plank = wood('#edbc85')
  const cedar = ['#c27f4f', '#cb945c', '#d39a67', '#b5794f', '#c99366'].map(wood)
  const choice = () => cedar[Math.floor(rng() * cedar.length)]
  const iron = mat('#302c2a', 0.53, 0.57),
    slate = mat('#30373c', 0.84, 0.12)
  const stone = mat('#92897a', 0.9, 0, { map: noiseTexture(27, 256) })
  for (const material of [stone, slate, log, frame, plank, ...cedar]) coat.surface(material)
  const glassMap = paint(256, 256, (c, w, h) => {
    const shade = c.createRadialGradient(w * 0.61, h * 0.55, 0, w * 0.5, h * 0.5, w * 0.72)
    shade.addColorStop(0, '#fff19f')
    shade.addColorStop(0.32, '#ffc44a')
    shade.addColorStop(0.66, '#e8691a')
    shade.addColorStop(1, '#561906')
    c.fillStyle = shade
    c.fillRect(0, 0, w, h)
    for (let i = 0; i < 150; i++) {
      c.fillStyle = 'rgba(113,57,20,' + rng() * 0.12 + ')'
      c.fillRect(rng() * w, 0, rng() * 4 + 1, h)
    }
    c.fillStyle = 'rgba(67,21,5,.51)'
    for (let i = 0; i < 18; i++) c.fillRect(i * 14, 0, 13, rng() * 13 + 7)
  })
  const glass = mat('#4b2d1e', 0.27, 0.1, {
    emissive: '#ffbe72',
    emissiveMap: glassMap,
    emissiveIntensity: 1.85,
  })
  const bulb = mat('#feaa40', 0.49, 0, { emissive: '#ffad3c', emissiveIntensity: 2.7 })
  // 燈籠靠眼睛很近，保留玻璃的亮度梯度和上下銅圈。
  const brass = mat('#dc9c4a', 0.38, 0.4, { emissive: '#643408', emissiveIntensity: 0.45 })
  const diffuser = paint(128, 192, (c, w, h) => {
    const light = c.createRadialGradient(w * 0.5, h * 0.52, 0, w * 0.5, h * 0.5, h * 0.58)
    light.addColorStop(0, '#ffffdb')
    light.addColorStop(0.48, '#ffda83')
    light.addColorStop(1, '#d06416')
    c.fillStyle = light
    c.fillRect(0, 0, w, h)
    c.fillStyle = '#873b131b'
    for (let i = 0; i < h; i += 6) c.fillRect(0, i, w, 1)
  })
  const paper = mat('#9f7042', 0.45, 0.1, {
    emissive: '#ffcb83',
    emissiveMap: diffuser,
    emissiveIntensity: 2.1,
  })
  const glowMap = glowTexture()
  const halos: T.Object3D[] = []
  // 窗光只朝向屋外。讓光暈平行牆面，避免對著鏡頭的光片斜穿窗戶。
  const windowGlow = (p: T.Object3D, x: number, y: number, z: number, size: number, intensity: number) => {
    const panel = new T.Mesh(
      new T.PlaneGeometry(size, size),
      new T.MeshBasicMaterial({
        map: glowMap,
        color: '#ff8022',
        transparent: true,
        opacity: intensity,
        depthWrite: false,
        blending: T.AdditiveBlending,
        fog: false,
      }),
    )
    panel.position.set(x, y, z)
    p.add(panel)
    halos.push(panel)
  }
  const house = group(scene, 5.8, 1.24, 0)
  const hut = group(house)
  const decorate = group(house)
  const lights = group(house)
  const masonry = group(house)
  const ridge = 5
  const eave = 2.67
  const half = 2.72
  const slope = (ridge - eave) / half
  const angle = Math.atan(slope)
  const lantern = (p: T.Object3D, x: number, y: number, z: number) => {
    cyl(p, iron, 0.113, 0.05, x, y - 0.17, z, 8)
    box(p, paper, 0.145, 0.27, 0.145, x, y, z)
    for (const sign of [-1, 1]) {
      cyl(p, brass, 0.119, 0.014, x, y + sign * 0.134, z, 8)
      box(p, brass, 0.166, 0.006, 0.166, x, y + sign * 0.092, z)
    }
    cyl(p, brass, 0.165, 0.01, x, y + 0.13, z, 8)
    cyl(p, brass, 0.04, 0.028, x, y + 0.253, z, 8)
    cyl(p, iron, 0.163, 0.103, x, y + 0.18, z, 8, 0.071)
    cyl(p, iron, 0.023, 0.103, x, y + 0.25, z, 8)
    for (const i of [-1, 1])
      for (const j of [-1, 1]) box(p, iron, 0.015, 0.28, 0.015, x + 0.077 * i, y, z + 0.077 * j)
    halos.push(glow(p, glowMap, '#ff902b', x, y, z + 0.18, 1.86, 0.76))
  }
  // 石基、地板與入口的三階踏板
  box(masonry, stone, 5.5, 0.72, 5.56, 0, -0.43, -2.72)
  for (let i = 0; i < 32; i++) box(hut, choice(), 5.54, 0.095, 0.209, 0, -0.048, 0.985 - i * 0.21)
  for (let i = 0; i < 3; i++) {
    const y = -0.16 * (i + 1)
    box(hut, plank, 2.27, 0.13, 0.31, 0, y - 0.065, 1.22 + i * 0.302)
    box(hut, log, 2.12, 0.12, 0.3, 0, y - 0.176, 1.22 + i * 0.302)
  }
  for (let i = 0; i < 12; i++) box(masonry, stone, 0.45, 0.43, 0.42, -2.53 + i * 0.46, -0.32, 0.855)
  box(hut, frame, 5.71, 0.21, 0.18, 0, -0.145, 1.044)
  const pane = (p: T.Object3D, x: number, y: number, w: number, h: number) => {
    box(p, glass, w, h, 0.039, x, y, 0)
    for (const s of [-1, 1]) {
      box(p, frame, 0.102, h + 0.08, 0.27, x + (s * w) / 2, y, 0)
      box(p, log, w + 0.18, 0.114, 0.28, x, y + (s * h) / 2, 0)
      box(p, plank, 0.041, h, 0.072, x + (s * w) / 6, y, 0.024)
    }
    box(p, frame, w, 0.059, 0.085, x, y + 0.11, 0.014)
    for (let i = 0; i < 10; i++)
      box(p, log, 0.026, 0.069 + rng() * 0.115, 0.04, x + (i - 4.5) * w * 0.095, y - h * 0.431, 0.06)
    windowGlow(p, x, y, 0.17, w * 2.5, 0.47)
  }
  for (let i = 0; i < 13; i++) {
    const y = 0.101 + i * 0.207
    const row = (x: number, w: number) => box(hut, choice(), w, 0.207, 0.196, x, y, 0)
    if (i < 10) {
      for (const s of [-1, 1]) {
        if (i >= 3) {
          row(s * 0.763, 0.35)
          row(s * 2.54, 0.37)
        } else row(s * 1.65, 2.14)
      }
    } else row(0, 5.48)
    box(hut, choice(), 5.51, 0.207, 0.18, 0, y, -5.42)
  }
  for (const side of [-1, 1]) {
    const wall = group(house, side * half, 0, -2.7)
    wall.rotation.y = (side * Math.PI) / 2
    for (let i = 0; i < 13; i++) {
      const y = 0.101 + i * 0.207
      if (i >= 3 && i < 10) {
        for (const s of [-1, 1]) box(wall, choice(), 1.72, 0.207, 0.194, s * 1.866, y, 0)
      } else box(wall, choice(), 5.42, 0.207, 0.194, 0, y, 0)
    }
    pane(wall, 0, 1.345, 2.05, 1.46)
    batch(wall)
    pane(hut, side * 1.65, 1.345, 1.422, 1.46)
    for (const z of [-5.46, 0, 0.971]) {
      box(hut, frame, 0.193, 2.81, 0.198, side * 2.68, 1.332, z)
      box(hut, log, 0.228, 0.16, 0.23, side * 2.68, 2.36, z)
    }
    // 屋簷下的斜撐與欄杆
    beam(hut, frame, 0.076, [side * 2.68, 1.87, 0.971], [side * 2.01, 2.59, 0.971])
    box(hut, log, 1.56, 0.105, 0.126, side * 1.93, 0.84, 1)
    for (let n = 0; n < 7; n++) box(hut, frame, 0.066, 0.83, 0.066, side * (1.27 + n * 0.212), 0.42, 1)
    box(hut, frame, 0.126, 0.96, 0.126, side * 1.19, 0.48, 1)
    lantern(lights, side * 2.3, 1.9, 0.982)
    box(hut, iron, 0.035, 0.4, 0.035, side * 2.3, 2.38, 0.982)
  }
  // 山牆
  for (const z of [0, -5.42]) {
    for (let i = 0; i < 12; i++) {
      const y = eave + i * 0.195 + 0.095
      box(hut, choice(), Math.max(0.01, ((ridge - y) / slope) * 2), 0.196, 0.157, 0, y, z)
    }
    box(hut, frame, 5.97, 0.18, 0.213, 0, eave, z)
    box(hut, log, 0.15, 2.3, 0.188, 0, 3.84, z)
    for (const side of [-1, 1]) {
      beam(hut, frame, 0.072, [0, 3.9, z + 0.08], [1.31 * side, 2.73, z + 0.08])
    }
  }
  // 柴火堆與窗臺花架
  for (let i = 0; i < 12; i++) {
    const x = 1.42 + (i % 4) * 0.247 + (Math.floor(i / 4) % 2) * 0.062,
      y = 0.096 + Math.floor(i / 4) * 0.184
    cyl(hut, log, 0.111, 0.56, x, y, 0.39, 9).rotation.x = Math.PI / 2
    cyl(hut, plank, 0.085, 0.012, x, y, 0.679, 9).rotation.x = Math.PI / 2
  }
  cyl(hut, frame, 0.549, 0.19, 0, 3.53, 0.137, 48).rotation.x = Math.PI / 2
  cyl(hut, glass, 0.455, 0.1, 0, 3.53, 0.193, 48).rotation.x = Math.PI / 2
  box(hut, log, 0.056, 0.93, 0.06, 0, 3.53, 0.244)
  box(hut, log, 0.93, 0.071, 0.06, 0, 3.53, 0.244)
  windowGlow(lights, 0, 3.53, 0.34, 2, 0.59)
  // 斜屋頂與金屬接縫
  const span = 3.14,
    length = span / Math.cos(angle)
  for (const side of [-1, 1]) {
    const roof = group(house, 0, ridge, -2.31)
    roof.rotation.z = -side * angle
    box(roof, slate, length, 0.165, 7.61, (side * length) / 2, 0.062, 0)
    for (let i = 0; i < 24; i++) {
      box(roof, iron, length, 0.057, 0.042, (side * length) / 2, 0.167, -3.771 + i * 0.326)
    }
    for (const z of [3.795, -3.795]) {
      box(roof, log, length + 0.14, 0.284, 0.12, (side * length) / 2, 0.006, z)
      box(roof, plank, length + 0.125, 0.069, 0.017, (side * length) / 2, 0.059, z + 0.065)
    }
    box(roof, frame, 0.15, 0.207, 7.69, side * length, 0.044, 0)
    batch(roof)
  }
  box(hut, iron, 0.245, 0.22, 7.79, 0, ridge + 0.157, -2.31)
  box(masonry, stone, 0.686, 2.15, 0.797, 1.68, 4.17, -3.35)
  box(hut, log, 0.82, 0.2, 0.94, 1.68, 3.1, -3.35)
  box(hut, frame, 4.93, 0.185, 0.167, 0, 2.96, -3.35)
  for (const x of [-2.34, 2.34]) {
    box(hut, log, 0.14, 0.76, 0.16, x, 2.55, -3.35)
    beam(hut, frame, 0.064, [x, 2.33, -3.35], [x * 0.72, 2.94, -3.35])
  }
  for (let i = 0; i < 8; i++)
    box(masonry, stone, 0.75, 0.211, 0.846, 1.68 + rng() * 0.04, 3.59 + i * 0.225, -3.35)
  box(hut, iron, 0.904, 0.13, 0.947, 1.69, 5.34, -3.35)
  // 門
  for (const s of [-1, 1]) box(hut, frame, 0.097, 2.19, 0.23, s * 0.608, 1.08, 0.014)
  box(hut, log, 1.4, 0.174, 0.24, 0, 2.159, 0.014)
  const door = group(house, -0.566, 0, 0.041)
  box(door, frame, 1.13, 2.1, 0.106, 0.566, 1.052, 0)
  for (let i = 0; i < 6; i++) box(door, choice(), 0.152, 1.86, 0.045, 0.165 + i * 0.16, 1.05, 0.056)
  for (const y of [0.23, 1.032, 1.88]) box(door, log, 0.99, 0.09, 0.046, 0.566, y, 0.081)
  for (const y of [0.26, 1.84]) {
    cyl(door, brass, 0.027, 0.196, 0, y, -0.046, 12)
    for (const x of [0.09, 0.24, 0.74, 0.93]) ball(door, brass, 0.012, x, y, 0.107, 8)
  }
  for (const side of [-1, 1]) {
    const depth = side === 1 ? 0.109 : -0.062
    box(door, brass, 0.101, 0.247, 0.016, 0.96, 0.982, depth)
    cyl(door, iron, 0.031, 0.12, 0.96, 1.017, side * 0.115, 12).rotation.x = Math.PI / 2
    ball(door, brass, 0.057, 0.96, 1.017, side * 0.169)
    cyl(door, iron, 0.012, 0.024, 0.96, 0.926, depth + 0.012 * side, 10).rotation.x = Math.PI / 2
    box(door, iron, 0.012, 0.028, 0.012, 0.96, 0.912, depth + 0.014 * side)
  }
  const lamp = new T.PointLight('#ff9a42', 5.2, 6, 1.72)
  lamp.position.set(0, 2.17, -2.6)
  house.add(lamp)
  // 室內的織毯、木桌、書、床與吊燈
  box(decorate, wood('#94291c'), 1.92, 0.028, 2.85, 0, 0.015, -2.61)
  for (let i = 0; i < 19; i++) {
    for (const s of [-1, 1])
      box(decorate, plank, 0.058, 0.011, 0.06, s * 0.822, 0.034, -3.93 + i * 0.147).rotation.y = 0.77
  }
  for (const s of [-1, 1])
    for (const t of [-1, 1]) {
      box(decorate, frame, 0.092, 0.8, 0.098, -2 + s * 0.327, 0.4, -2.35 + t * 0.75)
    }
  box(decorate, plank, 0.94, 0.105, 1.92, -2, 0.82, -2.35)
  for (let i = 0; i < 4; i++)
    box(decorate, cedar[i], 0.29, 0.044, 0.384, -1.93, 0.905 + i * 0.048, -2.82).rotation.y = i * 0.14
  lantern(lights, -2.06, 1.07, -1.88)
  box(decorate, frame, 1.44, 0.432, 2.28, 1.71, 0.224, -3.798)
  box(decorate, mat('#efe7d7'), 1.42, 0.188, 2.24, 1.71, 0.49, -3.798)
  box(decorate, mat('#426853'), 1.44, 0.169, 1.68, 1.71, 0.574, -3.53)
  box(decorate, mat('#ffdec1'), 1.19, 0.19, 0.43, 1.71, 0.635, -4.58)
  cyl(decorate, iron, 0.02, 1.75, 0, 3.31, -2.65)
  cyl(decorate, bulb, 0.293, 0.36, 0, 2.322, -2.65, 16, 0.16)
  for (const g of [hut, decorate, lights, masonry, door]) batch(g)
  // 跨越溪流的拱木橋
  const bridge = group(scene, 0, 0, 2.8)
  for (let i = 0; i < 39; i++) {
    const x = i * 0.2 - 3.8
    const p = box(bridge, choice(), 0.193, 0.134, 1.79 + rng() * 0.065, x, deck(x) - 0.067, 0)
    p.rotation.z = -0.029 * x
  }
  for (const side of [-1, 1]) {
    const z = side * 0.802
    for (let j = 0; j <= 8; j++) {
      const x = -3.76 + j * 0.94,
        y = deck(x)
      box(bridge, frame, 0.122, 1.4, 0.131, x, y + 0.28, z)
      box(bridge, plank, 0.17, 0.071, 0.178, x, y + 1.015, z)
      if (j % 2 === 0) {
        cyl(bridge, log, 0.138, 2.06, x, y - 1.06, z, 9)
        cyl(bridge, iron, 0.147, 0.094, x, y - 0.299, z, 9)
      }
      if (j === 0 || j === 8) lantern(bridge, x, y + 1.223, z)
      if (j < 8)
        for (const level of [-0.21, 0.46, 0.916]) {
          const m = level < 0 ? frame : log
          const rail = box(
            bridge,
            m,
            0.957,
            level < 0 ? 0.206 : 0.087,
            0.112,
            x + 0.47,
            (y + deck(x + 0.94)) * 0.5 + level,
            z,
          )
          rail.rotation.z = Math.atan2(deck(x + 0.94) - y, 0.94)
        }
    }
  }
  for (let i = 0; i < 32; i++) {
    const x = -3.64 + i * 0.235
    const y = deck(x) + 0.768 + 0.084 * Math.cos(i * 0.8)
    ball(bridge, bulb, 0.023, x, y, 0.891, 6)
    halos.push(glow(bridge, glowMap, '#ffac4e', x, y, 0.912, 0.365, 0.72))
    if (i > 0)
      beam(
        bridge,
        iron,
        0.006,
        [x - 0.235, deck(x - 0.235) + 0.768 + 0.084 * Math.cos((i - 1) * 0.8), 0.891],
        [x, y, 0.891],
        0.006,
        4,
      )
  }
  batch(bridge)
  const state = { door: false, lights: true }
  const update = (dt: number, instant = false) => {
    door.rotation.y = T.MathUtils.lerp(
      door.rotation.y,
      state.door ? 1.54 : 0,
      instant ? 1 : 1 - Math.exp(-6 * dt),
    )
    lamp.intensity = state.lights ? 5.2 : 0
    glass.emissiveIntensity = state.lights ? 1.8 : 0
    bulb.emissiveIntensity = state.lights ? 2.7 : 0
    paper.emissiveIntensity = state.lights ? 2.1 : 0
    brass.emissiveIntensity = state.lights ? 0.45 : 0
    for (const h of halos) h.visible = state.lights
  }
  return { state, door, lights, update, decorate }
}
