import { useEffect, useState, useSyncExternalStore } from 'react'
import {
  BookOpen,
  Check,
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
  Sun,
  Undo2,
  Volume2,
  Waves,
} from 'lucide-react'
import type { Explorer } from '../../explore/explorer'
import { editing } from '../../engine/controls'
import { WalkButton } from '../../viewer/WalkButton'
import { configure, notify, useLocal } from '../../store'
import { coffeeName, dateText, gameDay, hour, nextClock, sleep, timeText, until, type Life } from './life'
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
import './keeper.css'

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
      if (e.code === 'KeyV' && canDrink) run(true)
      if (e.code === 'KeyX') run(false)
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  })
  const evening = <Evening sim={sim} tour={tour} hidden={hidden} />
  const story = <Story life={l} />
  if (hidden)
    return (
      <>
        {evening}
        {story}
      </>
    )
  const item = l.pail ? '澆花壺' : l.carrying === 2 ? '奶壺' : coffeeName(l)
  const last = sim.events.at(-1)
  const caption =
    last && l.minutes - last.at < 1.45
      ? describe(last)
      : signal(l) > 0.04
        ? '西邊海面傳來汽笛聲'
        : undefined
  const title = l.titleTime >= titleDelay && l.titleTime < titleDelay + titleDuration
  return (
    <div
      className="keeper"
      data-west={
        (tour.zone === '廚房' && (canSend(l) || blinking(l) || pending(l) || answering(l) || title)) ||
        undefined
      }
    >
      <button
        className="keeper-time"
        title="打開值班手記（J）"
        aria-label="打開值班手記"
        onClick={() => {
          tour.studio.controls.unlock()
          open()
        }}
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
      <div className="keeper-place">
        {tour.zone}
        {tour.studio.paused && ' · 已暫停'}
      </div>
      {onStair(tour.player.feet) && !tour.studio.paused && <Stairs sim={sim} tour={tour} />}
      {evening}
      {held && (
        <div className="keeper-held">
          <span>{item}</span>
          {canDrink && (
            <WalkButton run={() => run(true)}>
              <Coffee size={15} />
              喝完<kbd>V</kbd>
            </WalkButton>
          )}
          <WalkButton run={() => run(false)}>
            <Undo2 size={15} />
            放回<kbd>X</kbd>
          </WalkButton>
        </div>
      )}
      {story}
      {tour.unsaved ? (
        <div className="keeper-caption" role="alert">
          無法存檔 · 請檢查本機空間和權限
        </div>
      ) : (
        l.captions &&
        l.radioAt < 0 &&
        !title && (
          <div className="keeper-caption" role="status">
            {crossingLine(l) ?? (l.burner ? '摩卡壺冒著熱氣…' : caption)}
          </div>
        )
      )}
    </div>
  )
}
function Stairs({ sim, tour }: Props) {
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
  useEffect(() => {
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
      if (e.code === 'Escape' || e.code === 'Space') guide.stop()
      if (e.code === 'KeyG') go(e.shiftKey || y >= summit ? -1 : 1)
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  })
  useEffect(() => () => guide.stop(), [guide])
  return (
    <div className="keeper-held">
      {guide.toward ? (
        <WalkButton run={guide.stop}>
          停步<kbd>G</kbd>
        </WalkButton>
      ) : (
        <>
          {y < summit && (
            <WalkButton run={() => go(1)}>
              沿梯上樓<kbd>G</kbd>
            </WalkButton>
          )}
          {y > hill && (
            <WalkButton run={() => go(-1)}>
              沿梯下樓<kbd>{y >= summit ? 'G' : '⇧ G'}</kbd>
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
    <div className="keeper-diary">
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
    </div>
  )
}

function CheckRow({ label, on, toggle }: { label: string; on: boolean; toggle: () => void }) {
  return (
    <button className="keeper-setting" role="switch" aria-checked={on} onClick={toggle}>
      {label}
      <span>{on && <Check size={14} />}</span>
    </button>
  )
}
function Record({ sim, tour }: Props) {
  const l = sim.life
  const { settings } = useLocal()
  const change = (key: 'reduced' | 'captions') => {
    l[key] = !l[key]
    sim.changed()
    tour.studio.changed()
    tour.save()
  }
  const front = forecast(l)
  return (
    <>
      <dl>
        <dt>下一段天氣</dt>
        <dd>
          {timeText(l.changeAt)}　{conditions[l.nextWeather]}
        </dd>
        <dt>風勢</dt>
        <dd>{front.wind > 81 ? '強勁' : front.wind > 55 ? '風大' : front.wind > 31 ? '和緩' : '微風'}</dd>
        <dt>下次低潮</dt>
        <dd>{timeText(nextEbb(l.minutes))}</dd>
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
        <summary>島上生活</summary>
        <p>南碼頭的木箱上有歐文的字條和紅牌鑰匙。沿石牆走向紅門，書房桌上留著交接簿。</p>
        {l.d1_handover_read && (
          <p>末班船經過時，廚房的燈可以手動熄亮兩次，或用回燈按鈕（B）。閃完後，從西窗望向船尾。</p>
        )}
        <p>爐上可以煮咖啡，杯子和奶壺能移到其他桌面。拿起後按 X 放回，端著咖啡時按 V 喝完。</p>
        <p>在西窗餐桌或戶外長椅旁等候，在臥室床邊睡到清晨。打開手記或翻閱信件時，遊戲時間暫停。</p>
        <p>
          北崖白塔可以親自走完百階，也可以按 G 沿梯走、Shift 加 G 下樓。行進時按 W、A、S、D 或 G
          停步。漲潮時，沿西岸洞口的白色反光鈕走回高地。
        </p>
      </details>
      <details>
        <summary>聲音與畫面</summary>
        <CheckRow
          label="環境音效"
          on={settings.sound}
          toggle={() => configure({ sound: !settings.sound })}
        />
        <label>
          <Volume2 size={16} />
          音量{' '}
          <input
            type="range"
            aria-label="音量"
            min="0"
            max="100"
            value={settings.volume}
            onChange={(e) => configure({ volume: Number(e.currentTarget.value) })}
          />
        </label>
        <CheckRow label="操作字幕" on={l.captions} toggle={() => change('captions')} />
        <CheckRow label="減弱閃光" on={l.reduced} toggle={() => change('reduced')} />
        <CheckRow
          label="步行晃動"
          on={settings.bob > 0 && settings.motion}
          toggle={() =>
            configure(settings.bob > 0 && settings.motion ? { bob: 0 } : { bob: 45, motion: true })
          }
        />
        <p>音效、音量和步行晃動沿用 Studio 設定。字幕與減弱閃光存於本島進度。</p>
      </details>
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
    </>
  )
}
function Notebook({ sim, tour, close }: Props & { close: () => void }) {
  const l = useLife(sim)
  const [page, set] = useState<Page>(sim.startPage)
  useEffect(() => {
    sim.startPage = 'home'
  }, [sim])
  const rest = page === 'watch' || page === 'bed'
  return (
    <div className="keeper-notes">
      {tour.unsaved && <p role="alert">進度尚未儲存，請檢查本機空間和權限。</p>}
      <header>
        <div>
          <span>灰岬燈塔　／　第 {gameDay(l)} 天</span>
          <strong>
            {dateText(l.minutes)}　{timeText(l.minutes)}
          </strong>
        </div>
        <span>
          <Weather life={l} />
        </span>
      </header>
      {rest ? (
        <button className="keeper-back" onClick={() => set('home')}>
          <ChevronLeft size={16} />
          回到手記
        </button>
      ) : (
        <nav>
          <button aria-pressed={page === 'home'} onClick={() => set('home')}>
            <BookOpen size={16} />
            值班手記
          </button>
          <button aria-pressed={page === 'log'} onClick={() => set('log')}>
            <NotebookPen size={16} />
            日記 {sim.notes.length || ''}
          </button>
        </nav>
      )}
      {page === 'home' ? (
        <Record sim={sim} tour={tour} />
      ) : page === 'log' ? (
        <Diary sim={sim} tour={tour} />
      ) : (
        <Rest sim={sim} tour={tour} close={close} bed={page === 'bed'} />
      )}
    </div>
  )
}
export function attachBook(sim: Session, drinks: Drinks, tasks: Errands) {
  sim.game.Status = (props) => <HUD {...props} sim={sim} drinks={drinks} tasks={tasks} />
  sim.game.Notebook = (props) => <Notebook {...props} sim={sim} />
}
