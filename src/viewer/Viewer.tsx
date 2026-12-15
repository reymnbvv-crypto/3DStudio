import { fullscreen } from './fullscreen'
import { useCallback, useEffect, useReducer, useRef, useState } from 'react'
import {
  ArrowLeft,
  BookOpen,
  Camera,
  Footprints,
  ChevronRight,
  CircleHelp,
  Eye,
  EyeOff,
  Hand,
  MapPin,
  Maximize,
  Minimize,
  Mouse,
  Orbit,
  Pause,
  Play,
  RotateCcw,
  Send,
  SlidersHorizontal,
  Settings,
  X,
} from 'lucide-react'
import type { Work } from '../catalog'
import { Favorite, IconButton } from '../components'
import { notify, remember, useLocal } from '../store'
import { Studio } from '../engine/studio'
import { editing } from '../engine/controls'
import { Help, SidePanel, TouchFly, type Panel } from './Panels'
import './viewer.css'
import { Examine, Reticle, WalkTools } from './ExploreUI'
import CameraUI from '../photo/CameraUI'
import { getRecord } from '../photo/library'

function Back() {
  return (
    <a className="icon back" href="#/" title="回作品大廳" aria-label="回作品大廳">
      <ArrowLeft size={21} />
    </a>
  )
}
function Overlay({ studio: s, debug }: { studio: Studio; debug?: boolean }) {
  const [panel, setPanel] = useState<Panel | undefined>(debug ? 'debug' : undefined)
  const [hidden, hide] = useState(false)
  const [help, showHelp] = useState(false)
  const [full, setFull] = useState(!!document.fullscreenElement)
  const { settings } = useLocal()
  const { work, stage } = s
  const orbit = s.mode === 'orbit'
  const tour = s.mode === 'walk' ? s.explorer : undefined
  const Status = tour?.world.game?.Status
  const change = (mode: 'walk' | 'orbit' | 'fly') => {
    s.setMode(mode)
    setPanel(undefined)
    s.canvas.focus({ preventScroll: true })
  }
  const [, pointerChanged] = useReducer((n) => n + 1, 0)
  useEffect(() => {
    document.addEventListener('pointerlockchange', pointerChanged)
    return () => document.removeEventListener('pointerlockchange', pointerChanged)
  }, [])
  const toggle = (name: Panel) => setPanel((p) => (p === name ? undefined : name))
  useEffect(() => {
    if (!tour?.world.game) return
    const game = tour.world.game
    game.openNotebook = () => {
      tour.studio.controls.unlock()
      hide(false)
      setPanel('journal')
    }
    tour.reading = !!panel || help
    if (tour.reading) {
      s.controls.reset()
      tour.player.stop()
    }
    return () => {
      tour.reading = false
      game.openNotebook = undefined
    }
  }, [tour, panel, help])
  const reset = () => {
    if (tour) tour.travel()
    else s.preset(0)
    setPanel(undefined)
  }
  useEffect(() => {
    const onFull = () => setFull(!!document.fullscreenElement)
    document.addEventListener('fullscreenchange', onFull)
    return () => document.removeEventListener('fullscreenchange', onFull)
  }, [])
  useEffect(() => {
    s.controls.enabled = !help && !(tour?.world.game && panel)
    s.controls.reset()
    function key(e: KeyboardEvent) {
      if (help || e.repeat || e.altKey || e.ctrlKey || e.metaKey || editing(e.target)) return
      switch (e.code) {
        case 'Escape':
          setPanel(undefined)
          hide(false)
          if (s.selected) {
            s.selected = undefined
            s.setMode(s.mode)
          }
          break
        case 'Digit1':
          change('orbit')
          break
        case 'Digit2':
          change('fly')
          break
        case 'Digit3':
          if (s.explorer) change('walk')
          break
        case 'KeyE':
          if (tour) tour.activate()
          break
        case 'KeyL':
          if (tour && !tour.reading) void s.controls.toggleLock()
          break
        case 'KeyJ':
          if (tour) {
            s.controls.unlock()
            hide(false)
            toggle('journal')
          }
          break
        case 'KeyP':
          if (s.work.modes.includes('photo')) s.beginPhoto()
          break
        case 'KeyH':
          hide((v) => !v)
          setPanel(undefined)
          break
        case 'KeyR':
          reset()
          break
        case 'KeyF':
          fullscreen()
          break
        case 'F3':
          e.preventDefault()
          hide(false)
          s.controls.unlock()
          toggle('debug')
          break
        case 'Space':
          if (e.target instanceof HTMLButtonElement) return
          e.preventDefault()
          if (tour) {
            if (!tour.reading) tour.player.jump()
          } else s.togglePaused()
          break
      }
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [s, help, tour, panel])
  if (hidden)
    return (
      <>
        {tour && Status && (
          <Status
            tour={tour}
            hidden
            open={() => {
              hide(false)
              toggle('journal')
            }}
          />
        )}
        <IconButton className="reveal-ui glass" icon={Eye} title="顯示介面" onClick={() => hide(false)} />
      </>
    )
  return (
    <div className={tour ? 'viewer-ui walking' : 'viewer-ui'}>
      {tour && !panel && <Reticle tour={tour} />}
      {tour && !panel && Status && <Status tour={tour} open={() => toggle('journal')} />}
      <div className="viewer-top">
        <div className="work-id">
          <Back />
          <div>
            <h1 title={work.title}>{work.title}</h1>
            <span>{work.subtitle}</span>
          </div>
        </div>
        <div className="top-controls panel">
          {tour ? <WalkTools tour={tour} /> : !work.lab && <Favorite id={work.id} />}
          <IconButton
            title={s.paused ? '播放動畫' : '暫停動畫'}
            icon={s.paused ? Play : Pause}
            onClick={() => s.togglePaused()}
          />
          <IconButton title="操作說明" icon={CircleHelp} onClick={() => showHelp(true)} />
          <IconButton
            title="偏好設定"
            active={panel === 'settings' || panel === 'debug'}
            icon={Settings}
            onClick={() => toggle('settings')}
          />
          <IconButton
            title="隱藏介面"
            icon={EyeOff}
            onClick={() => {
              hide(true)
              setPanel(undefined)
            }}
          />
          {document.fullscreenEnabled && (
            <IconButton
              className="fullscreen"
              title={full ? '退出全螢幕' : '全螢幕'}
              icon={full ? Minimize : Maximize}
              onClick={fullscreen}
            />
          )}
        </div>
      </div>
      {panel && (
        <SidePanel
          studio={s}
          panel={panel}
          close={() => setPanel(undefined)}
          openDebug={() => setPanel('debug')}
        />
      )}
      {help && <Help studio={s} onClose={() => showHelp(false)} />}
      {(s.mode === 'fly' || tour) && !panel && <TouchFly studio={s} />}
      <div className="viewer-bottom">
        {!panel && s.selected ? (
          <div className="item-prompt panel">
            <button onClick={() => s.act(s.selected!)}>
              <Hand size={16} />
              {s.selected.label}
              <ChevronRight size={15} />
            </button>
            <IconButton
              title="取消選取"
              icon={X}
              onClick={() => {
                s.selected = undefined
                s.setMode(s.mode)
              }}
            />
          </div>
        ) : (
          !panel &&
          settings.showHints && (
            <div className="hints">
              <Mouse size={15} />
              <span className="mouse-text">
                {tour
                  ? s.controls.locked
                    ? '移動滑鼠轉向 · WASD 移動 · E 互動 · Esc 釋放滑鼠'
                    : '拖曳轉向 · WASD 移動 · Shift 跑步 · 空白鍵跳躍 · C 蹲下 · E 互動 · L 鎖定滑鼠'
                  : orbit
                    ? '左鍵旋轉 · 滾輪縮放 · 右鍵平移'
                    : '拖曳轉向 · WASD 移動 · Q / E 升降'}
              </span>
              <span className="touch-text">
                {tour
                  ? '左側搖桿移動 · 拖曳轉向 · 點選提示互動'
                  : orbit
                    ? '拖曳旋轉 · 雙指縮放及平移'
                    : '拖曳轉向 · 搖桿移動'}
              </span>
            </div>
          )
        )}
        <div className="dock panel" role="group" aria-label="觀賞工具">
          <button className="mode" aria-pressed={orbit} onClick={() => change('orbit')}>
            <Orbit />
            觀賞
          </button>
          {work.modes.includes('fly') && (
            <button className="mode" aria-pressed={s.mode === 'fly'} onClick={() => change('fly')}>
              <Send />
              飛行
            </button>
          )}
          {s.explorer && (
            <button className="mode" aria-pressed={!!tour} onClick={() => change('walk')}>
              <Footprints />
              步行
            </button>
          )}
          <span className="rule" />
          <button className="mode" aria-pressed={panel === 'views'} onClick={() => toggle('views')}>
            <MapPin />
            鏡位
          </button>
          {tour ? (
            <button className="mode" aria-pressed={panel === 'journal'} onClick={() => toggle('journal')}>
              <BookOpen />
              手記
            </button>
          ) : (
            (!!stage.art.actions?.length || !!stage.art.parameters?.length) && (
              <button
                className={work.lab ? 'mode photo-button' : 'mode'}
                aria-pressed={panel === 'actions'}
                onClick={() => toggle('actions')}
              >
                {work.lab ? (
                  <>
                    <SlidersHorizontal />
                    實驗設定
                  </>
                ) : (
                  <>
                    <Hand />
                    互動
                  </>
                )}
              </button>
            )
          )}
          <IconButton title={tour ? '返回起點' : '重設鏡位'} icon={RotateCcw} onClick={reset} />
          {work.modes.includes('photo') && (
            <button className="mode photo-button" title="攝影模式（P）" onClick={() => s.beginPhoto()}>
              <Camera />
              攝影
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
// 讓分享網址保留步行入口。操作面板切換模式時沿用同一筆歷史和同一份 WebGL 場景。
function useWalkLink(studio: Studio | undefined, id: string) {
  const root = '#/work/' + id
  const walk = root + '/walk'
  useEffect(() => {
    if (!studio?.explorer) return
    const navigate = () => {
      const hash = location.hash
      if ((hash !== root && hash !== walk) || studio.photo?.busy) return
      if (studio.photo) studio.endPhoto()
      if (studio.explorer?.inspection) studio.explorer.putBack()
      if (hash === walk) studio.setMode('walk')
      else studio.preset(0)
    }
    window.addEventListener('hashchange', navigate)
    return () => window.removeEventListener('hashchange', navigate)
  }, [studio, root, walk])

  const mode = studio?.mode
  useEffect(() => {
    if (!studio?.explorer || mode === 'photo' || (location.hash !== root && location.hash !== walk)) return
    const url = mode === 'walk' ? walk : root
    if (location.hash !== url) history.replaceState(history.state, '', url)
  }, [studio, mode, root, walk])
}

export default function Viewer({ work }: { work: Work }) {
  const ref = useRef<HTMLCanvasElement>(null)
  const restoreId = location.hash.split('/')[3] === 'photo' ? location.hash.split('/')[4] : undefined
  const [studio, ready] = useState<Studio>()
  useWalkLink(studio, work.id)
  const tour = studio?.mode === 'walk' ? studio.explorer : undefined
  const Shell = tour?.world.game?.Shell
  const [debug, setDebug] = useState(false)
  const openDebug = useCallback(() => {
    setDebug(true)
    studio?.setMode('orbit')
  }, [studio])
  useEffect(() => {
    if (debug) setDebug(false)
  }, [debug])
  const [status, setStatus] = useState({ amount: 0.02, caption: '準備作品' })
  const [error, setError] = useState<string>()
  const [attempt, retry] = useReducer((n) => n + 1, 0)
  const [, update] = useReducer((n) => n + 1, 0)
  const report = useCallback((amount: number, caption: string) => setStatus({ amount, caption }), [])
  useEffect(() => {
    const controller = new AbortController()
    setError(undefined)
    Studio.open(work, ref.current!, controller.signal, report, update)
      .then((s) => {
        if (controller.signal.aborted) return
        if (!work.lab) remember(work.id)
        // 標題畫面延用同一個場景，玩家開始值守後才允許第一次自動存檔。
        if (s.explorer?.world.game?.Shell) s.explorer.holdSaves = true
        if (s.explorer && location.hash.split('/')[3] === 'walk') s.setMode('walk')
        ready(s)
        ref.current?.focus()
      })
      .catch((err) => {
        if (controller.signal.aborted) return
        console.error(err)
        setError(err instanceof Error ? err.message : '請重新開啟作品。')
      })
    return () => {
      controller.abort()
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {})
    }
  }, [work, attempt, report])
  useEffect(() => {
    if (!restoreId || !studio || studio.photo) return
    let alive = true
    getRecord(restoreId)
      .then((record) => {
        if (!alive) return
        if (!record || record.workId !== work.id) {
          notify('本機找不到這張照片。')
          return
        }
        studio.beginPhoto(record.shot)
        history.replaceState(null, '', '#/work/' + work.id)
      })
      .catch(() => notify('無法讀取這個拍攝位置。'))
    return () => {
      alive = false
    }
  }, [studio, restoreId, work.id])
  return (
    <main className="viewer" aria-label={work.title}>
      <canvas
        key={attempt}
        ref={ref}
        tabIndex={0}
        aria-label={work.title + ' 3D 畫面'}
        className={'surface ' + (studio?.mode ?? '')}
      />
      {!studio && (
        <div className="curtain" style={{ backgroundImage: 'url("' + work.cover + '")' }}>
          <Back />
          <div className="loading">
            <img src="./studio.svg" alt="" />
            <h1 title={work.title}>{work.title}</h1>
            {error ? (
              <>
                <p role="alert">{error}</p>
                <button className="secondary" onClick={retry}>
                  重新載入
                </button>
              </>
            ) : (
              <>
                <progress value={status.amount} max={1} />
                <p>{status.caption}</p>
              </>
            )}
          </div>
        </div>
      )}
      {studio?.photo ? (
        <CameraUI session={studio.photo} />
      ) : Shell && tour ? (
        <Shell tour={tour} openDebug={openDebug} />
      ) : studio?.explorer?.inspection ? (
        <Examine tour={studio.explorer} />
      ) : (
        studio && <Overlay studio={studio} debug={debug} />
      )}
    </main>
  )
}
