import assert from 'node:assert/strict'
import { isSave } from '../src/works/lighthouse/life.ts'

// 真實的 Studio、步行、音效與 React 面板。為了逐幀核對，固定時鐘，只在指定站點出圖。
// 這條路線使用既有快速地點與測試站位，連續地面動線由 lighthouse.mjs 和 --touch 覆蓋。
export async function firstWatch(page, stills = false) {
  page.setDefaultTimeout(45000)
  await page.setViewportSize({ width: 900, height: 620 })
  await page.addInitScript(() => {
    history.replaceState(null, '', location.pathname)
  })
  const button = (name) => page.getByRole('button', { name, exact: true })
  const key = (k) => page.keyboard.press(k)
  const screen = async (name) => {
    if (!stills) return
    await page.evaluate(() => window.watch.draw())
    await page.screenshot({ path: 'reports/p09-' + name + '.png', animations: 'disabled' })
  }
  const state = () => page.evaluate(() => window.watch.read())
  const save = () => page.evaluate(() => JSON.parse(localStorage.getItem('3dstudio:walk:lighthouse')).game)
  const step = (seconds = 0) => page.evaluate((t) => window.watch.step(t), seconds)
  const wait = async (text) => page.getByText(text, { exact: true }).first().waitFor({ timeout: 6400 })
  async function start() {
    await page.evaluate(async () => {
      const { setWatchPrefs } = await import('/src/works/lighthouse/watchPrefs.ts')
      setWatchPrefs({ pointerLock: false, studioKeys: true })
      const { Studio } = await import('/src/engine/studio.ts')
      const { configure } = await import('/src/store.ts')
      const { isSave } = await import('/src/works/lighthouse/life.ts')
      configure({
        quality: 'low',
        motion: false,
        bob: 0,
        shadow: 0,
        filter: 1,
        density: 0.76,
        sound: true,
        volume: 45,
      })
      const original = Studio.open
      Studio.open = async function (...args) {
        const s = await original.apply(this, args)
        s.suspended = true
        const e = s.explorer,
          game = e.world.game
        const { camera, art, scene } = s.stage
        const calls = []
        const audio = e.audio.cue.bind(e.audio)
        e.audio.cue = (k) => {
          calls.push(k)
          audio(k)
        }
        const read = () => {
          const result = game.save()
          if (!isSave(result)) throw Error('值守存檔格式錯誤 ' + JSON.stringify(result.values))
          return result.values
        }
        const step = (t) => {
          for (let i = 0; i < Math.max(1, Math.round(t * 20)); i++) {
            const dt = t > 0 ? 0.05 : 0
            e.step(dt, true)
            art.tick({ dt, camera, time: s.time })
          }
          return read()
        }
        window.watch = {
          s,
          e,
          art,
          game,
          scene,
          calls,
          read,
          step,
          draw() {
            s.suspended = false
            s.resize()
            s.suspended = true
            s.draw(0)
          },
          place(a) {
            if (typeof a === 'string') {
              const place = e.world.places.find((p) => p.name === a)
              if (!place) throw Error('未知地點 ' + a)
              e.travel(place)
            } else if (!e.player.place({ x: a[0], y: a[2] ?? 10.16, z: a[1], yaw: 0 }))
              throw Error('無法站在 ' + a)
            step(0)
            return e.zone
          },
          aim(id) {
            const item = e.world.encounters.find((t) => t.id === id)
            if (!item) throw Error('沒有互動 ' + id)
            const at = typeof item.at === 'function' ? item.at() : item.at
            camera.lookAt(...at)
            step(0)
            if (e.focused?.id !== id)
              throw Error('瞄準 ' + id + ' 得到 ' + e.focused?.id + ' ' + JSON.stringify(e.pose))
          },
        }
        return s
      }
      location.hash = '#/work/lighthouse/walk'
    })
    const existing = await page.evaluate(() => !!localStorage.getItem('3dstudio:walk:lighthouse'))
    await button(existing ? '繼續遊戲' : '開始新遊戲').click({ timeout: 90000 })
    await page.locator('.watch-hud').waitFor()
    await step()
  }
  const place = (a) => page.evaluate((a) => window.watch.place(a), a)
  const aim = (id) => page.evaluate((id) => window.watch.aim(id), id)
  const use = async (id) => {
    await aim(id)
    await key('e')
  }
  const savedAgain = async (name) => {
    await page.evaluate(() => window.watch.e.save())
    const prev = await save()
    assert.ok(isSave(prev))
    await page.reload()
    await start()
    assert.deepEqual(await state(), prev.values)
    assert.deepEqual((await save()).notes, prev.notes)
    assert.deepEqual((await save()).events, prev.events)
    console.log('讀檔一致', name)
  }
  const modes = async () => {
    const prev = await state()
    await key('1')
    await page.evaluate(() => {
      const { s, art } = window.watch
      if (s.mode !== 'orbit') throw Error('沒有離開步行')
      art.restore({ ...art.state(), sky: 3, hour: 17 })
      const cat = art.views.findIndex((v) => v.name === '襪子的白腳掌')
      if (cat < 0) throw Error('找不到襪子的攝影鏡位')
      s.preset(cat)
      if (s.rig.target.distanceToSquared(s.rig.target.clone().set(...art.views[cat].at)) > 0.0001)
        throw Error('鏡位沒有對準襪子')
      s.act(art.actions.find((a) => a.id === 'lamp'))
      s.setMode('fly')
      s.beginPhoto()
      const shot = s.photo.snapshot()
      if ('d1_reply_seen' in shot.scene || 'titleTime' in shot.scene) throw Error('鏡位夾帶故事紀錄')
      s.endPhoto()
      s.setMode('walk')
    })
    await button('繼續遊戲').click()
    await page.locator('.watch-hud').waitFor()
    assert.deepEqual(await step(), prev)
  }
  const rest = async (time, preset) => {
    console.log('等候', time)
    await use('wait')
    const clock = page.getByLabel('等到幾點')
    if (preset) await button('末班船前 21:48').click()
    else {
      if (time === '21:54') {
        await clock.waitFor()
        assert.equal(await button('末班船前 21:48').count(), 0, '不應錯等到明晚')
      }
      await clock.fill(time)
    }
    await button('等到今天 ' + time).click()
    await button('打開值班手記').waitFor()
    await step()
  }
  const sleep = async () => {
    await place([-5.13, -0.6])
    await use('bed')
    await button('睡到明天 06:30').click()
    await button('打開值班手記').waitFor()
    return step()
  }
  const toggle = async (n) => {
    await aim('stoveLight')
    for (let i = 0; i < n; i++) {
      await key('e')
      await step(0.42)
    }
  }
  const book = async () => {
    await key('j')
    await page.locator('.keeper-notes').waitFor()
    await page.getByRole('button', { name: /^日記/ }).click()
    return page.locator('.keeper-auto').innerText()
  }
  const close = async () => {
    await button('關閉面板').click()
    await button('打開值班手記').waitFor()
  }
  await start()
  assert.equal((await state()).minutes, 980)
  await screen('d1-dock')
  await place('紅門前廊')
  await use('front')
  assert.ok(!(await state()).front)
  await wait(/門鎖著。紅牌鑰匙/)
  assert.equal(await place('西窗餐桌'), '前廊')
  await step(6)
  assert.ok((await state()).d1_socks_met)
  await place([0, 69.22, 1.62])
  await use('owen')
  await button('翻面').waitFor()
  await screen('d1-owen')
  await button('翻面').click()
  await screen('d1-gull')
  await button('放回原處').click()
  await use('dockKey')
  await step(1)
  assert.equal(await place('西窗餐桌'), '南碼頭')
  await place('紅門前廊')
  await use('front')
  assert.ok((await step(1.45)).d1_door_unlocked)
  await place([-9.58, -0.26])
  await use('handover')
  await button('翻面').waitFor()
  await screen('d1-nora')
  await button('翻面').click()
  await screen('d1-times')
  await button('放回原處').click()
  assert.equal(await place('西窗餐桌'), '廚房')
  await rest('19:20')
  await place([-9.217, 4.777])
  await toggle(5)
  await wait(/餐廳大概還沒打烊/)
  assert.equal((await state()).sentAt, -1)
  await place('西窗餐桌')
  await rest('21:39')
  await savedAgain('21:40 前')
  const beforeBroadcast = await save()
  await modes()
  await place([-2.36, 2.73])
  await use('radio')
  await step(2.35)
  await page.locator('.keeper-voice').waitFor({ timeout: 3000 })
  await screen('d1-ruth')
  await step(6)
  await wait(/西岸正值/)
  const live = await state()
  await key('j')
  await page.locator('.keeper-notes').waitFor()
  assert.deepEqual(await step(7), live)
  await close()
  assert.ok((await step(17)).d1_ruth_heard)
  console.log('播報結束')
  await aim('radio')
  await button('重聽晚間播報').waitFor({ timeout: 3200 })
  await key('b')
  assert.ok((await step(1)).radioAt > 0)
  await use('radio')
  assert.equal((await step()).radioAt, -1)
  await place('西窗餐桌')
  await rest('21:54')
  await page.getByRole('button', { name: '向末班渡輪回燈' }).waitFor({ timeout: 5000 })
  await place([-9.217, 4.777])
  await toggle(4)
  const sent = await state()
  assert.ok(sent.sentAt > 0 && sent.lamp && !sent.d1_reply_seen)
  assert.equal((await step(2)).answerAt, -1)
  await place('西窗餐桌')
  const reply = await step(1.15)
  assert.ok(reply.firstPulse && !reply.secondPulse)
  await screen('d1-answer')
  await modes()
  await savedAgain('船窗第一下')
  const first = await state()
  await key('Escape')
  await button('繼續遊戲').waitFor()
  assert.deepEqual(await step(3), first)
  await button('繼續遊戲').click()
  await page.locator('.watch-hud').waitFor()
  await use('tides')
  await button('翻面').waitFor()
  assert.equal((await step(14)).minutes, first.minutes)
  await button('放回原處').click()
  await place('西窗餐桌')
  const seen = await step(1.6)
  assert.ok(seen.d1_reply_seen && !seen.d1_title_shown)
  await step(3.28)
  await page.locator('.keeper-title').waitFor({ timeout: 3500 })
  await screen('d1-title')
  await modes()
  await savedAgain('片名浮現')
  await step(5)
  assert.ok((await state()).d1_title_shown)
  assert.equal(await page.locator('.keeper-title').count(), 0)
  assert.match(await book(), /一扇窗回我了/)
  await screen('d1-diary')
  await close()
  const dawn = await sleep()
  assert.equal(dawn.storyDay, 2)
  assert.equal(dawn.minutes, 1830)
  await modes()
  await savedAgain('隔晨')
  assert.ok(!(await state()).d1_kettle_moved)
  assert.equal((await save()).events.filter((e) => e.id === 'reply').length, 1)
  console.log('手動回燈、未挪壺、短波播報和隔晨通過')

  // 同一份 21:39 的正常存檔，由 game.enter 另走兩種次序，不直接變更生活旗標。
  async function rewind() {
    await page.evaluate((save) => {
      const { game, e, calls } = window.watch
      game.enter(e, save)
      calls.length = 0
    }, beforeBroadcast)
    await place('西窗餐桌')
  }
  await rewind()
  await step(2.35)
  await wait(/起居室的收音機亮起報時燈/)
  assert.equal((await state()).radioAt, -1)
  await place([-2.36, 2.73])
  await aim('radio')
  await screen('d1-standby')
  await use('radio')
  assert.ok((await step(1.5)).radioAt > 0)
  await use('radio')
  const missed = await sleep()
  assert.ok(!missed.d1_reply_seen && missed.missedAt > 0)
  const blank = await book()
  assert.match(blank, /沒趕上/)
  assert.doesNotMatch(blank, /一扇窗回我了/)
  await close()
  await rewind()
  await rest('21:48', true)
  await step(13)
  await place([-9.217, 4.777])
  await aim('stoveLight')
  await button('向末班渡輪回燈').waitFor()
  await key('b')
  assert.ok((await step(0.9)).autoAt > 0)
  await modes()
  const away = await step(19)
  assert.ok(away.sentAt > 0 && away.lamp && away.answerAt < 0 && !away.d1_reply_seen)
  assert.ok((await sleep()).missedTurn)
  assert.match(await book(), /沒看清海那頭/)
  await close()
  await place('西窗餐桌')
  await rest('22:06')
  await place('西窗餐桌')
  await step(1.95)
  await key('b')
  await step(2.6)
  const end = await step(11.5)
  assert.ok(end.d1_title_shown && end.d1_reply_seen)
  const caught = await book()
  assert.match(caught, /沒看清海那頭/)
  assert.match(caught, /一扇窗回我了/)
  await close()
  await sleep()
  await place('西窗餐桌')
  await rest('22:00')
  await place('西窗餐桌')
  await key('b')
  await step(14)
  const calls = await page.evaluate(() => window.watch.calls)
  assert.equal(calls.filter((k) => k === 'chord').length, 1)
  assert.equal((await save()).events.filter((e) => e.id === 'reply').length, 1)
  console.log('關機報時、直接睡、背對窗漏看、隔天 22:06 補看、第三晚不重播均通過')
  // 之前會在第一下後掠過兩扇西窗之間的直柱，第二下被遮住。
  for (const [time, z] of [
    ['22:00', 3.66],
    ['22:03', 3.72],
  ]) {
    await rewind()
    await rest(time)
    await place([-11.27, z])
    await page.evaluate((z) => {
      const { s, step } = window.watch
      s.stage.camera.lookAt(-13, 11.57, z)
      step(0)
    }, z)
    await button('向末班渡輪回燈').click()
    const both = await step(22)
    assert.ok(both.firstPulse && both.secondPulse && both.d1_reply_seen, '西窗中柱遮到回燈 ' + time)
  }
  console.log('西窗中柱兩側的回光均看得見')
}
