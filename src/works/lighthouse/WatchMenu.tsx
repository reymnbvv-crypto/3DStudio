import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import {
  ArrowLeft,
  ChevronRight,
  Clock3,
  Compass,
  Copy,
  MapPin,
  Maximize,
  Minimize,
  Waves,
} from 'lucide-react'
import type { Explorer } from '../../explore/explorer'
import { fullscreen } from '../../viewer/fullscreen'
import { notify } from '../../store'
import { calendarDate, dateText, timeText } from './life'
import { WatchHelp, WatchSettings } from './WatchSettings'
import { WatchSlots } from './WatchSlots'

const pages = {
  save: '儲存遊戲',
  load: '載入遊戲',
  help: '操作說明',
  settings: '設定',
  studio: '3D Studio 工具',
  views: '鏡位',
  credits: '製作名單',
  restart: '開始新遊戲',
  unsafe: '進度尚未儲存',
}
export type Page = 'play' | 'book' | 'title' | 'pause' | keyof typeof pages
interface Props {
  tour: Explorer
  page: Exclude<Page, 'play' | 'book'>
  navigate: (page: Page) => void
  back: () => void
  resume: () => void
  journal: () => void
  openDebug: () => void
}

function Rose() {
  return (
    <svg aria-hidden="true" className="watch-rose" viewBox="0 0 74 74" fill="none" stroke="currentColor">
      <circle cx="37" cy="37" r="27" strokeDasharray="1 2.53" strokeWidth="3" />
      <circle cx="37" cy="37" r="22" opacity=".7" />
      {[0, 90, 180, 270].map((a) => (
        <g key={a} transform={'rotate(' + a + ' 37 37)'}>
          <path d="M37 1L33 33 37 37 41 33Z" strokeWidth=".85" />
          <path d="M37 1V37L33 33Z" fill="currentColor" stroke="none" />
          <path d="M37 16L34 35 37 37 40 35Z" transform="rotate(45 37 37)" strokeWidth=".85" />
        </g>
      ))}
      <circle cx="37" cy="37" r="3" fill="currentColor" />
    </svg>
  )
}
function LastSave({ tour }: { tour: Explorer }) {
  const { lastSavedAt: at, unsaved } = tour
  const [now, setNow] = useState(Date.now)
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 5000)
    return () => clearInterval(id)
  }, [])
  if (unsaved) return <em role="alert">進度尚未寫入，請檢查本機空間與權限。</em>
  if (!at) return null
  const seconds = Math.max(0, Math.floor((now - at) / 1000))
  const label =
    seconds < 10
      ? '剛剛'
      : seconds < 60
        ? seconds + ' 秒前'
        : seconds < 3600
          ? Math.floor(seconds / 60) + ' 分鐘前'
          : new Date(at).toLocaleString('zh-TW', { dateStyle: 'short', timeStyle: 'short' })
  return <small>自動儲存　{label}</small>
}
function FullScreen() {
  const [full, set] = useState(!!document.fullscreenElement)
  useEffect(() => {
    const sync = () => set(!!document.fullscreenElement)
    document.addEventListener('fullscreenchange', sync)
    return () => document.removeEventListener('fullscreenchange', sync)
  }, [])
  if (!document.fullscreenEnabled) return null
  return (
    <button
      className="watch-full"
      onClick={fullscreen}
      aria-label={full ? '退出全螢幕' : '全螢幕'}
      title="全螢幕（F）"
    >
      {full ? <Minimize /> : <Maximize />}
    </button>
  )
}

