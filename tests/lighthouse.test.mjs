import { test } from 'node:test'
import assert from 'node:assert/strict'
import { site, atAngle, summit, portals } from '../src/works/lighthouse/site.ts'
import { route, ascent, house, hill, ground, tau } from '../src/works/lighthouse/island.ts'
import {
  starts,
  advance,
  minutesPerSecond,
  restoreLife,
  isSave,
  gameDay,
  sleep,
  until,
} from '../src/works/lighthouse/life.ts'
import { forecast, flood, passage, startWeather } from '../src/works/lighthouse/forecast.ts'
import { Walker } from '../src/explore/physics.ts'
function expedition(water = () => 0.57) {
  const life = { ...starts }
  const { world, leaves, trackCoast } = site(life, water)
  const walker = new Walker(world)
  walker.onRecover = () => assert.fail('行走途中發生回位')
  const p = walker.feet
  const go = (x, z, delta = 0.06) => {
    for (let i = 0; i < 1200; i++) {
      const distance = Math.hypot(x - p.x, z - p.z)
      if (distance < delta) {
        walker.stop()
        return
      }
      walker.step(1 / 50, {
        right: 0,
        forward: 1,
        yaw: Math.atan2(p.x - x, p.z - z),
        sprint: false,
        crouch: false,
        speed: distance < 0.3 ? 0.57 : 1,
        bob: 0,
      })
    }
    assert.fail('無法到達 ' + [x, z] + '，停在 ' + JSON.stringify(p))
  }
  const open = (id, state = true) => {
    const door = leaves.find((d) => d.id === id)
    life[id] = state
    for (let i = 0; i < 40; i++) door.step(0.04, p)
    assert.equal(door.amount, Number(state), '門扇被卡住 ' + id)
  }
  return { p, go, open, walker, world, leaves, life, trackCoast }
}
test('海島｜從紅門下到潮池、走進西灣海蝕洞，再沿反光鈕走回家', () => {
  const { walker, go, world } = expedition(() => -0.249)
  assert.ok(walker.place(world.places.find((q) => q.name === '紅門前廊').pose))
  const trail = [
    [-6, 10.99],
    [-14.99, 10.017],
    [-19, 6],
    [-31, 4],
    [-36.64, 3.762],
    [-38.24, 3.188],
    [-40.34, 2.18],
    [-40.34, -3.78],
  ]
  for (const [x, z] of trail) go(x, z)
  assert.equal(walker.floor.zone, '海蝕洞')
  for (const [x, z] of trail.reverse()) go(x, z)
  go(-6, 8)
  assert.equal(walker.floor.zone, '前廊')
})
test('海島｜漲潮時從碼頭沿石牆上坡，進小屋與兩座附屬建築', () => {
  const { walker, go, p, open, world } = expedition()
  for (const { name, pose } of world.places) assert.ok(walker.canStand(pose), name)
  go(0, 54)
  for (let z = 53; z >= 11; z--) go(route(z), z)
  go(-6, 8.22)
  open('front')
  go(-6, 4.6)
  assert.equal(p.y, house)
  go(-6, 8.22)
  open('front', false)
  go(-6, 11)
  go(2, 11)
  go(2, 14.74)
  go(6, 14.74)
  open('shed')
  go(6, 11.45)
  assert.equal(walker.floor.zone, '工具間')
  go(6, 15)
  go(2, 15)
  go(2, 5)
  go(11, 5)
  open('glasshouse')
  go(11, 0)
  assert.equal(walker.floor.zone, '溫室')
})
test('海島｜北崖四圈共一百階，出平台環行一周，讀檔後下樓', () => {
  const { walker, go, p, open, world } = expedition()
  assert.ok(walker.place(world.places.find((q) => q.name === '溫室門前').pose))
  go(4, 5)
  go(4, -5)
  for (let z = -6; z >= -28; z--) go(ascent(z), z)
  assert.ok(Math.abs(p.y - hill) < 0.01)
  open('tower')
  const arrive = (a, r = 2.16) => {
    const { x, z } = atAngle(a, r)
    go(x, z)
  }
  arrive(0)
  for (let i = 1; i <= 4 * 72; i++) {
    arrive((i * tau) / 72)
    if (i % 72 === 0) {
      const y = hill + (4.5 * i) / 72
      assert.equal(p.y, y)
      // 四圈的平面座標相同，載回安全位置要以腳底高度辨別是哪一層。
      assert.ok(walker.place(JSON.parse(JSON.stringify(walker.safe))))
      assert.equal(p.y, y)
    }
    if (i % 38 === 0) assert.ok(walker.canStand(walker.safe))
  }
  assert.equal(p.y, summit)
  open('balcony')
  arrive(0, 3.92)
  for (let i = 1; i <= 60; i++) arrive((i * tau) / 60, 3.92)
  assert.equal(walker.floor.zone, '環形平台')
  assert.ok(walker.place(walker.safe))
  arrive(0)
  for (let i = 4 * 72 - 1; i >= 0; i--) arrive((i * tau) / 72)
  assert.equal(p.y, hill)
  go(6, -28)
  assert.equal(p.y, hill)
})
test('海島｜半開門碰撞、動態門柄與關門時的站位保護', () => {
  const { walker, leaves, life } = expedition()
  const front = leaves.find((s) => s.id === 'front')
  const { x, z } = portals.front
  front.sync(0.54)
  assert.ok(front.slab.rotation > 0 && front.slab.z < z)
  front.sync(1)
  assert.ok(walker.place({ x, y: house, z: z - 0.35 }))
  life.front = false
  for (let i = 0; i < 60; i++) front.step(0.04, walker.feet)
  assert.equal(life.front, true)
  assert.ok(walker.canStand(walker.safe))
})
test('海島｜西窗可見航線，塔頂與碼頭視線不被山坡阻擋', () => {
  for (const [a, b] of [
    [
      [-12.6, 11.52, 3.6],
      [-90, 2.9, 4],
    ],
    [
      [0, 3.24, 70.8],
      [6, 38, -34],
    ],
    [
      [6, 38.62, -30],
      [-6, 13, 2],
    ],
  ]) {
    for (let i = 0; i <= 200; i++) {
      const [x, y, z] = a.map((v, j) => v + ((b[j] - v) * i) / 200)
      assert.ok(ground(x, z) < y, '山坡遮擋 ' + [x, y, z])
    }
  }
})

