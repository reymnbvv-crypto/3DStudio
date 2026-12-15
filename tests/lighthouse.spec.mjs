import { test, expect, btn, link, opened, layout } from './browser.mjs'
import { starts, isSave, sleep, advance } from '../src/works/lighthouse/life.ts'
import { prepare, play } from './lighthouse-browser.mjs'
import { firstDay } from '../src/works/lighthouse/firstDay.ts'
import { atAngle, helicalFloor } from '../src/works/lighthouse/site.ts'

const url = './#/work/lighthouse/walk'
const key = '3dstudio:walk:lighthouse'
const saved = (page) => page.evaluate((k) => JSON.parse(localStorage.getItem(k)), key)
const tools = async (page) => {
  await page.keyboard.press('Escape')
  await btn(page, '3D Studio 工具').click()
}
// 正式遊戲中走動會推進島上時鐘。使用和遊戲相同的經過秒數計算預期狀態。
function checkElapsed(before, after) {
  const expected = { ...before.values }
  expect(isSave(after)).toBe(true)
  expect(after.values.elapsed).toBeGreaterThanOrEqual(expected.elapsed)
  advance(expected, after.values.elapsed - expected.elapsed)
  expect(after).toEqual({
    ...before,
    values: {
      ...expected,
      elapsedError: expect.closeTo(expected.elapsedError, 8),
      minutes: expect.closeTo(expected.minutes, 8),
      elapsed: expect.closeTo(expected.elapsed, 8),
    },
  })
}
function face(x, y, z, tx, ty, tz) {
  return {
    x,
    y,
    z,
    yaw: Math.atan2(x - tx, z - tz),
    pitch: Math.atan2(ty - y - 1.62, Math.hypot(tx - x, tz - z)),
  }
}
const bedroom = face(-5.132, 10.16, -0.603, -4.036, 10.788, -0.84)
const mail = face(-4.89, 10.08, 7.77, -4.84, 11.469, 6.936)
const startAt = async (page, pose, values = {}, broken = false) => {
  await prepare(page)
  // 使用舊版真正存下來的欄位，避免把新版旗標混進格式 1 的測試資料。
  const previous = { ...starts, ...values }
  for (const field of Object.keys(firstDay)) delete previous[field]
  const record = {
    version: '1.0.0',
    pose,
    scene: {},
    found: [],
    game: { version: 1, notes: [], events: [], values: previous },
  }
  expect(isSave(record.game)).toBe(true)
  await page.addInitScript(
    ({ key, record, broken }) => {
      if (localStorage.getItem(key)) return
      if (broken) {
        localStorage.setItem(key, '{"broken":')
        localStorage.setItem('3dstudio:previous:lighthouse', JSON.stringify(record))
      } else localStorage.setItem(key, JSON.stringify(record))
    },
    { key, record, broken },
  )
  await page.goto(url)
  await play(page)
}

