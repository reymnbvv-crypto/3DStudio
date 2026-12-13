import { useEffect, useState } from 'react'
import {
  Camera,
  Check,
  ChevronLeft,
  ChevronRight,
  Download,
  Image,
  Images,
  RotateCcw,
  Trash2,
  ZoomIn,
  ZoomOut,
} from 'lucide-react'
import { Dialog, IconButton, Select } from '../components'
import { fileSize, looks, type PhotoRecord } from '../photo/options'
import { chooseCover, getOriginal, removePhoto, saveFile, useLibrary, useUrl } from '../photo/library'
import { notify } from '../store'
import { byId } from '../catalog'
import './album.css'

const stamp = (time: number) =>
  new Date(time).toLocaleString('zh-TW', {
    hour12: false,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  })
const size = (p: PhotoRecord) => p.width + ' × ' + p.height
function Frame({ photo, open, cover }: { photo: PhotoRecord; open: () => void; cover: boolean }) {
  const url = useUrl(photo.preview)
  return (
    <button className="photo-tile" onClick={open}>
      <div>
        <img src={url} alt={photo.title + ' 的照片'} loading="lazy" />
        {cover && (
          <span className="badge">
            <Check size={14} />
            作品封面
          </span>
        )}
      </div>
      <h3>
        {photo.title}
        <span>{size(photo)}</span>
      </h3>
      <p>
        {stamp(photo.created)} · {photo.shot.options.samples}× 採樣
      </p>
    </button>
  )
}
function Inspect({
  item,
  cover,
  close,
  previous,
  next,
}: {
  item: PhotoRecord
  cover: boolean
  close: () => void
  previous?: () => void
  next?: () => void
}) {
  const [data, setData] = useState<Blob>()
  const [confirm, deleting] = useState(false)
  const [zoom, setZoom] = useState(false)
  const [error, setError] = useState('')
  const full = useUrl(data)
  const thumb = useUrl(item.preview)
  const o = item.shot.options
  const work = byId(item.workId)
  useEffect(() => {
    let alive = true
    getOriginal(item.id)
      .then((blob) => {
        if (!alive) return
        if (blob) setData(blob)
        else setError('找不到原始照片，可能已在其他分頁刪除。')
      })
      .catch(() => {
        if (alive) setError('無法開啟照片。')
      })
    return () => {
      alive = false
    }
  }, [item.id])
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (zoom || confirm) return
      if (e.key === 'ArrowLeft') previous?.()
      if (e.key === 'ArrowRight') next?.()
    }
    addEventListener('keydown', key)
    return () => removeEventListener('keydown', key)
  }, [zoom, confirm, next, previous])
  async function erase() {
    try {
      await removePhoto(item)
      close()
      notify('已刪除照片')
    } catch {
      setError('刪除失敗，請確認相簿可用。')
      deleting(false)
    }
  }
  return (
    <Dialog
      title={item.title + ' · ' + stamp(item.created)}
      className="lightbox"
      onClose={() => (confirm ? deleting(false) : zoom ? setZoom(false) : close())}
    >
      <div className="album-display">
        <div className={'album-image' + (zoom ? ' zoom' : '')}>
          <button onClick={() => setZoom(!zoom)} title={zoom ? '適合視窗' : '原始大小'}>
            <img src={full ?? thumb} alt={item.title + ' 原始照片'} />
          </button>
        </div>
        {!zoom && previous && (
          <IconButton icon={ChevronLeft} className="glass prev" title="上一張" onClick={previous} />
        )}
        {!zoom && next && (
          <IconButton icon={ChevronRight} className="glass next" title="下一張" onClick={next} />
        )}
        <IconButton
          icon={zoom ? ZoomOut : ZoomIn}
          title={zoom ? '縮小' : '放大'}
          className="glass zoom-button"
          onClick={() => setZoom(!zoom)}
        />
      </div>
      <div className="photo-details">
        <p>
          {size(item)}　{fileSize(item.bytes)}　{o.format.toUpperCase()}　{o.samples}× 採樣　{o.focal}{' '}
          mm　EV {o.ev > 0 ? '+' : ''}
          {o.ev}　{looks[o.look]}　作品 v{item.version}
        </p>
        {error && <p role="alert">{error}</p>}
        {work && work.version !== item.version && <p>目前版本已更新，重返鏡位時場景可能不同。</p>}
        {confirm ? (
          <div className="photo-tools">
            <strong>永久刪除這張照片？</strong>
            <button className="secondary" onClick={() => deleting(false)}>
              取消
            </button>
            <button className="primary danger" onClick={erase}>
              確認刪除
            </button>
          </div>
        ) : (
          <div className="photo-tools">
            <IconButton className="danger" icon={Trash2} title="刪除照片" onClick={() => deleting(true)} />
            {work && (
              <>
                <button className="secondary" onClick={() => chooseCover(item, cover)}>
                  {cover ? <RotateCcw size={16} /> : <Image size={16} />}
                  {cover ? '還原作品封面' : '設為作品封面'}
                </button>
                <a className="secondary" href={'#/work/' + work.id + '/photo/' + item.id}>
                  <Camera size={16} />
                  重返鏡位
                </a>
              </>
            )}
            <button disabled={!data} className="primary" onClick={() => data && saveFile(item, data)}>
              <Download size={16} />
              下載原圖
            </button>
          </div>
        )}
      </div>
    </Dialog>
  )
}
export default function Album() {
  const { items, status, covers } = useLibrary('photos')
  const [filter, setFilter] = useState('all')
  const [id, setId] = useState('')
  const options: Record<string, string> = { all: '全部作品' }
  for (const item of items) options[item.workId] = item.title
  const selected = options[filter] ? filter : 'all'
  const photos = selected === 'all' ? items : items.filter((p) => p.workId === selected)
  const idx = photos.findIndex((x) => x.id === id)
  const current = photos[idx]
  const bytes = items.reduce((v, item) => v + item.bytes + item.preview.size, 0)
  return (
    <main className="gallery page-width album">
      <div className="library-head">
        <div className="library-heading">
          <h2>攝影相簿</h2>
          <span>{photos.length}</span>
        </div>
        {items.length > 0 && (
          <Select label="選擇作品" value={selected} options={options} onChange={setFilter} />
        )}
      </div>
      {photos.length > 0 ? (
        <>
          <p className="storage-note">
            本機照片共使用 {fileSize(bytes)}。清除網站資料前，請先下載想保留的原圖。
          </p>
          <div className="photo-roll">
            {photos.map((item) => (
              <Frame
                key={item.id}
                photo={item}
                cover={covers[item.workId]?.id === item.id}
                open={() => setId(item.id)}
              />
            ))}
          </div>
        </>
      ) : (
        <div className="empty">
          <Images size={46} strokeWidth={1.3} />
          {status === 'error' ? (
            <>
              <h2>無法開啟本機相簿</h2>
              <p>請確認瀏覽器允許儲存網站資料。</p>
            </>
          ) : status === 'loading' ? (
            <p>正在讀取照片…</p>
          ) : (
            <>
              <h2>從第一張照片開始</h2>
              <p>在作品中按 P 開啟攝影模式。照片只會儲存在這台裝置的瀏覽器。</p>
              <a className="primary" href="#/">
                前往作品大廳
              </a>
            </>
          )}
        </div>
      )}
      {current && (
        <Inspect
          key={current.id}
          item={current}
          cover={covers[current.workId]?.id === current.id}
          close={() => setId('')}
          previous={idx > 0 ? () => setId(photos[idx - 1].id) : undefined}
          next={idx < photos.length - 1 ? () => setId(photos[idx + 1].id) : undefined}
        />
      )}
    </main>
  )
}
