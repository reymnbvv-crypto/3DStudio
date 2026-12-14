import assert from 'node:assert/strict'
import { advance, coffeeName, dateText, isSave, sleep, timeText } from '../src/works/lighthouse/life.ts'

// 沿用剛剛步行和拍照的同一個分頁。從此處開始使用一般繪圖排程及畫面上的控制。
// 全程不重設 localStorage，並把天氣推到實際暫停的那一幀再比較，避免剛好跨過下一段天候。
export async function overnight(page, evening) {
  page.setDefaultTimeout(60000)
  const read = (target = page) =>
    target.evaluate(() => JSON.parse(localStorage.getItem('3dstudio:walk:lighthouse')))
  const button = (name) => page.getByRole('button', { name, exact: true })
  function compare(a, b) {
    assert.ok(isSave(a.game))
    for (const k of ['x', 'y', 'z', 'yaw', 'pitch']) {
      assert.ok(Math.abs(a.pose[k] - b.pose[k]) < 1e-5, '站位或視向改變 ' + k)
    }
    const l = a.game.values
    const expected = { ...b.game.values }
    const elapsed = l.elapsed - expected.elapsed
    assert.ok(elapsed >= 0 && elapsed <= 30, '重回島上時，時鐘異常跳動')
    advance(expected, elapsed)
    for (const [k, v] of Object.entries(expected)) {
      if (typeof v === 'number') assert.ok(Math.abs(l[k] - v) < 1e-6, '續玩後狀態改變 ' + k)
      else assert.equal(l[k], v, k)
    }
    assert.deepEqual(a.game.events, b.game.events)
    assert.deepEqual(a.game.notes, b.game.notes)
    assert.equal(coffeeName(l), '涼咖啡')
  }
  compare(await read(), evening)
  await page.setViewportSize({ width: 900, height: 640 })
  await page.reload()
  await button('海的另一盞燈作品資訊').click()
  await page.getByRole('dialog').getByRole('link', { name: '繼續值守' }).click()
  await button('暫停動畫').click()
  await button('上床休息').waitFor()
  const returned = await read()
  compare(returned, evening)
  const note = '轉過最後一圈石梯，屋裡還亮著燈。\n窗台上那杯已經涼了。'
  await page.keyboard.press('j')
  await page.getByText('西窗窗台', { exact: true }).waitFor()
  await button('日記').click()
  await page.getByRole('textbox', { name: '值班日記' }).fill(note)
  await button('寫入日記').click()
  await page.getByText('已寫進今天的日記。').waitFor()
  await button('關閉面板').click()
  await button('上床休息').click()
  await button('睡到明天 06:30').click()
  await page.locator('.keeper-time strong').filter({ hasText: '06:30' }).waitFor()
  const morning = await read()
  const values = { ...returned.game.values }
  sleep(values)
  assert.deepEqual(morning.game.values, values)
  assert.deepEqual(morning.game.events.slice(0, -2), returned.game.events)
  assert.deepEqual(
    morning.game.events.slice(-2).map((e) => e.id),
    ['entry', 'sleep'],
  )
  assert.equal(morning.game.notes.length, 1)
  assert.ok(morning.game.notes[0].endsWith(note))
  await page.reload()
  await button('暫停動畫').click()
  await button('上床休息').waitFor()
  const reloaded = await read()
  compare(reloaded, morning)
  await page.keyboard.press('j')
  await button('日記 1').click()
  assert.equal(await page.locator('.keeper-diary article p').innerText(), note)
  console.log(
    '同一份進度續玩至',
    dateText(values.minutes),
    timeText(values.minutes),
    '，日記 1 則，操作',
    morning.game.events.length,
    '則，隔晨再讀檔通過。',
  )
  await button('關閉面板').click()
  await page.getByRole('link', { name: '回作品大廳', exact: true }).click()
  await page.getByRole('link', { name: '攝影相簿', exact: true }).click()
  await page.locator('.photo-tile').waitFor()
  await button('備份與還原').click()
  const [file] = await Promise.all([page.waitForEvent('download'), button('下載備份').click()])
  const copy = await page
    .context()
    .browser()
    .newPage({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })
  const errors = []
  copy.on('pageerror', (e) => errors.push(e.message))
  copy.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  copy.on('response', (r) => {
    if (r.status() >= 400) errors.push(r.url())
  })
  try {
    await copy.goto(page.url())
    await copy.getByRole('button', { name: '備份與還原', exact: true }).tap()
    await copy.getByLabel('備份檔案', { exact: true }).setInputFiles(await file.path())
    const confirm = copy.getByRole('button', { name: '確認合併', exact: true })
    await confirm.waitFor()
    assert.equal(await read(copy), null)
    await confirm.tap()
    await copy.getByText(/合併完成。新增 1 張照片、0 個鏡位、0 張封面、1 本手記/).waitFor()
    assert.deepEqual(await read(copy), await read())
    await copy.reload()
    await copy.locator('.photo-tile').waitFor()
    assert.deepEqual(errors, [])
    console.log('全新觸控瀏覽器環境成功還原同一份進度與 1 張照片。')
  } finally {
    await copy.close()
  }
}
