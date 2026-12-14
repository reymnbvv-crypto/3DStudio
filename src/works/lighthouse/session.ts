import type { Explorer } from '../../explore/explorer'
import type { GameEvent, WalkGame } from '../../explore/world'
import { advance, dateText, isSave, restoreLife, starts, timeText } from './life'
import { startWeather } from './forecast'
import { stairGuide } from './stairs'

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
  const game: WalkGame = {
    assist: guide.assist,
    stopAssist: guide.stop,
    accepts: isSave,
    enter(tour, save) {
      player = tour
      restoreLife(life, save?.values ?? {})
      if (!save) startWeather(life, crypto.getRandomValues(new Uint32Array(1))[0])
      notes = save?.notes.slice() ?? []
      events = save?.events?.slice() ?? []
      api.startPage = 'home'
      api.restored()
      changed()
    },
    leave() {
      player = undefined
      api.left()
    },
    save: () => ({ version: 1, values: { ...life }, notes: notes.slice(), events: events.slice() }),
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
    tick(dt: number) {
      if (player && (player.reading || player.inspection || player.studio.paused || document.hidden))
        return 0
      if (player) {
        const before = Math.floor(life.minutes),
          heating = life.burner
        advance(life, dt)
        if (heating && !life.burner) {
          record('brew', true, 'stove', life.coffee)
          player.save()
        } else if (before !== Math.floor(life.minutes)) changed()
      }
      return dt
    },
    restored: () => {},
    left: () => {},
  }
  return api
}
export type Session = ReturnType<typeof session>
