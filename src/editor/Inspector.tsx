import { useEffect, useReducer, useState } from 'react'
import * as T from 'three'
import { Copy, ChevronDown, ChevronRight, Crosshair, RotateCcw, ArrowLeft } from 'lucide-react'
import type { Studio } from '../engine/studio'
import { notify } from '../store'
import { Toggle } from '../components'
import { Draft } from './draft'
import {
  fields,
  named,
  sceneNode,
  worldEntries,
  roundValue,
  type Selection,
  type Field,
  type InputValue,
} from './fields'
import { meshTriangles } from './profile'
import './editor.css'

function NumberInput({ field, change }: { field: Field; change: (v: number) => void }) {
  const [text, setText] = useState<string>()
  const value = Number(field.read())
  const shown = field.radians ? T.MathUtils.radToDeg(value) : value
  return (
    <label>
      {field.label}
      <input
        type="number"
        aria-label={field.section + ' ' + field.label}
        step={field.step ?? 0.01}
        value={text ?? Number(shown.toFixed(5))}
        onChange={(e) => {
          setText(e.target.value)
          const n = e.target.valueAsNumber
          if (Number.isFinite(n)) change(field.radians ? T.MathUtils.degToRad(n) : n)
        }}
        onBlur={() => setText(undefined)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') e.currentTarget.blur()
        }}
      />
    </label>
  )
}
function Properties({ draft, s }: { draft: Draft; s: Selection }) {
  const list = fields(s)
  const warning = draft.warning
  return (
    <>
      <div className="node-title">
        <strong>{s.name}</strong>
        {s.type === 'object' && s.node instanceof T.Mesh && (
          <span>{meshTriangles(s.node).toLocaleString()} 個三角形</span>
        )}
        {s.type !== 'object' && <span>{s.path}</span>}
      </div>
      {warning && (
        <p className="edit-error" role="alert">
          {warning}
        </p>
      )}
      {Array.from(new Set(list.map((f) => f.section))).map((section) => {
        const group = list.filter((f) => f.section === section)
        const vector = group.length === 3 && group.every((f) => f.label.length === 1)
        return (
          <section key={section}>
            <h3>{section}</h3>
            <div className={vector ? 'edit-vector' : 'edit-values'}>
              {group.map((f) => {
                const change = (v: InputValue) => draft.edit(f, v)
                const value = f.read()
                if (typeof value === 'boolean')
                  return <Toggle key={f.key} label={f.label} checked={value} onChange={change} />
                if (typeof value === 'string')
                  return (
                    <label key={f.key}>
                      {f.label}
                      <input type="color" value={value} onChange={(e) => change(e.target.value)} />
                    </label>
                  )
                return <NumberInput key={f.key} field={f} change={change} />
              })}
            </div>
          </section>
        )
      })}
      {s.type === 'object' && s.node instanceof T.Mesh && (
        <p>同一材質的所有物件會一起改變。合批後的網格視為一個物件。</p>
      )}
    </>
  )
}

