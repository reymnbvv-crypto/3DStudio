import { useEffect, useRef, useState, type ReactNode } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { IconButton } from '../components'

const size = 24

/** 篩選、排序使用完整清單，只替本頁建立卡片、圖片與 Blob URL。 */
export function PageGrid<T>({
  className,
  items,
  children,
  selected = -1,
}: {
  className: string
  items: T[]
  children: (item: T) => ReactNode
  selected?: number
}) {
  const [request, go] = useState(0)
  const top = useRef<HTMLDivElement>(null)
  const count = Math.max(1, Math.ceil(items.length / size))
  const current = Math.min(request, count - 1)
  useEffect(() => {
    // 在照片檢視器翻越頁界或刪到最後一張時，背景清單也要切換。
    go((page) => (selected >= 0 ? Math.floor(selected / size) : Math.min(page, count - 1)))
  }, [count, selected])
  const change = (n: number) => {
    go(n)
    top.current?.scrollIntoView({ block: 'start' })
    top.current?.focus({ preventScroll: true })
  }
  const pager = (first: boolean) =>
    count > 1 && (
      <nav className="page-turn" aria-label={first ? '清單上方分頁' : '清單下方分頁'}>
        <IconButton
          title="上一頁"
          icon={ChevronLeft}
          disabled={!current}
          onClick={() => change(current - 1)}
        />
        {first ? (
          <select aria-label="跳到頁面" value={current} onChange={(e) => change(Number(e.target.value))}>
            {Array.from({ length: count }, (_, n) => (
              <option key={n} value={n}>
                第 {n + 1} 頁
              </option>
            ))}
          </select>
        ) : (
          <span>第 {current + 1} 頁</span>
        )}
        <span>共 {count} 頁</span>
        <IconButton
          title="下一頁"
          icon={ChevronRight}
          disabled={current + 1 >= count}
          onClick={() => change(current + 1)}
        />
      </nav>
    )
  return (
    <>
      {count > 1 && (
        <div className="page-anchor" tabIndex={-1} ref={top}>
          {pager(true)}
        </div>
      )}
      <div className={className}>{items.slice(current * size, (current + 1) * size).map(children)}</div>
      {pager(false)}
    </>
  )
}
