import { useEffect, useState } from 'react'
import {
  Activity,
  ArrowRight,
  Check,
  Copy,
  Crosshair,
  Eye,
  Hand,
  MapPin,
  Orbit,
  RotateCw,
  SlidersHorizontal,
  X,
} from 'lucide-react'
import type { Studio, Display } from '../engine/studio'
import { Dialog, IconButton, Range, Toggle } from '../components'
import { Preferences } from '../Settings'
import { notify } from '../store'

export const panelNames = {
  views: '預設鏡位',
  actions: '作品互動',
  settings: '偏好設定',
  debug: '開發工具',
}
export type Panel = keyof typeof panelNames
interface Props {
  studio: Studio
  close: () => void
}
export function Help({ onClose }: { onClose: () => void }) {
  const rows = [
    ['拖曳左鍵', '旋轉視角'],
    ['滾輪 / 兩指縮放', '調整距離'],
    ['右鍵拖曳 / 雙指平移', '移動觀察中心'],
    ['點兩下物件', '聚焦到該位置'],
    ['點選物件', '查看可用互動'],
    ['W A S D', '飛行移動'],
    ['Q / E', '下降 / 上升'],
    ['Shift', '加速'],
    ['1 / 2', '觀賞 / 飛行'],
    ['P', '進入或退出攝影模式'],
    ['R', '重設鏡位'],
    ['空白鍵', '暫停或播放'],
    ['H', '隱藏或顯示介面'],
    ['F', '全螢幕'],
    ['F3', '開發工具'],
    ['Esc', '關閉面板或顯示介面'],
  ]
  return (
    <Dialog title="操作說明" onClose={onClose} className="help">
      <div className="prose">
        {rows.map(([k, v]) => (
          <div className="row" key={k}>
            <kbd>{k}</kbd>
            <span>{v}</span>
          </div>
        ))}
      </div>
    </Dialog>
  )
}
function Debug({ studio }: { studio: Studio }) {
  const [, tick] = useState(0)
  useEffect(() => {
    const id = setInterval(() => tick((n) => n + 1), 450)
    return () => clearInterval(id)
  }, [])
  const stats = studio.stats,
    cam = studio.stage.camera
  const view = studio.rig.snapshot()
  const modes: Record<Display, string> = { normal: '原始', wire: '線框', normals: '法線' }
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(
        JSON.stringify(view, (_, v) => (typeof v === 'number' ? Number(v.toFixed(4)) : v), 2),
      )
      notify('已複製鏡位參數')
    } catch {
      notify('這個瀏覽器無法寫入剪貼簿。')
    }
  }
  return (
    <div className="debug">
      <h3>
        <Activity size={16} /> 即時渲染
      </h3>
      <dl>
        <dt>幀率</dt>
        <dd>{studio.paused ? '已暫停' : stats ? stats.fps.toFixed(1) + ' FPS' : '計算中'}</dd>
        <dt>每幀時間</dt>
        <dd>{stats?.ms.toFixed(1)} ms</dd>
        <dt>畫面尺寸</dt>
        <dd>
          {studio.canvas.width} × {studio.canvas.height}
        </dd>
        <dt>繪製次數</dt>
        <dd>{stats?.calls ?? '—'}</dd>
        <dt>三角形</dt>
        <dd>{stats?.triangles.toLocaleString() ?? '—'}</dd>
        <dt>幾何 / 紋理</dt>
        <dd>
          {stats?.geometries ?? '—'} / {stats?.textures ?? '—'}
        </dd>
      </dl>
      <h3>
        <Crosshair size={16} /> 鏡位
      </h3>
      <dl>
        <dt>座標</dt>
        <dd>{view.eye.map((v) => v.toFixed(2)).join(' , ')}</dd>
        <dt>目標</dt>
        <dd>{view.at.map((v) => v.toFixed(2)).join(' , ')}</dd>
        <dt>視野</dt>
        <dd>{cam.fov.toFixed(1)}°</dd>
      </dl>
      <button className="secondary" onClick={copy}>
        <Copy size={14} />
        複製鏡位
      </button>
      <h3>
        <Eye size={16} /> 顯示模式
      </h3>
      <div className="segmented">
        {(Object.keys(modes) as Display[]).map((k) => (
          <button key={k} aria-pressed={studio.display === k} onClick={() => studio.setDisplay(k)}>
            {modes[k]}
          </button>
        ))}
      </div>
    </div>
  )
}
export function SidePanel({
  studio,
  panel,
  close,
  openDebug,
}: Props & { panel: Panel; openDebug: () => void }) {
  const { art } = studio.stage
  const [speed, setSpeed] = useState(studio.rig.speedFactor)
  const Icon = { views: MapPin, actions: Hand, settings: SlidersHorizontal, debug: Activity }[panel]
  return (
    <aside className="side-panel panel" aria-label={panelNames[panel]}>
      <div className="panel-head">
        <Icon size={18} />
        <h2>{panelNames[panel]}</h2>
        <IconButton title="關閉面板" icon={X} size={18} onClick={close} />
      </div>
      <div className="panel-body">
        {panel === 'views' && (
          <>
            <div className="options">
              {art.views.map((v, i) => (
                <button
                  key={v.name}
                  className="view"
                  aria-pressed={studio.viewIndex === i}
                  onClick={() => {
                    studio.preset(i)
                    close()
                  }}
                >
                  <span className="num">{String(i + 1).padStart(2, '0')}</span>
                  {v.name}
                  {studio.viewIndex === i ? <Check size={17} /> : <ArrowRight size={16} />}
                </button>
              ))}
            </div>
            <button
              className="setting-row"
              onClick={() => studio.toggleAuto()}
              role="switch"
              aria-checked={studio.rig.auto}
            >
              <RotateCw size={17} />
              自動環繞
              <span className="switch" />
            </button>
          </>
        )}
        {panel === 'actions' && (
          <>
            {art.actions?.map((action) => (
              <div className="action" key={action.id}>
                {action.active ? (
                  <Toggle
                    label={action.label}
                    checked={action.active()}
                    onChange={() => studio.act(action)}
                  />
                ) : (
                  <button className="setting-row" onClick={() => studio.act(action)}>
                    {action.label}
                    <Hand size={18} />
                  </button>
                )}
                {action.focus && (
                  <IconButton
                    title={'查看' + action.label}
                    icon={Orbit}
                    onClick={() => {
                      studio.go(action.focus!)
                      close()
                    }}
                  />
                )}
              </div>
            ))}
          </>
        )}
        {panel === 'settings' && (
          <>
            {studio.mode === 'fly' && (
              <Range
                label="飛行速度"
                min={0.25}
                max={4}
                value={speed}
                unit="×"
                step={0.25}
                onChange={(v) => {
                  studio.rig.speedFactor = v
                  setSpeed(v)
                }}
              />
            )}
            <Preferences />
            <button className="setting-row debug-link" onClick={openDebug}>
              <Activity size={15} />
              開發工具 <kbd>F3</kbd>
            </button>
          </>
        )}
        {panel === 'debug' && <Debug studio={studio} />}
      </div>
    </aside>
  )
}
export function TouchFly({ studio }: { studio: Studio }) {
  const stick = studio.controls.stick
  const [cursor, set] = useState({ x: 0, y: 0 })
  return (
    <div className="touch-fly">
      <div
        className="stick"
        onPointerDown={(e) => e.currentTarget.setPointerCapture(e.pointerId)}
        onPointerMove={(e) => {
          if (!e.currentTarget.hasPointerCapture(e.pointerId)) return
          const bounds = e.currentTarget.getBoundingClientRect()
          const dx = e.clientX - bounds.left - bounds.width / 2,
            dy = e.clientY - bounds.top - bounds.height / 2
          const len = Math.max(33, Math.hypot(dx, dy))
          stick.x = dx / len
          stick.y = -dy / len
          set({ x: stick.x * 33, y: -stick.y * 33 })
        }}
        onLostPointerCapture={() => {
          stick.x = 0
          stick.y = 0
          set({ x: 0, y: 0 })
        }}
      >
        <div style={{ transform: 'translate(' + cursor.x + 'px,' + cursor.y + 'px)' }} />
      </div>
      <div className="elevator">
        {['KeyE', 'KeyQ'].map((key, i) => (
          <button
            key={key}
            className="glass"
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId)
              studio.controls.down.add(key)
            }}
            onLostPointerCapture={() => studio.controls.down.delete(key)}
          >
            {i ? '下降' : '上升'}
          </button>
        ))}
      </div>
    </div>
  )
}
