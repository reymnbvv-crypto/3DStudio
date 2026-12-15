import { test } from 'node:test'
import assert from 'node:assert/strict'
import { eveningPasses, islandChart, tideTable } from '../src/works/lighthouse/chart.ts'
import { flood, nextEbb } from '../src/works/lighthouse/forecast.ts'
import { crossingRoute } from '../src/works/lighthouse/crossing.ts'
import { grid, extent, ground } from '../src/works/lighthouse/island.ts'

test('手記｜海圖沿地表零高度繪製，各條等高線和小路都能繞回原點', () => {
  const chart = islandChart()
  assert.equal(islandChart(), chart)
  const cell = (extent * 2) / grid
  for (const name of ['shore', 'relief', 'roads']) {
    const line = chart[name]
    assert.match(line, /^M[\d.MZ -]+Z$/)
    for (const loop of line.substring(1, line.length - 1).split('ZM')) {
      const values = loop.trim().split(' ').map(Number)
      for (let i = 0; i < values.length; i += 2) {
        const x = values[i],
          z = values[i + 1]
        // 紙面座標取到十分之一公尺，相鄰兩點仍在同一格內。
        assert.ok(Math.abs(x - values.at(i - 2)) <= cell + 0.101)
        assert.ok(Math.abs(z - values.at(i - 1)) <= cell + 0.101)
        if (name === 'shore') {
          const heights = [ground(x - 0.1, z), ground(x + 0.1, z), ground(x, z - 0.1), ground(x, z + 0.1)]
          assert.ok(Math.min(...heights) <= 0 && Math.max(...heights) >= 0)
        }
      }
    }
  }
})

test('手記｜潮汐表跨日不漏低潮，秋季班表與西航道實際船位一致', () => {
  for (let day = 0; day < 31; day++) {
    const start = day * 1440
    const chart = tideTable(start + 1000)
    assert.equal(chart.start, start)
    assert.equal(chart.tides.find((t) => t.name === '低潮').at, nextEbb(start - 1))
    for (const { at, name } of chart.tides) {
      assert.ok(at >= start && at < start + 1440)
      const y = flood(at)
      const peak = name === '滿潮'
      assert.equal(y > flood(at - 1), peak)
      assert.equal(y > flood(at + 1), peak)
    }
    for (const at of eveningPasses) {
      const pos = crossingRoute(start + at)
      assert.equal(pos.offshore, false)
      assert.ok(Math.abs(pos.z - 4) < 1e-6 && pos.x < 0)
    }
  }
})