test('隔晨只推進一次，修復上一份紀錄並保留日記、天候、站位與日用品', async ({ page }) => {
  test.setTimeout(240000)
  const wallTime = Date.now()
  await page.clock.install({ time: wallTime })
  await startAt(
    page,
    bedroom,
    { key: true, beacon: true, window: true, drawer: true, cup: 2, jug: 5, coffee: 980 },
    true,
  )
  // 測試明確睡到隔晨的行為，避免在兩次讀檔間多算瀏覽器實際等待的秒數。
  await page.clock.pauseAt(wallTime + 300_000)
  await expect(btn(page, '上床休息')).toBeVisible()
  expect((await saved(page)).game.values).toMatchObject({ cup: 2, coffee: 980, beacon: true })
  await page.keyboard.press('j')
  await expect(page.getByText('西窗窗台', { exact: true })).toBeVisible()
  await btn(page, '關閉面板').click()
  await page.keyboard.press('Escape')
  await btn(page, '設定').click()
  const option = (name) => page.getByRole('switch', { name, exact: true })
  await expect(option('步行晃動')).toHaveAttribute('aria-checked', 'false')
  await option('減弱閃光').click()
  await expect(option('減弱閃光')).toHaveAttribute('aria-checked', 'true')
  if ((await option('環境音效').getAttribute('aria-checked')) === 'true') await option('環境音效').click()
  await expect(option('環境音效')).toHaveAttribute('aria-checked', 'false')
  await page.keyboard.press('Escape')
  await play(page)
  await page.keyboard.press('j')
  await btn(page, '日記').click()
  const text = '窗台上的咖啡已經涼了。\n明早再試一次。'
  await page.getByRole('textbox', { name: '值班日記' }).fill(text)
  await btn(page, '寫入日記').click()
  await expect(page.getByText('已寫進今天的日記。')).toBeVisible()
  const previous = await saved(page)
  expect(previous.game.version).toBe(2)
  expect(previous.game.values).toMatchObject({
    d1_key_taken: true,
    d1_door_unlocked: true,
    kettleSpot: 1,
    d1_beacon_lit: true,
    d1_handover_read: false,
    d1_reply_seen: false,
  })
  expect(previous.game.notes).toHaveLength(1)
  expect(previous.game.notes[0]).toContain(text)
  await btn(page, '關閉面板').click()
  await page.keyboard.press('e')
  const rest = btn(page, '睡到明天 06:30')
  await expect(rest).toBeVisible()
  const bedtime = await saved(page)
  checkElapsed(previous.game, bedtime.game)
  const expected = { ...bedtime.game.values }
  sleep(expected)
  await rest.click()
  await expect(page.locator('.keeper-time strong')).toHaveText('06:30')
  const morning = await saved(page)
  expect(isSave(morning.game)).toBe(true)
  expect(morning.game.values).toEqual(expected)
  expect(morning.game.events.filter((e) => e.id === 'sleep')).toHaveLength(1)
  await page.keyboard.press('Escape')
  await btn(page, '返回主選單').click()
  await page.clock.resume()
  await link(page, '回作品大廳').click()
  await btn(page, '海的另一盞燈作品資訊').click()
  await page.getByRole('dialog').getByRole('link', { name: '繼續值守' }).click()
  await play(page)
  await expect(btn(page, '上床休息')).toBeVisible()
  await page.reload()
  await play(page)
  await page.keyboard.press('j')
  await expect(page.locator('.keeper-notes header')).toContainText('第 2 天')
  await btn(page, '日記 1').click()
  await expect(page.locator('.keeper-diary article')).toHaveCount(1)
  await expect(page.locator('.keeper-diary article p')).toHaveText(text)
  await btn(page, '關閉面板').click()
  await page.keyboard.press('1')
  const reloaded = await saved(page)
  expect(isSave(reloaded.game)).toBe(true)
  expect(reloaded.game.events).toEqual(morning.game.events)
  expect(reloaded.game.notes).toEqual(morning.game.notes)
  expect(reloaded.game.values.minutes).toBeGreaterThanOrEqual(1830)
  expect(reloaded.game.values.minutes).toBeLessThan(1845)
  for (const k of [
    'seed',
    'weather',
    'nextWeather',
    'changeAt',
    'key',
    'window',
    'beacon',
    'lamp',
    'cup',
    'jug',
    'drawer',
    'coffee',
    'carrying',
    'reduced',
  ])
    expect(reloaded.game.values[k], k).toEqual(expected[k])
  for (const k of ['x', 'y', 'z', 'yaw', 'pitch']) expect(reloaded.pose[k], k).toBeCloseTo(bedroom[k], 4)
})

