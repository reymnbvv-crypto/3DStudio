import { SceneControls } from './SceneControls'
import { PositionControls } from './PositionControls'
import { readShot } from './recipe'
import { Transfer } from './Transfer'
import { EffectControls } from '../viewer/EffectControls'
import { originalEffects } from '../engine/effects'
import { useEffect, useLayoutEffect, useReducer, useRef, useState } from 'react'
import {
  ArrowLeft,
  Bookmark,
  Camera,
  Check,
  CircleHelp,
  Copy,
  Clock3,
  Download,
  Focus,
  Images,
  Plus,
  RotateCcw,
  Scan,
  Trash2,
  X,
} from 'lucide-react'
import { Dialog, IconButton, Range, Toggle } from '../components'
import { notify } from '../store'
import { editing } from '../engine/controls'
import {
  bookmarks,
  removeBookmark,
  saveBookmark,
  saveFile,
  savePhoto,
  useUrl,
  type Bookmark as Saved,
} from './library'
import {
  checkDimensions,
  dims,
  fileSize,
  guides,
  looks,
  ratios,
  reopenShot,
  sampleCounts,
  seconds,
  type Options,
  type Photo,
} from './options'
import { maxPixels, type CaptureProgress } from './expose'
import type { CameraSession } from './session'
import './camera.css'

function Menu<T extends string>({
  label,
  values,
  value,
  onChange,
}: {
  label: string
  values: Record<T, string>
  value: T
  onChange: (v: T) => void
}) {
  return (
    <label className="menu setting-row">
      <span>{label}</span>
      <select aria-label={label} value={value} onChange={(e) => onChange(e.target.value as T)}>
        {(Object.keys(values) as T[]).map((v) => (
          <option key={v} value={v}>
            {values[v]}
          </option>
        ))}
      </select>
    </label>
  )
}

function Viewfinder({ session }: { session: CameraSession }) {
  const ref = useRef<HTMLDivElement>(null)
  const ratio = ratios[session.options.ratio]
  // 取景區與 WebGL 畫布重疊。畫布一直留在原位置，開關攝影模式不重建 WebGL context。
  useLayoutEffect(() => {
    const slot = ref.current!
    const { canvas } = session.studio
    const fit = () => {
      const rect = slot.getBoundingClientRect()
      const w = Math.min(rect.width, rect.height * ratio),
        h = w / ratio
      const l = (rect.width - w) * 0.5,
        t = (rect.height - h) * 0.5
      Object.assign(canvas.style, {
        width: w + 'px',
        height: h + 'px',
        left: rect.left + l + 'px',
        top: rect.top + t + 'px',
      })
      Object.assign((slot.firstElementChild as HTMLElement).style, {
        width: w + 'px',
        height: h + 'px',
        left: l + 'px',
        top: t + 'px',
      })
      session.studio.resize()
    }
    fit()
    const observer = new ResizeObserver(fit)
    observer.observe(slot)
    addEventListener('resize', fit)
    return () => {
      observer.disconnect()
      removeEventListener('resize', fit)
      for (const k of ['width', 'height', 'left', 'top'] as const) canvas.style[k] = ''
      session.studio.resize()
    }
  }, [session, ratio])
  return (
    <div ref={ref} className="frame-slot">
      <div className={'guides ' + session.options.grid} aria-hidden="true">
        <i />
        <i />
        <i />
        <i />
        <span className="center-mark" />
      </div>
    </div>
  )
}

