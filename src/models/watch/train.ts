import { meshed } from '../gearing.ts'

interface Wheel {
  x: number
  y: number
  teeth: number
  drive: number
  angle: number
  ratio: number
  layer: number
}
export const pitch = 0.00525
/** 以第一輪的角度為基準。指定對接方向和齒數後，從前一根軸推得中心、速比和齒相。 */
function train() {
  const slots: Wheel[] = [{ x: -0.196, y: 0.33, teeth: 58, drive: -1, angle: 0, ratio: 1, layer: 1 }]
  for (const [drive, teeth, direction, layer] of [
    [0, 31, -0.2056, 2],
    [1, 20, -1.204, 3],
    [2, 50, -2.574, 1],
    [3, 36, -3.273, 2],
    [3, 25, -0.441, 3],
  ]) {
    const parent = slots[drive]
    const d = (parent.teeth + teeth) * pitch
    slots.push({
      x: parent.x + d * Math.cos(direction),
      y: parent.y + d * Math.sin(direction),
      teeth,
      drive,
      angle: meshed(parent.angle, parent.teeth, teeth, direction),
      ratio: (-parent.ratio * parent.teeth) / teeth,
      layer,
    })
  }
  return slots
}
export const trainLayout = train()
export const initialSeconds = 10 * 3600 + 9 * 60 + 29
export const dialSeconds = (elapsed: number) => (((initialSeconds + elapsed) % 43200) + 43200) % 43200
