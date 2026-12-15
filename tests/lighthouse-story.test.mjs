import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  advance,
  starts,
  sleep,
  until,
  isSave,
  loadLife,
  gameDay,
  photoState,
  restoreView,
} from '../src/works/lighthouse/life.ts'
import {
  firstDay,
  readPage,
  watchEntries,
  playBulletin,
  radioLine,
} from '../src/works/lighthouse/firstDay.ts'
import { signal } from '../src/works/lighthouse/sound.ts'
import { conditions, forecast, startWeather, minutesPerSecond } from '../src/works/lighthouse/forecast.ts'
import {
  startAutomatic,
  manualSwitch,
  observe,
  canSend,
  pending,
  replyGlow,
  shipTime,
  crossingRoute,
  secondsSince,
} from '../src/works/lighthouse/crossing.ts'

const snapshot = (values) => ({ version: 2, values, notes: ['保留原有的自由日記'], events: [] })
function resume(l) {
  const save = JSON.parse(JSON.stringify(snapshot(l)))
  assert.ok(isSave(save))
  const result = { ...starts }
  loadLife(result, save)
  assert.deepEqual(result, l)
  return result
}
function tick(l, seconds, looking = true) {
  const changes = []
  for (let i = 0; i < Math.round(seconds * 20); i++) {
    advance(l, 0.05)
    const change = observe(l, 0.05, looking)
    if (change) changes.push(change)
  }
  return changes
}

test('首日｜只遷移舊存檔，紅門不反鎖，鑰匙、杯具和日記仍留在原處', () => {
  const old = { ...starts, front: true, key: true, cup: 2, beacon: true }
  for (const k of Object.keys(firstDay)) delete old[k]
  const save = { ...snapshot(old), version: 1 }
  assert.ok(isSave(save))
  const classic = { ...starts }
  restoreView(classic, old)
  assert.ok(classic.d1_key_taken && classic.key)
  assert.equal(classic.kettleSpot, 1)
  assert.ok(!isSave(snapshot(old)))
  const l = { ...starts }
  loadLife(l, save)
  assert.ok(l.d1_key_taken && l.key && l.d1_door_unlocked && l.front && l.d1_beacon_lit)
  assert.equal(l.kettleSpot, 1)
  assert.equal(l.cup, 2)
  assert.deepEqual(watchEntries(l), [])
  resume(l)
  loadLife(l)
  assert.deepEqual(l, starts)
  for (const invalid of [
    { key: true },
    { front: true },
    { d1_title_shown: true },
    { replyAt: 999 },
    { storyDay: 0 },
    { answerAt: 980 },
    { kettleSpot: 2 },
    { firstPulse: true },
    { d1_ruth_heard: true },
    { platformAt: 980 },
    { missedTurn: true },
    { towerCopy: true },
    { socksWest: true },
    { d1_reply_seen: true, replyAt: 980, titleTime: 0 },
  ])
    assert.ok(!isSave(snapshot({ ...l, ...invalid })))
})

test('首日｜先登塔可讀副本，兩本只記一次，生活日記不依賴最近 128 筆事件', () => {
  const l = { ...starts }
  readPage(l, 'watchCopy')
  advance(l, 13)
  readPage(l, 'handover')
  readPage(l, 'owen')
  const entries = watchEntries(resume(l))
  assert.equal(entries.length, 1)
  assert.match(entries[0].text, /副本/)
  assert.equal(entries[0].at, starts.minutes)
  assert.ok(l.d1_owen_note_read)
})

test('首日｜傍晚班不回應，兩次完整熄亮不限速度，可存檔後接著操作', () => {
  let l = { ...starts }
  until(l, 1160)
  assert.equal(startAutomatic(l), false)
  for (let i = 0; i < 5; i++) manualSwitch(l)
  assert.equal(l.earlyAt, 1160)
  manualSwitch(l)
  assert.equal(l.sentAt, -1)
  until(l, 1314)
  assert.equal(l.blinkStep, 0)
  manualSwitch(l) // 原本沒點燈，先開燈
  assert.equal(l.blinkStep, 0)
  manualSwitch(l)
  manualSwitch(l)
  l = resume(l)
  assert.equal(l.blinkStep, 2)
  until(l, 1326)
  manualSwitch(l)
  manualSwitch(l)
  assert.ok(pending(l) && l.lamp)
  assert.ok(!canSend(l))
  assert.deepEqual(tick(l, 6, false), [])
  assert.equal(l.d1_reply_seen, false)
  assert.deepEqual(tick(l, 1.4), ['answer'])
  assert.ok(l.firstPulse && !l.secondPulse)
  l = resume(l)
  assert.deepEqual(tick(l, 1.3), ['seen'])
  assert.equal(l.d1_title_shown, false)
  l = resume(l)
  assert.deepEqual(tick(l, 3), ['title'])
  l = resume(l)
  assert.deepEqual(tick(l, 6), [])
  assert.equal(watchEntries(l).filter((e) => e.id === 'reply').length, 1)
})

