import {
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type CSSProperties,
  type PointerEvent,
} from 'react'
import { ArrowDownToLine, ArrowUp, BookOpen, Footprints, Hand, Pause, ScanEye, X } from 'lucide-react'
import type { Explorer } from '../../explore/explorer'
import { WalkButton } from '../../viewer/WalkButton'
import { getWatchPrefs, keyLabel, setWatchPrefs, useWatchPrefs } from './watchPrefs'
import './watchHUD.css'

interface HUDProps {
  tour: Explorer
  pause: () => void
  journal: () => void
  focus: (pressed: boolean) => void
  hidden: boolean
}

const coarse = matchMedia('(any-pointer: coarse)')
function listen(fn: () => void) {
  coarse.addEventListener('change', fn)
  return () => coarse.removeEventListener('change', fn)
}
const useTouch = () => useSyncExternalStore(listen, () => coarse.matches)

function remember(id: string) {
  const { tutorialSeen } = getWatchPrefs()
  if (!tutorialSeen.includes(id)) setWatchPrefs({ tutorialSeen: [...tutorialSeen, id] })
}

export function ReadingTips() {
  const touch = useTouch()
  const [first] = useState(() => {
    const prefs = getWatchPrefs()
    return prefs.tutorial && !prefs.tutorialSeen.includes('read')
  })
  useEffect(() => {
    if (first) {
      remember('read')
      remember('use')
    }
  }, [first])
  if (!first) return null
  return (
    <small>{touch ? '雙指縮放 · 點翻面看背面 · 放回原處結束' : '滾輪縮放 · 點翻面看背面 · Esc 放回'}</small>
  )
}

// 根據實際視角與腳步判斷是否學會，拖曳、鎖定滑鼠和自訂按鍵都適用。
export function WatchHints({
  tour,
  holding,
  stairs,
  moving,
  used,
}: {
  tour: Explorer
  holding: boolean
  stairs: boolean
  moving: boolean
  used: boolean
}) {
  const touch = useTouch()
  const seen = useWatchPrefs().tutorialSeen
  const held = useRef(holding)
  const look = !seen.includes('look')
  const walk = !seen.includes('walk')
  useEffect(() => {
    if (!look && !walk) return
    const { x, z, yaw, pitch } = tour.pose
    const id = window.setInterval(() => {
      const now = tour.pose
      if (look && Math.abs((yaw ?? 0) - (now.yaw ?? 0)) + Math.abs((pitch ?? 0) - (now.pitch ?? 0)) > 0.12)
        remember('look')
      if (walk && Math.hypot(now.x - x, now.z - z) > 0.28) remember('walk')
    }, 200)
    return () => clearInterval(id)
  }, [tour, walk, look])
  useEffect(() => {
    if (held.current && !holding) remember('hold')
    held.current = holding
    if (used) remember('use')
    if (moving) remember('stairs')
  }, [used, moving, holding])
  function nextTip() {
    if (tour.label && !used && !seen.includes('use')) return 'use'
    if (stairs && !moving && !seen.includes('stairs')) return 'stairs'
    if (holding && !seen.includes('hold')) return 'hold'
    if (look) return 'look'
    if (walk) return 'walk'
  }
  const tip = nextTip()
  useEffect(() => {
    if (!tip) return
    const timer = window.setTimeout(() => remember(tip), 8000)
    return () => clearTimeout(timer)
  }, [tip])
  if (!tip) return null
  const hints = {
    look: touch
      ? '在右側滑動，環顧四周'
      : tour.studio.controls.locked
        ? '移動滑鼠，環顧四周'
        : '拖曳畫面，環顧四周',
    walk: touch
      ? '推動左側搖桿走動'
      : '用 ' + ['KeyW', 'KeyA', 'KeyS', 'KeyD'].map(keyLabel).join(' ') + ' 走動',
    use: touch ? '對準物件，點右側的手掌' : '對準物件，按 ' + keyLabel('KeyE') + ' 或滑鼠左鍵互動',
    hold: '對準桌面或窗台，就能放下物品',
    stairs: (touch ? '輕點沿梯行走' : '按 ' + keyLabel('KeyG') + ' 沿梯行走') + '，自行移動會停步',
  }
  return (
    <div key={tip} className="watch-guide" role="status">
      {hints[tip]}
      {(touch || !tour.studio.controls.locked) && (
        <WalkButton run={() => remember(tip)} aria-label="略過這則提示">
          <X size={15} />
        </WalkButton>
      )}
    </div>
  )
}

