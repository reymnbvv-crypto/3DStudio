import { test, expect, btn, link, opened, light, layout } from './browser.mjs'

async function visit(page, id) {
  await light(page)
  await page.goto('./#/work/' + id)
  await opened(page)
  await btn(page, '暫停動畫').click()
  await btn(page, '步行').click()
  await expect(page).toHaveURL('./#/work/' + id + '/walk')
  await expect(page.locator('.reticle i')).toBeVisible()
}
async function at(page, name) {
  await btn(page, '鏡位').click()
  await btn(page, name).click()
}
const saved = (page) =>
  page.evaluate(() => JSON.parse(localStorage.getItem('3dstudio:walk:' + location.hash.split('/')[2])))
async function startAt(page, id, pose) {
  await page.addInitScript(
    ({ id, pose }) => {
      const key = '3dstudio:walk:' + id
      if (!localStorage.getItem(key))
        localStorage.setItem(
          key,
          JSON.stringify({
            version: '1.0.0',
            found: [],
            pose,
            scene: { door: true, lights: true, spin: true },
          }),
        )
    },
    { id, pose },
  )
  await visit(page, id)
}
test('橋面、木門、進屋、攝影與重新進入作品會保留足跡和位置', async ({ page }) => {
  await visit(page, 'creek')
  await at(page, '拱橋中央')
  await expect.poll(async () => (await saved(page)).found).toContain('cross')
  await at(page, '木屋門前')
  await expect(btn(page, '打開木門')).toBeVisible()
  await page.keyboard.press('e')
  await expect.poll(async () => (await saved(page)).scene.door).toBe(true)
  await page.keyboard.down('w')
  try {
    await expect.poll(async () => (await saved(page)).found).toContain('home')
  } finally {
    await page.keyboard.up('w')
  }
  await page.keyboard.press('p')
  await expect(btn(page, '拍攝照片')).toBeVisible()
  const entered = await saved(page)
  expect(entered.pose.z).toBeLessThan(-0.09)
  await btn(page, '85').click()
  await btn(page, '返回作品').click()
  await expect(btn(page, '步行')).toHaveAttribute('aria-pressed', 'true')
  await expect(btn(page, '播放動畫')).toBeVisible()
  await btn(page, '飛行').click()
  const previous = await saved(page)
  expect(previous.pose.x).toBeCloseTo(entered.pose.x, 2)
  expect(previous.pose.z).toBeCloseTo(entered.pose.z, 0)
  await link(page, '回作品大廳').click()
  await btn(page, '靜謐之境作品資訊').click()
  await page.getByRole('dialog').getByRole('link', { name: '繼續探索' }).click()
  await opened(page)
  await expect(btn(page, '步行')).toHaveAttribute('aria-pressed', 'true')
  await page.reload()
  await opened(page)
  await expect(btn(page, '步行')).toHaveAttribute('aria-pressed', 'true')
  await page.keyboard.press('j')
  await expect(page.locator('.journal .visited')).toHaveCount(2)
  await btn(page, '關閉面板').click()
  await page.keyboard.press('1')
  expect((await saved(page)).pose.z).toBeCloseTo(previous.pose.z, 2)
  expect((await saved(page)).scene.door).toBe(true)
  await page.keyboard.press('3')
  await btn(page, '返回起點').click()
  expect((await saved(page)).pose.x).toBeLessThan(-5)
  expect((await saved(page)).found).toHaveLength(2)
})

test('舊步行紀錄延續原作暮色，天候跟隨手記，攝影另存構圖不改變探索', async ({ page }) => {
  await startAt(page, 'creek', { x: 0, y: 1.03, z: 2.8, yaw: -1.1, pitch: 0.04 })
  const settings = async () => {
    await btn(page, '手記').click()
    await page.getByText('調整場景', { exact: true }).click()
  }
  await settings()
  await expect(btn(page, '原作暮色')).toHaveAttribute('aria-pressed', 'true')
  await btn(page, '秋雨').click()
  await expect(btn(page, '雨天')).toHaveAttribute('aria-pressed', 'true')
  await expect
    .poll(async () => (await saved(page)).scene)
    .toMatchObject({ door: true, classic: false, sky: 3, wind: 75 })
  await btn(page, '關閉面板').click()
  await page.keyboard.press('p')
  await btn(page, '場景').click()
  await btn(page, '初雪').click()
  await expect(btn(page, '下雪')).toHaveAttribute('aria-pressed', 'true')
  await btn(page, '位置').click()
  await btn(page, '構圖 A').click()
  await btn(page, '場景').click()
  await expect(btn(page, '秋雨')).toHaveAttribute('aria-pressed', 'true')
  await btn(page, '星夜流螢').click()
  await expect(btn(page, '螢火蟲')).toHaveAttribute('aria-pressed', 'true')
  await btn(page, '返回作品').click()
  await page.reload()
  await opened(page)
  await settings()
  await expect(btn(page, '秋雨')).toHaveAttribute('aria-pressed', 'true')
  await btn(page, '原作暮色').click()
  await expect.poll(async () => (await saved(page)).scene).toMatchObject({ door: true, classic: true })
})

