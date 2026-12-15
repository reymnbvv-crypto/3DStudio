import { useEffect, useLayoutEffect, useState, useSyncExternalStore } from 'react'
import {
  BookOpen,
  ChevronLeft,
  Clock3,
  Cloud,
  CloudFog,
  CloudLightning,
  CloudRain,
  Coffee,
  KeyRound,
  Moon,
  NotebookPen,
  Save,
  Sun,
  Undo2,
  X,
  Mail,
  Map as MapIcon,
  Waves,
} from 'lucide-react'
import type { Explorer } from '../../explore/explorer'
import { editing } from '../../engine/controls'
import { WalkButton } from '../../viewer/WalkButton'
import { notify } from '../../store'
import {
  coffeeName,
  calendarDate,
  dateText,
  gameDay,
  hour,
  nextClock,
  sleep,
  timeText,
  until,
  type Life,
} from './life'
import { conditions, forecast, nextEbb, tideName } from './forecast'
import { surface } from './routine'
import { describe } from './logbook'
import { watchEntries } from './firstDay'
import {
  closesAt,
  waitForFerry,
  titleDelay,
  titleDuration,
  pending,
  answering,
  blinking,
  canSend,
} from './crossing'
import { Evening, Story, crossingLine } from './Evening'
import { signal } from './sound'
import { onStair } from './stairs'
import { hill } from './island'
import { summit } from './site'
import type { Page, Session } from './session'
import type { Coffee as Drinks } from './coffee'
import type { Errands } from './chores'
import { WatchHints } from './WatchHUD'
import { keyLabel, useWatchPrefs, watchCode } from './watchPrefs'
import './keeper.css'
import { IslandMap, Letters, TideBook } from './BookLeaves'
import './notebook.css'

