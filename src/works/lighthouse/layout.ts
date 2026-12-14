import { wall, type Collider } from '../../explore/world.ts'
import { house, ground } from './island.ts'

export const rows = [
  { x: 16.584, z: -1.786, w: 1.58, d: 4.223, name: 'Cabbage' },
  { x: 19.987, z: -1.986, w: 1.85, d: 3.826, name: 'Leeks' },
  { x: 16.812, z: 4.151, w: 1.381, d: 3.947, name: 'Beetroot' },
  { x: 20.136, z: 4.311, w: 1.768, d: 4.483, name: 'Carrots' },
]
export const benches = [
  [-14.08, 5.622, -Math.PI / 2],
  [15.644, -30.891, 0.72],
]
export const clothesLine = { x: -6.021, z: -4.268, length: 6.17 }

/** 只收錄會佔用步行空間的物件。落腳驗證及場景共用這份清單，小物與桌腳共用支承範圍。 */
export function furniture(colliders: Collider[]) {
  function furnish(x: number, z: number, w: number, d: number, h: number, angle = 0, y = house) {
    const solid = wall(x - w / 2, z - d / 2, x + w / 2, z + d / 2, y - 0.021, y + h)
    solid.rotation = angle
    colliders.push(solid)
  }
  furnish(-12.16, 3.66, 0.99, 2.076, 0.79)
  furnish(-11.377, 4.512, 0.48, 0.46, 0.945, -1.34)
  furnish(-12.093, 2.341, 0.48, 0.46, 0.945, 0.103)
  furnish(-11.827, -1.944, 1.923, 0.865, 0.926)
  furnish(-8.671, 5.846, 1.124, 0.826, 1.024)
  furnish(-10.981, 5.902, 3.459, 0.773, 0.951)
  furnish(-12.49, 0.742, 0.592, 1.355, 0.996)
  furnish(-7.73, 5.816, 0.684, 0.769, 1.814)
  furnish(0.28, 3.143, 1.136, 2.602, 2.81)
  furnish(-2.114, 5.663, 2.351, 1.013, 1.044)
  furnish(-3.947, 3.223, 1.055, 1.051, 1.044, 1.087)
  furnish(-2.134, 3.674, 1.296, 0.674, 0.523, -0.052)
  furnish(-2.873, 1.434, 1.806, 0.603, 0.884)
  furnish(-9.312, -1.849, 1.817, 0.823, 0.81)
  furnish(-9.233, -0.817, 0.482, 0.453, 0.991, -2.933)
  furnish(-10.368, -0.738, 0.366, 1.178, 2.14)
  furnish(-3.659, -0.847, 2.169, 1.547, 0.655)
  furnish(-2.618, 0.401, 0.619, 0.706, 0.619)
  furnish(-7.341, -0.719, 0.876, 1.772, 2.131)
  furnish(-1.523, -0.897, 0.49, 0.635, 0.855)
  furnish(0.33, -1.316, 0.848, 1.863, 0.641)
  furnish(-0.666, -1.929, 0.389, 0.619, 0.631)
  furnish(6, 9.436, 3.286, 0.878, 0.912)
  furnish(8.224, 11.17, 0.664, 3.05, 2.349)
  furnish(3.708, 11.836, 0.451, 1.923, 1.65)
  furnish(3.903, 9.931, 0.582, 0.761, 0.561)
  furnish(4.354, 12.88, 1.044, 0.239, 1.207)
  furnish(6.921, 10.643, 0.457, 0.45, 0.585)
  furnish(8.839, -0.41, 1.269, 4.971, 1.86)
  furnish(11.49, -2.557, 3.677, 0.954, 0.507)
  furnish(13.259, 0.489, 1.084, 4.661, 0.904)
  furnish(8.852, 2.61, 0.676, 0.676, 0.833)
  for (const { x, z, w, d } of rows) furnish(x, z, w, d, 0.546, 0, 10)
  furnish(18.413, -2.784, 0.823, 1.987, 0.912, 0, 10)
  furnish(20.814, 1.044, 0.986, 0.597, 0.995, 0, 10)
  furnish(14.684, 4.774, 0.662, 0.662, 0.821, 0, 10)
  for (const [x, z, a] of benches) furnish(x, z, 1.94, 0.625, 1.027, a, ground(x, z))
  for (const k of [-1, 1])
    furnish(clothesLine.x + (k * clothesLine.length) / 2, clothesLine.z, 0.124, 0.124, 2.263, 0, 10)
  furnish(1.593, 2.348, 0.672, 2.312, 1.618, 0, 10)
  furnish(-2.23, 6.926, 2.321, 0.403, 1.213, 0, 10)
  furnish(-11.88, 7.349, 1.287, 0.801, 0.677, 0, 10)
  furnish(9.418, 10.837, 0.82, 2.714, 0.932, 0, 10)
  furnish(-7.37, 7.133, 0.411, 0.471, 0.502, 0, 10)
  furnish(-8.959, -3.567, 0.42, 0.698, 0.556, 0, 10)
}
