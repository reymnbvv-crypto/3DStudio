import { readFile } from 'node:fs/promises'
import { btn, expect, layout, test } from './browser.mjs'
import { play, prepare } from './lighthouse-browser.mjs'
import { starts, isSave } from '../src/works/lighthouse/life.ts'
import { watchPrefsKey } from '../src/works/lighthouse/watchPrefsData.ts'
import { slotKey } from '../src/explore/slots.ts'
import { journalKey } from '../src/explore/journal.ts'

const auto = journalKey('lighthouse')
const slot = slotKey('lighthouse', 1)
const read = (page, key) => page.evaluate((k) => JSON.parse(localStorage.getItem(k)), key)

test.use({ actionTimeout: 60000 })

test('灰岬｜手動存檔、取消覆寫、重開後讀檔與跨裝置合併', async ({ page, browser, errors }) => {
  test.setTimeout(300000)
  await prepare(page)
  const record = {
    version: '1.0.0',
    pose: { x: 0, y: 1.62, z: 70.8, yaw: 0, pitch: -0.2 },
    scene: {},
    found: ['quay'],
    game: {
      version: 2,
      values: { ...starts, key: true, d1_key_taken: true },
      notes: ['九月的風'],
      events: [],
    },
  }
  expect(isSave(record.game)).toBe(true)
  await page.addInitScript(
    ({ auto, record }) => {
      if (!localStorage.getItem(auto)) localStorage.setItem(auto, JSON.stringify(record))
    },
    { auto, record },
  )
  await page.setViewportSize({ width: 720, height: 460 })
  await page.goto('./#/work/lighthouse/walk')
  await expect(btn(page, '繼續遊戲')).toBeVisible({ timeout: 90000 })
  expect(await read(page, auto)).toEqual(record)
  await play(page)
  await page.keyboard.press('Escape')
  await btn(page, '儲存遊戲').click()
  const one = btn(page, '手動存檔 1')
  await one.click()
  await expect(btn(page, '繼續遊戲')).toBeVisible()
  const first = await read(page, slot)
  expect(first.preview).toMatch(/^data:image\/jpeg;base64,/)
  expect(first.journal.zone).toBe('南碼頭')
  expect(first.journal.game.notes).toEqual(record.game.notes)
  await btn(page, '儲存遊戲').click()
  await expect(one.locator('img')).toBeVisible()
  await one.click()
  await expect(btn(page, '確認覆蓋')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(one).toBeFocused()
  expect(await read(page, slot)).toEqual(first)
  await one.click()
  await btn(page, '確認覆蓋').click()
  const saved = await read(page, slot)
  expect(saved.journal.savedAt).toBeGreaterThan(first.journal.savedAt)
  await btn(page, '返回主選單').click()
  await btn(page, '開始新遊戲').click()
  await play(page, '確認開始新遊戲')
  await page.keyboard.press('Escape')
  await btn(page, '返回主選單').click()
  expect((await read(page, auto)).game.notes).toEqual([])
  await btn(page, '載入遊戲').click()
  await expect(btn(page, '自動存檔')).toBeEnabled()
  await expect(btn(page, '手動存檔 2')).toBeDisabled()
  await layout(page)
  await one.click()
  await btn(page, '取消').click()
  expect((await read(page, auto)).game.notes).toEqual([])
  await one.click()
  await play(page, '確認讀取')
  await page.keyboard.press('Escape')
  await expect(btn(page, '繼續遊戲')).toBeVisible()
  const current = await read(page, auto)
  expect(current.game.notes).toEqual(record.game.notes)
  expect(current.game.values.key).toBe(true)
  expect(current.pose.pitch).toBeCloseTo(record.pose.pitch)

  await page.goto('./#/album')
  await btn(page, '備份與還原').click()
  const [download] = await Promise.all([page.waitForEvent('download'), btn(page, '下載備份').click()])
  const buffer = await readFile(await download.path())
  const context = await browser.newContext({
    hasTouch: true,
    isMobile: true,
    viewport: { width: 375, height: 740 },
  })
  try {
    const device = await context.newPage()
    device.on('pageerror', (e) => errors.push(e.message))
    device.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text())
    })
    device.on('response', (r) => {
      if (r.status() >= 400) errors.push(r.url())
    })
    await device.goto(page.url())
    await btn(device, '備份與還原').tap()
    const upload = () =>
      device
        .locator('input[aria-label="備份檔案"]')
        .setInputFiles({ name: 'my.3dstudio', mimeType: 'application/octet-stream', buffer })
    await upload()
    await expect(btn(device, '確認合併')).toBeVisible()
    const apply = device.getByRole('switch', { name: '套用備份中的偏好設定' })
    if ((await apply.getAttribute('aria-checked')) !== 'true') await apply.tap()
    await btn(device, '確認合併').tap()
    await expect(device.locator('.backup-dialog')).toContainText('1 份手動存檔')
    expect(await read(device, slot)).toEqual(saved)
    expect((await read(device, watchPrefsKey)).pointerLock).toBe(false)
    await device.evaluate(({ slot, first }) => localStorage.setItem(slot, JSON.stringify(first)), {
      slot,
      first,
    })
    await upload()
    await btn(device, '確認合併').tap()
    await expect(btn(device, '確認合併')).toHaveCount(0)
    expect(await read(device, slot)).toEqual(first)
  } finally {
    await context.close()
  }
})
