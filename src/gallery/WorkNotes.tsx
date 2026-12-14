import { useState } from 'react'
import { ArrowUpRight, Check, FolderPlus, Plus, Star, X } from 'lucide-react'
import { byId, type Work } from '../catalog'
import { store, useLocal, write } from '../store'
import { ListEditor } from './ListEditor'
import { type Note, noteFilled, noteOf, toggleItem, normalize } from './personal'

export function WorkNotes({ id }: { id: string }) {
  const { notes, lists } = useLocal()
  const [creating, create] = useState(false)
  const [tag, input] = useState('')
  const [error, warn] = useState('')
  const note = noteOf(notes, id)
  const save = (patch: Partial<Note>) => {
    const next = { ...store().notes }
    const entry = { ...noteOf(next, id), ...patch }
    if (noteFilled(entry)) next[id] = entry
    else delete next[id]
    write({ notes: next })
  }
  const add = () => {
    const value = tag.trim()
    if (!value) return
    if (note.tags.some((t) => normalize(t) === normalize(value))) return warn('已經加入這個標籤。')
    if (note.tags.length >= 24) return warn('每件作品最多 24 個個人標籤。')
    save({ tags: [...note.tags, value] })
    input('')
    warn('')
  }
  return (
    <div className="work-notes">
      <div className="rating-stars" role="group" aria-label="個人評分">
        {[1, 2, 3, 4, 5].map((s) => (
          <button
            key={s}
            aria-label={s + ' 星'}
            title={s + ' 星'}
            aria-pressed={note.rating === s}
            onClick={() => save({ rating: s === note.rating ? 0 : s })}
          >
            <Star size={22} fill={s <= note.rating ? 'currentColor' : 'none'} />
          </button>
        ))}
        <span>{note.rating ? note.rating + ' / 5' : '尚未評分'}</span>
        {note.rating > 0 && <button onClick={() => save({ rating: 0 })}>清除</button>}
      </div>
      <label className="collection-field">
        我的筆記
        <textarea
          rows={4}
          placeholder="想再回來的角度、發現或創作靈感…"
          value={note.text}
          maxLength={4000}
          onChange={(e) => save({ text: e.target.value })}
        />
      </label>
      <div className="note-tip">
        <span>自動儲存在這台裝置</span>
        <span>{note.text.length} / 4000</span>
      </div>
      <h3>個人標籤</h3>
      <form
        className="new-tag"
        onSubmit={(e) => {
          e.preventDefault()
          add()
        }}
      >
        <input
          maxLength={32}
          value={tag}
          onChange={(e) => {
            input(e.target.value)
            warn('')
          }}
          aria-label="個人標籤"
          placeholder="例如　想再拍一次"
        />
        <button disabled={!tag.trim()} className="secondary" aria-label="新增標籤">
          <Plus size={18} />
        </button>
      </form>
      {error && <p role="alert">{error}</p>}
      <div className="chips">
        {note.tags.map((t) => (
          <button
            key={t}
            aria-label={'移除標籤 ' + t}
            onClick={() => {
              save({ tags: toggleItem(note.tags, t) })
              warn('')
            }}
          >
            {t}
            <X size={14} />
          </button>
        ))}
      </div>
      <h3>我的清單</h3>
      <div className="chips">
        {lists.map((l) => (
          <button
            key={l.id}
            aria-pressed={l.works.includes(id)}
            onClick={() => {
              write({
                lists: lists.map((item) =>
                  item.id === l.id ? { ...item, works: toggleItem(item.works, id) } : item,
                ),
              })
            }}
          >
            {l.works.includes(id) ? <Check size={14} /> : <Plus size={14} />}
            {l.name}
          </button>
        ))}
        <button onClick={() => create(true)}>
          <FolderPlus size={16} />
          建立清單
        </button>
      </div>
      {creating && <ListEditor initial={id} close={() => create(false)} />}
    </div>
  )
}

export function Creation({ work }: { work: Work }) {
  const related = work.related?.flatMap((id) => byId(id) ?? []) ?? []
  const history = work.history?.length
    ? [...work.history].sort((a, b) => b.date.localeCompare(a.date))
    : [{ date: work.created, version: work.version, summary: '加入收藏館。' }]
  return (
    <div className="creation">
      {work.techniques?.length ? (
        <>
          <h3>製作技術</h3>
          <div className="tags">
            {work.techniques.map((item) => (
              <span key={item}>{item}</span>
            ))}
          </div>
        </>
      ) : null}
      <h3>創作歷程</h3>
      <ol>
        {history.map((step, i) => (
          <li key={i}>
            <time dateTime={step.date}>{step.date}</time> · v{step.version}
            <p>{step.summary}</p>
          </li>
        ))}
      </ol>
      {related.length > 0 && (
        <>
          <h3>關聯作品</h3>
          {related.map((other) => (
            <a className="related-card" key={other.id} href={'#/work/' + other.id}>
              <img loading="lazy" alt="" src={other.cover} />
              <span>
                {other.title}
                <small>{other.subtitle}</small>
              </span>
              <ArrowUpRight size={16} />
            </a>
          ))}
        </>
      )}
    </div>
  )
}
