import { test } from 'node:test'
import assert from 'node:assert/strict'
import { pack, unpack, parseJournal } from '../src/backup/format.ts'
import { emptyCollection } from '../src/gallery/personal.ts'
import { defaults } from '../src/settingsData.ts'
import {
  resumeGame,
  saveGame,
  readJournal,
  journalKey,
  previousKey,
  damagedKey,
} from '../src/explore/journal.ts'
import {
  starts,
  advance,
  sleep,
  until,
  isSave,
  restoreLife,
  gameDay,
  coffeeName,
  warmth,
  nextClock,
  minutesPerSecond,
  dateText,
  timeText,
} from '../src/works/lighthouse/life.ts'
import { nextEbb, flood, startWeather } from '../src/works/lighthouse/forecast.ts'
import {
  take,
  stove,
  setDown,
  spots,
  brewing,
  drink,
  water,
  fresh,
} from '../src/works/lighthouse/routine.ts'
import { describe } from '../src/works/lighthouse/logbook.ts'
import { site } from '../src/works/lighthouse/site.ts'
import { Walker } from '../src/explore/physics.ts'

const work = { id: 'lighthouse', version: '1.0.0' }
const key = journalKey(work.id),
  previous = previousKey(work.id)
function memory(t) {
  const items = new Map()
  let fail
  const old = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: {
      getItem: (k) => items.get(k) ?? null,
      setItem(k, v) {
        if (k === fail) throw new DOMException('模擬額度不足', 'QuotaExceededError')
        items.set(k, v)
      },
    },
  })
  t.after(() => {
    if (old) Object.defineProperty(globalThis, 'localStorage', old)
    else delete globalThis.localStorage
  })
  return {
    items,
    block: (k) => {
      fail = k
    },
  }
}
const history = (values = { ...starts }) => ({
  version: work.version,
  scene: {},
  pose: { x: 0, y: 1.62, z: 70.8, yaw: 0, pitch: 0.2 },
  found: ['quay'],
  game: {
    version: 1,
    values,
    notes: ['9 月 1 日  16:20\n浪花打濕了木棧道。'],
    events: [{ id: 'lamp', value: false, at: 980, actor: 'keeper' }],
  },
})
test('海島｜沖煮中取消、單手互斥、跨日放涼、七組放置位置及飲用', () => {
  const l = { ...starts }
  assert.ok(take(l, 'jug'))
  assert.equal(take(l, 'cup'), false)
  assert.equal(stove(l), false)
  assert.equal(setDown(l, 99), false)
  assert.equal(l.carrying, 2)
  assert.ok(setDown(l, 2))
  assert.ok(stove(l))
  advance(l, 2)
  assert.equal(take(l, 'jug'), false)
  assert.ok(isSave(history(l).game))
  assert.ok(stove(l))
  advance(l, 8)
  assert.equal(l.coffee, -1)
  assert.ok(stove(l))
  advance(l, brewing / minutesPerSecond - 0.00001)
  assert.equal(coffeeName(l), '空杯')
  assert.ok(l.burner)
  advance(l, 0.00001)
  assert.equal(coffeeName(l), '熱咖啡')
  assert.equal(stove(l), false)
  for (let i = 0; i < spots.length; i++) {
    assert.ok(take(l, 'cup'))
    assert.ok(setDown(l, i))
    assert.equal(l.cup, i)
    assert.equal(l.jug, 2)
    assert.ok(isSave(history(l).game))
  }
  advance(l, 46)
  assert.equal(coffeeName(l), '溫咖啡')
  const when = l.coffee
  sleep(l)
  assert.equal(l.minutes, 1830)
  assert.equal(l.coffee, when)
  assert.equal(warmth(l), 0)
  assert.equal(coffeeName(l), '涼咖啡')
  assert.ok(take(l, 'cup'))
  assert.ok(drink(l))
  assert.equal(drink(l), false)
  assert.equal(l.lastDrink, l.minutes)
  assert.equal(coffeeName(l), '空杯')
  assert.ok(setDown(l))
  assert.equal(l.cup, spots.length - 1)
  assert.equal(stove(l), false)
  assert.ok(take(l, 'cup'))
  assert.ok(stove(l))
  assert.equal(l.cup, 0)
  assert.equal(l.carrying, 0)
  assert.ok(isSave(history(l).game))
})
test('海島｜下一次低潮、跨午夜、種子與室內外菜圃', () => {
  const l = { ...starts }
  assert.equal(nextClock(980, 390), 1830)
  assert.equal(nextClock(1440, 390), 1830)
  assert.equal(nextClock(390, 390), 1830)
  for (let i = 980; i < 50000; i += 58) {
    const t = nextEbb(i)
    assert.ok(t > i && t - i < 800 && flood(t) <= flood(t - 1) && flood(t) <= flood(t + 1))
  }
  assert.equal(water(l, 'tomatoes'), false)
  l.pail = true
  assert.equal(take(l, 'cup'), false)
  assert.equal(stove(l), false)
  assert.ok(water(l, 'tomatoes'))
  assert.ok(water(l, 'cabbage'))
  assert.equal(water(l, 'cabbage'), false)
  assert.equal(fresh(l, 'carrots'), false)
  assert.ok(fresh({ ...l, weather: 4 }, 'carrots'))
  assert.equal(fresh({ ...l, weather: 4 }, 'herbs'), false)
  assert.equal(fresh({ ...l, lastRain: 980 }, 'beets'), true)
  until(l, 1)
  assert.ok(fresh(l, 'tomatoes'))
  sleep(l)
  assert.equal(fresh(l, 'tomatoes'), false)
  assert.ok(isSave(history(l).game))
})
test('海島｜連續一年泡咖啡、睡眠、等待補給與讀檔，不偏離原先的預報和潮汐', () => {
  for (const seed of [0, 1, 2, 6, 31, 8339, 0x80000000, 0xffffffff]) {
    const life = { ...starts }
    startWeather(life, seed)
    const baseline = { ...life }
    for (let day = 1; day <= 366; day++) {
      assert.equal(gameDay(life), day)
      if (day > 1) {
        assert.equal(coffeeName(life), '涼咖啡')
        assert.ok(take(life, 'cup') && drink(life) && setDown(life, 0))
      }
      assert.ok(stove(life))
      advance(life, 3.5)
      const hot = JSON.parse(JSON.stringify(history(life).game))
      assert.ok(isSave(hot))
      restoreLife(life, hot.values)
      assert.equal(coffeeName(life), '熱咖啡')
      assert.ok(take(life, 'cup') && setDown(life, day % spots.length))
      advance(life, 37 / minutesPerSecond)
      assert.equal(warmth(life), 0)
      const ebb = nextEbb(life.minutes)
      assert.ok(flood(ebb) < -0.4 && flood(ebb - 1) > flood(ebb) && flood(ebb + 1) >= flood(ebb))
      sleep(life)
      until(life, 540)
      until(life, starts.minutes)
      const data = JSON.parse(JSON.stringify({ version: 1, values: life, notes: [] }))
      assert.ok(isSave(data))
      restoreLife(life, data.values)
      advance(baseline, 1440 / minutesPerSecond)
      for (const k of [
        'minutes',
        'frontIndex',
        'weather',
        'nextWeather',
        'windRun',
        'changeAt',
        'due',
        'delivery',
      ])
        assert.equal(life[k], baseline[k], k)
    }
  }
})
test('海島｜重複讀檔、不同作品版號沿用相容格式、損壞自動回上一份', (t) => {
  const { items } = memory(t)
  const prior = history()
  prior.version = '0.9.0'
  items.set(key, JSON.stringify(prior))
  assert.deepEqual(resumeGame(work, isSave).entry, prior)
  const next = history({ ...starts, lamp: true })
  saveGame(work, next, isSave)
  saveGame(work, next, isSave)
  assert.deepEqual(readJournal(work, true), prior)
  assert.deepEqual(resumeGame(work, isSave), { entry: next })
  for (const invalid of [
    '{bad json',
    JSON.stringify(history({ ...starts, cup: 99 })),
    JSON.stringify({ ...next, game: { ...next.game, version: 8 } }),
  ]) {
    items.set(key, invalid)
    assert.deepEqual(resumeGame(work, isSave).entry, prior)
    saveGame(work, next, isSave)
    assert.equal(JSON.parse(items.get(damagedKey(work.id))).current, invalid)
    assert.deepEqual(readJournal(work, true), prior)
  }
  items.set(previous, 'false')
  items.set(key, '?')
  assert.equal(resumeGame(work, isSave).entry, undefined)
  assert.ok(resumeGame(work, isSave).message)
  saveGame(work, history(), isSave)
  assert.deepEqual(JSON.parse(items.get(damagedKey(work.id))), { current: '?', previous: 'false' })
  assert.deepEqual(resumeGame(work, isSave).entry, history())
})
test('海島｜備份欄或目前進度寫入時儲存額滿，原檔可繼續讀取', (t) => {
  const { block } = memory(t)
  const first = history()
  const second = history({ ...starts, front: true })
  saveGame(work, first, isSave)
  for (const k of [previous, key]) {
    block(k)
    assert.throws(() => saveGame(work, second, isSave), { name: 'QuotaExceededError' })
    assert.deepEqual(resumeGame(work, isSave).entry, first)
  }
  block()
  saveGame(work, second, isSave)
  assert.deepEqual(resumeGame(work, isSave).entry, second)
  assert.deepEqual(readJournal(work, true), first)
})
async function roundTrip(entry) {
  const blob = await pack({
    created: Date.now(),
    settings: defaults,
    collection: emptyCollection,
    journals: { lighthouse: entry },
    photos: [],
    bookmarks: [],
    covers: [],
  })
  return (await unpack(blob)).journals.lighthouse
}
test('海島｜日記與操作事件隨 Studio 備份往返，不混進鏡位純量', async () => {
  const entry = history()
  assert.equal(describe(entry.game.events[0]), '關掉廚房燈')
  for (const id of ['constructor', 'read.__proto__', 'cup.new', 'door.toString', 'door.front.unknown'])
    assert.equal(describe({ ...entry.game.events[0], id }), undefined)
  const copy = await roundTrip(entry)
  assert.deepEqual(copy, entry)
  assert.ok(isSave(copy.game))
  assert.deepEqual(copy.scene, {})
  for (const events of [
    [{ id: 'bad id' }],
    [{ id: 'lamp', at: 1, actor: 'keeper', value: 'true' }],
    null,
  ]) {
    assert.throws(() => parseJournal({ ...entry, game: { ...entry.game, events } }))
  }
  for (const values of [
    { minutes: 0 },
    { cup: -1 },
    { pail: true, carrying: 1 },
    { burner: true },
    { changeAt: 979 },
    { weather: -1 },
    { nextWeather: 6 },
    { since: 1001 },
    { lastDrink: 1234 },
    { elapsed: NaN },
    { seed: -1 },
    { coffee: 1200 },
  ]) {
    assert.ok(!isSave(history({ ...starts, ...values }).game), JSON.stringify(values))
  }
})
test('海島｜500 則長日記和 128 筆操作可完整備份，最新一份損壞時保留全部日記', async (t) => {
  const { items } = memory(t)
  const entry = history()
  const { game } = entry
  const l = game.values
  startWeather(l, 0xffffffff)
  game.events = []
  game.notes = Array.from({ length: 500 }, (_, i) => {
    advance(l, 1440 / minutesPerSecond)
    game.events.push({ id: 'entry', value: i + 1, actor: 'keeper', at: l.minutes })
    const body = ('第' + (i + 1) + '則。🌊\n' + '海風吹起了桌巾。'.repeat(128)).slice(0, 1000)
    return dateText(l.minutes) + '  ' + timeText(l.minutes) + '\n' + body
  })
  game.events = game.events.slice(-128)
  const copy = await roundTrip(entry)
  assert.deepEqual(copy, entry)
  assert.ok(isSave(copy.game))
  assert.throws(() => parseJournal({ ...entry, game: { ...game, notes: [...game.notes, '額外一則'] } }))
  saveGame(work, entry, isSave)
  advance(copy.game.values, 1)
  saveGame(work, copy, isSave)
  assert.deepEqual(readJournal(work, true), entry)
  items.set(key, '{broken')
  assert.deepEqual(resumeGame(work, isSave).entry, entry)
})
test('海島｜舊站位壓在門板上，先找同樓層附近落點', () => {
  const { world } = site({ ...starts }, () => 0)
  const player = new Walker(world)
  const p = { x: -6, y: 10.16, z: 6.5 }
  assert.equal(player.place(p), false)
  assert.ok(player.placeNearby(p))
  assert.ok(player.canStand(player.feet))
  assert.ok(Math.hypot(p.x - player.feet.x, p.z - player.feet.z) < 0.61)
})

