import * as T from 'three'
import { group, sunlight } from '../../engine/art'
import { beam } from '../../engine/beams'
import type { Context, Frame, Parameter, SceneState } from '../../engine/artwork'
import type { Position, World } from '../../explore/world'
import { outdoors } from '../../nature/outdoors'
import { coating } from '../../nature/coating'
import type { Climate } from '../../nature/weather'
import type { water } from './water'
import { horizon } from './sky'

const looks: Climate[] = [
  { hour: 17.4, cycle: false, sky: 0, wind: 26, mist: 44, scatter: 1 },
  { hour: 6.48, cycle: false, sky: 1, wind: 11, mist: 88, scatter: 1 },
  { hour: 15.2, cycle: false, sky: 3, wind: 75, mist: 49, scatter: 3 },
  { hour: 14, cycle: false, sky: 4, wind: 19, mist: 22, scatter: 0 },
  { hour: 22, cycle: false, sky: 0, wind: 13, mist: 25, scatter: 2 },
]

/** 原作的逆光、雲霞與光暈是靜態佈景。改變天氣時改由可移動的日月照明。 */
export function seasons(ctx: Context, creek: ReturnType<typeof water>) {
  const { scene } = ctx
  const sunset = group(scene)
  sunset.name = '原作暮色'
  const old = horizon(scene, sunset)
  sunset.add(new T.HemisphereLight('#cbdeff', '#9a8166', 1.03))
  const sun = sunlight(sunset, [-21, 17, 6], '#ffb867', 3.17, 21, [1, 0, -1])
  const shafts = [
    [-5.7, 5.75, 0.99],
    [-4.2, 7.3, 0.54],
    [-11.17, -1.2, 1.29],
  ].map(([x, z, r]) => beam(scene, [x, 8.5, z], [x + 11.65, -0.56, z - 3.71], r, '#ffc46e', 0.057).node)
  const sky = group(scene)
  sky.name = '四時天候'
  const climate = outdoors(ctx, {
    parent: sky,
    span: 21,
    target: [1, 0, -1],
    fog: 0.017,
    azimuth: -0.23,
    defaults: looks[0],
    shelters: [{ min: [2.84, 1, -5.61], max: [8.76, 6.47, 0.23] }],
  })
  const coat = coating(climate, { min: [2.95, 0.7, -5.62], max: [8.68, 3.64, 1.16] })
  const lanterns = [
    [-3.76, 1.97, 2.97],
    [3.76, 1.97, 2.97],
    [5.8, 2.84, 1.38],
  ].map(([x, y, z], i) => {
    const point = new T.PointLight('#ffa451', 0, 4.65, 1.67)
    point.name = i === 2 ? '門廊溢光' : '橋燈溢光'
    point.position.set(x, y, z)
    sky.add(point)
    return point
  })
  let classic = true,
    lastRefresh = -Infinity,
    interval = 0.32
  function switchSky(original: boolean) {
    classic = original
    sunset.visible = classic
    sky.visible = !classic
    for (const node of shafts) node.visible = classic
    scene.fog = classic ? old.fog : climate.fog
    for (const m of old.mountains) {
      if (m.fog === classic) {
        m.fog = !classic
        m.needsUpdate = true
      }
      m.emissiveIntensity = classic ? 1 : 0.068
    }
    if (classic) {
      climate.wind.value = 0
      creek.direction.value.set(-0.18, 0.27, -1)
      creek.sunPower.value = 1
      creek.wind.value = 0.35
      creek.drizzle.value = 0
    }
    coat.update(!classic)
    const light = classic ? sun : climate.sun
    light.shadow.needsUpdate = true
    creek.invalidate()
    lastRefresh = -Infinity
  }
  function restore(s: SceneState) {
    climate.restore(s.classic === false ? s : {})
    switchSky(s.classic !== false)
  }
  switchSky(true)
  const parameters: Parameter[] = [
    {
      kind: 'choice',
      label: '溪谷風景',
      photo: true,
      choices: ['原作暮色', '晨霧', '秋雨', '初雪', '星夜流螢'],
      get: () =>
        classic
          ? 0
          : looks.findIndex(
              (look, i) =>
                i > 0 &&
                (Object.keys(look) as (keyof Climate)[]).every((key) => look[key] === climate.state[key]),
            ),
      set: (i) => restore({ classic: i === 0, ...looks[i] }),
    },
    ...climate.parameters.map((p) => ({
      ...p,
      set: (value: number) => {
        p.set(value)
        switchSky(false)
      },
    })),
  ]
  function tick({ time, dt }: Frame, visible: boolean, lights: boolean) {
    if (classic) {
      old.animate(time)
      return
    }
    climate.update({ time, dt })
    const night = 1 - climate.day
    climate.ambient.intensity += night * 0.77
    climate.sun.intensity += night * 0.45
    if (climate.state.sky === 3) {
      climate.horizon.multiplyScalar(0.61)
      climate.fog.color.multiplyScalar(0.56)
      climate.ambient.intensity *= 0.81
    }
    for (const [i, lamp] of lanterns.entries())
      lamp.intensity = lights ? (i === 2 ? 4.4 : 2.55) * (0.27 + 0.73 * night) : 0
    coat.update(true)
    creek.direction.value.copy(climate.sun.position).sub(climate.sun.target.position)
    creek.sunPower.value = climate.sun.intensity / 3.42
    creek.wind.value = climate.wind.value
    creek.drizzle.value = climate.state.sky === 3 ? 0.91 : 0
    // 鏡頭靜止時，倒影與樹影間歇取樣。暫停及攝影時依定格時間重算一次。
    if (visible && (Math.abs(time - lastRefresh) >= interval || (dt === 0 && time !== lastRefresh))) {
      lastRefresh = time
      creek.invalidate()
      if (climate.state.wind) climate.sun.shadow.needsUpdate = true
    }
  }

  function sound(world: World, door: T.Object3D) {
    const outside = (p: Position) => {
      const depth = Math.min(2.73 - Math.abs(p.x - 5.8), p.z + 5.42, -p.z, 4.15 - p.y)
      return 1 - T.MathUtils.smoothstep(depth, -0.46, 1.2) * (0.83 - 0.18 * door.rotation.y)
    }
    for (const source of world.sounds ?? []) {
      if (source.type === 'clock') source.gain = (p) => 1.1 - 0.88 * outside(p)
      else if (source.type === 'birds')
        source.gain = (p) => outside(p) * (classic ? 1 : climate.day * (climate.state.sky >= 3 ? 0.18 : 1))
      else source.gain = outside
    }
    world.sounds?.push(
      {
        type: 'rain',
        at: [2, 6, 0],
        range: 16,
        volume: 0.53,
        gain: (p) => (!classic && climate.state.sky === 3 ? 0.16 + 0.84 * outside(p) : 0),
      },
      {
        type: 'wind',
        at: [-4, 6, 3],
        range: 13,
        volume: 0.37,
        gain: (p) => outside(p) * climate.wind.value,
      },
    )
  }
  return {
    parameters,
    tick,
    sound,
    coat,
    restore,
    state: () => (classic ? { classic: true } : { classic: false, ...climate.state }),
    detail: (level: Parameters<typeof climate.detail>[0]) => {
      climate.detail(level)
      interval = level === 'low' ? 0.72 : 0.32
      lastRefresh = -Infinity
    },
    invalidate: () => {
      const light = classic ? sun : climate.sun
      light.shadow.needsUpdate = true
    },
  }
}
