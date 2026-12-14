/** 共用節距的外嚙合齒輪，對接位置相差半個齒距。 */
export function meshed(angle: number, driver: number, driven: number, direction: number) {
  return direction + Math.PI + ((direction - angle) * driver - Math.PI) / driven
}