test.describe('觸控守塔人', () => {
  test.use({ viewport: { width: 360, height: 740 }, isMobile: true, hasTouch: true })
  test('端杯停在旋梯中段，橫向畫面的操作鍵和搖桿都能用', async ({ page }) => {
    const wallTime = Date.now()
    await page.clock.install({ time: wallTime })
    const { x, z } = atAngle(2.044, 2.15)
    const { y } = helicalFloor(x, z, 25)
    await page.setViewportSize({ width: 568, height: 320 })
    await startAt(page, { x, y, z, yaw: 0.52, pitch: -0.3 }, { key: true, coffee: 980, carrying: 1 })
    await page.clock.pauseAt(wallTime + 300_000)
    const commands = page.locator('.keeper-held button')
    await expect(commands).toHaveCount(4)
    for (const [width, height] of [
      [568, 320],
      [320, 568],
      [640, 360],
    ]) {
      await page.setViewportSize({ width, height })
      await layout(page)
      const available = await commands.evaluateAll((buttons) => {
        const stick = document.querySelector('.stick').getBoundingClientRect()
        return buttons
          .filter((button) => {
            const box = button.getBoundingClientRect()
            const hit = document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2)
            return button.contains(hit) && (box.bottom <= stick.top || box.left >= stick.right)
          })
          .map((button) => button.innerText.trim())
      })
      expect(available).toEqual(['沿梯上樓', '沿梯下樓', '喝完', '放回'])
    }
    await page.clock.resume()
    await btn(page, '沿梯上樓').tap()
    await btn(page, '停步').tap()
    await btn(page, '喝完').tap()
    await expect(page.locator('.keeper-held span')).toHaveText('空杯')
    await btn(page, '放回').tap()
    const record = await saved(page)
    expect(record.game.values).toMatchObject({ coffee: -1, carrying: 0, cup: 0 })
    expect(record.game.events.map((e) => e.id)).toEqual(['drink', 'cup.return'])
  })

  test('拿起紙片、翻面、放大、讀謄本，轉向與搖桿同時輸入', async ({ page }) => {
    test.setTimeout(210000)
    const wallTime = Date.now()
    await page.clock.install({ time: wallTime })
    await startAt(page, mail)
    await page.clock.pauseAt(wallTime + 300_000)
    const check = async (names) => {
      await layout(page)
      // 在同一幀核對所有按鍵的可見面積與點擊範圍，避免旋轉螢幕時逐鍵跨幀。
      const available = await page.locator('button').evaluateAll((buttons) =>
        buttons
          .filter((button) => {
            const { x, y, width, height, right, bottom } = button.getBoundingClientRect()
            const w = Math.min(right, innerWidth) - Math.max(x, 0)
            const h = Math.min(bottom, innerHeight) - Math.max(y, 0)
            return (
              w > 0 &&
              h > 0 &&
              w * h >= 0.95 * width * height &&
              button.contains(document.elementFromPoint(x + width / 2, y + height / 2))
            )
          })
          .map((b) => b.getAttribute('aria-label') ?? b.innerText.trim()),
      )
      expect(available).toEqual(expect.arrayContaining(names))
    }
    for (const [width, height] of [
      [320, 568],
      [568, 320],
      [390, 844],
    ]) {
      await page.setViewportSize({ width, height })
      await check(['蹲下', '跳躍', '跑步', '手記', '打開值班手記', '暫停遊戲', '抽出補給明信片'])
    }
    await page.clock.resume()
    await btn(page, '抽出補給明信片').tap()
    await check(['翻面', '拉近', '拉遠', '放回原處'])
    const initial = await saved(page)
    await btn(page, '翻面').tap()
    await btn(page, '拉近').tap()
    await page.getByText('閱讀全文', { exact: true }).tap()
    await expect(page.locator('.transcript div')).toContainText('兩罐李子果醬')
    await page.setViewportSize({ width: 640, height: 360 })
    await check(['翻面', '放回原處'])
    await page.getByText('閱讀全文', { exact: true }).tap()
    await btn(page, '放回原處').tap()
    const after = await saved(page)
    expect(after.game.values.minutes).toBe(initial.game.values.minutes)
    expect(after.game.events.at(-1).id).toBe('read.post')
    await btn(page, '蹲下').tap()
    await expect(btn(page, '蹲下')).toHaveAttribute('aria-pressed', 'true')
    await btn(page, '跑步').tap()
    await expect(btn(page, '蹲下')).toHaveAttribute('aria-pressed', 'false')
    await btn(page, '暫停遊戲').tap()
    await btn(page, '3D Studio 工具').tap()
    await btn(page, '鏡位').tap()
    await btn(page, '南碼頭').tap()
    await expect(page.locator('.stick')).toBeVisible()
    const before = await saved(page)
    expect(before.pose.z).toBeGreaterThan(70)
    await page.setViewportSize({ width: 360, height: 740 })
    const cdp = await page.context().newCDPSession(page)
    const box = await page.locator('.stick').boundingBox()
    const x = box.x + box.width / 2,
      y = box.y + box.height / 2
    const input = (type, pts) =>
      cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y], id) => ({ x, y, id })) })
    await input('touchStart', [[x, y]])
    await input('touchMove', [[x, y - 38]])
    await input('touchStart', [
      [x, y - 38],
      [245, 258],
    ])
    await input('touchMove', [
      [x, y - 38],
      [251, 297],
    ])
    try {
      await expect.poll(async () => (await saved(page)).pose.z).toBeLessThan(before.pose.z - 0.2)
    } finally {
      await input('touchEnd', [])
    }
    await btn(page, '暫停遊戲').tap()
    await btn(page, '3D Studio 工具').tap()
    await btn(page, '飛行').tap()
    const moved = await saved(page)
    expect(moved.pose.pitch).toBeLessThan(before.pose.pitch - 0.01)
    checkElapsed(before.game, moved.game)
    await btn(page, '步行').tap()
    await btn(page, '繼續遊戲').tap()
    await btn(page, '打開值班手記').tap()
    await page.getByText('值班紀錄', { exact: true }).tap()
    await expect(page.locator('.keeper-event').first()).toContainText('讀過補給明信片')
    await btn(page, '信件').tap()
    await btn(page, '灰岬雜貨行的明信片').tap()
    await expect(page.locator('.book-transcript')).toContainText('兩罐李子果醬')
    await btn(page, '潮汐表').tap()
    const tides = page.getByRole('img', { name: '一日潮位曲線' })
    await expect(tides).toBeVisible()
    const tideToday = await tides.locator('polyline').getAttribute('points')
    await btn(page, '明天').tap()
    await expect(tides.locator('polyline')).not.toHaveAttribute('points', tideToday)
    await btn(page, '今天').tap()
    await expect(tides.locator('polyline')).toHaveAttribute('points', tideToday)
    await btn(page, '島嶼地圖').tap()
    const chart = page.locator('.book-chart')
    await expect(chart).toContainText('南碼頭')
    const small = await chart.boundingBox()
    await btn(page, '放大地圖').tap()
    expect((await chart.boundingBox()).width).toBeGreaterThan(small.width)
    await layout(page)
    await btn(page, '縮小地圖').tap()
    expect((await chart.boundingBox()).width).toBeCloseTo(small.width)
  })
})

