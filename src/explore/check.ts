import type { Artwork } from '../engine/artwork'
import { Walker } from './physics.ts'
import type { Pose } from './world.ts'

/** 作品開啟和製作封面共用這些檢查，避免帶著失效的探索入口發佈。 */
export function checkWorld(art: Artwork) {
  const world = art.world
  if (!world) throw Error('作品已啟用步行，但缺少 world。')
  const { minX, maxX, minZ, maxZ } = world.limits
  if (![minX, maxX, minZ, maxZ].every(Number.isFinite) || minX >= maxX || minZ >= maxZ)
    throw Error('請檢查探索場地的 limits 邊界。')
  const positive = (value: number) => Number.isFinite(value) && value > 0
  for (const [i, c] of world.colliders.entries()) {
    if (
      ![c.x, c.z, c.bottom, c.top].every(Number.isFinite) ||
      c.bottom >= c.top ||
      (c.kind === 'circle'
        ? !positive(c.radius)
        : !positive(c.halfX) || !positive(c.halfZ) || !Number.isFinite(c.rotation))
    )
      throw Error('碰撞體 colliders[' + i + '] 的位置或尺寸無效。')
  }
  const walker = new Walker(world)
  const check = (name: string, p: Pose) => {
    if (!Number.isFinite(p.yaw) || !Number.isFinite(p.pitch ?? 0) || !walker.canStand(p))
      throw Error('「' + name + '」無法站立，請檢查座標、地面和碰撞範圍。')
  }
  check('探索起點', world.start)
  for (const place of world.places ?? []) check(place.name, place.pose)
  const actions = new Set(art.actions?.map((a) => a.id))
  const targets = new Set<string>()
  for (const encounter of world.encounters ?? []) {
    const at = typeof encounter.at === 'function' ? encounter.at() : encounter.at
    if (!at.every(Number.isFinite) || !positive(encounter.reach) || !positive(encounter.width))
      throw Error('「' + encounter.id + '」的互動位置或範圍無效。')
    if (!encounter.item && !actions.has(encounter.id))
      throw Error('找不到與「' + encounter.id + '」相符的 actions，請指定動作或 item。')
    targets.add(encounter.id)
  }
  const entries = new Set<string>()
  for (const discovery of world.discoveries ?? []) {
    if (entries.has(discovery.id)) throw Error('探索項目重複「' + discovery.id + '」。')
    if (!discovery.zone && !targets.has(discovery.action ?? ''))
      throw Error('「' + discovery.title + '」缺少有效的互動或區域。')
    entries.add(discovery.id)
  }
  return walker
}
