import { test, expect, btn, layout } from './browser.mjs'
import { prepare, play } from './lighthouse-browser.mjs'
import { starts, until, isSave } from '../src/works/lighthouse/life.ts'
import { readPage, playBulletin } from '../src/works/lighthouse/firstDay.ts'

const storageKey = '3dstudio:walk:lighthouse'
const read = (page) => page.evaluate((key) => JSON.parse(localStorage.getItem(key)).game, storageKey)
const west = { x: -11.27, y: 10.16, z: 3.93, pitch: -0.092, yaw: Math.PI / 2 }

async function evening(page, pose, options) {
  await prepare(page)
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
  await play(page)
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
  await play(page)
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
      const interact = page.locator('.interact')
      await expect(interact).toBeVisible()
      await expect(interact).toBeInViewport({ ratio: 1 })
      const voice = page.locator('.keeper-voice')
      await expect(voice).toContainText('露絲')
      await expect(voice).toBeInViewport({ ratio: 1 })
      // 遊戲模式移除了底部工具列。確認字幕、觸控互動按鈕與手持操作各自可見。
      const overlaps = await page.evaluate(() => {
        const collisions = []
        const buttons = document.querySelectorAll('.keeper-held button,.keeper-time,.stick,.interact')
        for (const target of document.querySelectorAll('.keeper-voice,.interact')) {
          for (const button of buttons) {
            if (target === button) continue
            const a = target.getBoundingClientRect()
            const b = button.getBoundingClientRect()
            if (b.bottom > a.top && b.top < a.bottom && b.right > a.left && b.left < a.right)
              collisions.push([target.className, button.className, button.innerText])
          }
        }
        return collisions
      })
      expect(overlaps, width + ' × ' + height).toEqual([])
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