function Main({ tour, page, navigate, resume, journal }: Props) {
  const title = page === 'title'
  const { studio, hasProgress } = tour
  const time = Number(tour.world.game!.save().values.minutes)
  function start() {
    if (hasProgress) navigate('restart')
    else if (tour.restartGame()) resume()
  }
  return (
    <>
      <FullScreen />
      <div className="watch-front">
        <header>
          <div className="watch-overline">
            <Rose />
            <span>{title ? '北大西洋　·　灰岬島' : '守塔人　·　已暫停'}</span>
          </div>
          <h1>海的另一盞燈</h1>
          <p lang="en">The Light Across the Sea</p>
        </header>
        <nav aria-label={title ? '主選單' : '暫停選單'}>
          {(!title || hasProgress) && <button onClick={resume}>繼續遊戲</button>}
          {title ? (
            <button onClick={start}>開始新遊戲</button>
          ) : (
            <>
              <button onClick={journal} data-watch-sound="paper">
                值班手記
              </button>
              <button onClick={() => navigate('save')}>儲存遊戲</button>
            </>
          )}
          <button onClick={() => navigate('load')}>載入遊戲</button>
          {!title && <button onClick={() => studio.beginPhoto()}>攝影模式</button>}
          <button onClick={() => navigate('settings')}>設定</button>
          <button onClick={() => navigate('help')}>操作說明</button>
          {title ? (
            <>
              <button onClick={() => navigate('credits')}>製作名單</button>
              <a href="#/" aria-label="回作品大廳" data-watch-sound="back">
                <ArrowLeft />
                返回 3D Studio
              </a>
            </>
          ) : (
            <>
              <button onClick={() => navigate('studio')}>3D Studio 工具</button>
              <button
                onClick={() => {
                  if (!tour.save()) return navigate('unsafe')
                  tour.holdSaves = true
                  navigate('title')
                }}
                data-watch-sound="back"
              >
                返回主選單
              </button>
            </>
          )}
        </nav>
      </div>
      <footer className="watch-log">
        <div>
          <Waves /> {title && !hasProgress ? '灰岬燈塔' : tour.zone}　·　第 {1 + Math.floor(time / 1440)} 天
        </div>
        <span>
          <Clock3 />
          {calendarDate(time).getUTCFullYear()} 年 {dateText(time)}　{timeText(time)}
        </span>
        <LastSave tour={tour} />
      </footer>
    </>
  )
}

function Tools({ tour, navigate, openDebug, resume, page }: Props) {
  const { studio } = tour
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(JSON.stringify(tour.pose, null, 2))
      notify('已複製步行位置')
    } catch {
      notify('瀏覽器無法寫入剪貼簿。')
    }
  }
  if (page === 'views')
    return (
      <>
        <p>選擇島上地點可移動守塔人。</p>
        <div className="watch-tools">
          {tour.world.places?.map((p) => (
            <button
              key={p.name}
              onClick={() => {
                const reason = p.guard?.()
                if (reason) {
                  notify(reason)
                  return
                }
                tour.travel(p)
                resume()
              }}
            >
              <MapPin />
              {p.name}
            </button>
          ))}
        </div>
        <p>觀賞鏡位會暫停值守，回到步行時保留原站位。</p>
        <div className="watch-tools">
          {studio.stage.art.views.map((v, i) => (
            <button key={v.name} onClick={() => studio.preset(i)}>
              <Compass />
              {v.name}
            </button>
          ))}
        </div>
      </>
    )
  return (
    <>
      <p>進入觀賞、飛行或編輯器時，島上的時間會暫停。選擇「步行」即可回來。</p>
      <div className="watch-tools">
        <button onClick={() => studio.setMode('orbit')}>
          觀賞
          <ChevronRight />
        </button>
        <button onClick={() => studio.setMode('fly')}>
          飛行
          <ChevronRight />
        </button>
        <button onClick={() => navigate('views')}>
          鏡位
          <ChevronRight />
        </button>
        <button onClick={openDebug}>
          場景資訊與編輯
          <ChevronRight />
        </button>
        <button onClick={copy}>
          複製步行位置
          <Copy />
        </button>
        <button
          onClick={() => {
            tour.travel()
            resume()
          }}
        >
          返回起點
          <MapPin />
        </button>
      </div>
    </>
  )
}

