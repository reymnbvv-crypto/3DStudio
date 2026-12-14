import { useState } from 'react'
import { ArrowDown, ArrowUp, Check, Search, Trash2 } from 'lucide-react'
import { byId, works } from '../catalog'
import { Dialog, IconButton } from '../components'
import { notify, store, write } from '../store'
import { libraryId } from '../photo/library'
import { type List, toggleItem, normalize } from './personal'

export function ListEditor({
  source,
  initial,
  close,
}: {
  source?: List
  initial?: string
  close: (list?: List) => void
}) {
  const [name, setName] = useState(source?.name ?? '')
  const [ids, select] = useState(source?.works ?? (initial ? [initial] : []))
  const [query, search] = useState('')
  const [count, more] = useState(80)
  const [erase, ask] = useState(false)
  const [error, fail] = useState('')
  const selected = new Set(ids)
  const term = normalize(query)
  const matches = works.filter(
    (w) =>
      !selected.has(w.id) &&
      normalize([w.title, w.id, w.subtitle, w.series, ...w.tags].join(' ')).includes(term),
  )
  const reorder = (n: number, delta: number) => {
    const next = [...ids]
    next.splice(n, 1)
    next.splice(n + delta, 0, ids[n])
    select(next)
  }
  const submit = () => {
    const lists = store().lists
    if (source && !lists.some((l) => l.id === source.id)) return fail('這份清單已從其他分頁移除。')
    if (!name.trim()) return fail('請輸入清單名稱。')
    if (lists.some((l) => l.id !== source?.id && normalize(l.name) === normalize(name)))
      return fail('已有同名清單，請換個名稱。')
    const entry = { id: source?.id ?? libraryId(), name: name.trim(), works: ids }
    write({ lists: source ? lists.map((l) => (l.id === entry.id ? entry : l)) : [...lists, entry] })
    close(entry)
  }
  const remove = () => {
    write({ lists: store().lists.filter((l) => l.id !== source!.id) })
    close()
    notify('已刪除清單，作品和愛心都已保留。')
  }
  return (
    <Dialog
      title={source ? '編輯清單' : '建立清單'}
      className="list-dialog"
      onClose={() => (erase ? ask(false) : close())}
    >
      {erase ? (
        <div className="prose">
          <p>刪除「{source?.name}」這份清單？作品、愛心、筆記和其他清單都會保留。</p>
          <div className="row">
            <button className="secondary" onClick={() => ask(false)}>
              取消
            </button>
            <button className="primary danger" onClick={remove}>
              確認刪除清單
            </button>
          </div>
        </div>
      ) : (
        <>
          <div className="list-form">
            <label className="collection-field">
              清單名稱
              <input
                maxLength={48}
                value={name}
                onChange={(e) => {
                  setName(e.target.value)
                  fail('')
                }}
                placeholder="例如　下一次想拍的場景"
              />
            </label>
            {error && <p role="alert">{error}</p>}
            <h3>清單內的作品 · {ids.length}</h3>
            {!ids.length && <p>點選下方作品加入清單。</p>}
            {ids.map((id, i) => {
              const work = byId(id)
              return (
                <div key={id} className="list-work">
                  <button
                    aria-label={'移出' + (work?.title ?? id)}
                    aria-pressed="true"
                    onClick={() => select(toggleItem(ids, id))}
                  >
                    <Check size={17} />
                    {work && <img src={work.cover} loading="lazy" alt="" />}
                    <span>{work?.title ?? id}</span>
                  </button>
                  <IconButton
                    title={'上移' + (work?.title ?? id)}
                    icon={ArrowUp}
                    disabled={!i}
                    onClick={() => reorder(i, -1)}
                  />
                  <IconButton
                    title={'下移' + (work?.title ?? id)}
                    icon={ArrowDown}
                    disabled={i === ids.length - 1}
                    onClick={() => reorder(i, 1)}
                  />
                </div>
              )
            })}
            <h3>加入作品</h3>
            <label className="search">
              <Search size={16} />
              <input
                aria-label="搜尋可加入的作品"
                placeholder="搜尋作品或標籤"
                value={query}
                onChange={(e) => {
                  search(e.target.value)
                  more(80)
                }}
              />
            </label>
            {matches.slice(0, count).map((w) => (
              <div className="list-work" key={w.id}>
                <button
                  aria-label={'加入' + w.title}
                  aria-pressed="false"
                  onClick={() => select(toggleItem(ids, w.id))}
                >
                  <i />
                  <img loading="lazy" src={w.cover} alt="" />
                  <span>{w.title}</span>
                </button>
              </div>
            ))}
            {!matches.length && <p>{term ? '沒有符合的作品。' : '所有作品都在清單中。'}</p>}
            {matches.length > count && (
              <button className="text-button" onClick={() => more(count + 80)}>
                顯示更多作品（剩下 {matches.length - count} 件）
              </button>
            )}
          </div>
          <div className="list-actions">
            {source && (
              <IconButton icon={Trash2} title="刪除清單" className="danger" onClick={() => ask(true)} />
            )}
            <button className="secondary" onClick={() => close()}>
              取消
            </button>
            <button className="primary" onClick={submit}>
              儲存清單
            </button>
          </div>
        </>
      )}
    </Dialog>
  )
}