test('飛行、F3、星夜雨景、實際拍攝和從相簿重拍都保留熱杯與門窗', async ({ page }) => {
  test.setTimeout(270000)
  const kitchen = face(-11.22, 10.16, 3.665, -12.972, 11.771, 3.66)
  await startAt(page, kitchen, { window: true, lamp: true, front: true, coffee: 980, cup: 1 })
  await tools(page)
  await expect(btn(page, '複製步行位置')).toBeVisible()
  await btn(page, '返回').click()
  await play(page)
  await page.keyboard.press('F3')
  await expect(btn(page, '編輯場景')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(btn(page, '觀賞')).toHaveAttribute('aria-pressed', 'true')
  const base = await saved(page)
  expect(base.game.values.minutes - 980).toBeLessThan(14.8)
  await page.keyboard.press('2')
  await expect(btn(page, '飛行')).toHaveAttribute('aria-pressed', 'true')
  await btn(page, '互動').click()
  await btn(page, '星夜').click()
  await btn(page, '雨天').click()
  const lamp = page.getByRole('switch', { name: '廚房燈', exact: true })
  await expect(lamp).toBeChecked()
  await lamp.click()
  await expect(lamp).not.toBeChecked()
  await btn(page, '關閉面板').click()
  await page.keyboard.press('p')
  await btn(page, '場景').click()
  await expect(btn(page, '雨天')).toHaveAttribute('aria-pressed', 'true')
  await btn(page, '輸出').click()
  await page.getByLabel('輸出長邊').selectOption('custom')
  await page.getByLabel('自訂像素').fill('384')
  await btn(page, '1×').click()
  await btn(page, '拍攝照片').click()
  await expect(btn(page, '下載原圖')).toBeVisible({ timeout: 60000 })
  await btn(page, '返回作品').click()
  await btn(page, '步行').click()
  await play(page)
  await expect(btn(page, '闔上西窗')).toBeVisible()
  await page.keyboard.press('j')
  await expect(page.getByText('熱咖啡', { exact: true })).toBeVisible()
  await btn(page, '關閉面板').click()
  await page.keyboard.press('p')
  await expect(link(page, '攝影相簿')).toBeVisible()
  const photo = await saved(page)
  checkElapsed(base.game, photo.game)
  await link(page, '攝影相簿').click()
  await expect(page.locator('.photo-tile')).toHaveCount(1)
  await page.locator('.photo-tile').click()
  await link(page, '重返鏡位').click()
  await btn(page, '場景').click()
  await expect(btn(page, '雨天')).toHaveAttribute('aria-pressed', 'true')
  await btn(page, '返回作品').click()
  await opened(page)
  const reloaded = await saved(page)
  expect(reloaded.game).toEqual(photo.game)
  for (const k of ['x', 'y', 'z', 'yaw', 'pitch']) expect(reloaded.pose[k]).toBeCloseTo(base.pose[k], 5)
})

test('暫時無法寫檔時提示失敗，恢復後保存記憶體內的日記，隱藏分頁會暫停', async ({ page }) => {
  test.setTimeout(180000)
  await startAt(page, bedroom)
  const original = await page.evaluate((key) => {
    const set = Storage.prototype.setItem
    Storage.prototype.setItem = function (k, v) {
      if (k === key) throw new DOMException('模擬儲存空間不足', 'QuotaExceededError')
      return set.call(this, k, v)
    }
    window.resumeWrite = () => {
      Storage.prototype.setItem = set
    }
    return JSON.parse(localStorage.getItem(key))
  }, key)
  await page.keyboard.press('j')
  await btn(page, '日記').click()
  const text = '潮水退了，岸邊有六隻海鳥。'
  await page.getByRole('textbox', { name: '值班日記' }).fill(text)
  await btn(page, '寫入日記').click()
  await expect(page.locator('.keeper-diary [role=status]')).toContainText('儲存失敗')
  await btn(page, '關閉面板').click()
  await expect(page.locator('.keeper-caption[role=alert]')).toBeVisible()
  await page.keyboard.press('1')
  await expect(btn(page, '觀賞')).toHaveAttribute('aria-pressed', 'true')
  expect(await saved(page)).toEqual(original)
  await page.keyboard.press('3')
  await play(page)
  await page.evaluate(() => {
    window.resumeWrite()
    Object.defineProperty(document, 'hidden', { configurable: true, value: true })
    document.dispatchEvent(new Event('visibilitychange'))
  })
  const hidden = await saved(page)
  expect(hidden.game.notes).toHaveLength(1)
  expect(hidden.game.notes[0]).toContain(text)
  await expect(page.locator('.keeper-caption[role=alert]')).toHaveCount(0)
  await expect(btn(page, '繼續遊戲')).toBeVisible()
  // 讓分頁收到多個動畫幀後再確認時間，不依賴拍攝影片或機器速度。
  await page.evaluate(async () => {
    for (let i = 0; i < 8; i++) await new Promise((resolve) => requestAnimationFrame(resolve))
    document.dispatchEvent(new Event('visibilitychange'))
  })
  expect((await saved(page)).game).toEqual(hidden.game)
  await page.evaluate(() => {
    delete document.hidden
    document.dispatchEvent(new Event('visibilitychange'))
  })
  await play(page)
  await expect
    .poll(async () => (await saved(page)).game.values.minutes)
    .toBeGreaterThan(hidden.game.values.minutes)
  await page.keyboard.press('j')
  await btn(page, '日記 1').click()
  await expect(page.locator('.keeper-diary article p')).toHaveText(text)
})

test('新值守從碼頭開始，F3 暫改步行起點不會移動角色或帶回修改', async ({ page }) => {
  test.setTimeout(210000)
  await prepare(page)
  await page.setViewportSize({ width: 788, height: 512 })
  await page.goto('./')
  await btn(page, '海的另一盞燈作品資訊').click()
  await page.getByRole('dialog').getByRole('link', { name: '擔任守塔人' }).click()
  await play(page, '開始新遊戲')
  const base = await saved(page)
  expect(base.game.values).toMatchObject({ lamp: false, beacon: false, coffee: -1, weather: 0 })
  expect(base.pose.z).toBeCloseTo(70.8)
  await expect(page).toHaveURL(/#\/work\/lighthouse\/walk$/)
  await page.keyboard.down('w')
  try {
    await expect.poll(async () => (await saved(page)).pose.z).toBeLessThan(70.3)
  } finally {
    await page.keyboard.up('w')
  }
  await page.keyboard.press('F3')
  await btn(page, '編輯場景').click()
  const panel = page.locator('.inspector')
  await expect(panel).toBeVisible()
  await expect(btn(page, '觀賞')).toHaveAttribute('aria-pressed', 'true')
  await expect(page).toHaveURL(/#\/work\/lighthouse$/)
  const afterWalk = await saved(page)
  checkElapsed(base.game, afterWalk.game)
  await btn(panel, '步行').click()
  await btn(panel, '步行起點').click()
  const x = panel.getByRole('spinbutton', { name: '腳底位置 X', exact: true })
  await x.fill('0.3')
  await expect(btn(panel, '還原 (1)')).toBeVisible()
  await btn(page, '關閉面板').click()
  await page.keyboard.press('3')
  await expect(page).toHaveURL(/#\/work\/lighthouse\/walk$/)
  await expect(btn(page, '繼續遊戲')).toBeVisible()
  const resumed = await saved(page)
  expect(resumed.pose).toEqual(afterWalk.pose)
  expect(resumed.game).toEqual(afterWalk.game)
  await play(page)
  await page.keyboard.press('1')
  await expect(btn(page, '觀賞')).toHaveAttribute('aria-pressed', 'true')
  const returned = await saved(page)
  expect(returned.pose).toEqual(afterWalk.pose)
  checkElapsed(afterWalk.game, returned.game)
  await page.keyboard.press('3')
  await btn(page, '3D Studio 工具').click()
  await btn(page, '返回起點').click()
  expect((await saved(page)).pose.x).toEqual(base.pose.x)
})
