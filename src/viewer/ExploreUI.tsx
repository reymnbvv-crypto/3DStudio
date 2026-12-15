import { useEffect, useRef, type ReactNode } from 'react'
import {
  ArrowLeft,
  ArrowUpRight,
  Camera,
  Target,
  Check,
  Circle,
  Focus,
  FlipHorizontal2,
  Footprints,
  Hand,
  MapPin,
  Minus,
  Plus,
  RotateCcw,
  Volume2,
  VolumeX,
} from 'lucide-react'
import { Parameters } from './Parameters'
import { byId } from '../catalog'
import type { Explorer } from '../explore/explorer'
import { IconButton } from '../components'
import { WalkButton } from './WalkButton'
import { configure, store, useLocal } from '../store'
import './explore.css'

export function WalkTools({ tour }: { tour: Explorer }) {
  const { settings } = useLocal()
  const locked = tour.studio.controls.locked
  return (
    <>
      <IconButton
        title={settings.sound ? '關閉環境音效' : '開啟環境音效'}
        icon={settings.sound ? Volume2 : VolumeX}
        onClick={() => configure({ sound: !settings.sound })}
        active={settings.sound}
      />
      {document.pointerLockElement !== undefined && (
        <IconButton
          className="pointer-toggle"
          title={locked ? '釋放滑鼠' : '鎖定滑鼠'}
          icon={Focus}
          onClick={() => void tour.studio.controls.toggleLock()}
          active={locked}
        />
      )}
    </>
  )
}

export function Reticle({ tour }: { tour: Explorer }) {
  const text = tour.label
  return (
    <div className={'reticle' + (text ? ' available' : '')}>
      <i />
      {text && (
        <WalkButton className="interact panel" aria-label={text} run={() => tour.activate()}>
          <kbd>E</kbd>
          <Hand size={16} />
          {text}
        </WalkButton>
      )}
    </div>
  )
}

export function Journal({ tour, close }: { tour: Explorer; close: () => void }) {
  const entries = tour.world.discoveries ?? []
  const parameters = tour.world.game ? undefined : tour.studio.stage.art.parameters
  const Notes = tour.world.game?.Notebook
  return (
    <div className="journal">
      {Notes && <Notes tour={tour} close={close} />}
      {!!parameters?.length && (
        <details className="walk-parameters">
          <summary>調整場景</summary>
          <Parameters
            controls={parameters}
            onChange={() => {
              tour.studio.changed()
              tour.save()
            }}
          />
        </details>
      )}
      {entries.length > 0 && (
        <>
          <div className="row">
            <h3>探索足跡</h3>
            <span>
              {tour.found.size} / {entries.length}
            </span>
          </div>
          {entries.map((item) => {
            const done = tour.found.has(item.id)
            return (
              <section key={item.id} className={done ? 'visited' : ''}>
                {done ? <Check size={18} /> : <Circle size={15} />}
                <div>
                  <h4>{item.title}</h4>
                  <p>{item.description}</p>
                </div>
              </section>
            )
          })}
        </>
      )}
      <p>靠近目標，將準心對準物件。按 E 或點選提示互動。離開時會在這台裝置記住位置與足跡。</p>
      <button
        className="setting-row"
        onClick={() => {
          tour.travel()
          close()
        }}
      >
        <Footprints size={17} />
        返回探索起點
      </button>
    </div>
  )
}

export function Places({ tour, close }: { tour: Explorer; close: () => void }) {
  return (
    <>
      <h3 className="view-section">步行地點</h3>
      <div className="options">
        {tour.world.places?.map((p) => (
          <button
            key={p.name}
            className="view"
            onClick={() => {
              tour.travel(p)
              close()
            }}
          >
            <MapPin size={16} />
            {p.name}
          </button>
        ))}
      </div>
      <h3 className="view-section">切換至觀賞鏡位</h3>
    </>
  )
}

