import { test } from 'node:test'
import assert from 'node:assert/strict'
import { apertureSpread, lensOffset, estimateSeconds } from '../src/photo/aperture.ts'
import { sampleCounts } from '../src/photo/options.ts'

test('偏軸光圈維持焦平面位置，前後景取樣朝相反方向散開', () => {
  const pixelFocal = 555,
    focus = 2.94
  for (const n of sampleCounts) {
    let x = 0,
      y = 0
    for (let i = 0; i < n; i++) {
      const p = lensOffset(i, n, focus, pixelFocal, 38)
      x += p.x
      y += p.y
      const dx = (z) => (-p.x * pixelFocal) / z - p.left
      const dy = (z) => (p.y * pixelFocal) / z - p.top
      assert.ok(Math.abs(dx(focus)) < 1e-10)
      assert.ok(Math.abs(dy(focus)) < 1e-10)
      assert.ok(Math.hypot(dx(Infinity), dy(Infinity)) < 38)
      if (n > 1) assert.ok(dx(focus / 2) * dx(2 * focus) < 0)
    }
    assert.equal(x, 0)
    assert.equal(y, 0)
  }
})
test('試算考量每塊固定開銷、畫素數、採樣次數及編譯雜訊', () => {
  const a = { area: 10000, ms: 30 },
    b = { area: 100000, ms: 120 }
  const fast = estimateSeconds(a, b, 1000000, 4)
  const high = estimateSeconds(a, b, 1000000, 64)
  assert.ok(fast.minimum <= 4.08 && fast.maximum >= 4.08)
  assert.ok(high.minimum > fast.maximum)
  assert.ok(Number.isFinite(estimateSeconds(b, b, 100000, 1).maximum))
  assert.ok(estimateSeconds({ ...a, ms: 1200 }, b, 200000, 32).maximum >= 3.84)
})

test('光圈取樣與局部濾波保留原散景半徑，極遠焦距也不會讓相機移出目鏡', () => {
  for (const n of sampleCounts)
    for (const focus of [0.01, 2, 312, 1e6]) {
      const { shift, filter } = apertureSpread(32, n, focus, 1200)
      assert.ok(Math.abs(Math.hypot(shift, filter * 32) - 32) < 1e-5)
      assert.ok((shift * focus) / 1200 <= 0.0900001)
      if (n === 1) assert.equal(shift, 0)
    }
  assert.ok(apertureSpread(12, 64, 3, 1200).filter < apertureSpread(12, 4, 3, 1200).filter)
})
