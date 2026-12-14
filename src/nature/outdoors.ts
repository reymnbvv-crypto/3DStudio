import * as T from 'three'
import { sunlight, vec } from '../engine/art'
import type { Context, Frame, SceneState, XYZ } from '../engine/artwork'
import { air, type Shelter } from './particles'
import { skyMesh } from './sky'
import { daylight, readWeather, weatherDefaults, weatherParameters, type Climate } from './weather'

interface Landscape {
  parent?: T.Object3D
  defaults?: Partial<Climate>
  target?: XYZ
  span?: number
  fog?: number
  azimuth?: number
  shelters?: Shelter[]
}
const C = (color: string) => new T.Color(color)
const night = C('#091232'),
  blue = C('#386da8'),
  twilight = C('#2a386b')
const rose = C('#ff9c72'),
  dawn = C('#253e68'),
  haze = C('#c4e3f4'),
  gray = C('#a4bac9')
const cream = C('#fff4db'),
  gold = C('#ffab60'),
  moonlight = C('#98c4ff')
const fill = C('#d1edff'),
  dusk = C('#fbd4ca'),
  nightFill = C('#7e9dea')
const soil = C('#967858'),
  cold = C('#545177')
export function outdoors(ctx: Context, config: Landscape = {}) {
  const scene = config.parent ?? ctx.scene,
    target = config.target ?? [0, 0, 0]
  const initial = { ...weatherDefaults, ...config.defaults }
  const state = readWeather({}, initial)
  const { sky, uniforms: u } = skyMesh(scene)
  const sun = sunlight(scene, [5, 30, 0], '#fff1de', 2, config.span ?? 28, target)
  sun.name = '日月主光'
  const ambient = new T.HemisphereLight()
  ambient.name = '天空散射'
  scene.add(ambient)
  const fog = new T.FogExp2(0, 0)
  if (!config.parent) ctx.scene.fog = fog
  const airLayer = air(scene, config.shelters)
  const center = vec(...target),
    direction = vec(0, 0, 0)
  let low = false,
    lastAngle = Infinity,
    lastSky = -1
  const wind = { value: 0 },
    clock = { value: 0 }
  const update = (
    { time, dt }: Pick<Frame, 'dt' | 'time'>,
    front?: { veil: number; haze: number; rain: number; drift: number },
  ) => {
    if (state.cycle) state.hour = (state.hour + dt * 0.1) % 24
    const light = daylight(state, config.azimuth)
    const { x, y, z, day, twilight: glow } = light
    const { veil, haze: mist } = front ?? light
    u.sun.value.set(x, y, z)
    u.moon.value.set(-0.56 - 0.34 * x, 0.4 - 0.45 * y, -0.83 - 0.24 * z).normalize()
    u.day.value = day
    u.dusk.value = glow
    u.cover.value = veil
    u.rotation.value = ((state.hour - 22) * Math.PI) / 12
    u.seconds.value = clock.value = time
    wind.value = state.wind * 0.01
    u.wind.value = front && time > 0 ? front.drift / time : wind.value
    u.horizon.value
      .copy(dawn)
      .lerp(haze, day)
      .lerp(rose, glow * 0.97)
      .lerp(gray, veil * 0.74)
      .multiplyScalar(0.61 + day * 0.65)
    u.zenith.value
      .copy(night)
      .lerp(blue, day)
      .lerp(twilight, glow * 0.84)
      .lerp(gray, veil * 0.75)
      .multiplyScalar(1 + day * 0.35)
    ambient.color
      .copy(nightFill)
      .lerp(fill, day)
      .lerp(dusk, glow * 0.42)
    ambient.groundColor.copy(cold).lerp(soil, day)
    ambient.intensity = 0.7 + 1.05 * day + 0.12 * veil
    const base = config.fog ?? 0.012
    fog.color.copy(u.horizon.value).lerp(u.zenith.value, 0.33)
    fog.density = base * (state.mist * 0.027 + mist)
    sun.color
      .copy(moonlight)
      .lerp(cream, day)
      .lerp(gold, glow * 0.93)
    sun.intensity = (0.54 + (3.42 - 0.54) * day) * (1 - veil * 0.87)
    if (
      Math.abs(lastAngle - state.hour) > ((state.cycle || front) && dt > 0 ? 0.028 : 0) ||
      lastSky !== state.sky
    ) {
      direction.copy(u.moon.value).lerp(u.sun.value, day)
      direction.y = Math.max(0.15, direction.y)
      sun.position.copy(center).addScaledVector(direction.normalize(), (config.span ?? 28) * 1.78)
      sun.shadow.camera.far = (config.span ?? 28) * 4
      sun.shadow.camera.updateProjectionMatrix()
      sun.shadow.needsUpdate = true
      lastAngle = state.hour
      lastSky = state.sky
    }
    airLayer(state, time, day, low, front?.rain, front?.drift)
  }
  update({ time: 0, dt: 0 })
  return {
    state,
    sky,
    sun,
    ambient,
    fog,
    wind,
    clock,
    update,
    parameters: weatherParameters(state),
    get day() {
      return u.day.value
    },
    get horizon() {
      return u.horizon.value
    },
    detail: (quality: 'low' | 'standard' | 'photo') => {
      low = quality === 'low'
    },
    restore: (s: SceneState) => {
      Object.assign(state, readWeather(s, initial))
      update({ dt: 0, time: clock.value })
    },
  }
}
export type Outdoors = ReturnType<typeof outdoors>