test('海島｜書桌、臥室、盥洗間與水槽可走到，門扇避開人和家具', () => {
  const { walker, go, world, open } = expedition()
  assert.ok(walker.place(world.places.find((t) => t.name === '紅門前廊').pose))
  open('front')
  go(-6, 4.53)
  go(-6, 1.94)
  go(-9.58, 1.88)
  go(-9.58, -0.26)
  assert.equal(walker.floor.zone, '書房')
  go(-9.58, 1.88)
  go(-11.447, 1.793)
  go(-11.447, -1.097)
  assert.equal(walker.floor.zone, '廚房')
  go(-11.447, 1.803)
  go(-5.133, 1.874)
  go(-5.133, -0.678)
  assert.equal(walker.floor.zone, '臥室')
  go(-5.133, 2.217)
  go(-0.925, 2.226)
  open('bath')
  go(-0.596, 1.86)
  go(-0.596, -0.847)
  assert.equal(walker.floor.zone, '盥洗間')
  go(-0.596, 1.83)
  open('bath', false)
})

const seaWeather = (seed) => {
  const l = { ...starts }
  startWeather(l, seed)
  return l
}
const snapshot = (values) => ({ version: 1, values, notes: [] })
test('海島｜十晝夜的預報、風場與潮位不受輸出頻率、重讀及跨夜影響', () => {
  const direct = seaWeather(84422),
    byStep = { ...direct },
    other = seaWeather(42242)
  const kinds = new Set()
  const save = { ...starts }
  const sequence = (l) => [
    l.frontIndex,
    l.since,
    l.changeAt,
    l.prior,
    l.weather,
    l.nextWeather,
    l.due,
    l.delivery,
    l.lastRain,
    l.windRun,
  ]
  for (let j = 0; j < 600; j++) {
    for (const l of [direct, other]) advance(l, 50)
    for (let i = 0; i < 25; i++) advance(byStep, 2)
    kinds.add(direct.weather)
    assert.ok(isSave(snapshot(byStep)))
    assert.deepEqual(sequence(direct), sequence(byStep))
    restoreLife(save, JSON.parse(JSON.stringify(byStep)))
    assert.deepEqual(save, byStep)
    const a = forecast(save),
      b = forecast(direct)
    assert.ok(Math.abs(a.wind - b.wind) < 1e-5)
    assert.ok(Math.abs(a.rain - b.rain) < 1e-5)
    assert.ok(a.wet >= 0 && a.wet <= 1 && a.rain >= 0 && a.rain <= 1)
    assert.ok(Math.abs(flood(save.minutes)) < 0.578)
  }
  assert.equal(kinds.size, 6)
  assert.notDeepEqual(sequence(other), sequence(direct))
  assert.ok(Math.abs(flood(1439.99) - flood(1440)) < 0.0001)
  assert.ok(Math.abs(passage(1439.99) - passage(1440)) < 0.0001)
  assert.equal(gameDay(byStep), 11)
})
test('海島｜風暴延遲翌朝補給，只收一次，雨後濕痕慢慢消散', () => {
  const l = seaWeather(2)
  sleep(l)
  assert.equal(l.minutes, 1830)
  until(l, 9 * 60)
  assert.equal(l.weather, 5)
  assert.equal(l.delivery, 540)
  assert.equal(l.due, l.changeAt)
  const delayed = l.due
  advance(l, (delayed - l.minutes) / minutesPerSecond)
  assert.equal(l.delivery, delayed)
  l.collected = l.delivery
  advance(l, 10)
  assert.equal(l.collected, l.delivery)
  while (l.weather >= 3) advance(l, (l.changeAt - l.minutes) / minutesPerSecond + 0.01)
  assert.ok(forecast(l).wet > 0.99)
  assert.ok(forecast({ ...l, minutes: l.since + 42 }).wet > 0.1)
  assert.equal(forecast({ ...l, minutes: l.since + 100 }).wet, 0)
})
test('海島｜洞內漲到最高潮位，存檔再回來仍能沿鈕走出，退離後等水退', () => {
  let level = -0.21
  const { go, p, walker, world, trackCoast, life } = expedition(() => level)
  const cave = { x: -40.34, y: ground(-40.34, -3.71), z: -3.71 }
  assert.ok(walker.place(cave))
  trackCoast(p)
  level = 0.577
  assert.equal(life.retreat, true)
  assert.ok(walker.place(walker.safe))
  for (const [x, z] of [
    [-40.34, 1.1],
    [-40.34, 2.19],
    [-38.24, 3.188],
    [-37.21, 3.616],
    [-33, 4],
  ]) {
    go(x, z)
    trackCoast(p)
  }
  assert.equal(life.retreat, false)
  assert.equal(walker.canStand(cave), false)
  assert.equal(world.floor(cave.x, cave.z, cave.y).blocked, true)
  level = -0.114
  assert.equal(walker.canStand(cave), true)
})

