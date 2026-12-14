import sharp from 'sharp'
import { test, expect, btn, link, light, opened, layout } from './browser.mjs'

async function enter(page) {
  await light(page)
  await page.goto('./#/work/horology')
  await opened(page)
  await btn(page, '暫停動畫').click()
  await page.keyboard.press('p')
  await expect(btn(page, '拍攝照片')).toBeVisible()
}
async function download(page, format, width, height) {
  const [file] = await Promise.all([page.waitForEvent('download'), btn(page, '下載原圖').click()])
  const img = sharp(await file.path())
  const meta = await img.metadata()
  expect([meta.format, meta.width, meta.height]).toEqual([format, width, height])
  const { channels } = await img.stats()
  expect(channels[0].stdev).toBeGreaterThan(15)
  return img.removeAlpha().raw().toBuffer()
}
const slider = (p, name) => p.getByRole('slider', { name, exact: true })
const custom = async (page, px) => {
  await btn(page, '輸出').click()
  await page.getByLabel('輸出長邊').selectOption('custom')
  await page.getByLabel('自訂像素').fill(String(px))
}

test('鏡位書籤、對焦、拍攝、原圖下載、封面及重返相同構圖', async ({ page }) => {
  await enter(page)
  const prev = await slider(page, '對焦距離').getAttribute('aria-valuetext')
  await page.locator('canvas.surface').click()
  await expect(slider(page, '對焦距離')).not.toHaveAttribute('aria-valuetext', prev)
  await btn(page, '35').click()
  await page.getByLabel('畫面比例').selectOption('3:2')
  await slider(page, '傾斜角度').fill('7')
  await slider(page, '景深模糊').fill('25')
  await btn(page, '調色').click()
  await page.getByLabel('色調').selectOption('cinema')
  await page.getByRole('switch', { name: '環境光遮蔽' }).click()
  await page.getByRole('switch', { name: '高光暈染' }).click()
  await slider(page, '曝光補償').fill('-0.5')
  await custom(page, 480)
  await btn(page, '我的鏡位').click()
  await page.getByLabel('鏡位名稱').fill('錶盤')
  await btn(page, '儲存鏡位').click()
  await expect(page.locator('.saved-view')).toHaveCount(1)
  await btn(page, '關閉').click()
  await btn(page, '還原取景').click()
  await expect(page.locator('.resolution')).toContainText('1920 × 1080')
  await btn(page, '我的鏡位').click()
  await page.locator('.saved-view button').first().click()
  await expect(page.locator('.resolution')).toContainText('480 × 320')
  await btn(page, '拍攝照片').click()
  const pixels = await download(page, 'png', 480, 320)
  await link(page, '攝影相簿').click()
  await page.reload()
  await expect(page.locator('.photo-tile')).toHaveCount(1)
  await page.locator('.photo-tile').click()
  await btn(page, '放大').click()
  await btn(page, '縮小').click()
  await btn(page, '設為作品封面').click()
  await expect(btn(page, '還原作品封面')).toBeVisible()
  await btn(page, '關閉').click()
  await link(page, '作品大廳').click()
  const personalCover = link(page, '開啟時光之心').locator('img')
  await expect(personalCover).toHaveAttribute('src', /^blob:/)
  await expect.poll(() => personalCover.evaluate((img) => img.currentSrc)).toMatch(/^blob:/)
  await link(page, '攝影相簿').click()
  await page.locator('.photo-tile').click()
  await link(page, '重返鏡位').click()
  await expect(slider(page, '傾斜角度')).toHaveValue('7')
  await expect(page.locator('.exif')).toContainText('電影')
  await btn(page, '調色').click()
  await expect(page.getByRole('switch', { name: '環境光遮蔽' })).toBeChecked()
  await expect(page.getByRole('switch', { name: '高光暈染' })).toBeChecked()
  await expect(page.locator('.exif')).toContainText('EV -0.5')
  await expect(page.locator('.resolution')).toContainText('480 × 320')
  await btn(page, '拍攝照片').click()
  const repeated = await download(page, 'png', 480, 320)
  let sum = 0
  for (let i = 0; i < repeated.length; i++) sum += Math.abs(pixels[i] - repeated[i])
  expect(sum / pixels.length).toBeLessThan(1.5)
  await btn(page, '返回作品').click()
  await opened(page)
  await link(page, '回作品大廳').click()
  await link(page, '攝影相簿').click()
  await expect(page.locator('.photo-tile')).toHaveCount(2)
  await page.locator('.photo-tile').first().click()
  await btn(page, '下一張').click()
  await expect(btn(page, '還原作品封面')).toBeVisible()
  await btn(page, '刪除照片').click()
  await btn(page, '確認刪除').click()
  await expect(page.locator('.photo-tile')).toHaveCount(1)
  await link(page, '作品大廳').click()
  await expect(link(page, '開啟時光之心').locator('img')).toHaveAttribute('src', /webp/)
})
test('取消合成後仍可輸出 JPEG，還原進入前的暫停狀態', async ({ page }) => {
  await enter(page)
  await custom(page, 9000)
  await expect(btn(page, '拍攝照片')).toBeDisabled()
  await btn(page, '我的鏡位').click()
  await btn(page, '儲存鏡位').click()
  await expect(page.locator('dialog').getByRole('alert')).toContainText('鏡位資料')
  await expect(page.locator('.saved-view')).toHaveCount(0)
  await btn(page, '關閉').click()
  await page.getByLabel('自訂像素').fill('384')
  await btn(page, '64×').click()
  await btn(page, '拍攝照片').click()
  await btn(page, '取消拍攝').click()
  await expect(page.locator('.capture-mask')).toHaveCount(0)
  await expect(btn(page, '下載原圖')).toHaveCount(0)
  await btn(page, '1×').click()
  await page.getByLabel('檔案格式').selectOption('jpeg')
  await btn(page, '拍攝照片').click()
  await download(page, 'jpeg', 384, 216)
  await page.keyboard.press('Escape')
  await expect(btn(page, '播放動畫')).toBeVisible()
  await link(page, '回作品大廳').click()
  await link(page, '攝影相簿').click()
  await expect(page.locator('.photo-tile')).toHaveCount(1)
  await page.locator('.photo-tile').click()
  await btn(page, '刪除照片').click()
  await btn(page, '確認刪除').click()
  await expect(link(page, '前往作品大廳')).toBeVisible()
})
test.describe('手機攝影', () => {
  test.use({ viewport: { width: 360, height: 740 }, hasTouch: true, isMobile: true })
  test('直式構圖、雙指移動、像素限制及橫向旋轉', async ({ page }) => {
    await enter(page)
    await page.getByLabel('畫面比例').selectOption('9:16')
    await layout(page)
    // 關閉動態時，切換畫布與構圖線必須同步生效，避免上一幀的全尺寸畫布短暫擋住取景器。
    const box = await page.locator('.surface').boundingBox()
    expect(Math.abs(box.width / box.height - 9 / 16)).toBeLessThan(0.001)
    expect(await page.locator('.guides').boundingBox()).toEqual(box)
    expect(await page.locator('.surface').evaluate((el) => getComputedStyle(el).transitionDuration)).toBe(
      '0s',
    )
    const cdp = await page.context().newCDPSession(page)
    for (const [type, offset] of [
      ['touchStart', 0],
      ['touchMove', 10],
      ['touchMove', 18],
      ['touchEnd', 0],
    ]) {
      await cdp.send('Input.dispatchTouchEvent', {
        type,
        touchPoints:
          type === 'touchEnd'
            ? []
            : [
                { x: 163 + offset, y: 186, id: 1 },
                { x: 218 + offset, y: 220 + offset, id: 2 },
              ],
      })
    }
    await btn(page, '輸出').tap()
    await page.getByLabel('輸出長邊').selectOption('eight')
    await expect(btn(page, '拍攝照片')).toBeDisabled()
    await custom(page, 416)
    await btn(page, '拍攝照片').tap()
    await download(page, 'png', 234, 416)
    await page.setViewportSize({ width: 740, height: 360 })
    await layout(page)
    await btn(page, '關閉照片提示').tap()
    await link(page, '攝影相簿').tap()
    await page.setViewportSize({ width: 320, height: 568 })
    await layout(page)
    await page.locator('.photo-tile').tap()
    await expect(btn(page, '下載原圖')).toBeEnabled()
    await btn(page, '下載原圖').scrollIntoViewIfNeeded()
    await expect(btn(page, '下載原圖')).toBeInViewport()
    await layout(page)
  })
})

test('本機相簿不可用時仍然可以下載剛拍攝的原圖', async ({ page }) => {
  await page.addInitScript(() =>
    Object.defineProperty(window, 'indexedDB', { value: undefined, configurable: true }),
  )
  await enter(page)
  await custom(page, 320)
  await btn(page, '1×').click()
  await btn(page, '拍攝照片').click()
  await expect(page.getByText('無法寫入相簿，請下載保留')).toBeVisible()
  await download(page, 'png', 320, 180)
  await link(page, '攝影相簿').click()
  await expect(page.getByText('無法開啟本機相簿')).toBeVisible()
})
