import { readdirSync } from 'node:fs'
import { test, expect, btn, link, opened, light, layout } from './browser.mjs'

test('大廳的網址、輪播、篩選、收藏、說明與偏好設定', async ({ page }) => {
  await page.goto('./')
  const cards = page.locator('.work-card')
  const total = readdirSync('src/works', { withFileTypes: true }).filter((d) => d.isDirectory()).length
  await expect(cards).toHaveCount(Math.min(24, total))
  for (const width of [1440, 1024, 811, 721, 640, 621, 620, 566, 430, 390, 320]) {
    await page.setViewportSize({ width, height: 760 })
    await layout(page)
    expect(
      await page.locator('.hero').evaluate((hero) => {
        const end = hero.querySelector('.hero-actions .heart').getBoundingClientRect()
        const nav = hero.querySelector('.carousel').getBoundingClientRect()
        return end.right + 6 <= nav.left || end.top >= nav.bottom + 6 || end.bottom + 6 <= nav.top
      }),
    ).toBe(true)
  }
  await page.setViewportSize({ width: 1280, height: 780 })
  const featured = link(page, '進入作品')
  for (let i = 0; i < total && (await featured.getAttribute('href')) !== '#/work/creek'; i++) {
    await btn(page, '下一件').click()
  }
  await expect(link(page, '步行探索')).toHaveAttribute('href', '#/work/creek/walk')
  await btn(page, '下一件').click()
  await expect(featured).not.toHaveAttribute('href', '#/work/creek')
  const favoriteTitle = await page.locator('.hero h1').innerText()
  await page.locator('.hero .heart').click()
  await link(page, '我的收藏').click()
  await page.reload()
  await expect(cards).toHaveCount(1)
  await expect(cards.first()).toContainText(favoriteTitle)
  await page.locator('.work-card .heart').click()
  await expect(page.getByText('還沒有收藏作品')).toBeVisible()
  await link(page, '前往作品大廳').click()
  await btn(page, '場景').click()
  await expect(link(page, '開啟光影藝廊')).toBeVisible()
  await btn(page, '光影藝廊作品資訊').click()
  await expect(page.getByRole('dialog')).toContainText('GLB')
  await page.keyboard.press('Escape')
  await page.getByLabel('搜尋作品').fill('不存在')
  await btn(page, '清除搜尋與篩選').click()
  await page.getByLabel('搜尋作品').fill('森林')
  await expect(link(page, '開啟靜謐之境')).toBeVisible()
  await btn(page, '清除搜尋').click()
  await page.locator('.select>button').click()
  await btn(page, '作品名稱').click()
  await btn(page, '使用說明').click()
  await btn(page, '關閉').click()
  await btn(page, '偏好設定').click()
  await btn(page, '低').click()
  await btn(page, '關閉').click()
  await page.reload()
  await btn(page, '偏好設定').click()
  await expect(btn(page, '低')).toHaveAttribute('aria-pressed', 'true')
})
test('長標題和長說明不會將小螢幕撐寬或遮住作品資訊按鈕', async ({ page }) => {
  await light(page)
  await page.goto('./')
  const title = '黃昏後的森林步道｜GeometryStudySeriesOfTheYear2027'
  await page.locator('.hero-copy').evaluate((el, label) => {
    el.querySelector('h1').textContent = label
    el.querySelector('p').textContent = label.repeat(8)
  }, title)
  const first = page.locator('.work-card').first()
  await first.locator('h3').evaluate((el, name) => {
    el.textContent = name
  }, title)
  for (const width of [360, 320, 566, 720, 1080]) {
    await page.setViewportSize({ width, height: 740 })
    await layout(page)
    const hero = await page.locator('.hero').boundingBox()
    const heading = await page.locator('.hero h1').boundingBox()
    expect(heading.x + heading.width).toBeLessThanOrEqual(hero.x + hero.width)
    const caption = await first.locator('h3').boundingBox()
    const info = await first.locator('.info').boundingBox()
    expect(caption.x + caption.width).toBeLessThan(info.x)
  }
})

