import * as T from 'three'
import type { Action, Parameter, SceneState } from '../../engine/artwork'
import type { Encounter, Optics } from '../../explore/world'
import type { Workshop } from '../../models/architecture'
import type { Outdoors } from '../../nature/outdoors'
import { lunarSurface } from '../../nature/lunar'
import { dome } from './dome'
import { telescope } from './scope'
import { drumZ } from './site'

const { clamp, degToRad, radToDeg } = T.MathUtils
const number = (v: number | boolean | undefined, fallback: number, min: number, max: number) =>
  typeof v === 'number' && Number.isFinite(v) ? clamp(v, min, max) : fallback

export function instruments(scene: T.Scene, style: Workshop, climate: Outdoors) {
  const sky = climate.sky.material.uniforms
  sky.lunar.value = lunarSurface()
  sky.detailed.value = true
  const top = dome(scene, style)
  const scope = telescope(scene, style)
  let yaw = 0.91,
    pitch = 0.47,
    shutters = true,
    opening = 1
  const refresh = () => {
    top.pointTo(yaw, T.MathUtils.smootherstep(opening, 0, 1))
    scope.pointTo(yaw, pitch)
    climate.sun.shadow.needsUpdate = true
  }
  const optics: Optics = {
    origin: [0, 7.71, drumZ],
    orientation: () => ({ yaw, pitch }),
    pointTo: (a, h) => {
      yaw = Math.atan2(Math.sin(a), Math.cos(a))
      pitch = clamp(h, degToRad(16), degToRad(73))
      refresh()
    },
    target: '尋找月亮',
    find: () => {
      Object.assign(climate.state, { hour: 22, cycle: false, sky: 0 })
      climate.update({ dt: 0, time: climate.clock.value })
      const moon: T.Vector3 = sky.moon.value
      shutters = true
      opening = 1
      optics.pointTo(Math.atan2(-moon.x, -moon.z), Math.asin(moon.y))
    },
  }
  refresh()
  const parameters: Parameter[] = [
    {
      section: '望遠鏡',
      kind: 'range',
      label: '方位角',
      get: () => Math.round(radToDeg(yaw)),
      set: (n) => optics.pointTo(degToRad(n), pitch),
      min: -180,
      max: 180,
      unit: '°',
      photo: true,
    },
    {
      kind: 'range',
      label: '仰角',
      get: () => Math.round(radToDeg(pitch)),
      set: (n) => optics.pointTo(yaw, degToRad(n)),
      min: 16,
      max: 73,
      unit: '°',
      photo: true,
    },
  ]
  const actions: Action[] = [
    {
      id: 'shutters',
      label: '圓頂天窗',
      object: scope.console,
      active: () => shutters,
      run: () => {
        shutters = !shutters
      },
    },
    { id: 'moon', label: '切到晴夜並尋月', run: optics.find },
    { id: 'turn', label: '轉動望遠鏡 30°', run: () => optics.pointTo(yaw + Math.PI / 6, pitch) },
  ]
  const encounters: Encounter[] = [
    {
      id: 'shutters',
      label: () => (shutters ? '關閉天窗' : '開啟天窗'),
      at: [2.805, 6.09, 0.38],
      reach: 2.55,
      width: 0.54,
      cue: 'switch',
    },
    {
      id: 'scope',
      label: '透過目鏡觀察',
      at: [0, 6.94, drumZ],
      reach: 3.86,
      width: 1.58,
      cue: 'pick',
      zones: ['穹頂觀測室'],
      guard: () => (!shutters || opening < 0.75 ? '請先用銅製控制台開啟天窗。' : undefined),
      item: {
        object: scope.root,
        title: '子午線望遠鏡',
        description: '按「尋找月亮」切換到晴夜，將月面移到視野中央。',
        optics,
      },
    },
  ]
  return {
    actions,
    parameters,
    encounters,
    tick: (dt: number) => {
      const a = clamp(opening + dt * (shutters ? 0.53 : -0.53), 0, 1)
      if (a !== opening) {
        opening = a
        refresh()
      }
    },
    save: (freeze = false) => ({ yaw, pitch, shutters, ...(freeze ? { opening } : {}) }),
    restore: (s: SceneState) => {
      shutters = s.shutters !== false
      opening = number(s.opening, Number(shutters), 0, 1)
      optics.pointTo(number(s.yaw, 0.91, -Math.PI, Math.PI), number(s.pitch, 0.47, 0, Math.PI / 2))
    },
  }
}
