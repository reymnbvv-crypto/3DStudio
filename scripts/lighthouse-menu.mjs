import assert from 'node:assert/strict'

// 讓 Chromium 實際鎖定和釋放游標。只按需推進場景，避免取景效率干擾暫停與輸入的判斷。
export async function checkMenu(page) {
  const button = (name) => page.getByRole('button', { name, exact: true })
  const click = (name) => button(name).click()
  const press = (key) => page.keyboard.press(key)
  const lock = (locked) =>
    page.waitForFunction((wanted) => !!document.pointerLockElement === wanted, locked, { timeout: 10000 })
  async function checkLayout() {
    const original = page.viewportSize()
    for (const [width, height] of [
      [568, 320],
      [320, 568],
    ]) {
      await page.setViewportSize({ width, height })
      const fits = await page.locator('.watch-main').evaluate((menu) => {
        const log = menu.querySelector('.watch-log').getBoundingClientRect()
        return (
          menu.scrollWidth <= menu.clientWidth &&
          menu.scrollHeight <= menu.clientHeight &&
          [...menu.querySelectorAll('nav > *')].every((item) => {
            const rect = item.getBoundingClientRect()
            return rect.right <= log.left || rect.bottom <= log.top
          })
        )
      })
      assert.ok(fits, '選單與進度應完整顯示，互不遮擋 ' + width + ' × ' + height)
    }
    await page.setViewportSize(original)
  }
  const read = (frames = 0) => page.evaluate((n) => window.stepWatch(n), frames)
  await page.evaluate(async () => {
    const { Studio } = await import('/src/engine/studio.ts')
    const { configure } = await import('/src/store.ts')
    configure({ quality: 'low', motion: false, shadow: 0, density: 0.65, sound: false })
    const open = Studio.open
    Studio.open = async function (...args) {
      const s = await open.apply(this, args)
      s.suspended = true
      const e = s.explorer
      const { camera, art } = s.stage
      window.stepWatch = (n) => {
        for (let i = 0; i < n; i++) {
          e.step(0.05, true)
          art.tick({ camera, dt: 0.05, time: s.time })
        }
        return {
          pose: e.pose,
          values: e.world.game.save().values,
          zoom: camera.zoom,
          mode: s.mode,
          live: s.controls.enabled,
          view: !!s.menuCamera,
          save: localStorage.getItem('3dstudio:walk:lighthouse'),
        }
      }
      return s
    }
    location.hash = '#/work/lighthouse/walk'
  })
  await button('開始新遊戲').waitFor({ timeout: 90000 })
  const title = await read()
  assert.equal(title.view, true)
  assert.equal(title.save, null)
  await click('設定')
  await click('按鍵配置')
  await click('更改前進按鍵')
  await press('k')
  await press('Escape')
  assert.deepEqual(await read(15), title)
  await click('開始新遊戲')
  await lock(true)
  const initial = await read()
  assert.ok(initial.save)
  assert.equal(initial.live, true)
  assert.equal(initial.view, false)
  assert.equal(initial.values.minutes, 980)
  await page.mouse.down({ button: 'right' })
  assert.ok((await read()).zoom > 1)
  await page.mouse.up({ button: 'right' })
  assert.equal((await read()).zoom, 1)
  await page.keyboard.down('w')
  assert.deepEqual((await read(5)).pose, initial.pose)
  await page.keyboard.up('w')
  await page.keyboard.down('k')
  const moved = await read(10)
  assert.ok(moved.pose.z < initial.pose.z - 0.3)
  // 遊戲預設不應讓 Studio 的模式切換與回起點快捷鍵介入。
  for (const k of ['1', '2', 'r']) await press(k)
  assert.deepEqual((await read()).pose, moved.pose)
  await press('Escape')
  await button('繼續遊戲').waitFor()
  await lock(false)
  await checkLayout()
  const paused = await read()
  await page.keyboard.up('k')
  await press('e')
  await press('g')
  await press('p')
  await click('操作說明')
  await press('Escape')
  assert.deepEqual(await read(45), paused)
  await click('繼續遊戲')
  await lock(true)
  await press('j')
  await button('島嶼地圖').waitFor()
  await lock(false)
  await click('島嶼地圖')
  await click('放大地圖')
  const bearings = await page
    .locator('.book-chart [aria-label="指北針"] g')
    .evaluateAll((groups) =>
      groups.map((g) => [
        g.transform.baseVal[0].angle,
        ...Array.from(g.children, (p) => p.getAttribute('fill')),
      ]),
    )
  assert.deepEqual(
    bearings,
    [0, 90, 180, 270].map((a) => [a, '#a24430', '#fff2d3']),
  )
  assert.deepEqual((await read(45)).values, paused.values)
  await press('Escape')
  await lock(true)
  await page.evaluate(() => document.exitPointerLock())
  await button('繼續遊戲').waitFor()
  await click('繼續遊戲')
  await lock(true)
  await press('h')
  await page.locator('.watch-sight').waitFor({ state: 'detached' })
  await page.evaluate(() => window.dispatchEvent(new Event('blur')))
  await button('繼續遊戲').waitFor()
  await lock(false)
  await click('返回主選單')
  await checkLayout()
  await click('開始新遊戲')
  await click('取消')
  await click('繼續遊戲')
  await lock(true)
  await page.locator('.watch-sight').waitFor({ state: 'attached' })
  assert.deepEqual((await read()).pose, paused.pose)
  console.log('主選單與進度、滑鼠鎖定與聚焦、改鍵、暫停與失焦、手記與指北針、取消重開均通過。')
}
