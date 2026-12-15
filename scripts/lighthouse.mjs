// 固定物理步長實走全程，只在幾個站點提交畫面。部署版本的真實按鍵與觸控見 tests。
import { chromium } from '@playwright/test'
import { createServer } from 'vite'
import { launchOptions } from './browser.mjs'

const server = await createServer({
  server: { host: '127.0.0.1', port: 4193, open: false, watch: null, hmr: false },
})
await server.listen()
const browser = await chromium.launch(launchOptions)
try {
  const touch = process.argv.includes('--touch')
  const page = await browser.newPage({
    viewport: { width: 720, height: 420 },
    hasTouch: touch,
    isMobile: touch,
  })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('response', (r) => {
    if (r.status() >= 400) errors.push(r.url())
  })
  page.on('console', (msg) => {
    if (msg.type() === 'error' || /GL_INVALID_|WebGL: INVALID_/.test(msg.text())) errors.push(msg.text())
    if (msg.text().startsWith('島上 ')) console.log(msg.text())
  })
  await page.goto(server.resolvedUrls.local[0])
  if (process.argv.includes('--menu')) {
    const { checkMenu } = await import('./lighthouse-menu.mjs')
    await checkMenu(page)
    if (errors.length) throw Error(errors.join('\n'))
  } else if (process.argv.includes('--story')) {
    const { firstWatch } = await import('./lighthouse-story.mjs')
    await firstWatch(page, process.argv.includes('--stills'))
    if (errors.length) throw Error(errors.join('\n'))
  } else if (touch || process.argv.includes('--keys')) {
    const { walkRoute } = await import('./lighthouse-touch.mjs')
    await walkRoute(page, touch)
    if (errors.length) throw Error(errors.join('\n'))
  } else {
    const logic = process.argv.includes('--logic')
    if (!logic)
      console.table(
        await page.evaluate(async () => (await import('/scripts/lighthouse-sound.mjs')).checkSound()),
      )
    const result = await page.evaluate(async (logic) => {
      const { Studio } = await import('/src/engine/studio.ts')
      const { configure } = await import('/src/store.ts')
      const { byId } = await import('/src/catalog.ts')
      const { route, ascent, house, hill, tau } = await import('/src/works/lighthouse/island.ts')
      const { atAngle, summit } = await import('/src/works/lighthouse/site.ts')
      const { minutesPerSecond, coffeeName, isSave } = await import('/src/works/lighthouse/life.ts')
      configure({ quality: 'low', motion: false, shadow: 0, filter: 1, density: 0.65 })
      const c = document.createElement('canvas')
      c.style.cssText = 'width:720px;height:420px;position:fixed;top:0;left:0'
      document.body.append(c)
      const controller = new AbortController()
      const s = await Studio.open(
        byId('lighthouse'),
        c,
        controller.signal,
        () => {},
        () => {},
      )
      s.suspended = true
      const { checkBeacon } = await import('/scripts/lighthouse-beacon.mjs')
      checkBeacon(s.stage)
      s.setMode('walk')
      const { camera, art } = s.stage
      const e = s.explorer,
        { player, world } = e,
        p = player.feet
      const renders = []
      let time = 0,
        steps = 0,
        travel = 0,
        level = hill,
        reached = 0
      const state = () => world.game.save().values
      const assert = (ok, note) => {
        if (!ok)
          throw Error(note + '。位置 ' + JSON.stringify(p) + '，所在 ' + e.zone + '，焦點 ' + e.label)
      }
      const checkPanes = (name, exposed) => {
        const panes = s.stage.scene
          .getObjectByName(name)
          .children.filter((o) => o.material?.isMeshStandardMaterial && o.material.transparent)
        assert(panes.length > 0, name + ' 缺少玻璃')
        for (const pane of panes)
          assert(
            (pane.material.customProgramCacheKey() === 'islandRain') === exposed,
            name + ' 雨滴設定錯誤',
          )
      }
      checkPanes('工具間・杉木搭接板與鋅皮頂', true)
      checkPanes('工具間・正等著換玻璃的窗框', false)
      const checked = new Set()
      s.stage.scene.traverse((o) => {
        if (!o.geometry || checked.has(o.geometry)) return
        checked.add(o.geometry)
        for (const [key, a] of Object.entries(o.geometry.attributes)) {
          assert(a.array.every(Number.isFinite), '頂點資料異常 ' + (o.name || o.parent.name) + ' ' + key)
        }
      })
      player.onRecover = () => assert(false, '行走過程不應觸發安全回位')
      const step = (dt = 0.05) => {
        const { x, y, z } = p
        e.step(dt, true)
        time += dt
        art.tick({ camera, time, dt })
        travel += Math.hypot(p.x - x, p.z - z)
        assert(Math.hypot(p.x - x, p.z - z) <= 0.253 && Math.abs(p.y - y) < 0.29, '單步移動過大')
        if (p.y > level + 0.1) {
          level = p.y
          reached++
        }
        steps++
      }
      const still = (n = 24) => {
        for (let i = 0; i < n; i++) step()
      }
      const capture = (title) => {
        assert(camera.matrixWorld.elements.every(Number.isFinite), '相機姿態異常')
        s.stage.scene.updateMatrixWorld(true)
        s.stage.scene.traverse((o) =>
          assert(o.matrixWorld.elements.every(Number.isFinite), '姿態異常 ' + o.name),
        )
        s.renderer.info.reset()
        if (!logic) s.renderer.render(s.stage.scene, camera)
        const { calls, triangles } = s.renderer.info.render
        renders.push({ title, zone: e.zone, y: p.y, calls, triangles })
        console.log(
          '島上 ' + title + '  ' + JSON.stringify(p) + '  ' + state().minutes.toFixed(2) + ' 分鐘',
        )
      }
      const look = ([x, y, z]) => {
        camera.lookAt(x, y, z)
        camera.updateMatrixWorld()
        step(0)
      }
      const go = (x, z, stick = false) => {
        for (let j = 0; j < 600; j++) {
          const d = Math.hypot(x - p.x, z - p.z)
          if (d < 0.08) {
            s.controls.down.delete('KeyW')
            s.controls.stick.y = 0
            player.stop()
            return
          }
          camera.rotation.set(-0.16, Math.atan2(p.x - x, p.z - z), 0, 'YXZ')
          if (stick) s.controls.stick.y = 1
          else s.controls.down.add('KeyW')
          step()
        }
        assert(false, '前往 ' + x + ',' + z + ' 時卡住')
      }
      const aim = (id) => {
        const item = world.encounters.find((task) => task.id === id)
        assert(item, '找不到 ' + id)
        look(typeof item.at === 'function' ? item.at() : item.at)
        assert(e.focused?.id === id, '無法瞄準 ' + id)
      }
      const act = (id, key = id) => {
        aim(id)
        const before = state()[key]
        e.activate()
        still()
        assert(state()[key] !== before, id + ' 沒有改變')
        assert(isSave(world.game.save()), id + ' 存檔格式不符')
      }
      const read = (id) => {
        aim(id)
        const start = state().minutes
        e.activate()
        assert(e.inspection, '無法閱讀 ' + id)
        e.inspection.rotate(Math.PI, 0)
        e.inspection.magnify(1.33)
        still()
        assert(start === state().minutes, '閱讀時時間流逝')
        e.putBack()
        still()
      }
      async function comparePhoto() {
        const old = world.game.save()
        const oldPose = e.pose
        s.setMode('orbit')
        s.setMode('fly')
        camera.position.set(-42, 29.7, 36)
        camera.lookAt(-1, 16.3, -12.8)
        s.rig.sync()
        art.restore({ ...art.state(), hour: 0, sky: 3, mist: 56, wind: 70 })
        s.act(art.actions.find((a) => a.id === 'lamp'))
        s.beginPhoto()
        let shot = s.photo.snapshot()
        if (!logic) {
          const { savePhoto, getRecord, getOriginal } = await import('/src/photo/library.ts')
          s.photo.update({ size: 'custom', edge: 384, samples: 1 })
          const photo = await s.photo.capture(() => {})
          s.suspended = true
          await savePhoto(photo)
          const record = await getRecord(photo.id)
          const file = await getOriginal(photo.id)
          const image = await createImageBitmap(file)
          assert(image.width === 384 && image.height === record.height, '照片輸出尺寸錯誤')
          console.log('島上 西窗熱杯，空中拍照 ' + image.width + ' × ' + image.height + '，從相簿重開')
          image.close()
          shot = record.shot
        }
        assert(
          shot.scene.hour === 0 && shot.scene.sky === 3 && shot.scene.lamp !== old.values.lamp,
          '預覽沒有改變天氣或燈光',
        )
        s.endPhoto()
        s.beginPhoto(shot)
        s.endPhoto()
        s.setMode('walk')
        step(0)
        assert(JSON.stringify(old) === JSON.stringify(world.game.save()), '攝影或重拍污染生活進度')
        for (const k of ['x', 'y', 'z', 'yaw', 'pitch'])
          assert(Math.abs(oldPose[k] - e.pose[k]) < 1e-6, '返回站位或朝向不同 ' + k)
        assert(e.save(), '切換後未能儲存')
      }
      step()
      capture('碼頭')
      go(0, 69.22)
      read('owen')
      act('dockKey', 'key')
      act('supply', 'collected')
      go(0, 54)
      for (let z = 53; z >= 11; z--) go(route(z), z, z < 32)
      go(-6, 8.22)
      act('front')
      go(-6, 4.6)
      assert(p.y === house, '地面高度錯誤')
      act('front')
      go(-4.868, 5.105)
      act('key')
      assert(!state().key && state().d1_door_unlocked, '掛回鑰匙後又上鎖')
      act('key')
      go(-6, 4.6)
      go(-8, 4)
      go(-11.27, 3.66)
      act('west', 'window')
      read('tides')
      act('kettle', 'kettleSpot')
      capture('西窗')
      go(-9.217, 4.777)
      act('coffee', 'burner')
      look([-9.217, 11.7, 1.18])
      assert(
        !state().burner && state().coffee < 0 && !state().carrying && !state().cup,
        '轉身取消沖煮後物件未歸位',
      )
      act('coffee', 'burner')
      s.togglePaused()
      const t = state().minutes
      still()
      assert(t === state().minutes && state().burner, '暫停未生效')
      s.togglePaused()
      still(62)
      assert(coffeeName(state()) === '熱咖啡', '沒有泡好熱飲')
      act('cup', 'carrying')
      go(-11.27, 3.66)
      act('place.table', 'carrying')
      assert(state().cup === 1, '杯子未放上餐桌')
      await comparePhoto()
      assert(coffeeName(state()) === '熱咖啡', '攝影後熱飲溫度錯誤')
      const untilSunset = (1060 - state().minutes) / minutesPerSecond
      art.tick({ camera, time: time + untilSunset, dt: untilSunset })
      go(-8, 4)
      go(-6, 4.6)
      act('lamp')
      act('front')
      go(-6, 11)
      go(2, 11)
      go(2, 14.8)
      go(6, 14.8)
      act('shed')
      go(6, 11.42)
      assert(e.zone === '工具間', '未進入工具間')
      go(6, 15)
      go(2, 15)
      go(2, 5)
      go(11, 5)
      act('glasshouse')
      go(11, 0)
      assert(e.zone === '溫室', '未進入溫室')
      go(11.961, 1.54)
      act('can', 'pail')
      go(10.251, 0.141)
      act('water.tomatoes', 'tomatoes')
      go(11.961, 1.54)
      act('can', 'pail')
      go(11, 5)
      go(4, 5)
      go(4, -5)
      for (let z = -6; z >= -28; z--) go(ascent(z), z)
      go(6, -28.832)
      act('tower')
      const turn = (i, r = 2.16, n = 72) => {
        const { x, z } = atAngle((i * tau) / n, r)
        go(x, z, true)
      }
      turn(0)
      capture('塔門')
      for (let i = 1; i <= 288; i++) {
        turn(i)
        if (i === 210) read('watchCopy')
        if (i === 105) {
          const y = p.y
          for (let j = 104; j >= 96; j--) turn(j)
          for (let j = 97; j <= 105; j++) turn(j)
          assert(Math.abs(y - p.y) < 0.19, '中途轉身樓層錯誤')
        }
        if (i % 72 === 0) assert(p.y === hill + (i / 72) * 4.5, '螺旋梯樓層錯誤')
      }
      assert(p.y === summit && reached === 100, '共登上 ' + reached + ' 階')
      act('beacon')
      capture('開啟塔燈')
      act('balcony')
      turn(0, 3.95)
      for (let i = 1; i <= 60; i++) turn(i, 3.95, 60)
      look([-11.75, 11.7, -2.5])
      capture('平台')
      turn(0)
      for (let i = 287; i >= 0; i--) turn(i)
      assert(p.y === hill, '沒有回到底層')
      go(6, -28)
      for (let z = -27; z <= -6; z++) go(ascent(z), z)
      go(4, 5)
      go(2, 11)
      go(-6, 11)
      go(-4.89, 7.77)
      read('post')
      go(-6, 8.22)
      go(-6, 4.6)
      assert(p.y === house, '沒有返回小屋')
      act('front')
      act('lamp')
      go(-8, 4)
      go(-11.27, 3.66)
      assert(coffeeName(state()) === '涼咖啡' && state().cup === 1, '回家時杯子位置或冷熱錯誤')
      act('cup', 'carrying')
      act('place.sill', 'carrying')
      assert(state().cup === 2 && state().beacon && !state().lamp && state().window, '移杯後開關或位置錯誤')
      go(-11.43, 1.84)
      go(-9.58, 1.88)
      go(-9.58, -0.26)
      read('handover')
      act('drawer')
      aim('log')
      go(-9.58, 1.88)
      go(-5.133, 1.875)
      go(-5.133, -0.678)
      aim('bed')
      capture('回家')
      const evening = { game: world.game.save(), pose: e.pose }
      if (logic) {
        // 額外走一趟：每個檯面放上兩件器物。自己走回去拿另一件，也要能分別取回。
        const counter = [-9.56, 4.81],
          west = [-11.27, 3.66],
          pantry = [-11.447, 0.691],
          sink = [-11.447, -1.097],
          hearth = [-2.364, 2.692],
          bench = [6.125, 10.64]
        const follow = (path) => path.forEach(([x, z]) => go(x, z))
        const carry = (id, name) => {
          act(id, 'carrying')
          assert(state().carrying === (id === 'cup' ? 1 : 2), '拿錯器物 ' + name)
        }
        const both = (name, ...path) => {
          for (const id of ['cup', 'jug']) {
            if (id === 'jug') follow(path.toReversed())
            carry(id, name)
            follow(path)
            act('place.' + name, 'carrying')
          }
          assert(state().cup === state().jug, '兩件器物未放在同一處 ' + name)
          console.log('島上 兩件器物已放在 ' + name)
        }
        follow([[-5.133, 1.875], [-6, 4.6], [-8, 4], counter])
        carry('jug', 'counter')
        go(...west)
        act('place.sill', 'carrying')
        both('table', west)
        both('pantry', west, [-11.43, 1.84], pantry)
        both('sink', pantry, sink)
        both('counter', sink, [-11.447, 1.8], [-9.58, 1.88], counter)
        both('hearth', counter, [-8, 4], [-6, 2.119], [-2.364, 2.117], hearth)
        follow([
          [-2.364, 2.117],
          [-6, 2.119],
          [-6, 4.6],
        ])
        act('front')
        follow([[-6, 2.119], [-2.364, 2.117], hearth])
        both(
          'bench',
          hearth,
          [-2.364, 2.117],
          [-6, 2.119],
          [-6, 11],
          [2, 11],
          [2, 14.8],
          [6, 14.8],
          [6, 11.42],
          bench,
        )
        both('sill', bench, [6, 11.42], [6, 14.8], [2, 14.8], [2, 11], [-6, 11], [-6, 4.6], [-8, 4], west)
      }
      controller.abort()
      return { time, travel, steps, reached, renders, evening }
    }, logic)
    if (errors.length) throw Error(errors.join('\n'))
    console.table(result.renders)
    console.log(
      '連續走過 ' +
        result.travel.toFixed(1) +
        ' 公尺，最高第 ' +
        result.reached +
        ' 階，' +
        result.steps +
        ' 次物理更新，模擬 ' +
        result.time.toFixed(1) +
        ' 秒。',
    )
    if (!logic) {
      const { overnight } = await import('./lighthouse-overnight.mjs')
      await overnight(page, result.evening)
      if (errors.length) throw Error(errors.join('\n'))
    }
  }
} finally {
  await browser.close()
  await server.close()
}
