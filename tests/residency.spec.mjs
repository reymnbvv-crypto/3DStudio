import { test, expect, btn, link, layout, light, opened } from './browser.mjs'

// 檢查活躍的 WebGL context 和畫布釋放事件，不把 JS heap 當成 GPU 記憶體。
test('中止 GLB 載入、切換展館和讀回照片時離開會交還 WebGL', async ({ page }) => {
  await light(page)
  await page.setViewportSize({ width: 634, height: 382 })
  await page.addInitScript(() => {
    const seen = new WeakSet()
    const get = HTMLCanvasElement.prototype.getContext
    const state = (window.gpu = { opened: 0, closed: 0, reads: 0 })
    HTMLCanvasElement.prototype.getContext = function (...args) {
      const gl = get.apply(this, args)
      if (gl && this.matches('canvas.surface') && args[0] === 'webgl2' && !seen.has(gl)) {
        seen.add(gl)
        state.opened++
        this.addEventListener('webglcontextlost', () => state.closed++, { once: true })
        const read = gl.readPixels.bind(gl)
        gl.readPixels = (...values) => {
          const result = read(...values)
          // WebGL 2 非同步讀回用 PBO 的位元組偏移。
          if (typeof values[6] === 'number' && window.exitOnRead) {
            window.exitOnRead = false
            state.reads++
            location.hash = '#/'
          }
          return result
        }
      }
      return gl
    }
  })
  const setRoute = (p) => page.evaluate((route) => (location.hash = route), p)
  const released = (n) => expect.poll(() => page.evaluate(() => window.gpu.closed)).toBe(n)
  let allow
  const blocked = new Promise((resolve) => (allow = resolve))
  await page.route(
    /\.glb/,
    async (route) => {
      await blocked
      await route.continue().catch(() => {})
    },
    { times: 1 },
  )
  await page.goto('./')
  const request = page.waitForRequest(/\.glb/)
  await setRoute('#/work/atrium')
  await request
  await setRoute('#/')
  await expect(page.locator('canvas.surface')).toHaveCount(0)
  allow()
  await released(1)
  await setRoute('#/work/atrium')
  await opened(page)
  await setRoute('#/work/horology')
  await released(2)
  await opened(page)
  await btn(page, '暫停動畫').click()
  await page.keyboard.press('p')
  await btn(page, '輸出').click()
  await page.getByLabel('輸出長邊').selectOption('custom')
  await page.getByLabel('自訂像素').fill('384')
  await page.evaluate(() => (window.exitOnRead = true))
  await btn(page, '拍攝照片').click()
  await expect(page.locator('canvas.surface')).toHaveCount(0)
  await released(3)
  expect(await page.evaluate(() => window.gpu)).toEqual({ opened: 3, closed: 3, reads: 1 })
  await link(page, '攝影相簿').click()
  await expect(page.getByRole('heading', { name: '從第一張照片開始' })).toBeVisible()
  await setRoute('#/work/horology')
  await opened(page)
  await link(page, '回作品大廳').click()
  await released(4)
})

test.describe('大量照片觸控模擬', () => {
  test.use({ viewport: { width: 360, height: 740 }, hasTouch: true, isMobile: true })
  test('只建立當頁縮圖，篩選與照片檢視器可跨頁', async ({ page }) => {
    await page.goto('./#/album')
    await expect(page.getByRole('heading', { name: '從第一張照片開始' })).toBeVisible()
    await page.evaluate(async () => {
      const db = await new Promise((resolve, reject) => {
        const req = indexedDB.open('3d-studio-library')
        req.onsuccess = () => resolve(req.result)
        req.onerror = () => reject(req.error)
      })
      const image = document.createElement('canvas')
      image.width = 16
      image.height = 9
      const blob = await new Promise((resolve) => image.toBlob(resolve))
      const tx = db.transaction(['photos', 'files'], 'readwrite')
      for (let n = 0; n < 241; n++) {
        const id = 'img' + n
        tx.objectStore('photos').put({
          id,
          title: '習作 ' + n,
          workId: 'horology',
          version: '1.0.0',
          created: 1700000000000 - n * 1000,
          width: 16,
          height: 9,
          bytes: blob.size,
          starred: n === 240,
          preview: blob,
          shot: { options: { format: 'png', samples: 4, look: 'natural', focal: 35, ev: 0 } },
        })
        tx.objectStore('files').add(blob, id)
      }
      await new Promise((resolve, reject) => {
        tx.oncomplete = resolve
        tx.onabort = () => reject(tx.error)
      })
      db.close()
      window.dispatchEvent(new Event('focus'))
    })
    const cards = page.locator('.photo-frame')
    await expect(cards).toHaveCount(24)
    const pager = page.getByRole('navigation', { name: '清單上方分頁' })
    await expect(pager).toContainText('共 11 頁')
    await layout(page)
    await cards.last().locator('.photo-tile').tap()
    await btn(page, '下一張').tap()
    await expect(page.locator('dialog')).toContainText('習作 24')
    await btn(page, '關閉').tap()
    await expect(cards.first()).toContainText('習作 24')
    await pager.getByRole('button', { name: '下一頁' }).tap()
    await expect(cards.first()).toContainText('習作 48')
    await page.getByLabel('跳到頁面').selectOption('10')
    await expect(cards).toHaveCount(1)
    await expect(cards.first()).toContainText('習作 240')
    await expect(pager.getByRole('button', { name: '下一頁' })).toBeDisabled()
    await btn(page, '只看星號').tap()
    await expect(pager).toHaveCount(0)
    await expect(cards.first()).toContainText('習作 240')
    await btn(page, '清除照片篩選').tap()
    await expect(cards.first()).toContainText('習作 0')
    await layout(page)
  })
})