export function Examine({
  tour,
  tips,
  putBack,
}: {
  tour: Explorer
  tips?: ReactNode
  putBack?: () => void
}) {
  const item = tour.inspection!
  const optics = item.item.optics
  const related = item.item.workId && byId(item.item.workId)
  const last = useRef(new Map<number, { x: number; y: number }>())
  const update = () => tour.studio.invalidate()
  const returnItem = putBack ?? (() => tour.putBack())
  const turning = useRef(0)
  function stopTurn() {
    cancelAnimationFrame(turning.current)
    turning.current = 0
  }
  useEffect(() => stopTurn, [item])
  const flip = () => {
    if (!item.item.arrange || !store().settings.motion) {
      item.rotate(Math.PI, 0)
      update()
      return
    }
    if (turning.current) return
    const start = performance.now()
    let previous = 0
    const turn = (now: number) => {
      const f = Math.min(1, Math.max(0, (now - start) / 465))
      const angle = Math.PI * f * f * (3 - 2 * f)
      item.rotate(angle - previous, 0)
      previous = angle
      update()
      turning.current = f === 1 ? 0 : requestAnimationFrame(turn)
    }
    turning.current = requestAnimationFrame(turn)
  }
  const zoom = (multiplier: number) => {
    item.magnify(multiplier)
    update()
  }
  const reset = () => {
    stopTurn()
    item.reset()
    update()
  }
  useEffect(() => {
    const handle = (e: KeyboardEvent) => {
      if (e.metaKey || e.altKey || e.ctrlKey) return
      switch (tour.studio.controls.key(e.code)) {
        case 'Escape':
        case 'KeyE':
          if (!e.repeat) returnItem()
          break
        case 'KeyR':
          reset()
          break
        case 'ArrowLeft':
          item.rotate(-0.12, 0)
          break
        case 'ArrowRight':
          item.rotate(0.12, 0)
          break
        case 'ArrowUp':
          item.rotate(0, -0.12)
          break
        case 'ArrowDown':
          item.rotate(0, 0.12)
          break
        case 'Equal':
          zoom(1.1)
          break
        case 'Minus':
          zoom(1 / 1.1)
          break
        default:
          return
      }
      e.preventDefault()
      update()
    }
    window.addEventListener('keydown', handle)
    return () => window.removeEventListener('keydown', handle)
  })
  return (
    <section
      className={optics ? 'examine observing' : 'examine'}
      aria-label={optics ? '望遠鏡觀測' : '拿起觀察'}
    >
      {optics && <div className="eyepiece" aria-hidden="true" />}
      <div
        className="handling"
        onPointerDown={(e) => {
          last.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
          stopTurn()
          e.currentTarget.setPointerCapture(e.pointerId)
        }}
        onPointerMove={(e) => {
          const p = last.current.get(e.pointerId)
          if (!p) return
          const other = [...last.current.values()].find((a) => a !== p)
          if (other) {
            const a = Math.hypot(other.x - p.x, other.y - p.y)
            const b = Math.hypot(other.x - e.clientX, other.y - e.clientY)
            if (a > 0 && b > 0) zoom(b / a)
          } else item.rotate((e.clientX - p.x) * 0.009, (e.clientY - p.y) * 0.009)
          p.x = e.clientX
          p.y = e.clientY
          update()
        }}
        onLostPointerCapture={(e) => last.current.delete(e.pointerId)}
        onWheel={(e) => zoom(Math.exp(-e.deltaY * 0.0015))}
      />
      <header>
        <button className="secondary" onClick={returnItem}>
          <ArrowLeft size={17} />
          {optics ? '離開目鏡' : '放回原處'}
        </button>
        <div className="panel">
          <IconButton icon={Minus} title="拉遠" onClick={() => zoom(1 / 1.18)} />
          <IconButton icon={Plus} title="拉近" onClick={() => zoom(1.18)} />
          <IconButton icon={RotateCcw} title={optics ? '重設觀測方向' : '重設物件角度'} onClick={reset} />
          {optics ? (
            <button
              className="turn"
              onClick={() => {
                optics.find()
                update()
              }}
            >
              <Target size={16} />
              {optics.target}
            </button>
          ) : (
            <button className="turn" onClick={flip}>
              <FlipHorizontal2 size={16} />
              翻面
            </button>
          )}
        </div>
      </header>
      <footer>
        <h2>{item.item.title}</h2>
        <p>{item.item.description}</p>
        {item.item.transcript && (
          <details className="transcript">
            <summary>閱讀全文</summary>
            <div tabIndex={0}>{item.item.transcript}</div>
          </details>
        )}
        {optics && tour.studio.work.modes.includes('photo') && (
          <button className="related-work" onClick={() => tour.photoThroughScope()}>
            <Camera size={15} />
            轉入攝影
          </button>
        )}
        {related && (
          <a className="related-work" href={'#/work/' + related.id}>
            前往《{related.title}》<ArrowUpRight size={14} />
          </a>
        )}
        {tips ?? (
          <small>
            {optics ? '拖曳轉向 · 滾輪或雙指縮放 · 按 Esc 離開' : '拖曳旋轉 · 滾輪或雙指縮放 · 按 Esc 放回'}
          </small>
        )}
      </footer>
    </section>
  )
}