test('對準溪谷地圖與桌上懷錶，旋轉、放大、翻面後放回原處', async ({ page }) => {
  await startAt(page, 'creek', { x: 5.8, y: 1.269, z: -2.32, yaw: 0, pitch: 0 })
  await btn(page, '查看溪谷地圖').click()
  await expect(page.locator('.examine')).toContainText('溪谷手繪圖')
  await expect(btn(page, '步行')).toHaveCount(0)
  await btn(page, '翻面').click()
  await page.keyboard.press('Escape')
  await expect(btn(page, '查看溪谷地圖')).toBeVisible()
  const { width: w, height: h } = page.viewportSize()
  const dx = -Math.round((h * Math.PI) / 2 / 2.42),
    dy = Math.round((h * 0.32) / 2.42)
  await page.mouse.move(w / 2 - dx / 2, h / 2 - dy / 2)
  await page.mouse.down()
  await page.mouse.move(w / 2 + dx / 2, h / 2 + dy / 2)
  await page.mouse.up()
  await expect(btn(page, '拿起旅人的懷錶')).toBeVisible()
  await page.keyboard.press('e')
  await expect(page.locator('.examine h2')).toHaveText('旅人的懷錶')
  await expect(link(page, '前往《時光之心》')).toHaveAttribute('href', '#/work/horology')
  await expect
    .poll(() => page.locator('canvas.surface').evaluate((el) => el.width / el.clientWidth))
    .toBeGreaterThanOrEqual(1)
  await btn(page, '拉近').click()
  await page.keyboard.press('ArrowRight')
  await btn(page, '重設物件角度').click()
  await btn(page, '翻面').click()
  await btn(page, '放回原處').click()
  await expect(btn(page, '拿起旅人的懷錶')).toBeVisible()
  await expect
    .poll(() => page.locator('canvas.surface').evaluate((el) => el.width / el.clientWidth))
    .toBeLessThan(1)
  await btn(page, '手記').click()
  await expect(page.locator('.journal .visited')).toHaveCount(3)
  await expect(page.locator('.toast')).toBeHidden()
  expect((await saved(page)).found).toEqual(expect.arrayContaining(['chart', 'time', 'home']))
})