function Viewmarks({
  session,
  close,
  onLoad,
}: {
  session: CameraSession
  close: () => void
  onLoad: () => void
}) {
  const [list, set] = useState<Saved[]>([])
  const [name, input] = useState('')
  const [erase, ask] = useState('')
  const workId = session.studio.work.id
  const [error, message] = useState('')
  const reload = () =>
    bookmarks(workId)
      .then(set)
      .catch(() => message('無法開啟本機鏡位。'))
  useEffect(() => {
    void reload()
  }, [workId])
  return (
    <Dialog title="我的鏡位" onClose={close}>
      <div className="prose">
        <p>把目前的構圖、光線和拍攝設定儲存在這台裝置。</p>
        <form
          className="bookmark-name"
          onSubmit={async (e) => {
            e.preventDefault()
            let shot
            try {
              shot = readShot(session.snapshot())
            } catch (err) {
              message(err instanceof Error ? err.message : '請先檢查鏡位設定。')
              return
            }
            try {
              await saveBookmark(name.trim() || '鏡位 ' + (list.length + 1), workId, shot)
              input('')
              message('')
              await reload()
            } catch {
              message('儲存失敗，請確認瀏覽器的本機儲存權限。')
            }
          }}
        >
          <input
            value={name}
            onChange={(e) => input(e.target.value)}
            placeholder="鏡位名稱"
            aria-label="鏡位名稱"
            maxLength={32}
          />
          <button className="primary">
            <Plus size={16} />
            儲存鏡位
          </button>
        </form>
        <Transfer
          session={session}
          onLoad={() => {
            onLoad()
            close()
          }}
        />
        {error && <p role="alert">{error}</p>}
        {list.map((entry) => (
          <div className="saved-view" key={entry.id}>
            <button
              onClick={() => {
                session.restore(reopenShot(entry.shot))
                onLoad()
                close()
              }}
            >
              <Scan size={17} />
              <span>{entry.name}</span>
              <small>{entry.shot.options.focal} mm</small>
            </button>
            {erase === entry.id ? (
              <>
                <button
                  className="text-button"
                  onClick={async () => {
                    try {
                      await removeBookmark(entry.id)
                      ask('')
                      await reload()
                    } catch {
                      message('無法刪除鏡位。')
                    }
                  }}
                >
                  確認刪除
                </button>
                <IconButton title="取消" icon={X} onClick={() => ask('')} />
              </>
            ) : (
              <IconButton
                title={'刪除' + entry.name}
                icon={Trash2}
                size={16}
                onClick={() => ask(entry.id)}
              />
            )}
          </div>
        ))}
      </div>
    </Dialog>
  )
}
const tabs = { lens: '鏡頭', pose: '位置', scene: '場景', tone: '調色', output: '輸出' }
const sizeLabels = {
  quick: '快速 · 960',
  hd: 'Full HD · 1920',
  qhd: '2K · 2560',
  uhd: '4K · 3840',
  eight: '8K · 7680',
  custom: '自訂長邊',
}
function Editor({
  session,
  tab,
  onChange,
  refresh,
  probe,
  estimate,
  invalid,
}: {
  session: CameraSession
  probe: () => void
  estimate: string
  invalid: string
  tab: keyof typeof tabs
  onChange: (o: Partial<Options>) => void
  refresh: () => void
}) {
  const o = session.options
  const maxFocus = Math.max(10, session.rig.camera.far * 0.8)
  const { width, height } = dims(o)
  const approximate = width * height * o.samples
  if (tab === 'pose')
    return (
      <>
        <PositionControls session={session} refresh={() => onChange({})} />
        <h3>比較構圖</h3>
        <button
          className="secondary"
          onClick={() => {
            session.copyToOther()
            notify('已將目前構圖複製到另一組')
          }}
        >
          <Copy size={15} />將 {session.side} 複製到 {session.side === 'A' ? 'B' : 'A'}
        </button>
        <p className="helper">
          取景框上方可切換 A、B。A 從進入時的畫面開始，兩組各自保留構圖、場景和攝影設定，直到離開攝影模式。
        </p>
      </>
    )
  if (tab === 'scene') return <SceneControls session={session} onChange={onChange} />
  if (tab === 'lens')
    return (
      <>
        <Menu
          label="畫面比例"
          values={
            Object.fromEntries(Object.keys(ratios).map((k) => [k, k])) as Record<Options['ratio'], string>
          }
          value={o.ratio}
          onChange={(ratio) => onChange({ ratio: ratio as Options['ratio'] })}
        />
        <Menu label="構圖輔助" values={guides} value={o.grid} onChange={(grid) => onChange({ grid })} />
        <Range
          label="焦距"
          value={Math.log(o.focal)}
          display={o.focal + ' mm'}
          min={Math.log(8)}
          max={Math.log(1200)}
          step={0.001}
          onChange={(v) => onChange({ focal: Number(Math.exp(v).toFixed(1)) })}
        />
        <div className="stops focal-stops">
          {[14, 24, 35, 50, 85, 135, 300, 600].map((mm) => (
            <button key={mm} aria-pressed={o.focal === mm} onClick={() => onChange({ focal: mm })}>
              {mm}
            </button>
          ))}
        </div>
        <Range
          label="傾斜角度"
          min={-90}
          max={90}
          step={0.5}
          unit="°"
          value={o.roll}
          onChange={(roll) => onChange({ roll })}
        />
        <Range
          label="景深模糊"
          min={0}
          max={100}
          value={o.depth}
          unit="%"
          onChange={(depth) => onChange({ depth })}
        />
        {o.depth > 0 && (
          <>
            <Menu
              label="景深方式"
              values={{ screen: '即時散景', aperture: '光圈取樣' }}
              value={o.lens ?? 'screen'}
              onChange={(lens) => onChange({ lens })}
            />
            {o.lens === 'aperture' && (
              <p className="helper">
                {o.samples === 1
                  ? '1× 使用即時散景。改用 4× 以上可啟動光圈取樣。'
                  : '預覽使用即時散景。拍攝時相機會從光圈內多個位置取樣，16× 以上邊緣較平滑。'}
              </p>
            )}
          </>
        )}
        <Range
          label="對焦距離"
          min={-2}
          max={Math.log10(maxFocus)}
          step={0.001}
          value={Math.log10(Math.max(0.01, Math.min(o.focus, maxFocus)))}
          display={o.focus.toFixed(2) + ' m'}
          onChange={(v) => onChange({ focus: Number((10 ** v).toFixed(2)) })}
        />
        <p className="helper">
          <Focus size={15} />
          點選畫面對焦，開啟景深模糊後可預覽效果。
        </p>
        <Toggle
          label="精密運鏡"
          checked={session.precise}
          onChange={(v) => {
            session.setPrecision(v)
            refresh()
          }}
        />
      </>
    )
  if (tab === 'tone')
    return (
      <>
        <Menu label="色調" values={looks} value={o.look} onChange={(look) => onChange({ look })} />
        <Range
          label="曝光補償"
          min={-3}
          max={3}
          step={0.1}
          unit=" EV"
          value={o.ev}
          onChange={(ev) => onChange({ ev })}
        />
        <Range
          label="白平衡（冷 → 暖）"
          min={-100}
          max={100}
          value={o.warmth}
          onChange={(warmth) => onChange({ warmth })}
        />
        <Range
          label="對比"
          min={-100}
          max={100}
          value={o.contrast}
          onChange={(contrast) => onChange({ contrast })}
        />
        <Range
          label="飽和度"
          min={-100}
          max={100}
          value={o.saturation}
          onChange={(saturation) => onChange({ saturation })}
        />
        <Range
          label="暗角"
          min={0}
          max={100}
          value={o.vignette}
          onChange={(vignette) => onChange({ vignette })}
        />
        <button
          className="text-button"
          onClick={() =>
            onChange({ look: 'natural', ev: 0, warmth: 0, contrast: 0, saturation: 0, vignette: 0 })
          }
        >
          還原調色
        </button>
        <h3>光影效果</h3>
        <EffectControls
          effects={o.effects ?? originalEffects}
          onChange={(effects) => onChange({ effects })}
        />
      </>
    )
  return (
    <>
      <Menu label="輸出長邊" values={sizeLabels} value={o.size} onChange={(size) => onChange({ size })} />
      {o.size === 'custom' && (
        <label className="menu setting-row">
          自訂像素
          <input
            type="number"
            min={Math.ceil(64 * Math.max(ratios[o.ratio], 1 / ratios[o.ratio]))}
            max={8192}
            step={1}
            value={o.edge || ''}
            onChange={(e) => onChange({ edge: e.target.valueAsNumber || 0 })}
          />
        </label>
      )}
      <Menu
        label="檔案格式"
        values={{ png: 'PNG', jpeg: 'JPEG' }}
        value={o.format}
        onChange={(format) => onChange({ format })}
      />
      <h3>超採樣</h3>
      <div className="sampling">
        {sampleCounts.map((samples) => (
          <button key={samples} onClick={() => onChange({ samples })} aria-pressed={o.samples === samples}>
            {samples}×
          </button>
        ))}
      </div>
      <p className="helper">增加取樣次數能改善細線和物件邊緣。先以 4× 試拍，確認構圖後再提高。</p>
      <button className="secondary measure" onClick={probe} disabled={!!invalid}>
        <Clock3 size={16} />
        試算拍攝時間
      </button>
      {estimate && (
        <p className="estimate-result" role="status">
          {estimate}
        </p>
      )}
      <p className="helper">用兩塊小區域估算，不儲存照片。裝置負載、構圖和編碼時間都會影響實際速度。</p>
      {approximate > 68_000_000 && (
        <p className="camera-warning">
          這組設定需處理約 {(approximate / 1000000).toFixed(0)} 百萬個取樣，可能需要較長時間。拍攝中可取消。
        </p>
      )}
      <p className="helper">照片會留在本機相簿。大尺寸照片採用分塊渲染，實際上限取決於裝置。</p>
    </>
  )
}

