import { test, expect, btn, layout } from './browser.mjs'
import { buildReport } from '../scripts/report.mjs'
import { exampleReport } from './report-fixture.mjs'

test('單檔鏡位報告在斷網下可左右比對、換圖與取用鏡位，構圖不同時只顯示主圖', async ({ page }) => {
  const { work, photo, options } = await exampleReport()
  const { html } = await buildReport(options)
  const requests = []
  page.on('request', (r) => requests.push(r.url()))
  await page.context().setOffline(true)
  await page.setContent(html)
  await expect(btn(page, work.title)).toBeVisible()
  const strip = page.locator('#film')
  await expect(strip.getByRole('button')).toHaveCount(3)
  await page.locator('img').evaluateAll((images) => Promise.all(images.map((i) => i.decode())))
  const divider = page.getByRole('slider', { name: '比較分隔線' })
  await divider.focus()
  await page.keyboard.press('ArrowRight')
  await expect(divider).toHaveValue('51')
  await expect(divider).toHaveAttribute('aria-valuetext', '低畫質 51%，攝影細節 49%')
  await divider.fill('0')
  await expect(page.locator('#labelA')).toBeHidden()
  await divider.fill('100')
  await expect(page.locator('#labelB')).toBeHidden()
  await divider.fill('50')
  await page.setViewportSize({ width: 740, height: 360 })
  await expect(page.locator('#stage')).toBeInViewport({ ratio: 1 })
  await btn(page, '低畫質').click()
  await expect(divider).toBeHidden()
  await expect(page.locator('#primary')).toHaveAttribute('alt', /低畫質/)
  await btn(page, '左右比較').click()
  await btn(page, '下一張').click()
  await expect(page.locator('#mismatch')).toBeVisible()
  await expect(divider).toBeHidden()
  await page.keyboard.press('ArrowLeft')
  await expect(divider).toBeVisible()
  await page.setViewportSize({ width: 320, height: 740 })
  await layout(page)
  await btn(page, '複製鏡位').click()
  const fallback = page.getByLabel('可複製的鏡位程式碼')
  await expect(fallback).toBeVisible()
  expect(JSON.parse(await fallback.inputValue())).toEqual(photo.shots[0].view)
  await expect
    .poll(() => fallback.evaluate((t) => t.selectionEnd - t.selectionStart === t.value.length))
    .toBe(true)
  await btn(page, '溪石').click()
  await expect(fallback).toBeHidden()
  expect(requests).toEqual([])
})

test('單一細節報告顯示一組數值，可觸控換圖與切換網格清單', async ({ browser }) => {
  const { options } = await exampleReport()
  const { html } = await buildReport({ ...options, compare: undefined })
  const page = await browser.newPage({
    viewport: { width: 360, height: 740 },
    isMobile: true,
    hasTouch: true,
  })
  try {
    await page.context().setOffline(true)
    await page.setContent(html)
    await expect(page.locator('#mode')).toBeHidden()
    await expect(page.locator('#mismatch')).toBeHidden()
    await expect(page.locator('#frame tr').first().locator('td')).toHaveCount(1)
    await btn(page, '下一張').tap()
    await expect(page.locator('#name')).toHaveText('橋邊')
    await page.locator('summary').tap()
    await expect(page.locator('#meshes')).toHaveText('石360')
    await layout(page)
  } finally {
    await page.close()
  }
})
