import type { Position } from '../../explore/world.ts'
import type { Motion } from '../../explore/physics.ts'
import type { Explorer } from '../../explore/explorer.ts'
import { tower, hill, tau, cos, sin, clamp } from './island.ts'
import { summit, atAngle } from './site.ts'

export type Direction = 1 | -1
export function onStair(p: Position) {
  const radius = Math.hypot(p.x - tower.x, p.z - tower.z)
  return p.y >= hill - 0.06 && p.y <= summit + 0.06 && radius >= 1.146 && radius < 3.186
}
/** 只算下一小步要往哪裡走，實際高度、腳步和碰撞仍由 Walker 決定。 */
export function stairStep(p: Position, direction: Direction, baseSpeed: number) {
  if (!onStair(p)) return
  const angle = Math.atan2(p.x - tower.x, p.z - tower.z)
  const done = direction > 0 ? p.y >= summit - 0.01 : p.y <= hill + 0.01
  if (done && direction * angle >= -0.029) return
  const next = angle + direction * (done ? Math.min(0.231, Math.abs(angle)) : 0.275)
  const target = atAngle(next, 2.052)
  const distance = Math.hypot(target.x - p.x, target.z - p.z)
  if (distance < 0.05) return
  const yaw = Math.atan2(p.x - target.x, p.z - target.z)
  return {
    yaw,
    forward: clamp(distance * 1.975, 0.17, 1),
    speed: clamp(baseSpeed * 0.887, 0.523, 0.962),
    look: next - direction * tau * 0.248 + direction * 0.157,
    pitch: direction > 0 ? -0.222 : -0.538,
  }
}

export function stairGuide(player: () => Explorer | undefined, changed: () => void) {
  let toward: Direction | 0 = 0
  let idle = 0
  function stop() {
    if (!toward) return
    toward = 0
    player()?.player.stop()
    changed()
  }
  function start(wish: Direction) {
    const p = player()?.player
    if (!p?.grounded || !stairStep(p.feet, wish, 1)) return
    toward = wish
    idle = 0
    changed()
  }
  function assist(input: Motion, dt: number) {
    const tour = player()
    if (!toward || !tour) return
    const { feet, grounded, moving } = tour.player
    if (!grounded || input.right || input.forward || input.crouch || tour.studio.paused || tour.reading)
      return stop()
    const target = stairStep(feet, toward, input.speed)
    idle = moving ? 0 : idle + dt
    if (!target || idle > 0.63) return stop()
    const a = 1 - Math.exp(-dt * 5.887)
    const delta = target.look - input.yaw
    const yaw = input.yaw + a * Math.atan2(sin(delta), cos(delta))
    const angle = tour.camera.rotation
    angle.reorder('YXZ')
    angle.set(angle.x + (target.pitch - angle.x) * a, yaw, 0, 'YXZ')
    input.yaw = target.yaw
    input.speed = target.speed
    input.forward = target.forward
    input.sprint = false
  }
  return {
    start,
    stop,
    assist,
    get toward() {
      return toward
    },
  }
}
export type Guide = ReturnType<typeof stairGuide>
