import { wall, circle, type Collider } from '../../explore/world.ts'
import { ascent, route, ground, sin, hypot } from './island.ts'

type Node = [number, number]
function edge(start: number, end: number, s: number, path: (z: number) => number, margin: number) {
  const n = Math.ceil(Math.abs(end - start) / 2.447)
  return Array.from({ length: n + 1 }, (_, i): Node => {
    const z = start + (i * (end - start)) / n
    return [path(z) + s * (margin + 0.173 * sin(z * 0.47)), z]
  })
}
/** 石牆保留岔路、菜園入口與海崖回程的缺口。 */
export const walls: Node[][] = [
  edge(50, 38, -1, route, 2.266),
  edge(34, 19, -1, route, 2.681),
  edge(44, 26, 1, route, 2.683),
  edge(20, 14, 1, route, 2.832),
  edge(-5, -16, 1, ascent, 2.6),
  edge(-9, -24, -1, ascent, 2.961),
  [
    [-16.13, 8.387],
    [-16.48, 5.717],
    [-16.09, 2.333],
    [-15.94, -1.32],
    [-15.7, -4.984],
    [-10.72, -5.64],
    [-7.22, -5.65],
  ],
  [
    [-0.34, 8.153],
    [1.064, 8.12],
  ],
  [
    [14.989, 2.96],
    [14.974, -0.93],
    [14.941, -4.88],
    [19.032, -5.1],
    [22.16, -4.786],
  ],
]
export const fences: Node[][] = [
  edge(35, 27, -1, route, 6.286),
  edge(25, 17, 1, route, 4.861),
  edge(-17.4, -24.6, 1, ascent, 2.692),
  [
    [-3.77, -5.56],
    [0.1, -5.684],
    [1.374, -5.712],
    [1.725, -7.832],
  ],
  [
    [-17.077, 9.807],
    [-19.639, 8.253],
    [-22.98, 7.675],
    [-26.81, 7.23],
  ],
  [
    [15.192, 7.932],
    [18.441, 8.08],
    [22.32, 7.867],
    [22.719, 4.733],
    [22.127, 1.58],
    [21.74, -1.694],
    [22.168, -4.91],
  ],
  [
    [13.245, -34.67],
    [11.46, -39.827],
    [7.794, -41.313],
    [3.737, -41.697],
    [0.96, -40.824],
    [-2.412, -38.192],
  ],
  [
    [-15.479, 12.742],
    [-11.382, 13.04],
    [-8.831, 13.111],
  ],
]
export const signs = [
  { x: -1.899, z: 50.677, a: 0.035, names: ['GREYCAPE', 'LIGHTHOUSE'] },
  { x: -3.873, z: 12.115, a: 0.314, names: ['COTTAGE', '←  WEST COVE', 'TOWER  →'] },
  { x: 5.962, z: 6.611, a: -0.557, names: ['GLASSHOUSE  →', '←   LANTERN'] },
  { x: 4.387, z: -25.84, a: 0.198, names: ['NORTH  LIGHT', '←  CLIFF PATH'] },
  { x: -30.664, z: 5.829, a: 1.107, names: ['TIDAL POOLS', 'WATCH THE TIDE'] },
]
export const hawthorns = [
  [-15.02, -3.694, 3.472],
  [12.116, 11.812, 3.976],
  [-14.811, 15.662, 3.436],
  [-16.526, 15.05, 2.771],
]
export function segments(
  lines: Node[][],
  visit: (x: number, z: number, w: number, y: number, a: number, slope: number) => void,
) {
  for (const line of lines)
    for (let i = 1; i < line.length; i++) {
      const [x, z] = line[i - 1],
        [X, Z] = line[i]
      const dx = X - x,
        dz = Z - z,
        w = hypot(dx, dz),
        dy = ground(X, Z) - ground(x, z)
      visit((x + X) / 2, (z + Z) / 2, w, ground(x, z) + dy / 2, -Math.atan2(dz, dx), Math.atan2(dy, w))
    }
}
export function edges(colliders: Collider[]) {
  for (const [lines, b] of [
    [walls, 0.184],
    [fences, 0.068],
  ] as const) {
    segments(lines, (x, z, w, y, a, pitch) => {
      const dh = Math.abs(Math.tan(pitch) * w) * 0.5
      const span = wall(x - w / 2, z - b, x + w / 2, z + b, y - dh - 0.526, y + dh + 0.988)
      span.rotation = a
      colliders.push(span)
    })
  }
  for (const { x, z } of signs)
    colliders.push(circle(x, z, 0.095, ground(x, z) - 0.45, ground(x, z) + 2.036))
  for (const [x, z, h] of hawthorns)
    colliders.push(circle(x + h * 0.035, z, h * 0.067, ground(x, z) - 0.21, ground(x, z) + h * 0.765))
}