test('首日｜單鍵在 22:06 送出仍完成兩次熄亮，轉身漏看後隔夜再試', () => {
  let l = { ...starts, reduced: true }
  until(l, 1326)
  assert.ok(startAutomatic(l))
  const phases = []
  for (const dt of [0.7, 0.7, 0.7, 0.7]) {
    tick(l, dt)
    phases.push(l.lamp)
    l = resume(l)
  }
  assert.deepEqual(phases, [false, true, false, true])
  assert.deepEqual(tick(l, 2.4), ['answer'])
  assert.ok(l.firstPulse)
  tick(l, 15, false)
  assert.ok(!l.d1_reply_seen)
  sleep(l)
  assert.equal(l.storyDay, 2)
  assert.equal(gameDay(l), 2)
  assert.equal(l.minutes, 1830)
  assert.match(watchEntries(l)[0].text, /沒看清/)
  until(l, 1320)
  assert.ok(startAutomatic(l))
  const changes = tick(l, 14)
  assert.deepEqual(changes, ['answer', 'seen', 'title'])
  assert.equal(replyGlow(l), 0)
  assert.deepEqual(
    watchEntries(resume(l)).map((e) => e.id),
    ['reply', 'missed'],
  )
  sleep(l)
  until(l, 1320)
  assert.ok(startAutomatic(l))
  assert.deepEqual(tick(l, 14), ['answer'])
  assert.equal(gameDay(l), 3)
  assert.equal(l.storyDay, 2)
  assert.equal(watchEntries(l).length, 2)
})

test('首日｜回燈涵蓋螢幕上的整個 22:06，過了即清除未完成的半輪', () => {
  const l = { ...starts }
  until(l, 1313)
  assert.ok(!canSend(l))
  until(l, 1314)
  assert.ok(canSend(l))
  until(l, 1326)
  advance(l, 2.08)
  assert.ok(canSend(l))
  const late = { ...l }
  assert.ok(startAutomatic(late))
  assert.deepEqual(tick(late, 12), ['answer', 'seen', 'title'])
  assert.ok(resume(late).d1_title_shown)
  for (let i = 0; i < 4; i++) manualSwitch(l)
  assert.equal(l.blinkStep, 3)
  advance(l, 0.01)
  assert.ok(!canSend(l))
  assert.equal(l.blinkStep, 0)
  manualSwitch(l)
  assert.equal(l.sentAt, -1)
})

test('首日｜睡過船班只寫錯過，等到 21:48 可聽回放，天氣與潮位以播報時刻為準', () => {
  const l = { ...starts }
  until(l, 1308)
  assert.equal(l.bulletinAt, 1300)
  assert.equal(l.radioAt, -1)
  assert.ok(playBulletin(l))
  advance(l, 7)
  const weather = radioLine(l)
  assert.match(weather, /西岸正值/)
  tick(l, 17)
  assert.ok(l.d1_ruth_heard)
  sleep(l)
  assert.equal(l.minutes, 1830)
  assert.match(watchEntries(l)[0].text, /沒趕上/)
  assert.ok(playBulletin(l))
  advance(l, 7)
  assert.equal(radioLine(resume(l)), weather)
  until(l, 1320)
  assert.ok(canSend(l))
})

test('首日｜六種天候下跳到 21:48 也能重聽原報時，等候與正常走時的海況一致', () => {
  const seen = new Set()
  for (let i = 1; i <= 256; i++) {
    const live = { ...starts, radio: true }
    startWeather(live, Math.imul(i, 0xafbd26bd))
    const waited = { ...live }
    until(live, 1299)
    for (let n = 0; n < 20; n++) advance(live, 1 / minutesPerSecond / 20)
    until(waited, 1308)
    assert.equal(live.minutes, 1300)
    assert.equal(waited.bulletinWeather, live.weather)
    assert.equal(waited.radioAt, -1)
    assert.ok(playBulletin(waited))
    advance(live, 6)
    advance(waited, 6)
    assert.equal(radioLine(resume(waited)), radioLine(live))
    seen.add(radioLine(live))
    until(live, 1320)
    until(waited, 1320)
    assert.deepEqual(forecast(waited), forecast(live))
  }
  assert.equal(seen.size, conditions.length)
})

