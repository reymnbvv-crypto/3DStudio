import { circle, wall } from '../../explore/world.ts'
import type { Collider, Floor, World } from '../../explore/world.ts'

export const drumZ = -2.15
export const drumRadius = 5.28
export const divisions = 24
export function portals(i: number) {
  return [7, 8, 16, 17].includes(i)
}
export const terraceX = 1.8
export const frontZ = 4.6
export const backZ = -8.6
export const stair = { x: 6.55, z: 3.05, width: 2.06, depth: 0.32, rise: 0.2, steps: 20 }
export const end = stair.z - stair.depth * stair.steps
export const approach = { x: 0, z: 8.85, width: 5.4, depth: 0.33, rise: 0.2, steps: 5 }
export const gardens = [-1, 1].flatMap((k) => [
  [k * 5.92, 10.48],
  [k * 5.92, 14.26],
])
export const posts = [-1, 1].flatMap((k) => [
  [k * 3.17, 8.42],
  [k * 4.41, 16.3],
  [k * 2.41, 22.3],
  [k * 2.41, 29.45],
  [k * 7.02, -13.68],
])
export const lodgeHeight = 1
export const summitHeight = 5
export const footpath = (z: number) => -Math.max(0, z - 17) * 0.073

function floor(x: number, z: number, y: number): Floor {
  const a = Math.abs(x)
  if (Math.abs(x - stair.x) < stair.width / 2 && z > end && z < stair.z && (z < 2.93 || y < 4.67)) {
    const n = Math.min(stair.steps, Math.ceil((stair.z - z) / stair.depth))
    return { y: lodgeHeight + stair.rise * n, stepped: true, material: 'wood', zone: '觀測梯' }
  }
  if (y >= 4.68 && a < 8.42 && z > backZ - 0.06 && z < frontZ + 0.06) {
    return {
      y: summitHeight,
      stepped: true,
      material: 'stone',
      zone: Math.hypot(x, z - drumZ) < drumRadius ? '穹頂觀測室' : '環景平台',
    }
  }
  if (a < 8.35 && z >= backZ && z <= frontZ) {
    const research = x < -1.86 && z < -1.26
    return {
      y: lodgeHeight,
      ceiling: 4.71,
      material: research ? 'wood' : x < -2.3 ? 'carpet' : 'stone',
      zone: research ? '研究室' : '接待大廳',
    }
  }
  if (a < 7.59 && z >= -14.38 && z < backZ) return { y: lodgeHeight, material: 'stone', zone: '落日露台' }
  if (a < 3.86 && z > frontZ && z <= 7.21)
    return { y: lodgeHeight, stepped: true, material: 'stone', zone: '門廊' }
  if (a < approach.width / 2 && z >= 7.2 && z < approach.z)
    return {
      y: Math.ceil((approach.z - z) / approach.depth) * approach.rise,
      stepped: true,
      material: 'stone',
      zone: '門廊',
    }
  return {
    y: footpath(z),
    material: a > 2 && (z > 17 || a > 7.5) ? 'soil' : 'stone',
    zone: z > 17 ? '雲杉步道' : '星盤庭院',
  }
}

