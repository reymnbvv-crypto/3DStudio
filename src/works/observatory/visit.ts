import * as T from 'three'
import type { Action, Frame, SceneState } from '../../engine/artwork'
import type { Encounter, World, Position } from '../../explore/world'
import type { Outdoors } from '../../nature/outdoors'
import type { lodge } from './lodge'
import type { rooms } from './rooms'
import type { instruments } from './instruments'
import { noteLines } from './decals'
import { doorSites, type Doors } from './site'

const slide = (t: number, to: boolean, dt: number) => T.MathUtils.clamp(t + (to ? dt : -dt), 0, 1)
const progress = (v: number | boolean | undefined, open: boolean) =>
  typeof v === 'number' && Number.isFinite(v) ? T.MathUtils.clamp(v, 0, 1) : Number(open)
export function visit(
  world: World,
  climate: Outdoors,
  doors: Doors,
  house: ReturnType<typeof lodge>,
  decor: Awaited<ReturnType<typeof rooms>>,
  scope: ReturnType<typeof instruments>,
) {
  const { model, fire, notes, hidden, small } = decor
  let motor = true,
    phase = 0
  function displayModel(visible: boolean, dt: number) {
    const mechanism = model.update(visible, dt)
    if (mechanism) {
      mechanism.state.angle = phase
      mechanism.tick(0)
    }
  }
  const targets = { fire: true, lights: true, entry: false, terrace: false, window: false }
  let casement = 0
  const controls: Action[] = [...scope.actions]
  const encounters: Encounter[] = [...scope.encounters]
  const near = (p: Position, s: (typeof doorSites)[number]) =>
    Math.abs(p.z - s.z) < 0.53 && Math.abs(p.x - s.x) < s.width * 0.5 + 0.25 && p.y < 4.6
  for (const [i, s] of doorSites.entries()) {
    const { id, name } = s
    controls.push({
      id,
      label: name,
      object: house.doors[i].root,
      active: () => targets[id],
      run: () => {
        targets[id] = !targets[id]
      },
    })
    encounters.push({
      id,
      label: () => (targets[id] ? '關閉' : '開啟') + name,
      at: [s.x, 2.497, s.z],
      reach: 3.13,
      width: s.width * 0.44,
      cue: 'door',
      guard: (p) => (targets[id] && near(p, s) ? '先退出門框，再關上門。' : undefined),
    })
  }
  controls.push(
    {
      id: 'window',
      label: '研究室西窗',
      object: house.window.root,
      active: () => targets.window,
      run: () => {
        targets.window = !targets.window
      },
    },
    {
      id: 'fire',
      label: '壁爐',
      object: fire.root,
      active: () => targets.fire,
      run: () => {
        targets.fire = !targets.fire
      },
    },
    {
      id: 'lights',
      label: '館內外照明',
      active: () => targets.lights,
      run: () => {
        targets.lights = !targets.lights
      },
    },
    {
      id: 'orbit',
      label: '桌上星軌儀運轉',
      object: model.root,
      active: () => motor,
      run: () => {
        motor = !motor
      },
    },
  )
  encounters.push(
    {
      id: 'window',
      label: () => (targets.window ? '關閉西窗' : '打開西窗'),
      at: [-8.226, 2.738, -2.756],
      reach: 2.78,
      width: 0.859,
      cue: 'door',
      zones: ['研究室'],
    },
    {
      id: 'fire',
      label: () => (targets.fire ? '熄滅爐火' : '點燃壁爐'),
      at: [-7.164, 1.962, 1.543],
      reach: 3.66,
      width: 1.01,
      cue: 'switch',
      zones: ['接待大廳'],
    },
    {
      id: 'lights',
      label: () => (targets.lights ? '熄燈' : '開燈'),
      at: [-0.04, 3.743, 1.758],
      reach: 3.51,
      width: 0.87,
      cue: 'switch',
      zones: ['接待大廳'],
    },
    {
      id: 'model',
      label: '拿起星軌儀',
      at: [-5.05, 2.326, -5.9],
      reach: 2.817,
      width: 0.544,
      cue: 'pick',
      item: {
        object: model.root,
        prepare: () => displayModel(true, 0),
        title: '桌上星軌儀',
        description: '銅輪驅動八條軌道。完整作品裡可以拆開機座、回轉時間，近看每一顆行星。',
        workId: 'orrery',
        tilt: 0.377,
      },
    },
    {
      id: 'notes',
      label: '閱讀觀測手札',
      at: [-2.585, 1.995, -4.682],
      reach: 2.366,
      width: 0.413,
      cue: 'pick',
      item: {
        object: notes,
        transcript: noteLines.join('\n'),
        title: '值夜手札 · 十二月十四日',
        description: '樓上的銅製控制台能開啟天窗。透過目鏡尋找月亮。第一夜的紀念牌留在露台西角。',
      },
    },
    {
      id: 'gear',
      label: '查看傳動輪',
      at: [-4.069, 2.104, -5.678],
      reach: 2.013,
      width: 0.214,
      cue: 'pick',
      item: {
        object: small,
        tilt: 0.849,
        title: '仰角傳動輪',
        description: '修護誌記載，這枚三十六齒的黃銅輪曾經帶動望遠鏡俯仰。',
      },
    },
    {
      id: 'hidden',
      label: '讀取北極星銘牌',
      at: [-6.72, 1.954, -14.17],
      reach: 2.12,
      width: 0.431,
      cue: 'pick',
      zones: ['落日露台'],
      item: {
        object: hidden,
        title: '第一束光',
        description: '一九三一年十二月十四日。第一個晴夜，觀測員把北極星刻在了這裡。',
      },
    },
  )
  world.encounters = encounters
  world.sounds = [
    {
      type: 'wind',
      at: [-12, 5, -13],
      range: 17,
      volume: 0.47,
      gain: (p) => outside(p) * (0.2 + climate.state.wind * 0.011),
    },
    {
      type: 'rain',
      at: [4, 11, 6],
      range: 22,
      volume: 0.39,
      gain: (p) => (climate.state.sky === 3 ? outside(p) : 0),
    },
    { type: 'leaves', at: [-3, 3, 23], range: 5, volume: 0.27, gain: (p) => outside(p) },
    { type: 'room', at: [-0.2, 2.128, 0.52], range: 4, volume: 0.3, gain: (p) => 1.05 - 0.86 * outside(p) },
    { type: 'fire', at: [-7.08, 2, 1.55], range: 2.49, volume: 0.61, gain: () => Number(targets.fire) },
    {
      type: 'clock',
      at: [-5.054, 2.26, -5.904],
      range: 1.49,
      volume: 0.484,
      gain: () => Number(motor),
    },
  ]
  function outside(p: Position) {
    const distance = Math.min(8.31 - Math.abs(p.x), p.z + 8.61, 4.61 - p.z, 4.931 - p.y)
    const leak = doors.entry * 0.088 + doors.terrace * 0.108 + casement * 0.097
    return 1 - T.MathUtils.smoothstep(distance, -0.4, 1.55) * (0.85 - leak)
  }
  const apply = () => {
    house.doors[0].open(doors.entry)
    house.doors[1].open(doors.terrace)
    house.window.open(casement)
    climate.sun.shadow.needsUpdate = true
  }
  function tick({ dt, time, camera }: Frame) {
    scope.tick(dt)
    let moved = false
    for (const s of doorSites) {
      const id = s.id
      if (dt > 0 && !targets[id] && doors[id] > 0 && near(camera.position, s)) targets[id] = true
      const distance = slide(doors[id], targets[id], dt * 1.29)
      if (distance !== doors[id]) {
        doors[id] = distance
        moved = true
      }
    }
    const next = slide(casement, targets.window, dt * 0.871)
    if (moved || next !== casement) {
      casement = next
      apply()
    }
    decor.illuminate(climate.day, targets.lights, casement, doors.terrace)
    house.curtain.emissiveIntensity = targets.lights ? 1.81 : 0
    // 星軌儀在研究室內側。樓上和遠處不必提交每一片齒輪，時間仍繼續走。
    const p = camera.position
    const here = p.y < 5.2 && p.x < 3 && p.z < 9 && p.z > -12.1
    notes.visible = small.visible = here
    if (motor) phase += dt * 0.67
    displayModel(here, dt)
    fire.update(time, targets.fire)
  }
  function restore(s: SceneState) {
    climate.restore(s)
    scope.restore(s)
    Object.assign(targets, {
      lights: s.lights !== false,
      fire: s.fire !== false,
      window: s.window === true,
      entry: s.entry === true,
      terrace: s.terrace === true,
    })
    casement = progress(s.leaf, targets.window)
    doors.entry = progress(s.front, targets.entry)
    doors.terrace = progress(s.back, targets.terrace)
    motor = s.motor !== false
    phase = typeof s.phase === 'number' && Number.isFinite(s.phase) ? s.phase : 0
    apply()
  }
  function state(freeze = false) {
    return {
      ...climate.state,
      ...targets,
      ...scope.save(freeze),
      motor,
      phase,
      ...(freeze ? { front: doors.entry, back: doors.terrace, leaf: casement } : {}),
    }
  }
  return { actions: controls, tick, state, restore }
}