type Tab = '場景' | '燈光' | '步行'
export default function Inspector({ studio, back }: { studio: Studio; back: () => void }) {
  const [, refresh] = useReducer((n: number) => n + 1, 0)
  const [draft] = useState(() => new Draft(studio, refresh))
  const [tab, setTab] = useState<Tab>('場景')
  const [filter, search] = useState('')
  const [expanded] = useState(() => new Set<number>())
  const [limit, show] = useState(80)
  const [pending, requestCopy] = useState('')
  const { scene, art } = studio.stage
  const world = art.world
  useEffect(() => {
    studio.draft = draft
    draft.picking = true
    if (art.pinSections) {
      art.pinSections(true)
      refresh()
    }
    return () => {
      if (studio.draft === draft) {
        studio.draft = undefined
        art.pinSections?.(false)
      }
      draft.dispose()
    }
  }, [draft, studio, art])
  const copy = async () => {
    const text = JSON.stringify(draft.snapshot(), roundValue, 2)
    try {
      await navigator.clipboard.writeText(text)
      requestCopy('')
      notify('已複製參數與修改內容')
    } catch {
      requestCopy(text)
    }
  }
  const setMode = (t: Tab) => {
    draft.picking = t !== '步行'
    draft.select(undefined)
    setTab(t)
    search('')
    show(80)
  }
  const query = filter.trim().toLowerCase()
  const s = draft.selection
  const rows: { s: Selection; depth: number }[] = []
  if (tab === '步行' && world) {
    for (const ent of worldEntries(world))
      if ((ent.name + ' ' + ent.path).toLowerCase().includes(query)) rows.push({ s: ent, depth: 0 })
  } else {
    const visit = (o: T.Object3D, depth: number) => {
      const label = named(o) + ' ' + o.type
      if ((tab === '場景' || o instanceof T.Light) && (!query || label.toLowerCase().includes(query)))
        rows.push({ s: sceneNode(o), depth: query || tab === '燈光' ? 0 : depth })
      if (query || tab === '燈光' || expanded.has(o.id))
        for (const child of o.children) visit(child, depth + 1)
    }
    for (const o of scene.children) visit(o, 0)
  }
  const reveal = (o: T.Object3D) => {
    if (expanded.has(o.id)) expanded.delete(o.id)
    else expanded.add(o.id)
    refresh()
  }
  return (
    <div className="inspector">
      <button className="text-button" onClick={back}>
        <ArrowLeft size={14} />
        返回統計
      </button>
      <div className="segmented">
        {(['場景', '燈光', '步行'] as const)
          .filter((t) => t !== '步行' || world)
          .map((t) => (
            <button key={t} aria-pressed={tab === t} onClick={() => setMode(t)}>
              {t}
            </button>
          ))}
      </div>
      {tab === '步行' ? (
        <Toggle
          label="顯示碰撞範圍"
          checked={studio.showCollisions}
          onChange={() => studio.toggleCollisions()}
        />
      ) : (
        <>
          <Toggle
            label="點選畫面中的物件"
            checked={draft.picking}
            onChange={(v) => {
              draft.picking = v
              refresh()
            }}
          />
        </>
      )}
      <details key={s?.path ?? tab} open={!s} className="edit-tree">
        <summary>
          {s ? '切換節點' : '節點列表'} · {rows.length}
        </summary>
        <input
          type="search"
          placeholder="搜尋名稱或類型"
          aria-label="搜尋節點"
          value={filter}
          onChange={(e) => {
            search(e.target.value)
            show(80)
          }}
        />
        <div className="node-list" aria-label="場景節點" role="group">
          {rows.slice(0, limit).map(({ s: item, depth }) => {
            const branch =
              item.type === 'object' && item.node.children.length > 0 && tab === '場景' && !query
                ? item.node
                : null
            return (
              <div key={item.path} style={{ paddingLeft: Math.min(depth * 11, 77) }}>
                {branch ? (
                  <button
                    className="node-fold"
                    aria-expanded={expanded.has(branch.id)}
                    aria-label={'展開或收合' + item.name}
                    onClick={() => reveal(branch)}
                  >
                    {expanded.has(branch.id) ? <ChevronDown size={13} /> : <ChevronRight size={13} />}
                  </button>
                ) : (
                  <span />
                )}
                <button
                  aria-pressed={s?.path === item.path}
                  title={item.name}
                  onClick={() => draft.select(item)}
                >
                  {item.name}
                </button>
              </div>
            )
          })}
          {!rows.length && <p>找不到符合的節點。</p>}
          {rows.length > limit && (
            <button className="text-button" onClick={() => show(limit + 80)}>
              再顯示 {Math.min(80, rows.length - limit)} 筆
            </button>
          )}
        </div>
      </details>
      <p>{draft.count ? '編輯中的變更會在離開時還原。' : '暫時預覽 · 離開編輯會還原'}</p>
      <div className="edit-actions">
        <button disabled={!s && !draft.count} onClick={copy}>
          <Copy size={14} />
          複製參數
        </button>
        <button
          disabled={!draft.count}
          onClick={() => {
            draft.reset()
            requestCopy('')
          }}
        >
          <RotateCcw size={14} />
          還原 ({draft.count})
        </button>
      </div>
      {pending && (
        <textarea readOnly aria-label="手動複製參數" onFocus={(e) => e.target.select()} value={pending} />
      )}
      {s && (
        <>
          {s.type === 'object' && s.node.parent && s.node.parent !== scene && (
            <button className="text-button" onClick={() => draft.select(sceneNode(s.node.parent!))}>
              <Crosshair size={14} />
              上一層 · {named(s.node.parent)}
            </button>
          )}
          <Properties key={s.path} draft={draft} s={s} />
          <p>複製參數後可交給 Codex 套用到原始碼。旋轉、視線與光錐會轉成弧度。</p>
        </>
      )}
    </div>
  )
}
