import { useCallback, useEffect, useReducer, useRef, useState } from 'react'
import {
  ArrowLeft,
  Camera,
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
import CameraUI from '../photo/CameraUI'
import { getRecord } from '../photo/library'

function Back() {
  return (
    <a className="icon back" href="#/" title="回作品大廳" aria-label="回作品大廳">
      <ArrowLeft size={21} />
    </a>
  )
}
async function fullscreen() {
  try {
    if (document.fullscreenElement) await document.exitFullscreen()
    else await document.documentElement.requestFullscreen()
  } catch {
    notify('目前的瀏覽器無法使用全螢幕。')
  }
}
function Overlay({ studio: s }: { studio: Studio }) {
  const [panel, setPanel] = useState<Panel>()
  const [hidden, hide] = useState(false)
  const [help, showHelp] = useState(false)
  const [full, setFull] = useState(!!document.fullscreenElement)
  const { settings } = useLocal()
  const { work, stage } = s
  const orbit = s.mode === 'orbit'
  const toggle = (name: Panel) => setPanel((p) => (p === name ? undefined : name))
  const reset = () => {
    s.preset(0)
    setPanel(undefined)
  }
  useEffect(() => {
    const onFull = () => setFull(!!document.fullscreenElement)
    document.addEventListener('fullscreenchange', onFull)
    return () => document.removeEventListener('fullscreenchange', onFull)
  }, [])
  useEffect(() => {
    s.controls.enabled = !help
    s.controls.reset()
    function key(e: KeyboardEvent) {
      if (help || e.repeat || e.altKey || e.ctrlKey || e.metaKey || editing(e.target)) return
      switch (e.code) {
        case 'Escape':
          setPanel(undefined)
          hide(false)
          s.selected = undefined
          break
        case 'Digit1':
          s.setMode('orbit')
          break
        case 'Digit2':
          s.setMode('fly')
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
          toggle('debug')
          break
        case 'Space':
          if (e.target instanceof HTMLButtonElement) return
          e.preventDefault()
          s.togglePaused()
          break
      }
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [s, help])
  if (hidden)
    return (
      <IconButton className="reveal-ui glass" icon={Eye} title="顯示介面" onClick={() => hide(false)} />
    )
  return (
    <div className="viewer-ui">
      <div className="viewer-top">
        <div className="work-id">
          <Back />
          <div>
            <h1>{work.title}</h1>
            <span>{work.subtitle}</span>
          </div>
        </div>
        <div className="top-controls panel">
          <Favorite id={work.id} />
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
      {help && <Help onClose={() => showHelp(false)} />}
      {s.mode === 'fly' && !panel && <TouchFly studio={s} />}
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
                {orbit ? '左鍵旋轉 · 滾輪縮放 · 右鍵平移' : '拖曳轉向 · WASD 移動 · Q / E 升降'}
              </span>
              <span className="touch-text">
                {orbit ? '拖曳旋轉 · 雙指縮放及平移' : '拖曳轉向 · 搖桿移動'}
              </span>
            </div>
          )
        )}
        <div className="dock panel" role="group" aria-label="觀賞工具">
          <button className="mode" aria-pressed={orbit} onClick={() => s.setMode('orbit')}>
            <Orbit />
            觀賞
          </button>
          <button className="mode" aria-pressed={s.mode === 'fly'} onClick={() => s.setMode('fly')}>
            <Send />
            飛行
          </button>
          <span className="rule" />
          <button className="mode" aria-pressed={panel === 'views'} onClick={() => toggle('views')}>
            <MapPin />
            鏡位
          </button>
          {!!stage.art.actions?.length && (
            <button className="mode" aria-pressed={panel === 'actions'} onClick={() => toggle('actions')}>
              <Hand />
              互動
            </button>
          )}
          <IconButton title="重設鏡位" icon={RotateCcw} onClick={reset} />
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
export default function Viewer({ work }: { work: Work }) {
  const ref = useRef<HTMLCanvasElement>(null)
  const restoreId = location.hash.split('/')[3] === 'photo' ? location.hash.split('/')[4] : undefined
  const [studio, ready] = useState<Studio>()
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
        remember(work.id)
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
            <h1>{work.title}</h1>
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
      {studio?.photo ? <CameraUI session={studio.photo} /> : studio && <Overlay studio={studio} />}
    </main>
  )
}
