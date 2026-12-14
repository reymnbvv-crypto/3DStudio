import { lazy, Suspense, useEffect, useMemo, useState, type PointerEvent } from 'react'
import {
  Activity,
  BookOpen,
  ArrowRight,
  Check,
  Copy,
  Crosshair,
  Eye,
  Footprints,
  Hand,
  MapPin,
  Orbit,
  RotateCw,
  SlidersHorizontal,
  X,
} from 'lucide-react'
import type { Studio, Display } from '../engine/studio'
import { Dialog, IconButton, Range, Toggle } from '../components'
import { Journal, Places } from './ExploreUI'
import { Preferences } from '../Settings'
import { notify } from '../store'
import { Parameters } from './Parameters'
import { memoryLabel, profileScene } from '../editor/profile'
const Inspector = lazy(() => import('../editor/Inspector'))

export const panelNames = {
  views: '預設鏡位',
  actions: '作品互動',
  journal: '探索手記',
  settings: '偏好設定',
  debug: '開發工具',
}
export type Panel = keyof typeof panelNames
interface Props {
  studio: Studio
  close: () => void
}
export function Help({ onClose, studio }: { onClose: () => void; studio: Studio }) {
  const rows = [
    ...(studio.explorer
      ? [
          ['3', '步行探索'],
          ['拖曳 / 方向鍵', '步行時轉向'],
          ['按 L / 雙擊空白處', '鎖定滑鼠，Esc 釋放'],
          ['W A S D / Shift', '步行移動 / 加速跑步'],
          ['空白鍵 / C', '步行時跳躍 / 按住蹲下'],
          ['E / 點選提示', '互動或放回物件'],
          ['J / R', '探索手記 / 回到起點'],
        ]
      : []),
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
    ['空白鍵', '觀賞與飛行時暫停 / 播放'],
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
  const [editing, setEditing] = useState(false)
  const [revision, tick] = useState(0)
  const costs = useMemo(() => profileScene(studio.stage.scene), [studio, revision])
  useEffect(() => {
    const id = setInterval(() => tick((n) => n + 1), 450)
    return () => clearInterval(id)
  }, [])
  const stats = studio.stats,
    cam = studio.stage.camera
  const view = studio.rig.snapshot()
  const modes: Record<Display, string> = { normal: '原始', wire: '線框', normals: '法線' }
  const tour = studio.explorer
  const copy = async (walk = false) => {
    try {
      await navigator.clipboard.writeText(
        JSON.stringify(
          walk ? tour?.pose : view,
          (_, v) => (typeof v === 'number' ? Number(v.toFixed(4)) : v),
          2,
        ),
      )
      notify(walk ? '已複製步行位置' : '已複製鏡位參數')
    } catch {
      notify('這個瀏覽器無法寫入剪貼簿。')
    }
  }
  if (editing)
    return (
      <Suspense fallback={<p>載入編輯工具…</p>}>
        <Inspector back={() => setEditing(false)} studio={studio} />
      </Suspense>
    )
  return (
    <div className="debug">
      <button
        className="secondary editor-launch"
        onClick={() => {
          if (studio.mode === 'walk' && tour?.world.game) studio.setMode('orbit')
          setEditing(true)
        }}
      >
        編輯場景
      </button>
      {!studio.work.lab && (
        <a className="secondary" href="#/lab">
          開啟技術展示場
        </a>
      )}
      <h3>
        <Activity size={16} /> 即時渲染
      </h3>
      <dl>
        <dt>幀率</dt>
        <dd>{studio.paused ? '已暫停' : stats?.fps ? stats.fps.toFixed(1) + ' FPS' : '計算中'}</dd>
        {studio.limited && (
          <>
            <dt>效能保護</dt>
            <dd>簡化細節與光影</dd>
          </>
        )}
        <dt>每幀時間</dt>
        <dd>{stats?.ms ? stats.ms.toFixed(1) + ' ms' : '—'}</dd>
        <dt>畫面尺寸</dt>
        <dd>
          {studio.canvas.width} × {studio.canvas.height}
        </dd>
        <dt>繪製次數</dt>
        <dd>{stats?.calls ?? '—'}</dd>
        <dt>三角形</dt>
        <dd>{stats?.triangles.toLocaleString() ?? '—'}</dd>
        <dt>網格 / 實例</dt>
        <dd>
          {costs.meshes} / {costs.instances.toLocaleString()}
        </dd>
        <dt>材質 / 光源</dt>
        <dd>
          {costs.materials} / {costs.lights}
        </dd>
        <dt>幾何緩衝</dt>
        <dd>{memoryLabel(costs.geometryBytes)}</dd>
        <dt>紋理估算</dt>
        <dd>{memoryLabel(costs.mapBytes)}</dd>
        <dt>幾何 / 紋理</dt>
        <dd>
          {stats?.geometries ?? '—'} / {stats?.textures ?? '—'}
        </dd>
      </dl>
      <details className="node-cost">
        <summary>面數最高的網格</summary>
        {costs.largest.map((m, i) => (
          <p key={i}>
            {m.name}
            <span>{m.triangles.toLocaleString()} 面</span>
          </p>
        ))}
      </details>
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
      <button className="secondary" onClick={() => copy()}>
        <Copy size={14} />
        複製鏡位
      </button>
      {tour && (
        <>
          <h3>
            <Footprints size={16} />
            探索場地
          </h3>
          <dl>
            <dt>碰撞體 / 互動點</dt>
            <dd>
              {tour.world.colliders.length} / {tour.world.encounters?.length ?? 0}
            </dd>
            {studio.mode === 'walk' && (
              <>
                <dt>區域 / 材質</dt>
                <dd>
                  {tour.zone ?? '—'} / {tour.player.floor.material}
                </dd>
                <dt>地面高度</dt>
                <dd>{tour.player.floor.y.toFixed(3)} m</dd>
              </>
            )}
          </dl>
          {studio.mode === 'walk' && (
            <button className="secondary" onClick={() => copy(true)}>
              <Copy size={14} />
              複製步行位置
            </button>
          )}
          <Toggle
            label="顯示碰撞範圍"
            checked={studio.showCollisions}
            onChange={() => studio.toggleCollisions()}
          />
          {studio.showCollisions && <p className="debug-key">綠色為碰撞體，橙色為互動目標。</p>}
        </>
      )}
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
  const title = studio.work.lab && panel === 'actions' ? '實驗設定' : panelNames[panel]
  const Icon = {
    journal: BookOpen,
    views: MapPin,
    actions: Hand,
    settings: SlidersHorizontal,
    debug: Activity,
  }[panel]
  return (
    <aside className="side-panel panel" aria-label={title}>
      <div className="panel-head">
        <Icon size={18} />
        <h2>{title}</h2>
        <IconButton title="關閉面板" icon={X} size={18} onClick={close} />
      </div>
      <div className="panel-body">
        {panel === 'journal' && studio.explorer && <Journal tour={studio.explorer} close={close} />}
        {panel === 'views' && studio.mode === 'walk' && studio.explorer && (
          <Places tour={studio.explorer} close={close} />
        )}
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
            {art.parameters && <Parameters controls={art.parameters} onChange={() => studio.changed()} />}
            {!studio.work.lab &&
              art.actions
                ?.filter((a) => !a.walkOnly)
                .map((action) => (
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
            {studio.mode === 'walk' && art.parameters && (
              <Parameters controls={art.parameters} onChange={() => studio.changed()} />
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
  const tour = studio.mode === 'walk' ? studio.explorer : undefined
  useEffect(() => () => studio.controls.reset(), [studio, tour])
  const [cursor, set] = useState({ x: 0, y: 0 })
  const steer = (e: PointerEvent<HTMLDivElement>) => {
    const bounds = e.currentTarget.getBoundingClientRect()
    const dx = e.clientX - bounds.left - bounds.width / 2,
      dy = e.clientY - bounds.top - bounds.height / 2
    const length = Math.hypot(dx, dy)
    const scale = length < 4 ? 0 : 1 / Math.max(33, length)
    stick.x = dx * scale
    stick.y = -dy * scale
    set({ x: stick.x * 33, y: -stick.y * 33 })
  }
  return (
    <div className="touch-fly">
      <div
        className="stick"
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId)
          steer(e)
        }}
        onPointerMove={(e) => {
          if (e.currentTarget.hasPointerCapture(e.pointerId)) steer(e)
        }}
        onLostPointerCapture={() => {
          stick.x = 0
          stick.y = 0
          set({ x: 0, y: 0 })
        }}
      >
        <div style={{ transform: 'translate(' + cursor.x + 'px,' + cursor.y + 'px)' }} />
      </div>
      {tour ? (
        <div className="elevator walk-buttons">
          <button className="glass" onClick={() => tour.player.jump()}>
            跳躍
          </button>
          <button className="glass" aria-pressed={tour.running} onClick={() => tour.toggleRun()}>
            跑步
          </button>
          <button className="glass" aria-pressed={tour.crouch} onClick={() => tour.toggleCrouch()}>
            蹲下
          </button>
        </div>
      ) : (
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
      )}
    </div>
  )
}
