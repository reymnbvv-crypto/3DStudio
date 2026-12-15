import { touches } from './physics.ts'
import type { World, Position, Encounter, Collider } from './world.ts'

/** 以視線的參數區間與盒子或圓柱求交，窄欄杆也不會落在兩次取樣之間。 */
function occludes(b: Collider, eye: Position, dx: number, dy: number, dz: number) {
  if (b.enabled && !b.enabled()) return false
  const x = eye.x - b.x,
    z = eye.z - b.z
  const width = b.kind === 'circle' ? b.radius : b.halfX + b.halfZ
  if (Math.abs(x) > Math.abs(dx) + width || Math.abs(z) > Math.abs(dz) + width) return false
  // 門把、雕塑等互動中心可嵌在自己的碰撞體內。
  if (touches(b, eye.x + dx, eye.y + dy, eye.z + dz, 0.012, 0.01)) return false
  let near = 0,
    far = 1
  const clip = (p: number, d: number, min: number, max: number) => {
    if (Math.abs(d) < 1e-9) return p >= min && p <= max
    const a = (min - p) / d,
      b = (max - p) / d
    near = Math.max(near, Math.min(a, b))
    far = Math.min(far, Math.max(a, b))
    return near <= far
  }
  if (!clip(eye.y, dy, b.bottom, b.top)) return false
  if (b.kind === 'circle') {
    const lengthSq = dx * dx + dz * dz
    const t = lengthSq > 0 ? Math.max(near, Math.min(far, -(x * dx + z * dz) / lengthSq)) : near
    return (x + dx * t) ** 2 + (z + dz * t) ** 2 <= b.radius * b.radius
  }
  const c = Math.cos(b.rotation),
    s = Math.sin(b.rotation)
  return (
    clip(c * x - s * z, c * dx - s * dz, -b.halfX, b.halfX) &&
    clip(s * x + c * z, s * dx + c * dz, -b.halfZ, b.halfZ)
  )
}

/** 準心小幅容錯，依方向和距離選取一個物件。碰撞體會遮擋門牆後的物件。 */
export function closest(
  world: World,
  eye: Position,
  forward: Position,
  zone?: string,
  previous?: Encounter,
) {
  let current: Encounter | undefined,
    best = Infinity
  for (const e of world.encounters ?? []) {
    if (e.available && !e.available()) continue
    if (e.zones && (!zone || !e.zones.includes(zone))) continue
    const [x, y, z] = typeof e.at === 'function' ? e.at() : e.at
    const dx = x - eye.x,
      dy = y - eye.y,
      dz = z - eye.z
    const distance = Math.hypot(dx, dy, dz)
    if (distance > e.reach) continue
    const along = dx * forward.x + dy * forward.y + dz * forward.z
    const off = Math.sqrt(Math.max(0, distance * distance - along * along))
    const tolerance = e.width + distance * 0.11
    if (along < distance * 0.39 || off > tolerance) continue
    // 視線貼近兩個目標的交界時維持原選擇。超出距離、被遮擋或明確瞄準另一個時立即切換。
    const score = off / tolerance + 0.14 * distance - (e === previous ? 0.055 : 0)
    if (score >= best) continue
    const targetBlocked = world.colliders.some((b) => occludes(b, eye, dx, dy, dz))
    if (!targetBlocked) {
      current = e
      best = score
    }
  }
  return current
}
