import { test, expect, btn, opened, layout, light } from './browser.mjs'
import { starts, until, isSave } from '../src/works/lighthouse/life.ts'
import { readPage, playBulletin } from '../src/works/lighthouse/firstDay.ts'

const storageKey = '3dstudio:walk:lighthouse'
const read = (page) => page.evaluate((key) => JSON.parse(localStorage.getItem(key)).game, storageKey)
const west = { x: -11.27, y: 10.16, z: 3.93, pitch: -0.092, yaw: Math.PI / 2 }

async function evening(page, pose, options) {
  await light(page)
  const values = { ...starts, d1_key_taken: true, d1_door_unlocked: true, key: true, ...options }
  readPage(values, 'handover')
  if (options.radio) {
    until(values, 1308)
    playBulletin(values)
  }
  until(values, 1314)
  const game = { version: 2, notes: ['9 月 1 日  16:20\n第一天。'], events: [], values }
  expect(isSave(game)).toBe(true)
  await page.addInitScript(
    ({ key, game, pose }) => {
      if (!localStorage.getItem(key))
        localStorage.setItem(key, JSON.stringify({ version: '1.0.0', pose, found: [], scene: {}, game }))
    },
    { key: storageKey, game, pose },
  )
  await page.goto('./#/work/lighthouse/walk')
  await opened(page)
}

// 正式建置使用瀏覽器的真實繪圖排程，尤其要確認低速繪圖不會整段漏掉一閃。
test('西窗兩次回光留在自動隨筆，快捷鍵、片名和讀檔沿用同一份值守', async ({ page }) => {
  test.setTimeout(265000)
  await page.setViewportSize({ width: 720, height: 460 })
  await evening(page, west, {})
  await expect(btn(page, '向末班渡輪回燈')).toBeVisible()
  await page.keyboard.press('b')
  await expect.poll(async () => (await read(page)).values.autoAt).toBeGreaterThan(0)
  await expect(page.locator('.keeper-title')).toContainText('1998 年 9 月・灰岬島', { timeout: 154000 })
  await page.keyboard.press('j')
  await btn(page, '日記 1').click()
  await expect(page.locator('.keeper-auto')).toContainText('海那頭真的有一扇窗回我了')
  await expect(page.locator('.keeper-diary article p')).toHaveText('第一天。')
  const result = await read(page)
  expect(isSave(result)).toBe(true)
  expect(result.values).toMatchObject({
    lamp: true,
    d1_kettle_moved: false,
    d1_reply_seen: true,
    d1_title_shown: true,
  })
  expect(result.events.filter((x) => x.id === 'reply')).toHaveLength(1)
  await btn(page, '關閉面板').click()
  await expect(page.locator('.keeper-title')).toHaveCount(0, { timeout: 100000 })
  await page.keyboard.press('1')
  await expect(btn(page, '觀賞')).toHaveAttribute('aria-pressed', 'true')
  await page.keyboard.press('3')
  await expect(page.locator('.keeper-time')).toBeVisible()
  await expect(page.locator('.keeper-title')).toHaveCount(0)
  expect((await read(page)).events).toEqual(result.events)
})

test.describe('回燈觸控操作', () => {
  test.use({ viewport: { width: 360, height: 740 }, hasTouch: true, isMobile: true })
  test('端杯與重聽播報時仍能操作回燈，窄版隨筆各自佔一行', async ({ page }) => {
    test.setTimeout(155000)
    // 版面需比較同一句播報，切換尺寸的實際耗時不能讓播報結束。
    const wallTime = Date.now()
    await page.clock.install({ time: wallTime })
    await evening(page, west, {
      coffee: 1313,
      carrying: 1,
      radio: true,
      reduced: true,
      d1_socks_met: true,
      socksAt: 1000,
    })
    const send = btn(page, '向末班渡輪回燈')
    await page.clock.pauseAt(wallTime + 300_000)
    await expect(send).toBeVisible()
    for (const [width, height] of [
      [360, 740],
      [568, 320],
      [320, 568],
    ]) {
      await page.setViewportSize({ width, height })
      await layout(page)
      const interact = page.locator('.reticle .interact')
      await expect(interact).toBeVisible()
      expect(
        await interact.evaluate(
          (b) =>
            b.getBoundingClientRect().bottom < document.querySelector('.dock').getBoundingClientRect().top,
        ),
      ).toBe(true)
      const voice = page.locator('.keeper-voice')
      await expect(voice).toContainText('露絲')
      expect(
        await voice.evaluate((box) => {
          const text = box.getBoundingClientRect()
          const clear = Array.from(document.querySelectorAll('.keeper-held,.keeper-time')).every((node) => {
            const controls = node.getBoundingClientRect()
            return controls.bottom <= text.top || controls.right <= text.left || controls.left >= text.right
          })
          return clear && text.left >= 0 && text.right <= innerWidth && text.bottom < innerHeight / 2
        }),
      ).toBe(true)
      const commands = page.locator('.keeper-held button')
      await expect(commands).toHaveCount(3)
      expect(
        await commands.evaluateAll((list) =>
          list
            .filter((b) => {
              const box = b.getBoundingClientRect()
              const stick = document.querySelector('.stick').getBoundingClientRect()
              return (
                box.right <= innerWidth &&
                box.top >= 0 &&
                (box.bottom <= stick.top || box.left >= stick.right) &&
                b.contains(document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2))
              )
            })
            .map((b) => b.innerText.trim()),
        ),
      ).toEqual(['向末班渡輪回燈', '喝完', '放回'])
    }
    await page.clock.resume()
    await send.tap()
    await expect.poll(async () => (await read(page)).values.autoAt).toBeGreaterThan(0)
    await btn(page, '打開值班手記').tap()
    await btn(page, '日記 1').tap()
    const rows = page.locator('.keeper-auto > div')
    await expect(rows).toHaveCount(2)
    expect(
      await rows.evaluateAll(
        ([a, b]) => a.offsetWidth > 170 && b.offsetTop >= a.offsetTop + a.offsetHeight,
      ),
    ).toBe(true)
    await expect(page.locator('.keeper-auto')).not.toContainText('回我了')
    await layout(page)
  })
})