function Sheet(props: Props & { page: keyof typeof pages }) {
  const { tour, page, back, resume } = props
  switch (page) {
    case 'settings':
      return <WatchSettings tour={tour} />
    case 'help':
      return <WatchHelp tour={tour} />
    case 'save':
    case 'load':
      return <WatchSlots tour={tour} mode={page} close={back} loaded={resume} />
    case 'views':
    case 'studio':
      return <Tools {...props} />
    case 'restart':
      return (
        <>
          <p>
            重新從 9 月 1 日的南碼頭開始，會取代這台裝置上的自動存檔，包含目前的日記和信件。手動存檔會保留。
          </p>
          <div className="watch-tools">
            <button onClick={back}>取消</button>
            <button
              onClick={() => {
                if (tour.restartGame()) resume()
              }}
            >
              確認開始新遊戲
            </button>
          </div>
        </>
      )
    case 'unsafe':
      return (
        <>
          <p>自動存檔失敗。可以先檢查瀏覽器的儲存空間，再試一次。直接回作品大廳會失去尚未寫入的進度。</p>
          <div className="watch-tools">
            <button onClick={back}>取消</button>
            <button
              onClick={() => {
                if (tour.save()) back()
              }}
            >
              重試儲存
            </button>
            <button
              onClick={() => {
                location.hash = '#/'
              }}
            >
              放棄未儲存的進度並離開
            </button>
          </div>
        </>
      )
    case 'credits':
      return (
        <div className="watch-credits">
          <Rose />
          <strong>海的另一盞燈</strong>
          <p>企劃、美術與互動設計　／　3D Studio</p>
          <p>即時 3D 場景　／　Three.js</p>
          <p>海岸音場與選單音效　／　Web Audio</p>
          <p>介面字體與圖示　／　Manrope ・ Lucide</p>
        </div>
      )
  }
}

export function WatchMenu(props: Props) {
  const { page, back } = props
  const root = useRef<HTMLDivElement>(null)
  const main = page === 'pause' || page === 'title'
  useLayoutEffect(() => {
    const panel = root.current!
    const first = panel.querySelector<HTMLElement>('nav button, .watch-back')
    const target =
      page === 'restart' || page === 'unsafe'
        ? panel.querySelector<HTMLElement>('.watch-tools button')
        : first
    target?.focus({ preventScroll: true })
    panel.scrollTop = 0
    const move = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return
      if (main && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) {
        const items = [...panel.querySelectorAll<HTMLElement>('nav button,nav a')]
        const n = items.indexOf(document.activeElement as HTMLElement)
        items[(n + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length]?.focus()
        e.preventDefault()
      }
      if (e.key !== 'Tab') return
      const items = [
        ...panel.querySelectorAll<HTMLElement>(
          'button:enabled,a[href],input:enabled,select:enabled,summary,[tabindex="0"]',
        ),
      ].filter((b) => b.offsetWidth)
      const start = items[0],
        end = items.at(-1)
      if (
        !panel.contains(document.activeElement) ||
        document.activeElement === (e.shiftKey ? start : end)
      ) {
        e.preventDefault()
        const other = e.shiftKey ? end : start
        other?.focus()
      }
    }
    window.addEventListener('keydown', move)
    return () => window.removeEventListener('keydown', move)
  }, [page, main])
  return (
    <div
      ref={root}
      data-watch-menu
      data-page={page}
      className={'watch-menu ' + (main ? 'watch-main' : 'watch-inner')}
      role="dialog"
      aria-modal="true"
      aria-label={page === 'title' ? '主選單' : page === 'pause' ? '暫停選單' : pages[page]}
    >
      {page === 'pause' || page === 'title' ? (
        <Main {...props} />
      ) : (
        <section key={page} className="watch-sheet">
          <header>
            <button className="watch-back" aria-label="返回" data-watch-sound="back" onClick={back}>
              <ArrowLeft />
              返回
            </button>
            <h2>{pages[page]}</h2>
          </header>
          <div className="watch-pages">
            <Sheet {...props} page={page} />
          </div>
        </section>
      )}
    </div>
  )
}
