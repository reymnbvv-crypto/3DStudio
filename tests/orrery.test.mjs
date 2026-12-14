import { test } from 'node:test'
import assert from 'node:assert/strict'
import { meshed, planets, revolution } from '../src/models/orrery/motion.ts'
const tau = Math.PI * 2

test('星軌儀的外嚙合齒輪由齒數決定速度，正反轉都保持半齒錯位', () => {
  for (const [a, b] of [
    [72, 36],
    [36, 42],
  ]) {
    for (let j = 0; j < 6; j++)
      for (const t of [-84, 0, 2.27, 3.3, 44]) {
        const dir = (tau * j) / 6,
          driven = meshed(t, a, b, dir)
        const gap = (a * (dir - t) + b * (dir + Math.PI - driven)) / tau
        assert.ok(Math.abs(gap - 0.5) < 1e-10)
        assert.ok(Math.abs(meshed(t + 1, a, b, dir) - driven + a / b) < 1e-10)
      }
  }
})

test('以地球的 96 秒為一年，八個展示球各自運行一周且球體互不穿越', () => {
  assert.equal(planets.length, 8)
  for (const [i, p] of planets.entries()) {
    const year = 96 * p.period
    assert.ok(Math.abs(revolution(i, year) - p.phase - tau) < 1e-10)
    for (const other of planets.slice(0, i))
      assert.ok(Math.hypot(p.orbit - other.orbit, p.altitude - other.altitude) > p.radius + other.radius)
  }
})
