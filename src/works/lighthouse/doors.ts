import * as T from 'three'
import { ball, box, cyl, group, pipe } from '../../engine/art'
import type { Action } from '../../engine/artwork'
import { notify } from '../../store'
import { joinParts, lettering, panel, ring, type Craft } from './craft'
import { doorAngle, doorCenter, doorHandle, leafWidth, portals, type Site } from './site'
import type { Keeper } from './keeper'
import type { Session } from './session'
import type { Door } from './life'
import type { Sections } from './sections'

const paint: Record<Door, string> = {
  front: '#ad3828',
  study: '#496459',
  bedroom: '#78867a',
  bath: '#889481',
  tower: '#253d42',
  balcony: '#873325',
  shed: '#30595b',
  glasshouse: '#7d9279',
}
export function doorsFor(
  scene: T.Scene,
  m: Craft,
  sim: Session,
  site: Site,
  actions: Action[],
  keeper: Keeper,
  parts: Sections,
) {
  const { life } = sim
  const { world } = site
  const roots = site.leaves.map((leaf) => {
    const { id } = leaf
    const { x, y, z, name } = portals[id]
    const panelled = id === 'study' || id === 'bedroom' || id === 'bath' || id === 'front'
    const glass = id === 'glasshouse' || id === 'balcony'
    const outer = id === 'front' || id === 'tower'
    const frame = group(scene, x, y, z)
    frame.name = name + '・門框'
    const color = paint[id],
      edge = outer ? '#e3d9bb' : id === 'balcony' ? '#2b3839' : '#697565'
    const h = 2.35
    const d = id === 'tower' ? 0.6 : outer ? 0.42 : glass ? 0.142 : 0.264
    {
      const w = portals[id].w
      panel(frame, m.wood, edge, w + 0.29, 0.14, d, 0, h + 0.063, 0)
      panel(frame, m.stone, '#8d8571', w + 0.11, 0.048, d + 0.18, 0, -0.017, 0)
      for (const k of [-1, 1]) {
        panel(frame, m.wood, edge, 0.132, h, d, k * (w / 2 + 0.06), h / 2, 0, 0.28)
        for (const sign of [-1, 1]) {
          panel(
            frame,
            m.wood,
            edge,
            0.047,
            h + 0.12,
            0.038,
            k * (w / 2 + 0.094),
            h / 2 + 0.06,
            sign * d * 0.5,
          )
        }
      }
      if (outer) {
        const board = group(frame, 0, h + 0.202, d * 0.5 + 0.041)
        box(board, m.black, 0.51, 0.181, 0.056, 0, 0, 0)
        lettering(
          board,
          [id === 'tower' ? 'LANTERN' : 'KEEPER'],
          [0.48, 0.16],
          [0, 0, 0.031],
          '#263935',
          '#e9d394',
        )
      }
      joinParts(frame)
    }
    const w = leafWidth(id)
    const doors = group(scene)
    doors.name = name
    const g = group(doors, x, y, z)
    const stile = 0.102
    if (glass) {
      for (const k of [-1, 1])
        panel(g, m.wood, color, stile, h, 0.09, (k * (w - stile - 0.012)) / 2, h / 2, 0, 0.26)
      for (const ht of [0.095, 0.77, 1.49, 2.294]) panel(g, m.wood, color, w - 0.04, 0.113, 0.085, 0, ht, 0)
      panel(g, m.wood, color, w - 0.19, 0.72, 0.062, 0, 0.395, 0, 0.34)
      panel(g, m.wood, color, 0.036, 1.44, 0.066, 0, 1.52, 0)
      box(g, m.pane, w - 0.17, 1.52, 0.009, 0, 1.5, 0).castShadow = false
    } else if (panelled) {
      panel(g, m.wood, color, w - 0.021, h - 0.033, 0.063, 0, h / 2, 0, 0.16)
      for (const k of [-1, 0, 1])
        panel(g, m.wood, color, stile, h - 0.02, 0.095, k * (w / 2 - 0.059), h / 2, 0, 0.31)
      for (const ht of [0.093, 0.962, 1.89, 2.26])
        panel(g, m.wood, color, w - 0.027, 0.161, 0.092, 0, ht, 0, 0.19)
      for (const sign of [-1, 1])
        for (const k of [-1, 1]) {
          for (const [ht, hh] of [
            [0.525, 0.571],
            [1.42, 0.627],
            [2.07, 0.109],
          ]) {
            const wc = w / 2 - 0.23,
              xx = k * (w / 4 - 0.027)
            panel(g, m.wood, color, wc, hh, 0.018, xx, ht, sign * 0.039, 0.18)
            for (const j of [-1, 1]) {
              panel(g, m.wood, color, 0.019, hh, 0.021, xx + (j * wc) / 2, ht, sign * 0.047)
              panel(g, m.wood, color, wc + 0.012, 0.019, 0.021, xx, ht + (j * hh) / 2, sign * 0.047)
            }
          }
        }
      if (id === 'front') {
        box(g, m.brass, 0.393, 0.101, 0.04, 0, 0.96, 0.069)
        box(g, m.dark, 0.322, 0.034, 0.026, 0, 0.96, 0.082)
        ring(g, m.brass, 0.073, 0.011, 0, 1.489, 0.087, 22).rotation.x = 0
        ball(g, m.brass, 0.036, 0, 1.563, 0.075, 10)
        box(g, m.bronze, w - 0.036, 0.113, 0.022, 0, 0.082, 0.06)
      }
    } else {
      for (let i = 0; i < 9; i++)
        panel(
          g,
          m.wood,
          color,
          (w - 0.02) / 9 - 0.004,
          h - 0.022,
          0.091,
          ((i - 4) * (w - 0.02)) / 9,
          h * 0.5,
          0,
          0.38,
        )
      for (const hh of [0.314, 1.13, 2.01]) {
        panel(g, m.iron, '#2a3031', w - 0.025, 0.115, 0.039, 0, hh, 0.064)
        for (let i = 0; i < 8; i++)
          cyl(g, m.black, 0.018, 0.027, ((i - 3.5) * w) / 8, hh, 0.093, 6).rotation.x = Math.PI / 2
      }
      panel(g, m.wood, color, 0.11, id === 'tower' ? 1.97 : 2.19, 0.063, 0, 1.19, -0.079).rotation.z =
        id === 'tower' ? -0.31 : -0.51
    }
    for (const k of [-1, 1]) {
      const hx = w * 0.5 - 0.138
      box(g, m.bronze, 0.079, 0.26, 0.024, hx, 1.015, k * 0.065)
      cyl(g, m.brass, 0.031, 0.104, hx, 1.07, k * 0.091, 12).rotation.x = Math.PI / 2
      pipe(
        g,
        m.brass,
        0.019,
        [
          [hx, 1.07, k * 0.118],
          [hx - 0.02, 1.07, k * 0.149],
          [hx - 0.161, 1.073, k * 0.138],
        ],
        9,
      )
      box(g, m.black, 0.009, 0.052, 0.012, hx, 0.962, k * 0.081)
      for (const hh of [0.3, 1.12, 2.05]) cyl(g, m.bronze, 0.016, 0.17, -w / 2 + 0.017, hh, k * 0.049, 8)
    }
    joinParts(g)
    const twin = id === 'tower' ? g.clone() : undefined
    if (twin) {
      twin.scale.x = -1
      doors.add(twin)
    }
    const center: [number, number, number] = [x, y + 1, z]
    if (panelled && !outer) {
      parts.limit(frame, center, 26)
      parts.limit(doors, center, 26)
    }
    for (const node of [g, frame, twin])
      if (node)
        for (const o of node.children) {
          if (
            o instanceof T.Mesh &&
            (o.material === m.black || o.material === m.brass || o.material === m.bronze)
          )
            parts.limit(o, center, 23)
        }
    const handle = () => doorHandle(id, leaf.amount)
    let wait = 0
    actions.push({
      id,
      label: name,
      object: doors,
      active: () => life[id],
      run() {
        const unlocking = sim.player && id === 'front' && !life.d1_door_unlocked
        if (unlocking) {
          if (!life.key) return
          life.d1_door_unlocked = true
          sim.player?.audio.cue('keys')
        }
        keeper.use(handle)
        wait = sim.player?.studio.paused || !sim.player ? 0 : 0.258
        life[id] = !life[id]
        sim.record('door.' + id, life[id])
        if (unlocking) sim.record('unlocked', true)
      },
    })
    world.encounters?.push({
      id,
      at: handle,
      label: () =>
        id === 'front' && !life.d1_door_unlocked
          ? life.key
            ? '用紅牌鑰匙開門'
            : '試開小屋紅門'
          : (life[id] ? '關閉' : '打開') + name,
      reach: 2.53,
      width: id === 'tower' ? 0.71 : 0.545,
      cue: 'door',
      guard: (p) => {
        if (id === 'front' && !life.d1_door_unlocked && !life.key)
          return '門鎖著。紅牌鑰匙留在南碼頭的木箱上。'
        if (life[id] && Math.abs(p.x - x) < portals[id].w / 2 + 0.14 && Math.abs(p.z - z) < 0.43)
          return '請先離開門框。'
      },
    })
    function sync() {
      const { x, z } = doorCenter(id, leaf.amount)
      g.position.set(x, y, z)
      g.rotation.y = doorAngle(id, leaf.amount)
      if (twin) {
        const mate = doorCenter(id, leaf.amount, -1)
        twin.position.set(mate.x, y, mate.z)
        twin.rotation.y = -g.rotation.y
      }
    }
    sync()
    function step(dt: number) {
      const time = Math.max(0, dt - wait)
      wait = Math.max(0, wait - dt)
      if (time) leaf.step(time, sim.player?.player.feet)
    }
    return {
      sync,
      leaf,
      step,
      reset: () => {
        wait = 0
      },
    }
  })
  return {
    match() {
      for (const { leaf, sync, reset } of roots) {
        reset()
        leaf.sync(Number(life[leaf.id]))
        sync()
      }
    },
    tick(dt: number) {
      let moved = false
      for (const { leaf, sync, step } of roots) {
        const before = leaf.amount,
          goal = life[leaf.id]
        const player = sim.player?.player
        step(dt)
        if (player && goal !== life[leaf.id]) {
          sim.record('door.' + leaf.id, life[leaf.id], 'latch')
          notify('門扇會碰到你，退一步再開關。')
        }
        if (before !== leaf.amount) {
          moved = true
          sync()
        }
      }
      return moved
    },
  }
}
