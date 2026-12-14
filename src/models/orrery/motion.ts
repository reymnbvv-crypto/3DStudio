export const planets = [
  { name: '水星', radius: 0.093, orbit: 0.78, altitude: 2.51, phase: -1.57, period: 0.241, tilt: 0 },
  { name: '金星', radius: 0.147, orbit: 1.13, altitude: 2.79, phase: 1.07, period: 0.615, tilt: 0.046 },
  { name: '地球', radius: 0.192, orbit: 1.55, altitude: 2.37, phase: -0.72, period: 1, tilt: 0.409 },
  { name: '火星', radius: 0.12, orbit: 1.95, altitude: 2.79, phase: 2.485, period: 1.88, tilt: 0.439 },
  { name: '木星', radius: 0.337, orbit: 2.35, altitude: 2.26, phase: 1.2, period: 11.86, tilt: 0.055 },
  { name: '土星', radius: 0.273, orbit: 2.99, altitude: 2.86, phase: -1.75, period: 29.46, tilt: 0.469 },
  { name: '天王星', radius: 0.168, orbit: 3.43, altitude: 2.02, phase: -2.57, period: 84, tilt: 1.71 },
  { name: '海王星', radius: 0.157, orbit: 3.75, altitude: 2.31, phase: 0.285, period: 164.8, tilt: 0.49 },
] as const
/** 行星以地球繞行一圈 96 秒等比例演示。尺寸、間距與高度經展示需求調整。 */
export const revolution = (i: number, t: number) =>
  planets[i].phase + (t * Math.PI * 2) / (96 * planets[i].period)
/** 共用節距的外嚙合齒輪，對接位置相差半個齒距。 */
export function meshed(angle: number, driver: number, driven: number, direction: number) {
  return direction + Math.PI + ((direction - angle) * driver - Math.PI) / driven
}
