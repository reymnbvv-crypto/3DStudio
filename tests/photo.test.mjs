import test from 'node:test'
import assert from 'node:assert/strict'
import { Accumulator } from '../src/photo/accumulation.ts'
import {
  baseOptions,
  ratios,
  sampleCounts,
  sizes,
  dims,
  checkDimensions,
  lensFov,
  focalFromFov,
  jitter,
  tiles,
} from '../src/photo/options.ts'

test('焦距換算和直橫構圖一致，尺寸與裝置預算有明確邊界', () => {
  for (const [ratio, aspect] of Object.entries(ratios)) {
    for (const focal of [8, 14, 35, 50, 85, 200]) {
      const fov = lensFov(focal, aspect)
      assert.ok(Math.abs(focalFromFov(fov, aspect) - focal) < 1e-10)
      assert.ok(fov > 0 && fov < 180)
    }
    for (const [size, longest] of Object.entries(sizes)) {
      const { width, height } = dims({ ...baseOptions, size, ratio })
      assert.equal(Math.max(width, height), longest)
      assert.ok(Math.abs(width - height * aspect) <= 1.2)
    }
  }
  assert.deepEqual(dims({ ...baseOptions, size: 'eight', ratio: '9:16' }), { width: 4320, height: 7680 })
  checkDimensions(7680, 4320, 64)
  for (const params of [
    [7680, 4320, 4, 16e6],
    [8192, 8192, 1],
    [20, 20, 1],
    [256, 256, 3],
    [800.5, 900, 1],
    [0, 0, 1],
    [NaN, 1080, 4],
    [8193, 200, 4],
  ])
    assert.throws(() => checkDimensions(...params))
})
test('支援的採樣序列在每個像素內均勻分層、平均偏移為零', () => {
  for (const n of sampleCounts) {
    const points = Array.from({ length: n }, (_, i) => jitter(i, n))
    for (const axis of [0, 1]) {
      const values = points.map((p) => p[axis])
      assert.ok(values.every((v) => v > -0.5 && v < 0.5))
      assert.equal(
        values.reduce((a, b) => a + b, 0),
        0,
      )
      assert.equal(new Set(values.map((v) => Math.floor((v + 0.5) * n))).size, n)
    }
  }
})
test('照片分塊涵蓋完整畫面，沒有重疊或越界', () => {
  for (const [width, height, limit] of [
    [321, 521, 128],
    [7680, 4320, 1536],
    [1831, 8192, 876],
    [480, 640, 1000],
  ]) {
    const grid = tiles(width, height, limit)
    let area = 0
    for (const [i, { x, y, w, h }] of grid.entries()) {
      assert.ok(x >= 0 && y >= 0 && x + w <= width && y + h <= height)
      assert.ok(w > 0 && h > 0 && w <= limit && h <= limit)
      for (const b of grid.slice(i + 1))
        assert.ok(b.x >= x + w || b.y >= y + h || x >= b.x + b.w || y >= b.y + b.h)
      area += w * h
    }
    assert.equal(area, width * height)
  }
})
test('線性光合成黑白中間值、垂直翻轉與多次取樣精度', () => {
  const a = new Accumulator(1, 2)
  assert.throws(() => a.finish())
  assert.throws(() => a.add(new Uint8Array(3)))
  for (let i = 0; i < 64; i++) {
    const c = i % 2 ? 255 : 0
    a.add(Uint8Array.of(255, 128, 50, 255, c, c, c, 255))
  }
  assert.deepEqual([...a.finish()], [188, 188, 188, 255, 255, 128, 50, 255])
})
