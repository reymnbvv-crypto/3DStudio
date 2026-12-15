import type { Explorer } from '../../explore/explorer'
import type { GameEvent, WalkGame } from '../../explore/world'
import { advance, dateText, isSave, loadLife, starts, timeText } from './life'
import { startWeather } from './forecast'
import { stairGuide } from './stairs'
import {
  answering,
  blinking,
  canSend,
  observe,
  pending,
  secondsSince,
  titleDelay,
  titleDuration,
} from './crossing'
import { playBulletin } from './firstDay'
import { getWatchPrefs, setWatchPrefs } from './watchPrefs'

export type Page = 'log' | 'watch' | 'bed' | 'home'
/** 場景永遠只有一套幾何。每次切回守塔人時才把存檔套回可見物件。 */
export function session() {
  const life = { ...starts, lamp: true, beacon: true }
  let notes: string[] = []
  let events: GameEvent[] = []
  let player: Explorer | undefined
  let revision = 0
  const subscribers = new Set<() => void>()
  const changed = () => {
    revision++
    for (const fn of subscribers) fn()
  }
  const guide = stairGuide(() => player, changed)
  function fresh() {
    const { captions, reduced } = getWatchPrefs()
    const values = { ...starts, captions, reduced }
    startWeather(values, crypto.getRandomValues(new Uint32Array(1))[0])
    return { version: 2, values, notes: [], events: [] }
  }
  const game: WalkGame = {
    accessibility: {
      get captions() {
        return life.captions
      },
      get reduced() {
        return life.reduced
      },
      set(key, value) {
        life[key] = value
        setWatchPrefs({ [key]: value })
        changed()
        player?.studio.changed()
        player?.save()
      },
    },
    assist: guide.assist,
    stopAssist: guide.stop,
    accepts: isSave,
    fresh,
    enter(tour, save, replacing) {
      player = tour
      loadLife(life, save ?? fresh())
      if (replacing) api.draft = ''
      notes = save?.notes.slice() ?? []
      events = save?.events?.slice() ?? []
      // 舊版沒有獨立的信件索引，只補登仍可從劇情或值班紀錄確認讀過的紙件。
      for (const entry of tour.world.discoveries ?? []) {
        if (entry.id.startsWith('read.') && events.some((e) => e.id === entry.id)) tour.found.add(entry.id)
      }
      if (life.d1_owen_note_read) tour.found.add('read.owen')
      if (life.d1_handover_read) tour.found.add(life.towerCopy ? 'read.watchCopy' : 'read.handover')
      api.startPage = 'home'
      api.restored()
      changed()
    },
    leave() {
      player = undefined
      api.left()
    },
    save: () => ({ version: 2, values: { ...life }, notes: notes.slice(), events: events.slice() }),
  }
  function record(id: string, value: number | boolean, actor = 'keeper', at = life.minutes) {
    if (!player) return
    events.push({ id, value, at, actor })
    if (events.length > 128) events.splice(0, events.length - 128)
    changed()
  }
  const api = {
    life,
    game,
    guide,
    record,
    changed,
    get player() {
      return player
    },
    get notes() {
      return notes
    },
    get events() {
      return events
    },
    get revision() {
      return revision
    },
    subscribe(fn: () => void) {
      subscribers.add(fn)
      return () => {
        subscribers.delete(fn)
      }
    },
    startPage: 'home' as Page,
    draft: '',
    open(page: Page) {
      api.startPage = page
      game.openNotebook?.()
    },
    write(note: string) {
      const text = note.trim()
      if (!player || !text || text.length > 1000 || notes.length >= 500) return false
      notes.push(dateText(life.minutes) + '  ' + timeText(life.minutes) + '\n' + text)
      record('entry', notes.length)
      player.save()
      return true
    },
    replay() {
      if (!player || !playBulletin(life)) return
      player.audio.cue('timeSignal')
      record('replay', true, 'ruth')
    },
    observe(dt: number, visible: boolean) {
      if (!player || dt <= 0) return
      const before = life.titleTime,
        first = life.firstPulse
      const moment = observe(life, dt, visible)
      if (moment === 'title') player.audio.cue('chord')
      if (moment === 'seen') record('reply', true, 'ferry')
      if (
        moment ||
        first !== life.firstPulse ||
        (before !== life.titleTime && life.titleTime === titleDelay + titleDuration)
      ) {
        changed()
        player.save()
      } else if (Math.floor(before * 24) !== Math.floor(life.titleTime * 24)) changed()
    },
    tick(dt: number) {
      if (player && (player.reading || player.inspection || player.studio.paused || document.hidden))
        return 0
      if (player && dt > 0) {
        const before = life.minutes,
          heating = life.burner,
          lamp = life.lamp
        const broadcast = life.bulletinAt,
          playing = life.radioAt >= 0
        const sending = blinking(life),
          ready = canSend(life)
        const exchanging = sending || pending(life) || answering(life)
        // 在慢速裝置也畫出每次亮滅，避免整個波峰跨在兩幀之間。
        if (exchanging && dt <= 1) dt = Math.min(dt, 0.16)
        advance(life, dt)
        let save = false
        if (heating && !life.burner) {
          record('brew', true, 'stove', life.coffee)
          save = true
        }
        if (life.beacon && life.d1_beacon_lit && life.platformAt < 0 && player.zone === '環形平台') {
          life.platformAt = life.minutes
          life.homeLit = life.lamp
          life.chimneyLit = life.fire
          record('platform', life.homeLit)
          save = true
        }
        if (broadcast < 0 && life.bulletinAt >= 0) {
          if (secondsSince(life, life.bulletinAt) < 1.1)
            player.audio.cue(life.radioAt >= 0 ? 'timeSignal' : 'standby')
          record('bulletin', life.radioAt >= 0, 'ruth', life.bulletinAt)
          save = true
        }
        if (playing && life.radioAt < 0) {
          player.audio.cue('switch')
          save = true
        }
        if (sending && life.lamp !== lamp) player.audio.cue('switch')
        if (sending && !blinking(life)) {
          record('sent', true)
          save = true
        }
        if (save) player.save()
        const timed = exchanging || playing
        const frequency = timed ? 12 : 1
        if (
          save ||
          ready !== canSend(life) ||
          Math.floor(before * frequency) !== Math.floor(life.minutes * frequency)
        )
          changed()
      }
      return dt
    },
    restored: () => {},
    left: () => {},
  }
  return api
}
export type Session = ReturnType<typeof session>