test('首日｜末班船慢行仍保持單向連續航行，其他兩班不受影響', () => {
  for (const t of [1000, 1160, 1320, 2760]) assert.equal(shipTime(t), t)
  assert.ok(shipTime(1326) - shipTime(1314) < 4)
  for (let i = 0; i < 48 * 60; i += 0.5) assert.ok(shipTime(i + 0.5) > shipTime(i))
})

test('首日｜末班後渡輪繼續駛離，午夜和凌晨沒有額外兩班汽笛', () => {
  for (const t of [1000, 1160, 1320, 1440 + 360, 1440 + 1320]) {
    const boat = crossingRoute(t)
    assert.ok(Math.abs(boat.x + 90) < 1e-5 && Math.abs(boat.z - 4) < 1e-5)
    assert.ok(signal({ ...starts, minutes: t }) > 0.5)
  }
  for (const t of [1480, 1640, 2920, 3080]) {
    const boat = crossingRoute(t)
    assert.ok(boat.x < -300 && boat.offshore)
    assert.equal(signal({ ...starts, minutes: t }), 0)
  }
  let previous = crossingRoute(1270)
  for (let t = 1270.1; t <= 1810; t += 0.1) {
    const b = crossingRoute(t)
    if (b.x > -800 || previous.x > -800) assert.ok(Math.hypot(b.x - previous.x, b.z - previous.z) < 1.32)
    previous = b
  }
})

test('首日｜相片保留餐廳窗、鑰匙、貓咪、琺瑯壺位置，不帶手記與劇情旗標', () => {
  const l = { ...starts, d1_key_taken: true, d1_door_unlocked: true, kettleSpot: 1 }
  readPage(l, 'handover')
  until(l, 1320)
  startAutomatic(l)
  tick(l, 4.6)
  l.socksAt = l.minutes - 0.68
  l.d1_socks_met = true
  const shot = photoState(l)
  for (const k of [
    'notes',
    'events',
    'titleTime',
    'handoverAt',
    'storyDay',
    'sentAt',
    'answerAt',
    'missedAt',
    'radioAt',
  ])
    assert.ok(!(k in shot))
  assert.ok(!Object.keys(shot).some((k) => k.startsWith('d1_')))
  const projected = { ...starts }
  restoreView(projected, JSON.parse(JSON.stringify(shot)))
  assert.equal(projected.kettleSpot, 1)
  assert.ok(projected.d1_key_taken && projected.d1_socks_met)
  assert.ok(Math.abs(secondsSince(projected, projected.socksAt) - secondsSince(l, l.socksAt)) < 1e-6)
  assert.ok(replyGlow(l) > 0.7)
  assert.ok(Math.abs(replyGlow(projected) - replyGlow(l)) < 1e-6)
  assert.ok(!projected.d1_handover_read && l.d1_handover_read)
})

test('首日｜自動隨筆依燈、爐火與經歷分開，當晚睡過頭不冒充回應', () => {
  for (const [lamp, fire, line] of [
    [true, true, /亮得很清楚/],
    [false, true, /一縷細煙/],
    [false, false, /煙囪與石牆/],
  ]) {
    const l = { ...starts, platformAt: 1020, d1_beacon_lit: true, homeLit: lamp, chimneyLit: fire }
    until(l, 1100)
    assert.match(watchEntries(resume(l))[0].text, line)
    sleep(l)
    assert.deepEqual(
      watchEntries(resume(l)).map((x) => x.id),
      ['missed', 'tower'],
    )
    assert.ok(!l.d1_ruth_heard && !l.d1_title_shown && !l.d1_reply_seen)
  }
})

test('首日｜從未亮燈開始手撥與自動結果一致，漏掉任一閃都不算親見', () => {
  for (const reduced of [true, false])
    for (const useShortcut of [true, false])
      for (const seen of [0, 1, 2, 3]) {
        const l = { ...starts, reduced }
        until(l, 1320)
        if (useShortcut) {
          assert.ok(startAutomatic(l))
          tick(l, 2.55)
        } else for (let i = 0; i < 5; i++) manualSwitch(l)
        assert.ok(l.lamp && pending(l))
        tick(l, 1.55)
        assert.ok(l.answerAt >= 0)
        tick(l, 1.2, !!(seen & 1))
        tick(l, 2, !!(seen & 2))
        tick(l, 8)
        assert.equal(l.d1_reply_seen, seen === 3)
        assert.equal(resume(l).d1_title_shown, seen === 3)
      }
})
