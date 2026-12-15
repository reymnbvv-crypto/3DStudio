import type { Life } from './life.ts'
import { progress, tideName } from './forecast.ts'
import {
  advanceSignal,
  initialCrossing,
  lastFerry,
  secondsSince,
  titleDelay,
  titleDuration,
} from './crossing.ts'

export const bulletin = lastFerry - 20
export const firstDay = {
  ...initialCrossing,
  storyDay: 1,
  d1_key_taken: false,
  d1_door_unlocked: false,
  d1_owen_note_read: false,
  d1_handover_read: false,
  d1_beacon_lit: false,
  d1_socks_met: false,
  d1_kettle_moved: false,
  d1_ruth_heard: false,
  kettleSpot: 0,
  handoverAt: -1,
  towerCopy: false,
  socksAt: -1,
  socksWest: false,
  platformAt: -1,
  homeLit: false,
  chimneyLit: false,
  missedAt: -1,
  missedTurn: false,
  bulletinAt: -1,
  bulletinWeather: 0,
  radioAt: -1,
}

/** 舊版的鑰匙只能在屋內取下。保留手上的物件、日記和爐具位置，不補寫沒看過的事。 */
export function migrate(l: Life) {
  Object.assign(l, firstDay)
  l.d1_key_taken = l.d1_door_unlocked = true
  l.kettleSpot = 1
  l.d1_beacon_lit = l.beacon
  if (l.minutes >= 1440 + 390) l.storyDay = 2
}

export function validStory(l: Life) {
  const between = (v: number, min: number, max: number) => Number.isSafeInteger(v) && v >= min && v <= max
  const stamped = (flag: boolean, at: number) => (flag ? at >= 0 : at === -1)
  return (
    between(l.storyDay, 1, 31) &&
    between(l.kettleSpot, 0, 1) &&
    between(l.bulletinWeather, 0, 5) &&
    between(l.blinkStep, 0, 3) &&
    [
      l.handoverAt,
      l.socksAt,
      l.platformAt,
      l.missedAt,
      l.bulletinAt,
      l.radioAt,
      l.earlyAt,
      l.autoAt,
      l.sentAt,
      l.answerAt,
      l.replyAt,
    ].every((t) => t === -1 || (t >= 980 && t <= l.minutes)) &&
    (!l.d1_door_unlocked || l.d1_key_taken) &&
    (!l.front || l.d1_door_unlocked) &&
    (l.d1_key_taken || !l.key) &&
    (l.d1_door_unlocked || l.key === l.d1_key_taken) &&
    stamped(l.d1_handover_read, l.handoverAt) &&
    (!l.towerCopy || l.d1_handover_read) &&
    stamped(l.d1_socks_met, l.socksAt) &&
    (!l.socksWest || l.d1_socks_met) &&
    (l.platformAt < 0 || l.d1_beacon_lit) &&
    (!l.missedTurn || l.missedAt >= 0) &&
    (!l.d1_ruth_heard || l.bulletinAt >= 0) &&
    (l.radioAt < 0 || (l.radio && l.bulletinAt >= 0 && l.radioAt >= l.bulletinAt)) &&
    (l.answerAt < 0 || (l.sentAt >= 0 && l.answerAt >= l.sentAt)) &&
    (l.answerAt >= 0 || (!l.firstPulse && !l.secondPulse)) &&
    (!l.firstPulse || !l.secondPulse || l.d1_reply_seen) &&
    l.attention >= 0 &&
    l.attention <= 1 &&
    stamped(l.d1_reply_seen, l.replyAt) &&
    (!l.d1_reply_seen || l.sentAt >= 0) &&
    (l.d1_reply_seen
      ? l.titleTime >= 0 && l.titleTime <= titleDelay + titleDuration
      : l.titleTime === -1) &&
    l.d1_title_shown === l.titleTime >= titleDelay
  )
}

export function readPage(l: Life, id: string) {
  if (id === 'owen') l.d1_owen_note_read = true
  if (!l.d1_handover_read && (id === 'handover' || id === 'watchCopy')) {
    l.d1_handover_read = true
    l.handoverAt = l.minutes
    l.towerCopy = id === 'watchCopy'
  }
}

