import { useState } from 'react'
import { Check, SlidersHorizontal, X, FolderPlus, Pencil } from 'lucide-react'
import { works } from '../catalog'
import { useLocal } from '../store'
import { ListEditor } from './ListEditor'
import { unique, toggleItem } from './personal'
import { emptyFilters, indexWorks, modes, scores, type Filters } from './browse'

export const catalog = indexWorks(works)
export function countFilters(f: Filters) {
  return f.tagged.length + Number(!!f.series) + Number(!!f.mode) + Number(!!f.score) + Number(f.annotated)
}

export function FilterButton({
  filters,
  expanded,
  show,
}: {
  filters: Filters
  expanded: boolean
  show: () => void
}) {
  const count = countFilters(filters)
  return (
    <button
      className={'filter-switch' + (count ? ' active' : '')}
      title="進階篩選"
      aria-label="進階篩選"
      aria-expanded={expanded}
      onClick={show}
    >
      <SlidersHorizontal size={17} />
      {count > 0 && <span>{count}</span>}
    </button>
  )
}
export function Refine({
  value,
  change,
  expanded,
}: {
  value: Filters
  change: (f: Filters) => void
  expanded: boolean
}) {
  const { notes } = useLocal()
  const [all, show] = useState(false)
  const tags = unique([...Object.values(notes).flatMap((n) => n.tags), ...catalog.tags, ...value.tagged])
  const update = (patch: Partial<Filters>) => change({ ...value, ...patch })
  const toggle = (tag: string) => update({ tagged: toggleItem(value.tagged, tag) })
  const clear = () => change(emptyFilters)
  if (!expanded)
    return countFilters(value) ? (
      <div className="chips active-filters">
        {value.series && (
          <button onClick={() => update({ series: '' })}>
            {value.series}
            <X size={13} />
          </button>
        )}
        {value.mode && (
          <button onClick={() => update({ mode: '' })}>
            {modes[value.mode as keyof typeof modes]}
            <X size={13} />
          </button>
        )}
        {!!value.score && (
          <button onClick={() => update({ score: 0 })}>
            {scores[value.score as keyof typeof scores]}
            <X size={13} />
          </button>
        )}
        {value.annotated && (
          <button onClick={() => update({ annotated: false })}>
            有筆記
            <X size={13} />
          </button>
        )}
        {value.tagged.length > 1 && <span>{value.matchAll ? '同時包含' : '符合任一'}</span>}
        {value.tagged.map((t) => (
          <button key={t} onClick={() => toggle(t)}>
            {t}
            <X size={13} />
          </button>
        ))}
        <button onClick={clear}>重設進階篩選</button>
      </div>
    ) : null
  return (
    <div className="refine">
      <div className="refine-options">
        <label>
          作品系列
          <select value={value.series} onChange={(e) => update({ series: e.target.value })}>
            <option value="">所有系列</option>
            {catalog.series.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </label>
        <label>
          操作模式
          <select value={value.mode} onChange={(e) => update({ mode: e.target.value as Filters['mode'] })}>
            {Object.entries(modes).map(([key, label]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <label>
          個人評分
          <select value={value.score} onChange={(e) => update({ score: Number(e.target.value) })}>
            {Object.entries(scores).map(([key, label]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <label>
          <input
            type="checkbox"
            checked={value.annotated}
            onChange={(e) => update({ annotated: e.target.checked })}
          />
          有筆記
        </label>
        <button className="text-button" onClick={clear}>
          重設進階篩選
        </button>
      </div>
      <div className="tag-heading">
        標籤
        <button aria-pressed={value.matchAll} onClick={() => update({ matchAll: true })}>
          同時包含
        </button>
        <button aria-pressed={!value.matchAll} onClick={() => update({ matchAll: false })}>
          符合任一
        </button>
      </div>
      <div className="chips">
        {(all ? tags : tags.slice(0, Math.max(14, value.tagged.length))).map((t) => {
          const selected = value.tagged.includes(t)
          return (
            <button key={t} aria-pressed={selected} onClick={() => toggle(t)}>
              {selected && <Check size={13} />}
              {t}
            </button>
          )
        })}
        {tags.length > 14 && (
          <button aria-expanded={all} onClick={() => show(!all)}>
            {all ? '收起標籤' : '全部標籤 · ' + tags.length}
          </button>
        )}
      </div>
    </div>
  )
}

export function Lists({ active, select }: { active: string; select: (id: string) => void }) {
  const { lists } = useLocal()
  const [editing, edit] = useState<string>()
  return (
    <div className="list-bar">
      <div className="chips">
        <button aria-pressed={!active} onClick={() => select('')}>
          所有愛心
        </button>
        {lists.map((entry) => (
          <button key={entry.id} aria-pressed={active === entry.id} onClick={() => select(entry.id)}>
            {entry.name}
            <small>{entry.works.filter((id) => catalog.byId.has(id)).length}</small>
          </button>
        ))}
      </div>
      <div className="list-buttons">
        {active && (
          <button className="secondary" onClick={() => edit(active)}>
            <Pencil size={15} />
            編輯清單
          </button>
        )}
        <button className="secondary" onClick={() => edit('')}>
          <FolderPlus size={16} />
          建立清單
        </button>
      </div>
      {editing !== undefined && (
        <ListEditor
          source={lists.find((l) => l.id === editing)}
          close={(l) => {
            edit(undefined)
            if (l) select(l.id)
          }}
        />
      )}
    </div>
  )
}