test('海島｜同一位置開窗、關窗和開門，海風、雨聲與室內外高頻改變', async () => {
  const { exposure, soundSources, signal } = await import('../src/works/lighthouse/sound.ts')
  const l = { ...starts }
  const kitchen = { x: -11.27, y: 11.78, z: 3.66 },
    port = { x: -6, y: 11.71, z: 5.8 }
  const shore = { x: 0, y: 3.24, z: 70.8 },
    tower = { x: 6, y: 38.62, z: -31.8 }
  const sources = soundSources(l)
  const [waves] = sources.filter((s) => s.type === 'surf'),
    rain = sources.find((s) => s.type === 'rain')
  assert.equal(exposure(l, shore), 1)
  const closed = waves.gain(kitchen)
  assert.ok(closed < waves.gain(shore) * 0.16)
  assert.equal(rain.gain(kitchen), 0)
  l.minutes = 1000
  l.prior = l.weather = 4
  assert.ok(signal(l) > 0.97)
  const low = waves.cutoff(kitchen)
  const muffled = rain.gain(kitchen)
  assert.ok(muffled > 0.01)
  l.window = true
  assert.ok(waves.cutoff(kitchen) > low * 2)
  assert.ok(rain.gain(kitchen) > muffled * 1.8)
  l.window = false
  l.front = true
  assert.ok(exposure(l, port) > exposure(l, kitchen) * 2)
  const shut = exposure(l, tower)
  l.balcony = true
  assert.ok(exposure(l, tower) > shut * 2)
  for (const point of [tower, port, kitchen, shore])
    for (const s of sources) {
      assert.ok(s.gain(point) >= 0 && Number.isFinite(s.gain(point)), s.type)
      if (s.cutoff) assert.ok(s.cutoff(point) > 0)
    }
})
