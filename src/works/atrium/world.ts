import { wall, circle, type World } from '../../explore/world.ts'
import { benches, pots, steps, tread, rise, top, first } from './layout.ts'

export function atriumWorld(): World {
  const platform = steps * rise
  const start = { x: -1.24, y: 0, z: 6.58, yaw: -0.22, pitch: 0.114 }
  return {
    start,
    limits: { minX: -6.76, maxX: 6.76, minZ: -7.71, maxZ: 7.51 },
    colliders: [
      circle(0.32, -0.58, 2.07, -0.05, 4.77),
      wall(-1.34, 1.52, -0.8, 1.87, 0, 1.15),
      ...benches.map((z) => wall(-4.855, z - 1.39, -3.78, z + 1.39, 0, 0.61)),
      ...pots.map(([x, y, z]) => circle(x, z, 0.49, y, y + 1.52)),
      wall(4.247, top, 4.35, first + 0.015, 0, 5.12),
      wall(6.546, top, 6.635, first + 0.015, 0, 5.12),
      wall(4.26, top, 6.58, top + 0.03, 0, 3.93),
      wall(-6.93, top - 0.072, 4.305, top + 0.019, 3.34, 5.09),
    ],
    floor(x, z, y) {
      if (x > 4.25 && x < 6.64 && z <= first && z > top) {
        const i = Math.min(steps, 1 + Math.floor((first - z) / tread))
        return { y: rise * i, material: 'wood', stepped: true, zone: 'stairs' }
      }
      if (z <= top && y > platform - 0.5)
        return { y: platform, material: 'stone', stepped: true, zone: 'gallery', ceiling: 8 }
      return { y: 0, ceiling: z < top + 0.17 ? 3.08 : 8, material: 'stone', zone: 'atrium' }
    },
    places: [
      { name: '中庭入口', pose: start },
      { name: '雕塑展台', pose: { x: -0.32, y: 0, z: 2.89, yaw: -0.167, pitch: 0.18 } },
      { name: '木階下方', pose: { x: 5.42, y: 0, z: 4.5, yaw: 0, pitch: 0.28 } },
      { name: '二樓迴廊', pose: { x: 0.3, y: platform, z: -5.65, yaw: Math.PI, pitch: -0.47 } },
    ],
    discoveries: [
      {
        id: 'echo',
        title: '轉動的回聲',
        action: 'spin',
        description: '靠近雕塑，讓它在喜歡的角度停下來。',
      },
      {
        id: 'print',
        title: '版畫的背面',
        action: 'study',
        description: '靠近一樓左側的版畫，取下來看看。',
      },
      { id: 'walkway', title: '另一個高度', zone: 'gallery', description: '沿著右側的木階走上二樓。' },
    ],
    sounds: [{ type: 'room', at: [0.32, 4, -0.58], range: 6, volume: 0.29 }],
  }
}
