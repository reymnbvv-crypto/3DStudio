import assert from 'node:assert/strict'
import test from 'node:test'
import { buildReport } from '../scripts/report.mjs'
import { exampleReport } from './report-fixture.mjs'

test('離線報告內嵌圖片與鏡位，只配對同一時間、構圖和畫幅', async () => {
  const { options, work } = await exampleReport()
  const { html, works, shots, matched } = await buildReport(options)
  assert.deepEqual([works, shots, matched], [1, 3, 1])
  assert.ok(!html.includes(work.title))
  assert.equal(html.match(/data:image\/webp;base64,/g)?.length, 4)
  assert.equal(html.match(/<\/script>/g)?.length, 2)
  assert.doesNotMatch(html, /REPORT_DATA|STUDIO_LOGO|\/\* (STYLES|SCRIPT) \*\//)
  const single = await buildReport({ ...options, compare: undefined, ids: ['river', 'river'] })
  assert.equal(single.shots, 3)
  assert.equal(single.matched, 0)
  assert.equal(single.html.match(/data:image\/webp;base64,/g)?.length, 3)
})
test('舊報告、未知細節、無效統計和尺寸不同的圖片皆說明需重新檢查', async () => {
  const { options, photo, write } = await exampleReport()
  for (const patch of [
    { ids: ['not allowed'] },
    { detail: 'wrong' },
    { compare: 'photo' },
    { compare: 'standard' },
  ])
    await assert.rejects(buildReport({ ...options, ...patch }))
  for (const changes of [
    { version: '2.0.0' },
    { resources: {} },
    { shots: [photo.shots[0], photo.shots[0]] },
    { shots: [{ ...photo.shots[0], width: 161 }] },
    { shots: [{ ...photo.shots[0], frameMs: -1 }] },
    { shots: [{ ...photo.shots[0], runtime: 'false' }] },
  ]) {
    await write('photo', { ...photo, ...changes })
    await assert.rejects(buildReport(options), /npm run inspect -- river --detail=photo/)
  }
})

test('比對鏡位會排除不同的天候狀態或載入方式', async () => {
  const { options, photo, write } = await exampleReport()
  const shot = photo.shots[0]
  for (const changes of [{ state: { hour: 18.25 } }, { runtime: true }]) {
    await write('photo', { ...photo, shots: [{ ...shot, ...changes }] })
    const result = await buildReport(options)
    assert.equal(result.matched, 0)
  }
})
