import { wall, circle, type World, type Collider, type Position } from '../../explore/world.ts'
import { height, deck } from './land.ts'

const hingeX = 5.234,
  hingeZ = 0.041
export function inDoorSwing(p: Position) {
  const x = p.x - hingeX,
    z = p.z - hingeZ
  return x >= -0.31 && z <= 0.317 && Math.hypot(Math.max(x, 0), Math.min(z, 0)) < 1.46
}
export function creekWorld(landscape: Collider[] = []) {
  const door = wall(hingeX, -0.04, hingeX + 1.13, 0.125, 1.24, 3.34)
  // 轉動時保持門洞鎖定，避免門片經過玩家。
  const threshold = wall(5.23, -0.034, 6.37, 0.112, 1.23, 3.32)
  threshold.enabled = () => door.rotation > 0.001 && door.rotation < 1.48
  const updateDoor = (angle: number) => {
    door.rotation = angle
    door.x = hingeX + 0.565 * Math.cos(angle)
    door.z = hingeZ - 0.565 * Math.sin(angle)
  }
  updateDoor(0)
  const colliders: Collider[] = [
    // 橋面和木屋
    wall(-3.84, 1.92, 3.84, 2.07, -1, 2.1),
    wall(-3.84, 3.53, 3.84, 3.68, -1, 2.1),
    wall(2.96, -5.55, 3.2, 0.13, 0, 4.1),
    wall(8.4, -5.55, 8.64, 0.13, 0, 4.1),
    wall(3, -5.55, 8.58, -5.29, 0, 4.1),
    wall(2.98, -0.125, 5.24, 0.125, 0, 4.1),
    wall(6.36, -0.125, 8.62, 0.125, 0, 4.1),
    wall(5.2, -0.125, 6.4, 0.125, 3.31, 4.1),
    door,
    threshold,
    wall(3.01, 0.91, 4.68, 1.095, 0.6, 2.15),
    wall(6.92, 0.91, 8.59, 1.095, 0.6, 2.15),
    wall(3.02, 0.88, 3.23, 1.08, 0.7, 4.05),
    wall(8.38, 0.88, 8.58, 1.08, 0.7, 4.05),
    // 木桌、床、柴堆、吊燈
    wall(3.27, -5.3, 4.81, -4.8, 1.2, 3.64),
    wall(3.22, -3.95, 3.45, -1.48, 1.84, 3.5),
    wall(8.15, -3.95, 8.39, -1.48, 1.84, 3.5),
    wall(3.32, -3.315, 4.28, -1.39, 1.22, 2.115),
    wall(6.8, -4.95, 8.24, -2.64, 1.22, 1.94),
    wall(7.1, 0.05, 8.12, 0.7, 1.22, 1.81),
    circle(5.8, -2.65, 0.28, 3.37, 5.4),
    ...landscape,
  ]
  const start = { x: -6.12, y: height(-6.12, 2.8), z: 2.8, yaw: -Math.PI / 2, pitch: 0.01 }
  const world: World = {
    start,
    limits: { minX: -14.1, maxX: 14.1, minZ: -13.7, maxZ: 13.7 },
    colliders,
    floor(x, z) {
      if (Math.abs(x) <= 3.9 && Math.abs(z - 2.8) <= 0.9)
        return {
          y: deck(x),
          material: 'wood',
          stepped: true,
          zone: Math.abs(x) < 1.9 ? 'bridge' : undefined,
        }
      const dx = Math.abs(x - 5.8)
      if (dx < 2.75 && z >= -5.43 && z <= 1.08) {
        const inside = z < -0.09
        const rug = dx < 0.96 && Math.abs(z + 2.61) < 1.43
        return {
          y: 1.24 + (rug ? 0.029 : 0),
          stepped: true,
          ceiling: 1.24 + 4.89 - dx * 0.857,
          material: rug ? 'carpet' : 'wood',
          zone: inside ? 'cabin' : 'porch',
        }
      }
      if (dx <= 1.13 && z > 1.08 && z < 1.98) {
        const stair = Math.min(3, 1 + Math.floor((z - 1.08) / 0.302))
        return { y: 1.24 - stair * 0.16, material: 'wood', stepped: true, zone: 'porch' }
      }
      const y = height(x, z)
      return { y, material: y < 0.07 ? 'water' : 'soil', blocked: y < -0.13, zone: 'grove' }
    },
    places: [
      { name: '杉林步道', pose: start },
      { name: '拱橋中央', pose: { x: 0, y: deck(0), z: 2.8, yaw: -1.1, pitch: 0.04 } },
      { name: '木屋門前', pose: { x: 5.8, y: height(5.8, 2.68), z: 2.68, yaw: 0, pitch: 0.01 } },
    ],
    discoveries: [
      { id: 'cross', title: '橋上的燈串', zone: 'bridge', description: '走到拱橋中央，聽兩岸的溪水。' },
      { id: 'home', title: '木屋裡的暖光', zone: 'cabin', description: '推開木門，走進留著燈的屋子。' },
      { id: 'chart', title: '來時的路', action: 'map', description: '看看木屋後牆上手繪的溪谷地圖。' },
      {
        id: 'time',
        title: '旅人的懷錶',
        action: 'watch',
        description: '拿起書桌上的懷錶，看看另一面的機芯。',
      },
    ],
    sounds: [
      { type: 'stream', at: [-0.5, 0.12, 2.7], range: 3.6, volume: 0.59 },
      { type: 'stream', at: [-2.2, 0.1, -7], range: 2.2, volume: 0.42 },
      { type: 'leaves', at: [-6.3, 4, 2.7], range: 6, volume: 0.22 },
      { type: 'birds', at: [8.1, 5.2, 5.7], range: 6, volume: 0.32 },
      { type: 'birds', at: [-7.5, 5, -4.45], range: 4.2, volume: 0.28 },
      { type: 'clock', at: [3.9, 2.17, -2.38], range: 1.5, volume: 0.31 },
    ],
  }
  return { world, updateDoor }
}
