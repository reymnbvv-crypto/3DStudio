import * as T from 'three'
import { beam } from '../../engine/beams'
import {
  batch,
  box,
  cyl,
  group,
  mat,
  mesh,
  shadow,
  paint,
  shadowMap,
  studioLighting,
  sunlight,
} from '../../engine/art'
import { noiseTexture, timber } from '../../engine/surfaces'
import { loadModel } from '../../engine/model'
import type { Build, View } from '../../engine/artwork'
import { furnishing, prints } from './exhibits'

import { atriumWorld } from './world'
import { tread, rise, first, steps } from './layout'
const build: Build = async (ctx) => {
  const { scene, report } = ctx
  report(0.22, '載入《回聲》雕塑')
  const sculpture = (await loadModel(ctx, new URL('./echo.glb', import.meta.url).href)).scene
  sculpture.position.set(0.32, 0.7, -0.58)
  sculpture.rotation.y = -0.31
  scene.background = new T.Color('#b0cee6')
  scene.add(new T.HemisphereLight('#e6f3ff', '#ffe0ad', 0.36))
  const sun = sunlight(scene, [6.1, 15, -6.3], '#ffebce', 6.76, 11)
  sun.shadow.normalBias = 0.009
  // 依天窗格柵和太陽方向配置散射體，避免穿越實心的樓板。
  for (const z of [-3.6, -2.4, 0])
    beam(scene, [3.27, 8.42, z], [-0.28, -0.38, z + 3.69], 0.59, '#ffe8bf', 0.043)
  studioLighting(ctx, 0.31)
  report(0.49, '設置展間燈光')
  const rough = noiseTexture(421, 512)
  const stoneMap = paint(512, 512, (c, w, h) => {
    c.fillStyle = '#f1eee8'
    c.fillRect(0, 0, w, h)
    c.globalAlpha = 0.17
    c.drawImage(rough.image, 0, 0)
    c.globalAlpha = 0.2
    c.fillStyle = '#897970'
    for (const x of [65, w - 65])
      for (const y of [65, h - 65]) {
        c.beginPath()
        c.arc(x, y, 3.5, 0, Math.PI * 2)
        c.fill()
      }
  })
  const tileMap = paint(512, 512, (c, w, h) => {
    c.fillStyle = '#eae7de'
    c.fillRect(0, 0, w, h)
    c.globalAlpha = 0.12
    c.drawImage(rough.image, 0, 0)
  })
  rough.dispose()
  const concrete = mat('#c4b8a4', 0.82, 0, { map: stoneMap, bumpMap: stoneMap, bumpScale: 0.003 })
  const marble = mat('#efe3d4', 0.295, 0.1, { map: tileMap })
  const iron = mat('#29262a', 0.37, 0.84)
  const brass = mat('#c99148', 0.31, 0.79)
  const oak = mat('#c98849', 0.65, 0, { map: timber() })
  const warm = mat('#ffdc8f', 0.46, 0, { emissive: '#ffc583', emissiveIntensity: 2.1 })
  const wall = group(scene)
  const floor = group(scene)
  const rail = group(scene)
  const ceiling = group(scene)
  const ao = shadowMap()
  box(floor, iron, 14, 0.02, 16, 0, -0.13, 0)
  for (let i = 0; i < 7; i++)
    for (let j = 0; j < 8; j++) {
      box(floor, marble, 1.992, 0.12, 1.992, -6 + 2 * i, -0.06, -7 + 2 * j)
    }
  for (const side of [-1, 1]) {
    for (let i = 0; i < 8; i++)
      for (let j = 0; j < 4; j++) {
        const y = 1.08 + 2.16 * j,
          z = i * 2 - 7
        box(wall, concrete, 0.248, 2.152, 1.993, side * 7, y, z)
      }
    box(wall, iron, 0.03, 0.12, 16, side * 6.868, 0.066, 0)
    box(ceiling, concrete, 2.67, 0.59, 16, side * 5.7, 8.36, 0)
    box(ceiling, iron, 0.091, 0.06, 16, side * 5.75, 8, 0)
    for (let i = 0; i < 7; i += 2) {
      cyl(ceiling, iron, 0.108, 0.29, side * 5.75, 7.83, -6 + i * 2)
      cyl(ceiling, warm, 0.09, 0.03, side * 5.75, 7.684, -6 + i * 2)
    }
    box(ceiling, warm, 0.038, 0.021, 16, side * 4.39, 8.05, 0)
    box(wall, concrete, 14, 8.6, 0.228, 0, 4.3, side * 8)
  }
  for (let i = 0; i < 14; i++) {
    const z = -7.8 + i * 1.2
    box(ceiling, oak, 9.11, 0.34, 0.19, 0, 8.46, z)
    box(ceiling, iron, 9.13, 0.053, 0.19, 0, 8.26, z)
  }
  box(ceiling, iron, 0.14, 0.17, 16, 0, 8.61, 0)
  // 二樓平台及護欄
  box(wall, concrete, 13.89, 0.416, 3.26, 0, 3.752, -6.35)
  box(wall, oak, 11.16, 0.83, 0.112, -1.31, 3.535, -4.69)
  box(wall, warm, 11.14, 0.036, 0.081, -1.32, 3.105, -4.673)
  box(rail, iron, 11.21, 0.068, 0.077, -1.31, 5.04, -4.75)
  for (let i = 0; i < 63; i++) box(rail, iron, 0.026, 1.08, 0.026, -6.82 + i * 0.178, 4.49, -4.75)
  for (const x of [4.3, 6.59]) {
    for (let i = 0; i <= steps; i++) {
      const z = first - i * tread
      box(rail, iron, 0.038, 1.184, 0.038, x, i * rise + 0.54, z)
    }
    const run = tread * steps
    const dy = steps * rise
    const handrail = box(
      rail,
      iron,
      0.077,
      0.072,
      Math.hypot(run, dy) + 0.138,
      x,
      dy / 2 + 1.12,
      first - run / 2,
    )
    handrail.rotation.x = Math.atan2(dy, run)
  }
  for (let i = 0; i < steps; i++) {
    const y = rise * (i + 1)
    const z = first - tread * (i + 0.5)
    box(wall, concrete, 2.39, y, tread, 5.445, y / 2, z)
    box(wall, oak, 2.422, 0.05, tread + 0.031, 5.445, y - 0.025, z)
    box(wall, warm, 2.26, 0.014, 0.014, 5.445, y - 0.062, z + tread * 0.5 + 0.003)
  }
  for (const g of [ceiling, wall, rail, floor]) batch(g)
  const studies = prints(scene)
  furnishing(scene)
  // 展台底燈與底座反光
  const stage = group(scene, 0.32, 0, -0.58)
  cyl(stage, iron, 2.01, 0.124, 0, 0.067, 0, 96)
  cyl(stage, warm, 1.96, 0.069, 0, 0.146, 0, 96)
  cyl(stage, marble, 2.065, 0.478, 0, 0.43, 0, 128)
  cyl(stage, brass, 2.067, 0.028, 0, 0.671, 0, 128)
  cyl(stage, marble, 2.06, 0.023, 0, 0.69, 0, 128)
  shadow(stage, ao, 6.15, 5.98, 0, 0.005, 0, 0.84)
  shadow(stage, ao, 3.98, 1.6, 0, 0.707, 0, 0.84)
  batch(stage)
  for (const x of [-5.5, -2.46, 0.43, 3.32, 5.68]) {
    box(scene, oak, 0.179, 3.09, 0.087, x, 1.54, -7.81)
  }
  const inscription = group(scene, -1.071, 0, 1.69)
  cyl(inscription, iron, 0.193, 0.05, 0, 0.027, 0)
  cyl(inscription, brass, 0.029, 1.06, 0, 0.535, 0)
  const label = group(inscription, 0, 1.047, 0)
  label.rotation.x = 0.455
  box(label, iron, 0.52, 0.046, 0.326, 0, 0, 0)
  const plate = paint(512, 320, (c) => {
    c.fillStyle = '#f9ecd8'
    c.fillRect(0, 0, 512, 320)
    c.fillStyle = '#302d29'
    c.font = 'bold 48px serif'
    c.fillText('回聲    ECHO', 43, 90)
    c.fillRect(43, 120, 418, 2)
    c.font = '24px sans-serif'
    c.fillText('烤漆金屬、黃銅    /    2026', 43, 177)
    c.fillText('3D STUDIO     Nº 03', 43, 261)
  })
  mesh(
    label,
    new T.PlaneGeometry(0.503, 0.317),
    mat('#ffdca8', 0.74, 0.09, { map: plate }),
    0,
    0.024,
    0,
  ).rotation.x = -Math.PI / 2
  const spot = new T.SpotLight('#ffdcad', 82, 12, 0.51, 0.7)
  spot.position.set(-2, 6.95, 2.5)
  spot.target.position.set(0.35, 2.45, -0.59)
  scene.add(spot, spot.target)
  const state = { lights: true, spin: true }
  let cheap = false
  const update = () => {
    warm.emissiveIntensity = state.lights ? 2.1 : 0
    spot.intensity = state.lights ? 82 : 0
  }
  const close: View = { name: '回聲', eye: [-1.13, 1.45, 4.49], at: [0.25, 2.39, -0.6], fov: 49 }
  const main: View = { name: '中庭', eye: [-2.58, 1.64, 6.93], at: [0.53, 2.77, -1.09], fov: 55 }
  const world = atriumWorld()
  world.encounters = [
    {
      id: 'spin',
      label: () => (state.spin ? '停止旋轉《回聲》' : '轉動《回聲》'),
      at: [0.32, 2.2, -0.58],
      reach: 4.4,
      width: 1.55,
      zones: ['atrium'],
      cue: 'switch',
    },
    {
      id: 'lights',
      label: () => (state.lights ? '關閉展燈' : '開啟展燈'),
      at: [-1.071, 1.05, 1.69],
      reach: 2.36,
      width: 0.49,
      zones: ['atrium'],
      cue: 'switch',
    },
    ...studies,
  ]
  return {
    world,
    views: [
      main,
      close,
      { name: '樓梯', eye: [3.93, 1.67, 5.61], at: [4.61, 3.12, -2.7], fov: 61 },
      { name: '迴廊', eye: [2.32, 5.73, -5.06], at: [0, 2.13, 0.39], fov: 63 },
    ],
    hero: { ...main, eye: [-2.78, 1.48, 7.15], at: [-3.08, 2.67, -1], fov: 42 },
    cover: { ...main, eye: [-2.2, 1.46, 7.07], at: [1, 2.71, -1.17], fov: 51 },
    minDistance: 0.19,
    maxDistance: 8.8,
    speed: 3.15,
    actions: [
      {
        id: 'spin',
        label: '旋轉雕塑',
        object: sculpture,
        active: () => state.spin,
        run: () => (state.spin = !state.spin),
        focus: close,
      },
      {
        id: 'lights',
        label: '展間照明',
        object: inscription,
        active: () => state.lights,
        run: () => {
          state.lights = !state.lights
          update()
        },
      },
    ],
    detail: (level) => {
      cheap = level === 'low'
      sun.shadow.needsUpdate = true
    },
    tick: ({ dt }) => {
      if (state.spin) {
        sculpture.rotation.y += 0.121 * dt
        if (!cheap && dt > 0) sun.shadow.needsUpdate = true
      }
    },
    state: () => ({ ...state, angle: sculpture.rotation.y }),
    restore: (s) => {
      state.spin = s.spin !== false
      state.lights = s.lights !== false
      if (typeof s.angle === 'number') sculpture.rotation.y = s.angle
      sun.shadow.needsUpdate = true
      update()
    },
  }
}
export default build
