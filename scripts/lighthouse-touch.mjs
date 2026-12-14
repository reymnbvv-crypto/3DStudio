import assert from 'node:assert/strict'
import { route, ascent, hill } from '../src/works/lighthouse/island.ts'
import { summit } from '../src/works/lighthouse/site.ts'

// 用 Chromium 的觸控輸入與實際的畫面元件，在同一個頁面完成上島、點燈和返回。
// 只接管瀏覽器的繪圖排程，以固定時間步長推進。測試不設定站位、相機角度或搖桿數值。
export async function touchRoute(page) {
  page.setDefaultTimeout(45000)
  const cdp = await page.context().newCDPSession(page)
  await page.evaluate(async () => {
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
          const [x, y, z] = typeof item.at === 'function' ? item.at() : item.at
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
  const stick = page.locator('.stick')
  await stick.waitFor({ state: 'visible' })
  const step = (n) => page.evaluate((n) => window.island.step(n), n)
  const state = () => page.evaluate(() => window.island.state())
  const log = async (title) => {
    const { zone, x, y, z, distance, steps, climbed } = await state()
    console.log(
      '觸控',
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
    assert.equal(p.ready, id, '瞄準 ' + id + ' 時看到 ' + p.ready + '，位置 ' + [p.x, p.y, p.z])
  }
  async function act(id, key = id) {
    await aim(id)
    const old = await state()
    await page.locator('.interact').tap()
    await page.waitForFunction(
      ([k, prev]) => window.island.state().values[k] !== prev,
      [key, old.values[key]],
      { timeout: 3200 },
    )
    const p = await step(26)
    assert.notEqual(p.values[key], old.values[key], '操作失敗 ' + id)
  }
  async function go(x, z) {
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
    await page.getByRole('button', { name: up ? /沿梯上樓/ : /沿梯下樓/ }).tap()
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
    await go(0, 54)
    for (let z = 51; z >= 12; z -= 3) await go(route(z), z)
    await go(-6, 8.22)
    await act('front')
    await go(-6, 4.6)
    await act('front')
    await go(-8, 4)
    await go(-11.27, 3.66)
    await act('west', 'window')
    await log('開窗')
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
  } catch (e) {
    await log('中斷位置')
    console.error(await state())
    throw e
  } finally {
    await cdp.detach()
  }
}
