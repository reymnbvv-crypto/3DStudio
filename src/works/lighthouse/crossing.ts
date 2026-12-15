import type { Life } from './life.ts'
import { minutesPerSecond, passage, shipLocation } from './forecast.ts'
import { smooth, tau, sin, cos } from './island.ts'

export const lastFerry = 22 * 60
export const waitForFerry = lastFerry - 12
// 手記只顯示到分，顯示 22:06 的一整分鐘都可以送出。
export const closesAt = lastFerry + 7
export const shipTime = (minutes: number) => {
  // 末班船在灰岬前慢行，再漸漸回到原來的航線。汽笛與船身共用同一個時鐘。
  const offset = (minutes % 1440) - lastFerry
  const delay = offset * 0.753 + 0.051 * (offset - 4 * Math.tanh(offset / 4))
  return minutes - delay * (1 - smooth(20, 54, Math.abs(offset)))
}
// 22:00 到翌晨 06:00 間，船沿航道切線駛往外海。舊的環形路徑會在半夜再靠島兩次。
export function crossingRoute(minutes: number) {
  const time = shipTime(minutes),
    clock = time % 1440
  const late = clock >= lastFerry ? clock - lastFerry : clock + 1440 - lastFerry
  const leg = late < 240 ? late : late - 480
  if (late < 480 && Math.abs(leg) > 40) {
    const side = Math.sign(leg),
      distance = Math.abs(leg) - 40
    const offshore = ((28 * tau) / 160) * distance * (1 + distance * 0.016)
    return { x: -118 - offshore, y: 4, z: 4 - 136 * side, yaw: (side * tau) / 4, offshore: true }
  }
  const phase = passage(time),
    path = phase * tau
  return { ...shipLocation(phase), yaw: Math.atan2(28 * sin(path), 136 * cos(path)), offshore: false }
}
export const secondsSince = (l: Life, stamp: number) => (l.minutes - stamp) / minutesPerSecond
const tonight = (l: Life, stamp: number) => Math.floor(stamp / 1440) === Math.floor(l.minutes / 1440)
const inPassage = (l: Life, hour: number) => Math.abs(Math.floor(l.minutes % 1440) - hour) <= 6
export const canSend = (l: Life) => inPassage(l, lastFerry) && !tonight(l, l.sentAt) && l.autoAt < 0

export const initialCrossing = {
  blinkStep: 0, // 熄、亮、熄，下一次亮起便送出
  earlyAt: -1,
  autoAt: -1,
  sentAt: -1,
  attention: 0,
  answerAt: -1,
  firstPulse: false,
  secondPulse: false,
  d1_reply_seen: false,
  replyAt: -1,
  d1_title_shown: false,
  titleTime: -1,
}

// 自動回燈和手撥共用同一個終點。若原本熄著，先點亮再開始計數。
function send(l: Life) {
  l.blinkStep = 0
  l.sentAt = l.minutes
  l.autoAt = -1
  l.lamp = true
  l.attention = 0
  l.answerAt = -1
  l.firstPulse = l.secondPulse = false
}

export function manualSwitch(l: Life) {
  if (l.autoAt >= 0) return
  l.lamp = !l.lamp
  const early = inPassage(l, lastFerry - 160)
  if (!canSend(l) && !early) return
  if (!l.lamp || l.blinkStep > 0) l.blinkStep++
  if (l.blinkStep === 4) {
    l.blinkStep = 0
    if (early) l.earlyAt = l.minutes
    else send(l)
  }
}

export function startAutomatic(l: Life) {
  if (!canSend(l)) return false
  l.autoAt = l.minutes
  l.blinkStep = 0
  l.lamp = true
  return true
}

export const blinking = (l: Life) => l.autoAt >= 0
export const pending = (l: Life) => l.sentAt >= 0 && l.answerAt < 0 && secondsSince(l, l.sentAt) < 16
export const answering = (l: Life) => l.answerAt >= 0 && secondsSince(l, l.answerAt) < 2.8
export const received = (l: Life) => l.firstPulse && l.secondPulse
export const titleDelay = 1.9
export const titleDuration = 5

/** 時間跳轉只結算確實送出的動作，不能代替玩家看見船窗。 */
export function advanceSignal(l: Life, before: number) {
  const end = before - (before % 1440) + closesAt
  const cutoff = before < end - 160 ? end - 160 : end
  if (l.minutes >= cutoff) l.blinkStep = 0
  if (l.autoAt < 0) return
  const t = secondsSince(l, l.autoAt)
  if (t >= 2.54) {
    const stop = l.autoAt + 2.54 * minutesPerSecond
    send(l)
    l.sentAt = Math.min(l.minutes, stop)
  } else l.lamp = t < 0.5 || (t >= 1.18 && t < 1.86)
}

// 熄亮與船窗回覆的兩個波峰，不依賴後製或幀率。
function pulse(t: number, reduced: boolean) {
  const fade = reduced ? 0.52 : 0.18
  return smooth(0, fade, t) * (1 - smooth(1.16 - fade, 1.16, t))
}
export function replyGlow(l: Life) {
  if (!answering(l)) return 0
  const t = secondsSince(l, l.answerAt)
  return Math.max(pulse(t, l.reduced), pulse(t - 1.55, l.reduced))
}

/** 只有實際繪製西窗的步行鏡頭有資格見證回燈。看向牆面的時間不算。 */
export function observe(l: Life, dt: number, visible: boolean) {
  if (dt <= 0) return
  if (pending(l)) {
    l.attention = visible ? Math.min(1, l.attention + dt) : 0
    if (l.attention >= 0.48 && secondsSince(l, l.sentAt) >= 1.5) {
      l.answerAt = l.minutes
      return 'answer'
    }
  }
  if (answering(l) && visible && replyGlow(l) > 0.43) {
    if (secondsSince(l, l.answerAt) < 1.4) l.firstPulse = true
    else l.secondPulse = true
    if (received(l) && !l.d1_reply_seen) {
      l.d1_reply_seen = true
      l.replyAt = l.minutes
      l.titleTime = 0
      return 'seen'
    }
  }
  if (l.titleTime >= 0 && l.titleTime < titleDelay + titleDuration) {
    l.titleTime = Math.min(titleDelay + titleDuration, l.titleTime + dt)
    if (!l.d1_title_shown && l.titleTime >= titleDelay) {
      l.d1_title_shown = true
      return 'title'
    }
  }
}