test('在同一分頁切換作品、鏡位與模式，並載入 GLB', async ({ page }) => {
  await light(page)
  await page.setViewportSize({ width: 768, height: 495 })
  let glb = 0,
    decoder = 0
  page.on('response', (r) => {
    if (r.url().includes('.glb') && r.ok()) glb++
    if (r.url().includes('meshopt_decoder') && r.ok()) decoder++
  })
  await page.goto('./')
  await expect(page.locator('.hero-image')).toBeVisible()
  expect([glb, decoder]).toEqual([0, 0])
  for (const [title, view, action] of [
    ['時光之心', '背面機芯', '後錶蓋'],
    ['光影藝廊', '樓梯', '旋轉雕塑'],
    ['靜謐之境', '木屋門前', '木屋門'],
  ]) {
    await link(page, '開啟' + title).click()
    await opened(page)
    await btn(page, '暫停動畫').click()
    await btn(page, '鏡位').click()
    await page.locator('.view').filter({ hasText: view }).click()
    await btn(page, '互動').click()
    const sw = page.getByRole('switch', { name: action })
    const prev = await sw.getAttribute('aria-checked')
    await sw.click()
    await expect(sw).toHaveAttribute('aria-checked', prev === 'true' ? 'false' : 'true')
    await btn(page, '關閉面板').click()
    await btn(page, '飛行').click()
    await expect(btn(page, '飛行')).toHaveAttribute('aria-pressed', 'true')
    await page.mouse.move(370, 210)
    await page.mouse.down()
    await page.mouse.move(404, 230)
    await page.mouse.up()
    await page.keyboard.down('w')
    await page.waitForTimeout(220)
    await page.keyboard.up('w')
    await btn(page, '重設鏡位').click()
    await expect(btn(page, '觀賞')).toHaveAttribute('aria-pressed', 'true')
    await btn(page, '隱藏介面').click()
    await page.keyboard.press('h')
    await page.keyboard.press('F3')
    await expect(page.getByText('繪製次數')).toBeVisible()
    await page.keyboard.press('Escape')
    await link(page, '回作品大廳').click()
    await expect(page.locator('canvas')).toHaveCount(0)
  }
  expect([glb, decoder]).toEqual([1, 1])
  await link(page, '最近開啟').click()
  await expect(page.locator('.work-card').first()).toContainText('靜謐之境')
  await btn(page, '清除開啟紀錄').click()
  await btn(page, '確認清除').click()
  await expect(page.locator('.work-card')).toHaveCount(0)
})
test.describe('手機觸控模擬', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })
  test('觸控收藏、開啟作品、拖曳旋轉與飛行', async ({ page }) => {
    await light(page)
    await page.goto('./')
    await page.locator('.hero .heart').tap()
    await link(page, '開啟時光之心').tap()
    await opened(page)
    await btn(page, '暫停動畫').tap()
    const cdp = await page.context().newCDPSession(page)
    for (const [type, x] of [
      ['touchStart', 70],
      ['touchMove', 143],
      ['touchMove', 188],
      ['touchEnd', 0],
    ]) {
      await cdp.send('Input.dispatchTouchEvent', { type, touchPoints: x ? [{ x, y: 313 }] : [] })
    }
    await btn(page, '飛行').tap()
    await expect(page.locator('.stick')).toBeVisible()
    await btn(page, '鏡位').tap()
    await page.locator('.view').first().tap()
    await layout(page)
    await link(page, '回作品大廳').tap()
    await expect(page.locator('.hero .heart')).toHaveAttribute('aria-pressed', 'true')
  })
})

test.describe('封面解析度', () => {
  test.use({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true })
  test('手機只請求一份符合畫面比例的橫圖和一份卡片圖片，沒有預載模型', async ({ page }) => {
    await page.goto('./')
    const banner = page.locator('.hero-image')
    const card = link(page, '開啟雲海天文台').locator('.thumb img')
    await card.scrollIntoViewIfNeeded()
    const url = (locator) =>
      locator.evaluate(async (img) => {
        await img.decode()
        return img.currentSrc
      })
    expect(await url(banner)).toMatch(/hero-mobile-.*\.webp$/)
    expect(await url(card)).toMatch(/cover-896-.*\.webp$/)
    const files = await page.evaluate(() => performance.getEntriesByType('resource').map((r) => r.name))
    expect(files.filter((s) => /\.glb|meshopt_decoder|three-[^.]+\.js/.test(s))).toEqual([])
    expect(files.filter((s) => s.includes('/hero-'))).toHaveLength(1)
    await page.setViewportSize({ width: 844, height: 390 })
    await expect.poll(() => url(banner)).not.toMatch(/hero-mobile-/)
    await layout(page)
  })
})
