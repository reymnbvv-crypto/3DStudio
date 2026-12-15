import type { Action } from '../../engine/artwork'
import type { Encounter } from '../../explore/world'
import type { Site } from './site'
import type { Keeper } from './keeper'
import { readPage } from './firstDay'
import type { Session } from './session'

/** 日常操作只從步行準心派送。開關可另提供模型和狀態，交給 Studio 的互動及攝影面板預覽。 */
export function interactions(sim: Session, site: Site, actions: Action[], hand: Keeper) {
  const encounters = site.world.encounters!
  type Task = Pick<Encounter, 'id' | 'label' | 'at'> & Partial<Encounter>
  function use(target: Task, run: () => void, preview?: Pick<Action, 'label' | 'object' | 'active'>) {
    const { id, label } = target
    const action: Action = {
      id,
      label: typeof label === 'function' ? label() : label,
      run,
      walkOnly: !preview,
      ...preview,
    }
    actions.push(action)
    encounters.push({ reach: 2.15, width: 0.34, cue: 'pick', ...target })
  }
  function read(target: Task, item: NonNullable<Encounter['item']>) {
    // 放回紙件之後還能從手記重讀。沿用探索足跡保存，避免最近 128 筆紀錄輪替時遺失。
    if (item.transcript)
      site.world.discoveries?.push({
        id: 'read.' + target.id,
        action: target.id,
        title: item.title,
        description: item.description,
      })
    const prepare = item.prepare
    item.prepare = () => {
      prepare?.()
      hand.use(target.at, 'write')
      if (sim.player) readPage(sim.life, target.id)
      sim.record('read.' + target.id, true)
    }
    encounters.push({ reach: 2.115, width: 0.244, cue: 'paper', ...target, item })
  }
  return { use, read, hand, sim, site }
}
export type Interactions = ReturnType<typeof interactions>
