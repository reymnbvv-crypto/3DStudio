import assert from 'node:assert/strict'
import { route, ascent, hill } from '../src/works/lighthouse/island.ts'
import { summit } from '../src/works/lighthouse/site.ts'

// 用 Chromium 的鍵鼠或觸控輸入與實際的畫面元件，在同一個頁面完成上島、點燈和返回。
// 只接管瀏覽器的繪圖排程，以固定時間步長推進。測試不設定站位、相機角度或搖桿數值。
export async function walkRoute(page, touch) {
  page.setDefaultTimeout(45000)
  const cdp = touch ? await page.context().newCDPSession(page) : undefined
  await page.evaluate(async () => {
    // 此路線以拖曳檢查鍵鼠備援模式。滑鼠鎖定另由正式版的瀏覽器測試驗證。
    const { setWatchPrefs } = await import('/src/works/lighthouse/watchPrefs.ts')
    setWatchPrefs({ pointerLock: false })
    const { Studio } = await import('/src/engine/studio.ts')
    const { configure, store } = await import('/src/store.ts')
    configure({ quality: 'low', density: 0.65, shadow: 0, filter: 1, motion: false, bob: 0, sound: false })
    const open = Studio.open
    Studio.open = async function (...args) {
      const s = await open.apply(this, args)
      if (s.work.id !== 'lighthouse') return s
      s.suspended = true
      const e = s.explorer
      const { camera, art } = s.stage
      let time = 0,
        distance = 0,
        steps = 0,
        climbed = 0,
        max = 19,
        recovered = 0
      e.player.onRecover = () => recovered++
      window.island = {
        state() {
          const values = e.world.game.save().values
          return {
            ...e.pose,
            enabled: s.controls.enabled,
            reading: e.reading,
            mode: s.mode,
            ready: e.focused?.id,
            zone: e.zone,
            values,
            steps,
            distance,
            climbed,
            recovered,
          }
        },
        step(n) {
          for (let i = 0; i < n; i++) {
            const dt = 0.05
            const { x, y, z } = e.player.feet
            e.step(dt, true)
            time += dt
            art.tick({ camera, time, dt })
            const p = e.player.feet
            const d = Math.hypot(p.x - x, p.z - z)
            if (d > 0.254 || Math.abs(y - p.y) > 0.29) throw Error('單步位移異常')
            distance += d
            if (p.y > max + 0.1) {
              climbed++
              max = p.y
            }
            steps++
          }
          return this.state()
        },
        aim(id) {
          const item = e.world.encounters.find((t) => t.id === id)
          const [x, y, z] = Array.isArray(id) ? id : typeof item.at === 'function' ? item.at() : item.at
          const p = camera.position,
            { yaw, pitch } = e.pose
          const a = yaw - Math.atan2(p.x - x, p.z - z)
          const f = s.canvas.clientHeight / (store().settings.sensitivity * 2.42)
          return {
            dx: f * Math.atan2(Math.sin(a), Math.cos(a)),
            dy: f * (pitch - Math.atan2(y - p.y, Math.hypot(x - p.x, z - p.z))),
          }
        },
        steering() {
          return { ...s.controls.stick }
        },
      }
      return s
    }
    location.hash = '#/work/lighthouse/walk'
  })
  const button = (name) => page.getByRole('button', { name, exact: true })
  const choose = (item, key) => (touch ? item.tap() : key ? page.keyboard.press(key) : item.click())
  await button('開始新遊戲').waitFor({ timeout: 90000 })
  await choose(button('開始新遊戲'))
  const stick = page.locator('.stick')
  const ready = touch ? stick : page.locator('.keeper-time')
  await ready.waitFor({ state: 'visible' })
  const step = (n) => page.evaluate((n) => window.island.step(n), n)
  const state = () => page.evaluate(() => window.island.state())
  const log = async (title) => {
    const { zone, x, y, z, distance, steps, climbed } = await state()
    console.log(
      touch ? '觸控' : '鍵鼠',
      title,
      zone,
      [x, y, z].map((v) => v.toFixed(2)),
      distance.toFixed(1) + ' m',
      steps + ' 幀',
      climbed + ' 階',
    )
  }
  const input = (type, x, y) =>
    cdp.send('Input.dispatchTouchEvent', { type, touchPoints: x === undefined ? [] : [{ id: 0, x, y }] })
  const drag = async (x, y, dx, dy) => {
    if (!touch) {
      await page.mouse.move(x, y)
      await page.mouse.down()
      await page.mouse.move(x + dx, y + dy)
      await page.mouse.up()
      return
    }
    await input('touchStart', x, y)
    await input('touchMove', x + dx, y + dy)
    await input('touchEnd')
  }
  async function aim(id) {
    for (let i = 0; i < 12; i++) {
      const { dx, dy } = await page.evaluate((id) => window.island.aim(id), id)
      const scale = Math.max(1, Math.abs(dx) / 176, Math.abs(dy) / 96)
      if (Math.hypot(dx, dy) < 6) break
      await drag(362, 164, dx / scale, dy / scale)
      await step(1)
    }
    const p = await step(2)
    if (!Array.isArray(id))
      assert.equal(p.ready, id, '瞄準 ' + id + ' 時看到 ' + p.ready + '，位置 ' + [p.x, p.y, p.z])
  }
  async function paper(id, content) {
    await aim(id)
    await choose(page.locator('.interact'), 'e')
    await choose(button('翻面'))
    await choose(page.locator('.transcript summary'))
    assert.match(await page.locator('.transcript div').innerText(), content)
    const old = (await state()).values.minutes
    assert.equal((await step(31)).values.minutes, old)
    await choose(button('放回原處'), 'Escape')
    await ready.waitFor()
  }
  async function act(id, key = id) {
    await aim(id)
    const old = await state()
    await choose(page.locator('.interact'), 'e')
    await page.waitForFunction(
      ([k, prev]) => window.island.state().values[k] !== prev,
      [key, old.values[key]],
      { timeout: 3200 },
    )
    const p = await step(26)
    assert.notEqual(p.values[key], old.values[key], '操作失敗 ' + id)
  }
  // 鍵鼠用滑鼠朝向下一個地標，再實際按 W。鬆開後保留減速與碰撞時間。
  async function walk(x, z) {
    let p = await state()
    for (let i = 0; i < 5; i++) {
      const distance = Math.hypot(p.x - x, p.z - z)
      if (distance < 0.125) return
      await aim([x, p.y + 1.62, z])
      await page.keyboard.down('w')
      try {
        await step(Math.max(1, Math.round(distance / (2.48 * 0.05))))
      } finally {
        await page.keyboard.up('w')
      }
      p = await step(9)
    }
    assert.fail('鍵盤路上受阻 ' + [p.x, p.y, p.z] + ' → ' + [x, z])
  }
  async function go(x, z) {
    if (!touch) return walk(x, z)
    const b = await stick.boundingBox()
    const cx = b.x + b.width / 2,
      cy = b.y + b.height / 2
    let p = await state()
    let moved = false
    try {
      for (let i = 0; i < 12; i++) {
        const dx = x - p.x,
          dz = z - p.z,
          d = Math.hypot(dx, dz)
        if (d < 0.126) break
        const c = Math.cos(p.yaw),
          s = Math.sin(p.yaw)
        const right = c * dx - s * dz,
          forward = -s * dx - c * dz
        const k = (39 / d) * Math.min(1, d * 1.54)
        if (!moved) {
          await input('touchStart', cx, cy)
          moved = true
        }
        await input('touchMove', cx + right * k, cy - forward * k)
        const v = await page.evaluate(() => window.island.steering())
        const speed = Math.hypot(v.x, v.y)
        assert(speed > 0.07, '未收到搖桿訊號')
        p = await step(Math.max(1, Math.floor((d - 0.103) / (speed * 2.48 * 0.05))))
      }
    } finally {
      if (moved) await input('touchEnd')
    }
    p = await step(9)
    assert(Math.hypot(p.x - x, p.z - z) < 0.257, '路上受阻 ' + [p.x, p.y, p.z] + ' → ' + [x, z])
  }
  async function stairs(up) {
    const prompt = page.getByRole('button', { name: up ? /沿梯上樓/ : /沿梯下樓/ })
    // 固定步長能在一次事件內從平台走回室內，等梯口提示掛載後再按鍵。
    await prompt.waitFor({ state: 'visible' })
    await choose(prompt, 'g')
    await page.getByRole('button', { name: /停步/ }).waitFor({ state: 'visible', timeout: 3600 })
    const target = up ? summit : hill
    for (let i = 0; i < 46; i++) {
      const p = await step(26)
      if (p.y === target) break
    }
    await step(35)
    assert.equal((await state()).y, target, '未走完樓梯')
  }
  try {
    await step(2)
    await log('起點')
    await go(0, 69.22)
    await paper('owen', /紅牌鑰匙/)
    await act('dockKey', 'key')
    await go(0, 54)
    for (let z = 51; z >= 12; z -= 3) await go(route(z), z)
    await go(-6, 8.22)
    await act('front')
    await go(-6, 4.6)
    await act('front')
    await go(-8, 4)
    await go(-11.27, 3.66)
    assert.ok((await state()).values.d1_socks_met)
    await act('kettle', 'kettleSpot')
    await act('west', 'window')
    await log('開窗')
    await go(-11.43, 1.84)
    await go(-9.58, 1.88)
    await go(-9.58, -0.26)
    await paper('handover', /22:00/)
    await go(-9.58, 1.88)
    await go(-11.43, 1.84)
    await go(-11.27, 3.66)
    await go(-9.217, 4.777)
    await act('coffee', 'burner')
    await step(62)
    await act('cup', 'carrying')
    await go(-11.27, 3.66)
    await act('place.table', 'carrying')
    await go(-8, 4)
    await go(-6, 4.6)
    await act('lamp')
    await act('front')
    await go(-6, 11)
    await go(2, 11)
    await go(2, 5)
    await go(4, 5)
    await go(4, -5)
    for (let z = -7; z >= -28; z -= 3) await go(ascent(z), z)
    await go(6, -28.832)
    await act('tower')
    await go(6, -31.84)
    await log('進塔')
    await stairs(true)
    await act('beacon')
    await act('balcony')
    await go(6, -30.05)
    await log('平台')
    assert.equal((await state()).zone, '環形平台')
    await go(6, -31.84)
    await stairs(false)
    await log('下樓')
    await go(6, -28)
    for (let z = -26; z <= -5; z += 3) await go(ascent(z), z)
    await go(4, 5)
    await go(2, 11)
    await go(-6, 11)
    await go(-6, 4.6)
    await act('front')
    await act('lamp')
    await go(-8, 4)
    await go(-11.27, 3.66)
    await act('cup', 'carrying')
    await act('place.sill', 'carrying')
    await log('回到西窗')
    const p = await state()
    assert.equal(p.recovered, 0)
    assert.equal(p.climbed, 100)
    assert(p.values.cup === 2 && !p.values.lamp && p.values.beacon && p.values.window)
    assert.ok(p.values.d1_beacon_lit && p.values.d1_handover_read && p.values.homeLit)
    await choose(button('暫停遊戲'), 'Escape')
    await choose(button('設定'))
    await choose(page.getByRole('switch', { name: '減弱閃光' }))
    assert.ok((await state()).values.reduced)
    assert.equal((await step(35)).values.minutes, p.values.minutes)
    await choose(button('返回'), 'Escape')
    await choose(button('繼續遊戲'))
    await ready.waitFor()
    await aim('wait')
    await choose(page.locator('.interact'), 'e')
    await choose(button('末班船前 21:48'))
    await choose(button('等到今天 21:48'))
    await ready.waitFor()
    await aim('west')
    assert.equal((await state()).values.bulletinAt, 1300)
    await step(251)
    await log('末班船')
    if (touch) {
      await choose(button('向末班渡輪回燈'))
      assert.ok((await state()).values.autoAt > 0)
      await step(158)
    } else {
      await go(-9.217, 4.777)
      await aim('stoveLight')
      for (let i = 0; i < 5; i++) {
        await page.keyboard.press('e')
        await step(14)
      }
      const sent = (await state()).values
      assert.ok(sent.sentAt > 0 && sent.autoAt < 0 && sent.lamp && !sent.d1_reply_seen)
      await go(-11.27, 3.66)
      await aim('west')
      await step(118)
    }
    await page.locator('.keeper-title').waitFor({ timeout: 3500 })
    assert.ok((await state()).values.d1_reply_seen)
    const stop = (await state()).values.titleTime
    await choose(button('打開值班手記'), 'j')
    await choose(button('日記'))
    assert.equal((await step(61)).values.titleTime, stop)
    assert.match(await page.locator('.keeper-auto').innerText(), /有一扇窗回我了/)
    await choose(button('關閉面板'))
    await step(123)
    assert.equal(await page.locator('.keeper-title').count(), 0)
    await go(-11.43, 1.84)
    await go(-5.133, 1.875)
    await go(-5.133, -0.678)
    await aim('bed')
    await choose(page.locator('.interact'), 'e')
    await choose(button('睡到明天 06:30'))
    await ready.waitFor()
    const dawn = await state()
    assert.equal(dawn.values.minutes, 1830)
    assert.equal(dawn.values.storyDay, 2)
    assert.equal(dawn.recovered, 0)
    assert.ok(dawn.values.d1_title_shown && !dawn.values.d1_ruth_heard)
    await log('9 月 2 日清晨')
  } catch (e) {
    await log('中斷位置')
    console.error(await state())
    throw e
  } finally {
    await cdp?.detach()
  }
}