export const doorSites = [
  { x: 0, z: frontZ, width: 2.76, id: 'entry', name: '正門' },
  { x: terraceX, z: backZ, width: 2.34, id: 'terrace', name: '露台門' },
] as const
export type Doors = Record<(typeof doorSites)[number]['id'], number>
export function site(doors: Doors): World {
  const colliders: Collider[] = []
  // 同一扇門的視覺和碰撞都沿著門框滑動。收進牆內時仍由牆壁擋住。
  for (const { x, z, width, id } of doorSites) {
    const a = width / 2
    colliders.push(
      wall(-8.3, z - 0.18, x - a, z + 0.18, -5, 4.75),
      wall(x + a, z - 0.18, 8.3, z + 0.18, -5, 4.75),
    )
    for (const k of [-1, 1]) {
      const panel = wall(x, z - 0.09, x + a, z + 0.09, 0.95, 4.08)
      let offset = 0
      const center = () => x + k * a * (0.5 + doors[id])
      Object.defineProperty(panel, 'x', {
        configurable: true,
        enumerable: true,
        get: () => center() + offset,
        set: (v: number) => {
          offset = v - center()
        },
      })
      colliders.push(panel)
    }
  }
  // 內外牆、露台與門廊
  for (const k of [-1, 1]) {
    colliders.push(
      wall(k * 8.1, backZ, k * 8.45, frontZ, -4, 4.76),
      wall(k * 7.44, -14.3, k * 7.68, backZ, -2, 2.16),
      wall(k * 3.74, frontZ, k * 3.93, 7.33, -2, 2.09),
      wall(k * 2.64, 7.13, k * 3.82, 7.34, -2, 2.08),
      wall(k * 2.64, 7.24, k * 2.82, 8.85, -2, 1.26),
      wall(k * 8.13, backZ, k * 8.38, frontZ, 4.93, 6.15),
      wall(k * 5.14, 11.48, k * 5.94, 13.3, 0, 0.93),
    )
  }
  colliders.push(
    wall(-7.62, -14.42, 7.62, -14.19, -2, 2.15),
    wall(-8.25, backZ - 0.12, 8.25, backZ + 0.12, 4.93, 6.15),
    wall(-8.25, frontZ - 0.13, 8.25, frontZ + 0.12, 4.93, 6.15),
    wall(-8.2, -1.39, -5.68, -1.12, 1, 4.72),
    wall(-3.48, -1.39, -1.73, -1.12, 1, 4.72),
    wall(-1.98, backZ, -1.73, -1.16, 1, 4.72),
  )
  // 階梯後方與側邊均封閉，頂端則能通往觀測室。
  for (const k of [-1, 1]) {
    const x = stair.x + (k * stair.width) / 2
    colliders.push(wall(x - 0.075, end, x + 0.075, stair.z, 1, 6.15))
  }
  colliders.push(
    wall(stair.x - 1.05, end - 0.12, stair.x + 1.05, end, 1, 4.98),
    wall(stair.x - 1.05, 2.96, stair.x + 1.05, 3.16, 4.75, 6.15),
  )
  for (let i = 0; i < divisions; i++) {
    if (portals(i)) continue
    const a = (i * Math.PI * 2) / divisions,
      x = drumRadius * Math.sin(a),
      z = drumZ + drumRadius * Math.cos(a)
    const w = drumRadius * Math.tan(Math.PI / divisions)
    const piece = wall(x - w, z - 0.13, x + w, z + 0.13, 4.99, 8.1)
    piece.rotation = a
    colliders.push(piece)
  }
  colliders.push(
    circle(0, drumZ, 1.19, 4.99, 8.14), // 望遠鏡基座
    wall(2.28, 0.06, 3.33, 0.7, 5, 6.12), // 儀表
    wall(-8.2, 0.04, -7.04, 3.04, 1, 4.71), // 壁爐
    wall(-6.6, 1.06, -5.37, 2.04, 1, 1.56), // 茶几
    wall(-4.89, 0.42, -4.05, 2.68, 1, 1.96), // 沙發
    wall(-7.95, -8.51, -2.32, -7.9, 1, 4.52),
    wall(-8.14, -7.89, -7.65, -4.11, 1, 4.52),
    wall(-6.51, -6.68, -3.59, -5.12, 1, 2.01), // 星軌儀展桌
    wall(-2.93, -6.95, -1.92, -3.02, 1, 1.91),
    wall(1.39, -1.35, 3.46, -0.38, 1, 2.26), // 陳列櫃
    wall(4.37, -8.43, 7.99, -7.9, 1, 4.56),
  )
  for (const [x, z] of gardens) colliders.push(circle(x, z, 1.14, 0, 0.69))
  for (const [x, z] of posts) colliders.push(circle(x, z, 0.17, footpath(z), footpath(z) + 3.45))
  return {
    limits: { minX: -13.52, maxX: 13.52, minZ: -14.9, maxZ: 34.5 },
    start: { x: 0, y: footpath(30), z: 30, yaw: 0, pitch: 0.215 },
    floor,
    colliders,
    fallLimit: -6,
    places: [
      { name: '星盤庭院', pose: { x: 0, y: 0, z: 15.8, yaw: 0, pitch: 0.32 } },
      { name: '門廊', pose: { x: 0, y: 1, z: 6.59, yaw: 0 } },
      { name: '壁爐', pose: { x: -5.06, y: 1, z: 3.44, yaw: 0.933, pitch: -0.25 } },
      { name: '研究室', pose: { x: -5.04, y: 1, z: -3.91, yaw: 0, pitch: -0.183 } },
      { name: '觀測手札', pose: { x: -3.913, y: 1, z: -4.35, yaw: -1.326, pitch: -0.432 } },
      { name: '觀測梯', pose: { x: 6.55, y: 1, z: 3.86, yaw: 0, pitch: 0.45 } },
      { name: '穹頂觀測室', pose: { x: 1.638, y: 5, z: 0.421, yaw: 0.567, pitch: 0.119 } },
      { name: '天窗控制台', pose: { x: 2.56, y: 5, z: 1.62, yaw: -0.195, pitch: -0.393 } },
      { name: '落日露台', pose: { x: 0.55, y: 1, z: -12.26, yaw: 0.47, pitch: 0.025 } },
    ],
    discoveries: [
      {
        id: 'crest',
        title: '雲層上方',
        zone: '星盤庭院',
        description: '順著星盤的北向指針走到石階。有人剛把門廊的燈點亮了。',
      },
      {
        id: 'fire',
        title: '值夜室',
        action: 'fire',
        description: '暖爐裡還有餘燼。老照片裡的溪流就在這片雲海下方。',
      },
      {
        id: 'orrery',
        title: '微縮的四季',
        action: 'model',
        description: '在這顆小地球上，一年只要九十六秒。',
      },
      {
        id: 'notes',
        title: '遲到的信',
        action: 'notes',
        description: '從研究室找到了前任觀測員的工作手札。',
      },
      {
        id: 'edge',
        title: '西斜的光',
        zone: '落日露台',
        description: '群峰的缺口正好對著日落，風從谷底捲起雲浪。',
      },
      {
        id: 'zenith',
        title: '觀測天窗',
        action: 'shutters',
        description: '兩片銅瓦沿著穹頂開合。觀測前要記得打開天窗。',
      },
      {
        id: 'look',
        title: '月面巡禮',
        action: 'scope',
        description: '輪到你值夜了。透過目鏡看一看山上的天空。',
      },
      {
        id: 'key',
        title: '北極星的背面',
        action: 'hidden',
        description: '露台一隅的銅牌記錄著第一個晴夜。',
      },
    ],
  }
}
