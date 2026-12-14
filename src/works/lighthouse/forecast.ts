import { mix, smooth, tau, sin, cos } from './island.ts'

export const conditions = ['晴朗', '多雲', '海霧', '細雨', '大雨', '風暴'] as const
// 天候依序為雲量、能見度衰減、降雨強度、風力及海面霧氣。
const fronts = [
  [0, 0, 0, 32, 18],
  [0.54, 0.49, 0, 51, 34],
  [0.79, 5.8, 0, 15, 98],
  [0.72, 1.12, 0.39, 41, 54],
  [0.897, 1.77, 0.84, 66, 63],
  [0.978, 2.83, 1, 97, 79],
]
const following = [
  [1, 1, 1, 1, 2, 3],
  [0, 0, 0, 3, 3, 2, 4],
  [0, 1, 1, 3, 3],
  [0, 1, 2, 4, 4, 5],
  [1, 3, 3, 2, 5],
  [1, 3, 4],
]
const ranges = [
  [67, 98],
  [58, 73],
  [47, 66],
  [51, 56],
  [36, 67],
  [31, 47],
]
export const firstFront = {
  seed: 8291,
  frontIndex: 0,
  weather: 0,
  prior: 0,
  nextWeather: 1,
  since: 980,
  changeAt: 1055,
  lastRain: -1,
  windRun: 0,
  // 每日 09:00 的碼頭雜貨，風暴時累延至下一段平靜天氣。
  delivery: 540,
  due: 1980,
  collected: -1,
}
export type Forecast = typeof firstFront
const roll = (l: Forecast, stream: number) => {
  let h = l.seed + Math.imul(l.frontIndex, 0x9e3779b9) + Math.imul(0x72c463ef, stream)
  h = Math.imul(h ^ (h >>> 16), 0x7feb352d)
  h = Math.imul(h ^ (h >>> 15), 0x846ca68b)
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296
}
function schedule(l: Forecast) {
  const choices = following[l.weather]
  l.nextWeather = choices[Math.floor(roll(l, 1) * choices.length)]
  const [min, span] = ranges[l.weather]
  l.changeAt = l.since + min + Math.floor(roll(l, 2) * span)
}
export function startWeather(l: Forecast, seed: number) {
  Object.assign(l, firstFront, { seed: seed >>> 0 })
  schedule(l)
}
// 積分 16 分鐘的平滑轉場。把風速直接乘上總遊戲時間，長住後一陣風會把整片雲捲走。
export const minutesPerSecond = 24 / 50
function drift(l: Forecast, minutes: number) {
  const t = minutes - l.since,
    u = Math.min(1, t / 16)
  const area = 16 * u ** 3 * (1 - u / 2) + Math.max(0, t - 16)
  return (
    l.windRun + (0.01 / minutesPerSecond) * ((t - area) * fronts[l.prior][3] + area * fronts[l.weather][3])
  )
}
// 跳過時間和即時行走走同一條時間軸，結果不依賴更新頻率。
export function progress(l: Forecast, to: number) {
  while (Math.min(l.changeAt, l.due) <= to) {
    if (l.changeAt <= l.due) {
      if (l.weather >= 3) l.lastRain = l.changeAt
      l.windRun = drift(l, l.changeAt)
      l.since = l.changeAt
      l.frontIndex++
      l.prior = l.weather
      l.weather = l.nextWeather
      schedule(l)
    } else {
      if (l.weather === 5) l.due = l.changeAt
      else {
        l.delivery = l.due
        l.due = 1440 * (1 + Math.floor(l.due / 1440)) + 540
      }
    }
  }
}
export function forecast(l: Forecast & { minutes: number }) {
  const { minutes, since, prior, weather } = l
  const blend = smooth(0, 16, minutes - since)
  const a = fronts[prior],
    b = fronts[weather]
  const lerp = (k: number) => mix(a[k], b[k], blend)
  const rain = lerp(2)
  const wind = lerp(3) * (0.928 + 0.064 * sin(minutes * 0.081) + 0.036 * cos(minutes * 0.573))
  const drying = l.lastRain < 0 ? 0 : 1 - smooth(0, 98, minutes - l.lastRain)
  const wet = Math.max(drying, smooth(0, 0.345, rain))
  return {
    veil: lerp(0),
    haze: lerp(1),
    rain,
    wet,
    drift: drift(l, minutes),
    wind: Math.min(100, wind),
    mist: lerp(4),
    sky: rain > 0.001 ? 3 : blend < 0.5 ? Math.min(prior, 2) : Math.min(weather, 2),
  }
}
export function validForecast(l: Forecast & { minutes: number }) {
  const {
    seed,
    frontIndex,
    prior,
    weather,
    nextWeather,
    since,
    changeAt,
    minutes,
    lastRain,
    due,
    delivery,
    collected,
  } = l
  return (
    [
      seed,
      frontIndex,
      prior,
      weather,
      nextWeather,
      since,
      changeAt,
      lastRain,
      due,
      delivery,
      collected,
    ].every(Number.isSafeInteger) &&
    seed >= 0 &&
    seed <= 4294967295 &&
    frontIndex >= 0 &&
    frontIndex <= minutes &&
    [prior, weather, nextWeather].every((v) => v >= 0 && v < conditions.length) &&
    since >= 0 &&
    since <= minutes &&
    changeAt > minutes &&
    changeAt - since <= 185 &&
    l.windRun >= 0 &&
    l.windRun <= minutes / minutesPerSecond &&
    lastRain >= -1 &&
    lastRain <= minutes &&
    delivery >= 0 &&
    delivery <= minutes &&
    due > minutes &&
    due <= minutes + 1440 &&
    collected >= -1 &&
    collected <= delivery
  )
}
export const passage = (minutes: number) => (minutes - 1000) / 160
export function shipLocation(phase: number) {
  const a = phase * tau
  return { x: -118 + 28 * cos(a), y: 4, z: 4 - 136 * sin(a) }
}
export const flood = (minutes: number) =>
  0.494 * sin((tau * (minutes - 918)) / 745) + 0.083 * cos((tau * (minutes - 537)) / 1440)
export function nextEbb(minutes: number) {
  const start = Math.floor(minutes) + 1
  for (let m = start; m < start + 850; m++)
    if (flood(m - 1) > flood(m) && flood(m + 1) >= flood(m)) return m
  return start + 745
}
export const tideName = (minutes: number) => {
  const water = flood(minutes)
  if (water > 0.426) return '滿潮'
  if (water < -0.421) return '低潮'
  return flood(minutes + 1) > water ? '漲潮' : '退潮'
}