export default function CameraUI({ session: s }: { session: CameraSession }) {
  const [tab, setTab] = useState<keyof typeof tabs>('lens')
  const [dialog, setDialog] = useState<'help' | 'bookmarks'>()
  const [progress, setProgress] = useState<CaptureProgress>()
  const [estimate, setEstimate] = useState('')
  const [last, setLast] = useState<Photo>()
  const [error, setError] = useState('')
  const [failed, setFailed] = useState(false)
  const [saving, setSaving] = useState(false)
  const [canceling, cancelState] = useState(false)
  const [, refresh] = useReducer((n) => n + 1, 0)
  const alive = useRef(true)
  const source = useUrl(last?.preview)
  const o = s.options
  const { width, height } = dims(o)
  let invalid = ''
  try {
    if (o.size === 'custom' && !Number.isInteger(o.edge)) throw Error('自訂長邊需輸入整數像素。')
    checkDimensions(width, height, o.samples, maxPixels())
  } catch (err) {
    invalid = (err as Error).message
  }
  const change = (patch: Partial<Options>) => {
    s.update(patch)
    setEstimate('')
    setError('')
    refresh()
  }
  const exit = () => s.studio.endPhoto()
  const cancel = () => {
    if (!saving) {
      cancelState(true)
      s.cancel()
    }
  }
  async function probe() {
    if (progress || s.busy || invalid || dialog) return
    setError('')
    setEstimate('')
    try {
      const result = await s.estimate(setProgress)
      if (alive.current)
        setEstimate(
          '估計約 ' +
            seconds(result.minimum) +
            ' 至 ' +
            seconds(result.maximum) +
            '，共 ' +
            result.total +
            ' 次分塊渲染。',
        )
    } catch (e) {
      if (e instanceof Error && e.name === 'AbortError') notify('已取消試算')
      else setError(e instanceof Error ? e.message : '暫時無法試算。')
    } finally {
      setProgress(undefined)
      cancelState(false)
    }
  }
  async function take() {
    if (progress || s.busy || invalid || dialog) return
    setError('')
    cancelState(false)
    try {
      const photo = await s.capture(setProgress)
      if (!alive.current) return
      setSaving(true)
      try {
        await savePhoto(photo)
        setFailed(false)
      } catch {
        setFailed(true)
      }
      setLast(photo)
    } catch (e) {
      if (e instanceof Error && e.name === 'AbortError') notify('拍攝已取消')
      else setError(e instanceof Error ? e.message : '無法輸出照片，請降低尺寸。')
    } finally {
      setSaving(false)
      setProgress(undefined)
      cancelState(false)
    }
  }
  useEffect(() => {
    s.studio.controls.enabled = !dialog && !progress
    if (dialog || progress) s.studio.controls.reset()
    const key = (e: KeyboardEvent) => {
      if (dialog || e.repeat || e.metaKey || e.altKey || e.ctrlKey) return
      if (e.code === 'Escape') {
        if (progress) cancel()
        else exit()
        return
      }
      if (editing(e.target)) return
      if (e.code === 'KeyP' && !progress) exit()
      if (e.code === 'Space' && !(e.target instanceof HTMLButtonElement)) {
        e.preventDefault()
        void take()
      }
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  })
  useEffect(() => {
    alive.current = true
    return () => {
      alive.current = false
      s.studio.controls.enabled = true
    }
  }, [s])
  return (
    <div className="camera-room">
      <header className="camera-header">
        <IconButton icon={ArrowLeft} title="返回作品" disabled={!!progress} onClick={exit} />
        <h1>攝影模式</h1>
        <span>{s.studio.work.title}</span>
        {!progress && (
          <div>
            <IconButton title="我的鏡位" icon={Bookmark} onClick={() => setDialog('bookmarks')} />
            <IconButton
              title="還原取景"
              icon={RotateCcw}
              onClick={() => {
                s.restore(s.start)
                s.setPrecision(false)
                setEstimate('')
                setError('')
                refresh()
              }}
            />
            <IconButton title="攝影說明" icon={CircleHelp} onClick={() => setDialog('help')} />
            <a href="#/album" className="icon" aria-label="攝影相簿" title="攝影相簿">
              <Images size={19} />
            </a>
          </div>
        )}
      </header>
      <div className="camera-stage">
        <Viewfinder session={s} />
        <div className="exif">
          <div className="ab-switch" role="group" aria-label="比較構圖">
            {(['A', 'B'] as const).map((side) => (
              <button
                key={side}
                disabled={!!progress}
                aria-pressed={s.side === side}
                aria-label={'構圖 ' + side}
                onClick={() => {
                  s.compare(side)
                  setEstimate('')
                  setError('')
                  refresh()
                }}
              >
                {side}
              </button>
            ))}
          </div>
          <b>{o.focal} mm</b>
          <span>EV {o.ev.toFixed(1)}</span>
          <span>{o.ratio}</span>
          <span>{looks[o.look]}</span>
        </div>
        <div className="camera-hint">
          <span className="mouse-text">拖曳轉向 · 右鍵平移 · 滾輪前後移動 · WASD 移動 · Q / E 升降</span>
          <span className="touch-text">單指轉向 · 雙指平移或縮放 · 點選對焦</span>
        </div>
        {last && !progress && (
          <div className="last-saved panel">
            <img src={source} alt="剛拍攝的照片" />
            <div>
              <b>
                {failed ? (
                  '無法寫入相簿，請下載保留'
                ) : (
                  <>
                    <Check size={15} />
                    已存入相簿
                  </>
                )}
              </b>
              <span>
                {last.width} × {last.height} · {fileSize(last.bytes)}
              </span>
            </div>
            <IconButton title="下載原圖" icon={Download} onClick={() => saveFile(last, last.original)} />
            <IconButton title="關閉照片提示" icon={X} size={16} onClick={() => setLast(undefined)} />
          </div>
        )}
      </div>
      <aside className="camera-controls" inert={!!progress}>
        <div className="camera-tabs">
          {(Object.keys(tabs) as (keyof typeof tabs)[]).map((k) => (
            <button key={k} aria-pressed={k === tab} onClick={() => setTab(k)}>
              {tabs[k]}
            </button>
          ))}
        </div>
        <div className="camera-scroll" key={tab}>
          <Editor
            session={s}
            tab={tab}
            onChange={change}
            refresh={refresh}
            probe={probe}
            estimate={estimate}
            invalid={invalid}
          />
        </div>
        <div className="shutter">
          {(invalid || error) && <p role="alert">{invalid || error}</p>}
          <button className="resolution" onClick={() => setTab('output')}>
            {width} × {height}　{o.format.toUpperCase()}　{o.samples}× 採樣
          </button>
          <button className="primary" onClick={take} disabled={!!invalid || !!progress}>
            <Camera size={19} />
            拍攝照片
          </button>
        </div>
      </aside>
      {progress && (
        <div className="capture-mask">
          <div role="status" className="capture-progress">
            <div className="row">
              <h2>{canceling ? '正在取消' : progress.phase}</h2>
              <span>{Math.floor((100 * progress.done) / progress.total)}%</span>
            </div>
            <progress value={progress.done} max={progress.total} />
            <div className="row">
              <span>
                {progress.done} / {progress.total}
                {progress.eta > 0 ? ' · 約剩 ' + seconds(progress.eta) : ''}
              </span>
              <button className="secondary" disabled={canceling || saving} onClick={cancel}>
                {progress.phase.includes('測量') ? '取消試算' : '取消拍攝'}
              </button>
            </div>
          </div>
        </div>
      )}
      {dialog === 'bookmarks' && (
        <Viewmarks
          session={s}
          close={() => setDialog(undefined)}
          onLoad={() => {
            setEstimate('')
            setError('')
            refresh()
          }}
        />
      )}
      {dialog === 'help' && (
        <Dialog title="攝影說明" onClose={() => setDialog(undefined)}>
          <div className="prose">
            <h3>調整構圖</h3>
            <p>
              進入攝影模式時場景會暫停。拖曳轉向，右鍵平移，配合 WASD、Q 和 E
              選擇位置。觸控可用雙指平移或捏合縮放。按「精密運鏡」減慢移動。可以點選主體對焦，用景深模糊背景。
            </p>
            <h3>比較兩個版本</h3>
            <p>
              在取景框上方切換
              A、B。選「位置」可輸入座標或複製目前版本，在「場景」調整天候或三點打光。兩組構圖只保留到離開攝影模式，想日後重拍可用「我的鏡位」儲存或匯出。
            </p>
            <h3>拍攝靜態照片</h3>
            <p>
              選擇畫面比例和輸出尺寸，再按「拍攝照片」。相片只包含取景區內的 3D
              畫面，輔助線和操作介面都不會入鏡。
            </p>
            <h3>重返鏡位</h3>
            <p>用書籤儲存鏡位，或由相簿重返照片的位置。按 P 或 Esc 回到進入攝影前的視角。</p>
          </div>
        </Dialog>
      )}
    </div>
  )
}