test('海島｜觸控沿梯選項逐階移動，快慢步長皆能回到入口', async () => {
  const { stairStep } = await import('../src/works/lighthouse/stairs.ts')
  for (const dt of [1 / 60, 0.048, 0.18]) {
    const { walker, p, world, open } = expedition()
    assert.ok(walker.place(world.places.find((a) => a.name === '北崖塔門').pose))
    open('tower')
    assert.ok(walker.place({ x: 6, y: hill, z: -31.166 }))
    for (const dir of [1, -1]) {
      const visited = new Set([p.y])
      for (let i = 0; i < 3900; i++) {
        const step = stairStep(p, dir, 1)
        if (!step) {
          walker.stop()
          break
        }
        const { x, y, z } = p
        walker.step(dt, { ...step, bob: 0, crouch: false, sprint: false, right: 0 })
        assert.ok(Math.hypot(p.x - x, p.z - z) < dt * 2.54)
        assert.ok((p.y - y) * dir >= -0.001)
        visited.add(p.y)
      }
      assert.equal(p.y, dir > 0 ? summit : hill, JSON.stringify({ p, dt, dir }))
      assert.ok(visited.size > 74)
      assert.ok(Math.abs(p.x - 6) < 0.32)
    }
  }
})

test('海島｜臥房看床、轉向門口、窗外和走出室內時，只略過被遮住的家具與遠景', async () => {
  const { sight } = await import('../src/works/lighthouse/sight.ts')
  const { PerspectiveCamera, Group, Mesh, BoxGeometry, MeshBasicMaterial } = await import('three')
  const zones = sight()
  const camera = new PerspectiveCamera(58, 1.45, 0.04, 720)
  const lamp = new Group(),
    blanket = new Group(),
    soap = new Group(),
    slates = new Group()
  const geometry = new BoxGeometry(1, 1, 1),
    material = new MeshBasicMaterial()
  const meadow = new Mesh(geometry, material)
  meadow.position.set(-5.62, 11.54, -10)
  zones.register(meadow)
  zones.inside(lamp, 'hall')
  zones.inside(blanket, 'bedroom')
  zones.inside(soap, 'bath')
  zones.outside(slates)
  function look(x, y, z, low = true) {
    // 距離分區會在每幀開頭恢復近景組。模擬三個房間都在可見距離內。
    lamp.visible = blanket.visible = soap.visible = true
    camera.lookAt(x, y, z)
    zones.update(camera, low)
    return [lamp, blanket, soap, slates, meadow].map((node) => node.visible)
  }
  camera.position.set(-5.24, 11.77, -0.763)
  assert.deepEqual(look(-3.44, 10.89, -0.814), [false, true, false, false, false])
  assert.deepEqual(look(-5.16, 11.46, 1.01), [true, true, false, false, false])
  assert.deepEqual(look(-5.62, 11.54, -10), [false, true, false, false, true])
  assert.deepEqual(look(-3.44, 10.89, -0.814, false), [true, true, true, true, true])
  camera.position.set(-6, 11.76, 3.4)
  assert.deepEqual(look(-6, 11.57, 6.44), [true, false, false, false, false])
  camera.position.set(1.65, 11.42, 2.1)
  assert.ok(look(-4, 11, 0).every(Boolean))
  geometry.dispose()
  material.dispose()
})
