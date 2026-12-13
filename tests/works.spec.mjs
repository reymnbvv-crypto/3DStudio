import { readdirSync, readFileSync } from 'node:fs'
import sharp from 'sharp'
import { test, expect, btn, link, opened, light } from './browser.mjs'

// 讀取每件作品的契約，讓新展品和內建作品共用正式建置的驗收流程。
for (const dir of readdirSync('src/works', { withFileTypes: true })) {
  if (!dir.isDirectory()) continue
  const { id, title, modes } = JSON.parse(readFileSync('src/works/' + dir.name + '/manifest.json', 'utf8'))
  test('作品 / ' + id + ' / ' + title, async ({ page }, info) => {
    await light(page)
    await page.goto('./#/work/' + id)
    await opened(page)
    await expect(page.locator('h1')).toHaveText(title)
    await btn(page, '暫停動畫').click()
    await btn(page, '鏡位').click()
    await page.locator('.view').first().click()
    for (const [mode, label] of [
      ['fly', '飛行'],
      ['photo', '攝影'],
      ['walk', '步行'],
    ]) {
      await expect(btn(page, label)).toHaveCount(modes.includes(mode) ? 1 : 0)
    }
    if (modes.includes('photo')) {
      await btn(page, '攝影').click()
      await btn(page, '輸出').click()
      await page.getByLabel('輸出長邊').selectOption('custom')
      await page.getByLabel('自訂像素').fill('384')
      await btn(page, '1×').click()
      await btn(page, '拍攝照片').click()
      const [download] = await Promise.all([page.waitForEvent('download'), btn(page, '下載原圖').click()])
      const sample = info.outputPath(id + '.png')
      await download.saveAs(sample)
      const image = sharp(sample)
      const { width, height } = await image.metadata()
      expect([width, height]).toEqual([384, 216])
      const { channels } = await image.stats()
      expect(
        channels.slice(0, 3).some((c) => c.max !== c.min),
        '試拍內容不應為單色',
      ).toBeTruthy()
      await btn(page, '返回作品').click()
      await opened(page)
    }
    if (modes.includes('walk')) {
      // 在相同分頁貼入步行連結時保留已載入的場景和暫停狀態。
      await page.goto('./#/work/' + id + '/walk')
      await expect(page.locator('.reticle i')).toBeVisible()
      await expect(btn(page, '播放動畫')).toBeVisible()
      await btn(page, '返回起點').click()
      await btn(page, '觀賞').click()
      await expect(page).toHaveURL('./#/work/' + id)
    }
    await page.setViewportSize({ width: 360, height: 740 })
    await expect(page.locator('.top-controls')).toBeInViewport({ ratio: 1 })
    await link(page, '回作品大廳').click()
    await expect(page.locator('canvas.surface')).toHaveCount(0)
    await expect(page.locator('.work-card a[href="#/work/' + id + '"] img')).toBeVisible()
  })
}
