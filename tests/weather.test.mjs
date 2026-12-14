import assert from 'node:assert/strict'
import test from 'node:test'
import {
  clock,
  daylight,
  readWeather,
  weatherParameters,
  weatherDefaults,
  skies,
} from '../src/nature/weather.ts'

test('完整日夜軌道保持單位長度，日出與日落相隔十二小時', () => {
  for (let i = 0; i < 1440; i++) {
    const d = daylight({ ...weatherDefaults, hour: i / 60 }, -0.4)
    assert.ok(Math.abs(Math.hypot(d.x, d.y, d.z) - 1) < 1e-10)
    assert.ok(d.day >= 0 && d.day <= 1 && d.twilight >= 0 && d.twilight <= 1)
  }
  const sun = (hour) => daylight({ ...weatherDefaults, hour })
  assert.ok(sun(6).z > 0.8 && sun(18).z < -0.8)
  assert.equal(sun(12).day, 1)
  assert.equal(sun(0).day, 0)
  assert.equal(clock(23.9999), '00:00')
  assert.equal(clock(17.5), '17:30')
})

test('環境參數限制讀取範圍，手選時間會停止日夜循環', () => {
  assert.deepEqual(readWeather({ mist: NaN, wind: Infinity, sky: true, cycle: 1 }), weatherDefaults)
  const w = readWeather({ mist: -1, wind: 111, sky: 45, cycle: true, scatter: 3.1, hour: 24 })
  assert.deepEqual(w, { hour: 0, mist: 0, wind: 100, sky: 4, cycle: true, scatter: 3 })
  const p = weatherParameters(w).find((o) => o.label === '時間')
  p.set(p.presets.清晨)
  assert.equal(w.cycle, false)
  assert.equal(clock(w.hour), '06:18')
  assert.equal(skies[w.sky], '下雪')
  assert.ok(daylight(w).veil > daylight({ ...w, sky: 0 }).veil)
})