interface Props {
  sim: Session
  tour: Explorer
}
function useLife(sim: Session) {
  useSyncExternalStore(sim.subscribe, () => sim.revision)
  return sim.life
}
function Weather({ life: l }: { life: Life }) {
  const dark = hour(l) > 18.93 || hour(l) < 5.72
  const Icon = [dark ? Moon : Sun, Cloud, CloudFog, CloudRain, CloudRain, CloudLightning][l.weather]
  return (
    <>
      <Icon size={16} />
      {conditions[l.weather]}
    </>
  )
}
function HUD({
  tour,
  sim,
  open,
  drinks,
  tasks,
  hidden,
}: Props & { open: () => void; drinks: Drinks; tasks: Errands; hidden?: boolean }) {
  const l = useLife(sim)
  const { tutorial, hud } = useWatchPrefs()
  const canDrink = l.carrying === 1 && l.coffee >= 0
  const held = !!l.carrying || l.pail
  function run(sip: boolean) {
    if (tour.reading || tour.inspection || !tour.studio.controls.enabled) return
    if (sip) drinks.sip()
    else if (l.pail) {
      tasks.put()
      notify('澆花壺收回溫室了。')
    } else drinks.cancel()
    tour.save()
    tour.studio.changed()
    tour.audio.cue('pick')
    tour.studio.canvas.focus({ preventScroll: true })
  }
  useEffect(() => {
    if (!held) return
    function key(e: KeyboardEvent) {
      if (e.repeat || editing(e.target) || e.altKey || e.ctrlKey || e.metaKey) return
      const code = watchCode(e.code)
      if (code === 'KeyV' && canDrink) run(true)
      if (code === 'KeyX') run(false)
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  })
  const warning = tour.unsaved && (
    <div className="keeper-caption" role="alert">
      無法存檔 · 請檢查本機空間和權限
    </div>
  )
  const stairs = onStair(tour.player.feet) && !tour.studio.paused
  const actions = (
    <>
      {stairs && <Stairs sim={sim} tour={tour} hidden={hidden} />}
      <Evening sim={sim} tour={tour} hidden={hidden} />
    </>
  )
  const story = <Story life={l} />
  if (hidden)
    return (
      <>
        {actions}
        {story}
        {warning}
      </>
    )
  const item = l.pail ? '澆花壺' : l.carrying === 2 ? '奶壺' : coffeeName(l)
  const last = sim.events.at(-1)
  const recent = last && l.minutes - last.at < 1.45 ? describe(last) : undefined
  const acquired =
    last && recent && ['dockKey', 'cup.take', 'jug.take', 'supply', 'pail', 'key'].includes(last.id)
  const caption =
    crossingLine(l) ??
    (l.burner
      ? '摩卡壺冒著熱氣…'
      : !acquired && recent
        ? recent
        : signal(l) > 0.04
          ? '西邊海面傳來汽笛聲'
          : undefined)
  const title = l.titleTime >= titleDelay && l.titleTime < titleDelay + titleDuration
  const west = tour.zone === '廚房' && (canSend(l) || blinking(l) || pending(l) || answering(l) || title)
  return (
    <div
      className="keeper"
      data-west={west || undefined}
      data-quiet={pending(l) || answering(l) || title || undefined}
    >
      {hud !== 'immersive' && (
        <div className="watch-location">
          <button
            className="keeper-time"
            title={'打開值班手記（' + keyLabel('KeyJ') + '）'}
            aria-label="打開值班手記"
            data-watch-sound="paper"
            onClick={open}
          >
            <strong>{timeText(l.minutes)}</strong>
            <span>
              <Weather life={l} />
            </span>
            <span>
              <Waves size={15} />
              {tideName(l.minutes)}
            </span>
            {l.key && <KeyRound aria-label="帶著值班鑰匙" size={15} />}
          </button>
          <div className="keeper-place" key={tour.zone}>
            {tour.zone}
          </div>
        </div>
      )}
      <div className="watch-actions">
        {actions}
        {held && (
          <div className="keeper-held">
            <span>{item}</span>
            {canDrink && (
              <WalkButton run={() => run(true)}>
                <Coffee size={15} />
                喝完<kbd>{keyLabel('KeyV')}</kbd>
              </WalkButton>
            )}
            <WalkButton run={() => run(false)}>
              <Undo2 size={15} />
              放回<kbd>{keyLabel('KeyX')}</kbd>
            </WalkButton>
          </div>
        )}
      </div>
      {story}
      {warning}
      {tutorial && !warning && !west && l.radioAt < 0 && !title && (
        <WatchHints
          tour={tour}
          holding={!!l.carrying}
          stairs={stairs}
          moving={!!sim.guide.toward}
          used={!!last && last.actor === 'keeper'}
        />
      )}
      {!warning && hud !== 'immersive' && tour.lastSavedAt > 0 && Date.now() - tour.lastSavedAt < 1500 && (
        <Save key={tour.lastSavedAt} className="watch-saved" size={17} role="img" aria-label="已自動儲存" />
      )}
      {l.captions && acquired && !title && (
        <div className="watch-pickup" role="status">
          {recent}
        </div>
      )}
      {l.captions && l.radioAt < 0 && !title && caption && (
        <div className="keeper-caption" role="status">
          {caption}
        </div>
      )}
    </div>
  )
}
function Stairs({ sim, tour, hidden }: Props & { hidden?: boolean }) {
  const { guide } = sim
  const { y } = tour.player.feet
  function go(dir: -1 | 1) {
    if (guide.toward) guide.stop()
    else {
      if (tour.crouch) tour.toggleCrouch()
      guide.start(dir)
    }
    tour.studio.canvas.focus({ preventScroll: true })
  }
  useLayoutEffect(() => {
    function key(e: KeyboardEvent) {
      if (
        e.repeat ||
        editing(e.target) ||
        e.altKey ||
        e.ctrlKey ||
        e.metaKey ||
        tour.reading ||
        !tour.studio.controls.enabled
      )
        return
      const code = watchCode(e.code)
      if (code === 'Escape' || code === 'Space') guide.stop()
      if (code === 'KeyG') go(e.shiftKey || y >= summit ? -1 : 1)
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  })
  useLayoutEffect(() => () => guide.stop(), [guide])
  if (hidden) return null
  const key = keyLabel('KeyG')
  return (
    <div className="keeper-held">
      {guide.toward ? (
        <WalkButton run={guide.stop}>
          停步<kbd>{key}</kbd>
        </WalkButton>
      ) : (
        <>
          {y < summit && (
            <WalkButton run={() => go(1)}>
              沿梯上樓<kbd>{key}</kbd>
            </WalkButton>
          )}
          {y > hill && (
            <WalkButton run={() => go(-1)}>
              沿梯下樓<kbd>{y >= summit ? key : '⇧ ' + key}</kbd>
            </WalkButton>
          )}
        </>
      )}
    </div>
  )
}
function Rest({ sim, tour, bed, close }: Props & { bed: boolean; close: () => void }) {
  const l = sim.life,
    now = l.minutes
  const [target, setTarget] = useState(() => nextClock(now, bed ? 390 : 1110))
  const [raw, setRaw] = useState(() => timeText(target))
  function choose(t: number) {
    setTarget(t)
    setRaw(timeText(t))
  }
  function finish() {
    if (l.minutes !== now || !raw || l.burner || sim.player !== tour) return
    tour.save()
    if (bed) sleep(l)
    else until(l, target % 1440)
    sim.record(bed ? 'sleep' : 'wait', now)
    sim.restored()
    const ok = tour.save()
    tour.studio.changed()
    close()
    tour.studio.canvas.focus({ preventScroll: true })
    notify(
      dateText(l.minutes) +
        ' · ' +
        timeText(l.minutes) +
        '　' +
        conditions[l.weather] +
        (ok ? '' : '　空間不足，進度尚未寫入'),
    )
  }
  const days = Math.floor(target / 1440) - Math.floor(now / 1440)
  return (
    <div className="keeper-rest">
      <h4>{bed ? '臥室的清晨' : '想坐到什麼時候？'}</h4>
      {!bed && (
        <>
          <label>
            等到
            <input
              type="time"
              aria-label="等到幾點"
              value={raw}
              onChange={(e) => {
                const v = e.currentTarget.value
                setRaw(v)
                if (v) {
                  const [h, m] = v.split(':').map(Number)
                  setTarget(nextClock(now, h * 60 + m))
                }
              }}
            />
          </label>
          <div className="keeper-presets">
            {(
              [
                ['半小時', Math.ceil(now) + 30],
                ['黃昏', nextClock(now, 1110)],
                ['入夜', nextClock(now, 1320)],
                ['低潮', nextEbb(now)],
              ] as const
            ).map(([label, t]) => (
              <button key={label} onClick={() => choose(t)} aria-pressed={t === target}>
                {label}
              </button>
            ))}
          </div>
          {!l.d1_reply_seen && (now % 1440 < waitForFerry || now % 1440 >= closesAt) && (
            <button
              className="keeper-next-boat"
              aria-pressed={target === nextClock(now, waitForFerry)}
              onClick={() => choose(nextClock(now, waitForFerry))}
            >
              <Clock3 size={16} /> 末班船前 21:48
            </button>
          )}
        </>
      )}
      <p>
        {bed ? '睡到下一個清晨，醒來時還在床邊。' : '坐著等候時，潮水和天氣照常變化。'}前後都會自動儲存。
      </p>
      <button className="keeper-primary" disabled={!raw || l.burner} onClick={finish}>
        {bed ? <Moon size={16} /> : <Clock3 size={16} />}
        {bed ? '睡到' : '等到'}
        {days ? '明天' : '今天'} {timeText(target)}
      </button>
      <button className="keeper-cancel" onClick={close}>
        先離開
      </button>
    </div>
  )
}
function Diary({ sim, tour }: Props) {
  const [draft, edit] = useState(sim.draft)
  const [answer, note] = useState('')
  const count = sim.notes.length
  const entries = watchEntries(sim.life)
  function write() {
    if (sim.write(draft)) {
      sim.draft = ''
      edit('')
      note(tour.save() ? '已寫進今天的日記。' : '儲存失敗，這一則暫時只留在本次探索。')
    }
  }
  return (
    <>
      <section>
        <h3>寫下今天</h3>
        <textarea
          aria-label="值班日記"
          placeholder="記下一件今天的小事…"
          maxLength={1000}
          value={draft}
          onChange={(e) => {
            edit(e.target.value)
            sim.draft = e.target.value
            note('')
          }}
        />
        <div className="keeper-counter">{count >= 500 ? '日記已滿' : draft.length + ' / 1000'}</div>
        <button className="keeper-primary" disabled={!draft.trim() || count >= 500} onClick={write}>
          <NotebookPen size={16} />
          寫入日記
        </button>
        <p role="status">{answer}</p>
        {entries.length > 0 && (
          <section className="keeper-auto" aria-label="艾利斯的值班隨筆">
            <h4>艾利斯的值班隨筆</h4>
            {entries.map(({ id, at, text }) => (
              <div key={id}>
                <time>
                  {dateText(at)}　{timeText(at)}
                </time>
                <p>{text}</p>
              </div>
            ))}
          </section>
        )}
      </section>
      <section>
        <h3>我的日記</h3>
        {!count && <p className="book-empty">第一頁，留給在灰岬的第一則日記。</p>}
        {sim.notes
          .slice()
          .reverse()
          .map((entry, i) => {
            const [heading, ...lines] = entry.split('\n')
            return (
              <article key={count - i}>
                <time>{heading}</time>
                <p>{lines.join('\n')}</p>
              </article>
            )
          })}
      </section>
    </>
  )
}

function Record({ sim }: { sim: Session }) {
  const l = sim.life
  const front = forecast(l)
  const next = (at: number) =>
    (Math.floor(at / 1440) > Math.floor(l.minutes / 1440) ? '明天 ' : '') + timeText(at)
  return (
    <>
      <section>
        <h3>今日值班</h3>
        <svg
          className="book-sketch"
          viewBox="0 0 320 106"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.3"
          aria-hidden="true"
        >
          <path d="M0 74h126m-122 7h42m2 0h29m-53 8h39m21-6h25m-45 9h26m-38 6h18m28-4h18m-73-6h10m54-35q10-6 18 3 6-12 19-11m-83 2q6-3 11 1 3-7 10-6m27-21q5-2 10 4 4-5 10-5" />
          <path d="M101 99l11-8 13-4 6-14 18-2 8-9 13 1 9-4 32 1 7 6 39 4 9 6 28 4 26 11m-218 11 17-9m15-5 6-12m7 1 10-8m-5 14 30-15m-18 21 24-19m-8 23 18-20m-9 23 13-17m-77 19 7-4m85-14 54 3m-46 3 41 1" />
          <path d="M183 59l4-34h14l4 34m-20-34-2-3h22l-2 3m-15-3V12h12v10m-14-10 8-6 8 6zm8-6V1m-2 12v8m4-8v8m-12-3h20m-20-2v6m20-6v6m-10 7v4m0 5v5m-2 15v-8h5v8m12 1v-9l9-7 10 8v15m-19-15h19m-16 4v4h4v-4zm7 9v-8h4v8" />
          <path d="M186 28l-3 31h6l2-31Zm2-16h12l-6-6Z" fill="currentColor" opacity=".45" />
          <text
            x="15"
            y="25"
            fill="currentColor"
            stroke="none"
            fontFamily="Georgia,serif"
            fontStyle="italic"
            fontSize="17"
          >
            Greycape
          </text>
        </svg>
        <dl>
          <dt>天候</dt>
          <dd>
            <Weather life={l} />
          </dd>
          <dt>下一段天氣</dt>
          <dd>
            {next(l.changeAt)}　{conditions[l.nextWeather]}
          </dd>
          <dt>風勢</dt>
          <dd>{front.wind > 81 ? '強勁' : front.wind > 55 ? '風大' : front.wind > 31 ? '和緩' : '微風'}</dd>
          <dt>下次低潮</dt>
          <dd>{next(nextEbb(l.minutes))}</dd>
          <dt>西灣潮況</dt>
          <dd>{tideName(l.minutes)}</dd>
        </dl>
      </section>
      <section>
        <h3>燈火與日用</h3>
        <dl>
          <dt>廚房燈 ／ 塔燈</dt>
          <dd>
            {l.lamp ? '亮' : '暗'} ／ {l.beacon ? '亮' : '暗'}
          </dd>
          {(['cup', 'jug'] as const).map((id, i) => (
            <div key={id}>
              <dt>{i ? '奶壺' : l.burner ? '沖煮中' : coffeeName(l)}</dt>
              <dd>{l.carrying === i + 1 ? '手上' : surface(l, id).name}</dd>
            </div>
          ))}
          <dt>值班鑰匙</dt>
          <dd>{l.key ? '口袋裡' : l.d1_key_taken ? '紅門內側' : '南碼頭木箱上'}</dd>
          {l.bulletinAt >= 0 && (
            <>
              <dt>21:40 晚間播報</dt>
              <dd>{l.radioAt >= 0 ? '播報中' : l.d1_ruth_heard ? '可重聽' : '起居室收音機'}</dd>
            </>
          )}
          <dt>澆花壺</dt>
          <dd>{l.pail ? '手上' : '溫室'}</dd>
          <dt>碼頭補給</dt>
          <dd>{l.collected < l.delivery ? '已送達' : l.weather === 5 ? '風暴後送來' : '已領取'}</dd>
        </dl>
        <details>
          <summary>值班紀錄</summary>
          {!sim.events.length && <p>做過的事會記在這裡。</p>}
          {sim.events
            .slice()
            .reverse()
            .map((e, i) => {
              const text = describe(e)
              return (
                text && (
                  <p className="keeper-event" key={i}>
                    <time>
                      {dateText(e.at)}　{timeText(e.at)}
                    </time>
                    {text}
                  </p>
                )
              )
            })}
        </details>
        <details>
          <summary>島上生活</summary>
          <p>南碼頭的木箱上有歐文的字條和紅牌鑰匙。沿石牆走向紅門，書房桌上留著交接簿。</p>
          {l.d1_handover_read && <p>末班船經過時，把廚房的燈熄亮兩次，再從西窗望向船尾。</p>}
          <p>在西窗餐桌或戶外長椅旁等候，在臥室床邊睡到清晨。打開手記或翻閱信件時，島上時間暫停。</p>
        </details>
      </section>
    </>
  )
}

const tabs = [
  ['home', '值班手記', BookOpen],
  ['log', '日記', NotebookPen],
  ['letters', '信件', Mail],
  ['tides', '潮汐表', Waves],
  ['map', '島嶼地圖', MapIcon],
] as const
function Notebook({ sim, tour, close }: Props & { close: () => void }) {
  const l = useLife(sim)
  const [page, set] = useState<Page | (typeof tabs)[number][0]>(sim.startPage)
  useEffect(() => {
    sim.startPage = 'home'
  }, [sim])
  const rest = page === 'watch' || page === 'bed'
  return (
    <div className="keeper-notes">
      <header>
        <strong>
          灰岬燈塔 <span>KEEPER’S LOG</span>
        </strong>
        <div>
          第 {gameDay(l)} 天　<span>{calendarDate(l.minutes).getUTCFullYear()} 年 </span>
          {dateText(l.minutes)}　{timeText(l.minutes)}
        </div>
        <button aria-label="關閉面板" data-watch-sound="back" onClick={close}>
          <X size={20} />
        </button>
      </header>
      {tour.unsaved && <p role="alert">進度尚未儲存，請檢查本機空間和權限。</p>}
      {rest ? (
        <button className="keeper-back" data-watch-sound="back" onClick={() => set('home')}>
          <ChevronLeft size={16} />
          回到手記
        </button>
      ) : (
        <nav aria-label="手記分頁">
          {tabs.map(([id, name, Icon]) => (
            <button key={id} aria-pressed={page === id} onClick={() => set(id)}>
              <Icon size={17} />
              {name}
              {id === 'log' && sim.notes.length > 0 ? ' ' + sim.notes.length : ''}
            </button>
          ))}
        </nav>
      )}
      <div key={page} className={'book-spread' + (page === 'log' ? ' keeper-diary' : '')}>
        {page === 'home' && <Record sim={sim} />}
        {page === 'log' && <Diary sim={sim} tour={tour} />}
        {page === 'letters' && <Letters tour={tour} />}
        {page === 'tides' && <TideBook now={l.minutes} />}
        {page === 'map' && <IslandMap tour={tour} />}
        {rest && <Rest sim={sim} tour={tour} close={close} bed={page === 'bed'} />}
      </div>
    </div>
  )
}
export function attachBook(sim: Session, drinks: Drinks, tasks: Errands) {
  sim.game.Status = (props) => <HUD {...props} sim={sim} drinks={drinks} tasks={tasks} />
  sim.game.Notebook = (props) => <Notebook {...props} sim={sim} />
}
