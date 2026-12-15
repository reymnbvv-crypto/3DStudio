import { useEffect, useRef, useState } from 'react'
import { ArchiveRestore, ChevronRight, Clock3, FileWarning, Plus, Save, Ship } from 'lucide-react'
import type { Explorer } from '../../explore/explorer'
import { resumeGame, type Journal } from '../../explore/journal'
import { manualSlots, parseSlot, slotKey, thumbSize, writeSlot, type ManualSave } from '../../explore/slots'
import { notify } from '../../store'
import { dateText, gameDay, timeText, type Life } from './life'
import './watchSlots.css'

interface Props {
  tour: Explorer
  mode: 'save' | 'load'
  close: () => void
  loaded: () => void
}

interface Row {
  number?: ManualSave['number']
  label: string
  journal?: Journal
  preview?: string
  raw: string | null
}

function entries({ tour, mode }: Props) {
  const work = tour.studio.work
  const game = tour.world.game!
  const rows: Row[] = []
  if (mode === 'load') {
    const { entry } = resumeGame(work, game.accepts)
    if (entry) rows.push({ label: '自動存檔', journal: entry, raw: null })
  }
  for (const number of manualSlots) {
    const key = slotKey(work.id, number)
    const row: Row = { number, label: '手動存檔 ' + number, raw: localStorage.getItem(key) }
    if (row.raw !== null) {
      try {
        const data = parseSlot(JSON.parse(row.raw), key)
        if (data.journal.game && game.accepts(data.journal.game)) {
          row.journal = data.journal
          row.preview = data.preview
        }
      } catch {
        // 保留損壞的格子，直到玩家明確同意覆蓋。
      }
    }
    rows.push(row)
  }
  return rows
}

// 暫停選單下只讀回一幀，裁取正中央，不拍下文字介面。
function previewOf(source: HTMLCanvasElement) {
  const { width, height } = thumbSize
  const image = document.createElement('canvas')
  image.width = width
  image.height = height
  const c = image.getContext('2d')
  if (!c) return
  const ratio = Math.min(source.width / width, source.height / height)
  const w = width * ratio,
    h = height * ratio
  c.drawImage(source, (source.width - w) / 2, (source.height - h) / 2, w, h, 0, 0, width, height)
  return image.toDataURL('image/jpeg', 0.82)
}

function SlotLabel({ row }: { row: Row }) {
  const entry = row.journal
  const life = entry?.game?.values as Life | undefined
  const Icon = !row.number ? Clock3 : entry ? Ship : row.raw !== null ? FileWarning : Plus
  return (
    <>
      <span className="watch-print">
        {row.preview ? (
          <img src={row.preview} alt="" width={thumbSize.width} height={thumbSize.height} />
        ) : (
          <Icon size={23} />
        )}
      </span>
      <span className="watch-file">
        <strong>{row.label}</strong>
        {life && entry ? (
          <>
            <span>
              第 {gameDay(life)} 天　{dateText(life.minutes)}　{timeText(life.minutes)}
            </span>
            <small>
              {entry.zone ?? '灰岬島'}
              {entry.savedAt &&
                '　·　' +
                  new Date(entry.savedAt).toLocaleString('zh-TW', {
                    dateStyle: 'short',
                    timeStyle: 'short',
                  })}
            </small>
          </>
        ) : (
          <small>{row.raw === null ? '空白欄位' : '這格存檔已損壞或版本不相容'}</small>
        )}
      </span>
    </>
  )
}

export function WatchSlots(props: Props) {
  const { tour, mode, loaded, close } = props
  const { studio } = tour
  const saving = mode === 'save'
  const [selected, select] = useState<Row>()
  const [error, warn] = useState('')
  const [rows, setRows] = useState<Row[]>([])
  const [preview, setPreview] = useState<string | null>(null)
  const lastChoice = useRef<Row | undefined>(undefined)
  const buttons = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!selected) {
      if (lastChoice.current) {
        const index = rows.indexOf(lastChoice.current)
        buttons.current?.querySelectorAll<HTMLButtonElement>('.watch-slot')[index]?.focus()
        lastChoice.current = undefined
      }
      return
    }
    lastChoice.current = selected
    const escape = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      e.preventDefault()
      e.stopPropagation()
      select(undefined)
    }
    window.addEventListener('keydown', escape, true)
    return () => window.removeEventListener('keydown', escape, true)
  }, [selected, rows])
  function refresh() {
    try {
      setRows(entries(props))
    } catch {
      setRows([])
      warn('無法讀取這台裝置的存檔，請檢查瀏覽器的網站權限。')
    }
  }
  useEffect(() => {
    refresh()
    if (!saving || studio.suspended) return
    const copy = (canvas: HTMLCanvasElement) => {
      try {
        setPreview(previewOf(canvas) ?? '')
      } catch {
        setPreview('')
      }
    }
    studio.copyNextFrame = copy
    studio.invalidate()
    // 繪圖裝置中斷時仍允許保留進度。
    const timer = window.setTimeout(() => setPreview((p) => p ?? ''), 3000)
    return () => {
      window.clearTimeout(timer)
      if (studio.copyNextFrame === copy) studio.copyNextFrame = undefined
    }
  }, [mode, tour])
  function commit(row: Row) {
    warn('')
    try {
      if (saving && row.number) {
        const journal = tour.snapshot()
        if (!journal.game || !tour.world.game?.accepts(journal.game))
          throw Error('目前的遊戲進度不完整，未寫入存檔。')
        writeSlot(
          { number: row.number, workId: studio.work.id, journal, preview: preview || undefined },
          row.raw,
        )
        notify('已寫入' + row.label)
        close()
      } else if (row.journal && tour.loadGame(row.journal)) {
        loaded()
      } else {
        warn('無法讀取存檔，原本的進度已保留。請確認本機空間與權限。')
      }
    } catch (err) {
      warn(
        err instanceof Error && err.name === 'Error'
          ? err.message
          : '未寫入存檔，請檢查本機空間與瀏覽器權限。',
      )
      refresh()
    }
    select(undefined)
  }
  return (
    <div className="watch-slots" ref={buttons}>
      {selected ? (
        <div className="watch-review" role="alertdialog" aria-label={saving ? '覆蓋存檔' : '讀取存檔'}>
          <div className="watch-slot">
            <SlotLabel row={selected} />
          </div>
          <p>
            {saving
              ? '確定覆蓋這格存檔？原本的內容將無法復原。'
              : '讀取後會取代目前的自動存檔，未儲存的進度將會失去。'}
          </p>
          <div className="watch-decide">
            <button autoFocus onClick={() => select(undefined)}>
              取消
            </button>
            <button onClick={() => commit(selected)}>
              {saving ? <Save size={16} /> : <ArchiveRestore size={16} />}
              {saving ? '確認覆蓋' : '確認讀取'}
            </button>
          </div>
        </div>
      ) : (
        <>
          {rows.map((row) => (
            <button
              className="watch-slot"
              key={row.label}
              aria-label={row.label}
              disabled={saving ? preview === null && !studio.suspended : !row.journal}
              onClick={() => {
                warn('')
                if (saving && row.raw === null) commit(row)
                else select(row)
              }}
            >
              <SlotLabel row={row} />
              <ChevronRight size={16} />
            </button>
          ))}
          <p className="watch-storage">
            {saving && preview === null && !studio.suspended
              ? '正在擷取縮圖…'
              : '存檔保存在這台裝置的瀏覽器。換裝置前可在作品大廳下載備份。'}
          </p>
        </>
      )}
      {error && <p role="alert">{error}</p>}
    </div>
  )
}