export function miss(l: Life, at: number) {
  if (l.d1_reply_seen || l.missedAt >= 0) return
  l.missedAt = at
  l.missedTurn = l.sentAt >= 0
}

export function playBulletin(l: Life) {
  if (l.bulletinAt < 0) return false
  l.radio = true
  l.radioAt = l.minutes
  return true
}

export function radioLine(l: Life) {
  if (l.radioAt < 0) return
  const t = secondsSince(l, l.radioAt)
  if (t < 1.4) return '〔短波報時聲與海風雜訊〕'
  if (t < 5.7) return '露絲　岸上氣象站，晚間九點四十分例行播報。'
  if (t < 10.1) {
    const sky = ['晴朗無雲', '雲層偏低', '海面有薄霧', '細雨不斷', '雨勢較大', '風浪強勁']
    return '露絲　灰岬今晚' + sky[l.bulletinWeather] + '，西岸正值' + tideName(l.bulletinAt) + '。'
  }
  if (t < 12.1) return '〔收音機裡有細微的底噪〕'
  if (t < 16.9) return '露絲　……新來的守塔人，是艾利斯對吧？第一天安頓得還習慣嗎？'
  if (t < 22.2) return '露絲　十點那班渡輪快進西航道了，廚房那邊記得留盞燈。'
  return '〔喀噠〕'
}

// 故事日只推進到本輪的下一個清晨。等待、睡眠與逐幀更新共用同一條時間軸。
export function scheduleStory(l: Life, before: number) {
  if (l.storyDay === 1 && l.minutes >= 1440 + 390) l.storyDay = 2
  if (l.bulletinAt < 0 && !l.d1_reply_seen) {
    const at = Math.floor(before / 1440) * 1440 + bulletin
    if (before < at && l.minutes >= at) {
      progress(l, at)
      l.bulletinWeather = l.weather
      l.bulletinAt = at
      if (l.radio && l.minutes - at < 0.5) playBulletin(l)
    }
  }
  if (l.radioAt >= 0 && secondsSince(l, l.radioAt) >= 23) {
    if (l.minutes - before < 0.5) l.d1_ruth_heard = true
    l.radioAt = -1
  }
  advanceSignal(l, before)
  const passed = Math.floor(before / 1440) * 1440 + lastFerry + 18
  if (before < passed && l.minutes >= passed) miss(l, passed)
}

/** 固定的事件各有時間戳。自由日記與最近操作紀錄都不負責存放劇情。 */
export function watchEntries(l: Life) {
  const entries: { id: string; at: number; text: string }[] = []
  function add(id: string, at: number, text: string) {
    if (at >= 0) entries.push({ id, at, text })
  }
  add(
    'handover',
    l.handoverAt,
    (l.towerCopy ? '值班層的交接簿副本裡，' : '書桌上攤著諾拉的交接簿，') +
      '有人用藍鉛筆圈了 22:00。末班船經過西窗時，把廚房的燈熄了再開，做兩次。',
  )
  add('socks', l.socksAt, '矮牆邊蹲著一隻白腳掌的虎斑貓。靠太近就先退開了，看來得慢慢熟起來。')
  add(
    'tower',
    l.platformAt,
    '點亮塔燈，從平台往山坡看。' +
      (l.homeLit
        ? '自家廚房那扇窗亮得很清楚。'
        : l.chimneyLit
          ? '屋子還沒點燈，只有煙囪冒著一縷細煙。'
          : '屋子還沒點燈，只看得見煙囪與石牆。'),
  )
  add(
    'missed',
    l.missedAt,
    l.missedTurn
      ? '我把廚房的燈閃了兩次。沒看清海那頭。'
      : '今晚沒趕上西窗那班船。明晚把椅子挪近窗前，早點等著。',
  )
  add('reply', l.replyAt, '末班船經過的時候，我把廚房的燈閃了兩下。過了幾秒，海那頭真的有一扇窗回我了。')
  return entries.sort((a, b) => b.at - a.at)
}
