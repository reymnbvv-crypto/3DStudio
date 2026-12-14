import { test } from 'node:test'
import assert from 'node:assert/strict'
import { pitch, trainLayout as wheels, initialSeconds, dialSeconds } from '../src/models/watch/train.ts'
import { movement } from '../src/works/horology/movement.ts'

const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-8, a + ' ≠ ' + b)

test('六輪輪系的節距、齒相與轉向一致，避開其餘軸和外圈螺絲', () => {
  assert.equal(wheels.length, 6)
  const outer = (g) => (g.teeth + 1.79) * pitch
  const phase = (g, t) => g.angle + g.ratio * t
  for (const [i, g] of wheels.entries()) {
    assert.ok(Math.hypot(g.x, g.y) + outer(g) < 0.759 - 0.047)
    for (const [j, p] of wheels.slice(0, i).entries()) {
      const d = Math.hypot(g.x - p.x, g.y - p.y)
      if (j !== g.drive) {
        assert.ok(d > outer(p) + outer(g))
        continue
      }
      close(d, pitch * (g.teeth + p.teeth))
      close(p.teeth * p.ratio, -g.teeth * g.ratio)
      const a = Math.atan2(g.y - p.y, g.x - p.x)
      for (const t of [-114.2, 0, 3.28, 99]) {
        const gap = ((a - phase(p, t)) * p.teeth + (a + Math.PI - phase(g, t)) * g.teeth) / (2 * Math.PI)
        close(gap - Math.floor(gap), 0.5)
      }
    }
  }
})

test('換速、逆轉、定格、分秒歸零和舊鏡位還原保持時間連續', () => {
  const m = movement()
  const [travel, rate, dial, second] = m.parameters
  close(m.tick(3.91), 3.91)
  rate.set(4)
  close(m.tick(3.91), 3.91)
  travel.set(2)
  close(m.tick(4.91), -0.09)
  const saved = m.save()
  travel.set(1)
  close(m.tick(120.25), -0.09)
  dial.set(0)
  second.set(0)
  close(m.tick(201), -initialSeconds)
  assert.equal(dial.display(dial.get()), '12:00')
  travel.set(2)
  close(dialSeconds(m.tick(201.25)), 43199)
  assert.equal(dial.display(dial.get()), '11:59')
  second.set(38.3)
  assert.equal(second.get(), 38.3)
  assert.equal(travel.get(), 1)
  m.restore(saved)
  close(m.tick(4.91), -0.09)
  m.restore({ front: true })
  close(m.tick(2.4), 2.4)
  m.restore({ direction: 4, speed: -3, offset: Infinity })
  assert.deepEqual(m.save(), { direction: 1, speed: 0.125, offset: 0 })
})
