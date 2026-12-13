import type { Work } from '../catalog'
import type { SceneState } from '../engine/artwork'
import type { Pose } from './world'

export interface Journal {
  version: string
  pose: Pose
  scene: SceneState
  found: string[]
}
export const journalKey = (id: string) => '3dstudio:walk:' + id

/** 大廳只需讀取進度，不引入 Three.js 或實際場景。 */
export function readJournal(work: Work): Journal | undefined {
  try {
    const entry = JSON.parse(localStorage.getItem(journalKey(work.id)) ?? 'null')
    if (entry?.version !== work.version || !Array.isArray(entry.found) || !entry.pose) return
    const p = entry.pose
    if (![p.x, p.y, p.z, p.yaw, p.pitch ?? 0].every(Number.isFinite)) return
    if (
      !entry.scene ||
      typeof entry.scene !== 'object' ||
      Object.values(entry.scene).some((v) => typeof v !== 'boolean' && !Number.isFinite(v))
    )
      return
    return entry
  } catch {
    // 使用者可以關閉本機儲存，仍然可以開始新的探索。
    return
  }
}