test('展覽品、空間音效、鎖定滑鼠、開發工具與跨模式切換', async ({ page }) => {
  await page.addInitScript(() => {
    const Native = window.AudioContext
    window.audioInfo = { panners: 0, sources: 0 }
    window.AudioContext = class extends Native {
      constructor() {
        super()
        window.audioCtx = this
      }
      createPanner() {
        window.audioInfo.panners++
        return super.createPanner()
      }
      createBufferSource() {
        window.audioInfo.sources++
        return super.createBufferSource()
      }
      createDynamicsCompressor() {
        const node = super.createDynamicsCompressor()
        window.analyser = this.createAnalyser()
        node.connect(window.analyser)
        return node
      }
    }
    window.checkSound = () => {
      if (!window.audioCtx) return null
      const data = new Float32Array(window.analyser.fftSize)
      window.analyser.getFloatTimeDomainData(data)
      return { ...window.audioInfo, state: window.audioCtx.state, peak: Math.max(...data) }
    }
  })

  await page.context().grantPermissions(['clipboard-read', 'clipboard-write'])
  await startAt(page, 'atrium', { x: -5.5, y: 0, z: 3.98, yaw: Math.PI / 2, pitch: 0.395 })
  await btn(page, '取下《日晷 · 03》').click()
  await expect(page.locator('.examine h2')).toHaveText('日晷 · 03')
  await btn(page, '翻面').click()
  await page.keyboard.press('e')
  await expect(page.locator('.reticle i')).toBeVisible()
  const sound = () => page.evaluate(() => window.checkSound())
  const status = () => expect.poll(async () => (await sound()).state)
  expect(await sound()).toBe(null)
  await btn(page, '開啟環境音效').click()
  await status().toBe('running')
  await expect.poll(async () => (await sound()).peak).toBeGreaterThan(0.00001)
  expect((await sound()).panners).toBeGreaterThan(0)
  await page.keyboard.press('l')
  await expect.poll(() => page.evaluate(() => document.pointerLockElement?.tagName)).toBe('CANVAS')
  await page.keyboard.press('l')
  await expect.poll(() => page.evaluate(() => document.pointerLockElement)).toBeNull()
  await at(page, '木階下方')
  const count = (await sound()).sources
  await page.keyboard.down('w')
  try {
    await expect.poll(async () => (await sound()).sources).toBeGreaterThan(count + 1)
  } finally {
    await page.keyboard.up('w')
  }
  await page.keyboard.press('F3')
  await btn(page, '複製步行位置').click()
  const pose = JSON.parse(await page.evaluate(() => navigator.clipboard.readText()))
  expect(pose.x).toBeCloseTo(5.42, 2)
  expect(pose.y).toBeGreaterThan(0)
  const bounds = page.getByRole('switch', { name: '顯示碰撞範圍' })
  await bounds.click()
  await expect(bounds).toHaveAttribute('aria-checked', 'true')
  await page.keyboard.press('Escape')
  await page.keyboard.press('p')
  await expect(btn(page, '拍攝照片')).toBeVisible()
  await status().toBe('suspended')
  await page.keyboard.press('Escape')
  await status().toBe('running')
  await at(page, '雕塑展台')
  await btn(page, '停止旋轉《回聲》').click()
  await expect(btn(page, '轉動《回聲》')).toBeVisible()
  await btn(page, '關閉環境音效').click()
  await status().toBe('suspended')
  await link(page, '回作品大廳').click()
  await status().toBe('closed')
})

test.describe('手機第一人稱模擬', () => {
  test.use({ viewport: { width: 360, height: 740 }, isMobile: true, hasTouch: true })
  test('搖桿和轉向可同時操作、觸控互動、橫直式與窄螢幕', async ({ page }) => {
    await visit(page, 'atrium')
    await at(page, '木階下方')
    await btn(page, '蹲下').tap()
    await expect(btn(page, '蹲下')).toHaveAttribute('aria-pressed', 'true')
    await btn(page, '跑步').tap()
    await expect(btn(page, '蹲下')).toHaveAttribute('aria-pressed', 'false')
    const cdp = await page.context().newCDPSession(page)
    const box = await page.locator('.stick').boundingBox()
    const x = box.x + box.width * 0.5,
      y = box.y + box.height * 0.5
    const input = async (type, pts) =>
      cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y], id) => ({ id, x, y })) })
    await input('touchStart', [[x, y]])
    await input('touchMove', [[x, y - 39]])
    await input('touchStart', [
      [x, y - 39],
      [263, 260],
    ])
    await input('touchMove', [
      [x, y - 39],
      [263, 305],
    ])
    try {
      await expect.poll(async () => (await saved(page)).found).toContain('walkway')
    } finally {
      await input('touchEnd', [])
    }
    await btn(page, '跳躍').tap()
    await btn(page, '飛行').tap()
    const record = await saved(page)
    expect(record.pose.y).toBeCloseTo(3.96, 2)
    expect(record.pose.pitch).toBeLessThan(0.21)
    await btn(page, '步行').tap()
    await btn(page, '鏡位').tap()
    await btn(page, '雕塑展台').tap()
    await btn(page, '停止旋轉《回聲》').tap()
    await expect(btn(page, '轉動《回聲》')).toBeVisible()
    for (const [width, height] of [
      [320, 568],
      [568, 320],
      [390, 844],
    ]) {
      await page.setViewportSize({ width, height })
      await layout(page)
      for (const name of ['攝影', '蹲下', '跳躍', '手記', '轉動《回聲》']) {
        await expect(btn(page, name)).toBeInViewport({ ratio: 0.97 })
      }
    }
    await btn(page, '手記').tap()
    await expect(page.locator('.journal .visited')).toHaveCount(2)
    await btn(page, '返回探索起點').tap()
    await expect(page.locator('.reticle i')).toBeVisible()
  })
})