function Joystick({ tour }: { tour: Explorer }) {
  const stick = tour.studio.controls.stick
  const knob = useRef<HTMLDivElement>(null)
  const pointer = useRef<number | null>(null)
  function reset() {
    pointer.current = null
    stick.x = stick.y = 0
    if (knob.current) knob.current.style.transform = ''
  }
  useEffect(() => reset, [stick])
  function steer(e: PointerEvent<HTMLDivElement>) {
    if (e.pointerId !== pointer.current) return
    const b = e.currentTarget.getBoundingClientRect()
    const dx = e.clientX - b.x - b.width / 2
    const dy = e.clientY - b.y - b.height / 2
    const radius = b.width * 0.32
    const length = Math.hypot(dx, dy)
    const scale = length < 4 ? 0 : 1 / Math.max(radius, length)
    stick.x = dx * scale
    stick.y = -dy * scale
    if (knob.current)
      knob.current.style.transform = 'translate(' + stick.x * radius + 'px,' + -stick.y * radius + 'px)'
  }
  return (
    <div
      className="stick"
      aria-label="移動搖桿"
      role="group"
      onPointerDown={(e) => {
        if (pointer.current !== null) return
        e.currentTarget.setPointerCapture(e.pointerId)
        pointer.current = e.pointerId
        steer(e)
      }}
      onPointerMove={steer}
      onLostPointerCapture={(e) => {
        if (pointer.current === e.pointerId) reset()
      }}
    >
      <div ref={knob} />
    </div>
  )
}

function TouchControls({ tour, pause, journal, focus, hidden }: HUDProps) {
  const label = tour.label
  const [zoom, setZoom] = useState(false)
  useEffect(() => {
    if (zoom && hidden) {
      setZoom(false)
      focus(false)
    }
  }, [zoom, hidden, focus])
  return (
    <>
      <div className="watch-touch-menu">
        {!hidden && (
          <WalkButton aria-label="手記" data-watch-sound="paper" run={journal}>
            <BookOpen />
          </WalkButton>
        )}
        <WalkButton aria-label="暫停遊戲" data-watch-sound="back" run={pause}>
          <Pause />
        </WalkButton>
      </div>
      {!hidden && (
        <>
          <Joystick tour={tour} />
          <div className="watch-buttons">
            <WalkButton aria-label="跑步" aria-pressed={tour.running} run={() => tour.toggleRun()}>
              <Footprints />
            </WalkButton>
            <WalkButton aria-label="跳躍" run={() => tour.player.jump()}>
              <ArrowUp />
            </WalkButton>
            <button
              aria-label="按住聚焦"
              aria-pressed={zoom}
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture(e.pointerId)
                setZoom(true)
                focus(true)
              }}
              onLostPointerCapture={() => {
                setZoom(false)
                focus(false)
              }}
            >
              <ScanEye />
            </button>
            <WalkButton aria-label="蹲下" aria-pressed={tour.crouch} run={() => tour.toggleCrouch()}>
              <ArrowDownToLine />
            </WalkButton>
            <WalkButton
              aria-label={label || '互動'}
              className="interact"
              disabled={!label}
              run={() => {
                if (label && label === tour.label) tour.activate()
              }}
            >
              <Hand />
            </WalkButton>
          </div>
        </>
      )}
    </>
  )
}

export function WatchHUD(props: HUDProps) {
  const { tour, hidden, journal } = props
  const Status = tour.world.game?.Status
  const touch = useTouch()
  const { touchSize, touchOpacity, touchInset, touchLift, subtitleScale, hud } = useWatchPrefs()
  const label = tour.label
  const style = {
    '--watch-size': touchSize / 100,
    '--watch-opacity': touchOpacity / 100,
    '--watch-inset': touchInset + 'px',
    '--watch-lift': touchLift + 'px',
    '--watch-subtitle': subtitleScale / 100,
  } as CSSProperties
  return (
    <div className="watch-hud" data-hud={hud} data-touch={touch || undefined} style={style}>
      {Status && <Status tour={tour} open={journal} hidden={hidden} />}
      {!hidden && (
        <>
          <i className="watch-sight" data-ready={!!label || undefined} />
          {label && (
            <div className="watch-prompt">
              {touch ? (
                <span>{label}</span>
              ) : (
                <WalkButton className="interact" aria-label={label} run={() => tour.activate()}>
                  <kbd>{keyLabel('KeyE')}</kbd> {label}
                </WalkButton>
              )}
            </div>
          )}
          {!touch && hud === 'full' && (
            <div className="watch-help">
              <kbd>{keyLabel('KeyJ')}</kbd> 手記
              <kbd>{keyLabel('KeyP')}</kbd> 攝影
              <kbd>Esc</kbd> 暫停
            </div>
          )}
        </>
      )}
      {touch && <TouchControls {...props} />}
    </div>
  )
}
