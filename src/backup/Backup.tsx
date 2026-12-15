import { useEffect, useRef, useState } from 'react'
import { Download, Upload, ShieldCheck } from 'lucide-react'
import { Dialog, Toggle } from '../components'
import { fileSize } from '../photo/options'
import { downloadBlob } from '../download'
import { byId } from '../catalog'
import { localKey } from '../store'
import { type Archive, unpack } from './format'
import { mergeBackup, exportBackup } from './persist'
import './backup.css'

function Preview({ data }: { data: Archive }) {
  const c = data.collection
  const changed = Object.entries(data.journals).filter(
    ([id, entry]) => byId(id)?.version !== entry.version,
  ).length
  return (
    <section className="backup-summary">
      <h3>
        <ShieldCheck size={16} />
        已核對備份內容
      </h3>
      <time dateTime={new Date(data.created).toISOString()}>
        {new Date(data.created).toLocaleString('zh-TW')}
      </time>
      <dl>
        {Object.entries({
          愛心: c.favorites.length,
          清單: c.lists.length,
          作品紀錄: Object.keys(c.notes).length,
          最近開啟: c.recent.length,
          探索手記: Object.keys(data.journals).length,
          手動存檔: data.slots?.length ?? 0,
          自訂封面: data.covers.length,
          鏡位: data.bookmarks.length,
          照片: data.photos.length,
        }).map(([title, count]) => (
          <div key={title}>
            <dt>{title}</dt>
            <dd>{count}</dd>
          </div>
        ))}
      </dl>
      {changed > 0 && <p>有 {changed} 筆探索紀錄對應其他版本或尚未上架的作品，會保留到相符版本可用時。</p>}
    </section>
  )
}

export default function Backup({ close }: { close: () => void }) {
  const field = useRef<HTMLInputElement>(null)
  const abort = useRef<AbortController | undefined>(undefined)
  const [pending, load] = useState<Archive>()
  const [apply, toggle] = useState(false)
  const [busy, setBusy] = useState('')
  const [count, progress] = useState<[number, number]>([0, 0])
  const [error, warn] = useState('')
  const [message, inform] = useState('')
  const merging = busy === '正在合併'
  const cancel = () => abort.current?.abort()
  useEffect(() => () => cancel(), [])
  const run = async (label: string, task: (signal: AbortSignal) => Promise<void>) => {
    if (busy) return
    const controller = (abort.current = new AbortController())
    setBusy(label)
    warn('')
    inform('')
    progress([0, 0])
    try {
      await task(controller.signal)
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') inform('已取消，裝置上的資料保持原樣。')
      else if (err instanceof Error && err.name === 'QuotaExceededError')
        warn('本機空間不足，無法完成還原。請先確認可用空間。')
      else if (err instanceof Error && err.name === 'Error') warn(err.message)
      else warn('無法存取相簿或本機儲存。請確認網站權限與可用空間。')
    } finally {
      abort.current = undefined
      setBusy('')
    }
  }
  const report = (n: number, total: number) => progress([n, total])
  const save = () =>
    run('建立備份', async (signal) => {
      const { archive, blob } = await exportBackup(report, signal)
      signal.throwIfAborted()
      const date = new Date(archive.created).toISOString().replace(/[-:T]/g, '').slice(0, 14)
      downloadBlob(blob, '3d-studio-' + date + '.3dstudio')
      inform(
        '已送出下載，含 ' +
          archive.photos.length +
          ' 張照片，共 ' +
          fileSize(blob.size) +
          '。請確認檔案已存妥。',
      )
    })
  const check = (file: File) =>
    run('核對檔案', async (signal) => {
      const archive = await unpack(file, report, signal)
      toggle(localStorage.getItem(localKey) === null)
      load(archive)
    })
  const restore = () => {
    if (!pending) return
    return run('正在合併', async () => {
      const result = await mergeBackup(pending, apply)
      load(undefined)
      inform(
        '合併完成。新增 ' +
          result.photos +
          ' 張照片、' +
          result.bookmarks +
          ' 個鏡位、' +
          result.covers +
          ' 張封面、' +
          result.journals +
          ' 本手記、' +
          (result.slots ? result.slots + ' 份手動存檔、' : '') +
          result.lists +
          ' 份清單和 ' +
          result.notes +
          ' 筆作品紀錄。' +
          (apply ? '已套用偏好設定。' : ''),
      )
    })
  }
  return (
    <Dialog
      title="備份與還原"
      className="backup-dialog"
      onClose={() => {
        if (!merging) {
          cancel()
          close()
        }
      }}
    >
      <div className="prose">
        {busy ? (
          <div className="backup-busy">
            <p role="status">
              {busy}
              {count[1] && !merging ? ' · ' + count[0] + ' / ' + count[1] + ' 張照片' : ''}
            </p>
            <progress value={!merging && count[1] ? count[0] : undefined} max={count[1] || 1} />
            {!merging && (
              <button className="secondary" onClick={cancel}>
                取消
              </button>
            )}
          </div>
        ) : pending ? (
          <>
            <Preview data={pending} />
            <p>
              合併會補入缺少的項目與清單成員。若已存在，保留本機照片、星號、分類、筆記、封面、探索進度與同格存檔。最近開啟最多
              40 件，本機紀錄優先。
            </p>
            <Toggle label="套用備份中的偏好設定" checked={apply} onChange={toggle} />
            <div className="backup-actions">
              <button
                className="secondary"
                onClick={() => {
                  load(undefined)
                  warn('')
                }}
              >
                取消
              </button>
              <button className="primary" onClick={restore}>
                確認合併
              </button>
            </div>
          </>
        ) : (
          <>
            <h3>保存整份個人資料</h3>
            <p>
              包含愛心、清單、評分、筆記、標籤、瀏覽與探索紀錄、手動存檔、偏好設定、鏡位、自訂封面和相簿的原圖與縮圖。
            </p>
            <button className="primary" onClick={save}>
              <Download size={16} />
              下載備份
            </button>
            <h3>從其他裝置移入</h3>
            <p>選擇 .3dstudio 檔，先核對內容，確認後才會合併。</p>
            <button className="secondary" onClick={() => field.current?.click()}>
              <Upload size={16} />
              選擇備份檔
            </button>
            <input
              hidden
              ref={field}
              type="file"
              accept=".3dstudio,application/octet-stream"
              aria-label="備份檔案"
              onChange={(e) => {
                const file = e.currentTarget.files?.[0]
                e.currentTarget.value = ''
                if (file) void check(file)
              }}
            />
            <p className="privacy">
              全程在瀏覽器處理。檔案含私人筆記與照片，沒有加密，請妥善保存。作品模型和網站程式由收藏館提供。
            </p>
          </>
        )}
        {error && <p role="alert">{error}</p>}
        {message && <p role="status">{message}</p>}
      </div>
    </Dialog>
  )
}
