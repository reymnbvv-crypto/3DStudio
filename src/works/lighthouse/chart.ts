import { extent, field, grid, path } from './island.ts'
import { flood, shipLocation } from './forecast.ts'
import { lastFerry } from './crossing.ts'

/** 潮汐表使用島上實際的潮曲線，精度和手記的時鐘一樣到分鐘。 */
export function tideTable(minutes: number) {
  const start = Math.floor(minutes / 1440) * 1440
  const tides = []
  for (let t = start; t < start + 1440; t++) {
    const y = flood(t)
    if (y > flood(t - 1) && y >= flood(t + 1)) tides.push({ at: t, name: '滿潮' })
    if (y < flood(t - 1) && y <= flood(t + 1)) tides.push({ at: t, name: '低潮' })
  }
  return { start, tides }
}

// 與交接簿背面的秋季班表相同，列出下午到打烊的三班。
export const eveningPasses = [lastFerry - 320, lastFerry - 160, lastFerry]

// 海圖的 x、y 就是島上的 x、z。沿格邊線性內插，將每圈等高線拼成封閉路徑。
// 每個格點配置兩個編號，分別代表向右、向下的邊，鄰格自然共用交點。
const stride = grid + 1
const step = (extent * 2) / grid
function contour(values: Float32Array, level: number) {
  const edges = new Map<number, number[]>()
  function connect(a: number, b: number) {
    for (const [u, v] of [
      [a, b],
      [b, a],
    ]) {
      const neighbors = edges.get(u)
      if (neighbors) neighbors.push(v)
      else edges.set(u, [v])
    }
  }
  for (let j = 0; j < grid; j++) {
    for (let i = 0; i < grid; i++) {
      const k = j * stride + i
      const nw = values[k] > level,
        ne = values[k + 1] > level,
        sw = values[k + stride] > level,
        se = values[k + stride + 1] > level
      if (nw === ne && nw === sw && nw === se) continue
      const top = k * 2,
        left = top + 1,
        right = left + 2,
        bottom = top + 2 * stride
      // 沿地形網格的東北至西南對角線判斷鞍點。
      if (ne === sw) {
        if (nw !== ne) connect(top, left)
        if (se !== sw) connect(right, bottom)
      } else connect(nw === ne ? left : top, se === ne ? bottom : right)
    }
  }
  let d = ''
  for (const first of edges.keys()) {
    let previous = -1,
      edge = first
    d += 'M'
    while (edges.has(edge)) {
      const k = edge >> 1,
        vertical = edge % 2
      const gap = values[k + (vertical ? stride : 1)] - values[k]
      const f = (level - values[k]) / gap
      const x = ((k % stride) + (vertical ? 0 : f)) * step - extent
      const z = (Math.floor(k / stride) + (vertical ? f : 0)) * step - extent
      d += x.toFixed(1) + ' ' + z.toFixed(1) + ' '
      const [a, b] = edges.get(edge)!
      edges.delete(edge)
      const next = a === previous ? b : a
      previous = edge
      edge = next
    }
    d += 'Z'
  }
  return d
}

function trace() {
  const road = field().map((_, i) =>
    path((i % stride) * step - extent, Math.floor(i / stride) * step - extent),
  )
  return {
    shore: contour(field(), 0),
    relief: [2, 5, 8, 11, 14, 17, 20].map((height) => contour(field(), height)).join(''),
    roads: contour(road, 0.72),
    passage: Array.from({ length: 29 }, (_, i) => {
      const { x, z } = shipLocation((i - 14) / 160)
      return x.toFixed(1) + ' ' + z.toFixed(1)
    }).join(' '),
  }
}

let chart: ReturnType<typeof trace> | undefined
export function islandChart() {
  return (chart ??= trace())
}
