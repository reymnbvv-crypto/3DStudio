import { useRef, type ButtonHTMLAttributes } from 'react'

/** 拖完視角再點按，瀏覽器有時不產生 click。用 touchend 完成這次點按，
 *  在按鈕消失前取消合成的滑鼠事件，免得點到移至同一位置的另一個動作。 */
export function WalkButton({
  run,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { run: () => void }) {
  const press = useRef<{ id: number; x: number; y: number } | undefined>(undefined)
  return (
    <button
      {...props}
      onTouchStart={(e) => {
        const t = e.changedTouches[0]
        if (t && !press.current) press.current = { id: t.identifier, x: t.clientX, y: t.clientY }
      }}
      onTouchCancel={() => {
        press.current = undefined
      }}
      onTouchEnd={(e) => {
        e.preventDefault()
        const p = press.current
        if (!p) return
        const t = Array.from(e.changedTouches).find((v) => v.identifier === p.id)
        if (!t) return
        press.current = undefined
        const box = e.currentTarget.getBoundingClientRect()
        if (t.clientX < box.left || t.clientX > box.right || t.clientY < box.top || t.clientY > box.bottom)
          return
        if (Math.hypot(p.x - t.clientX, p.y - t.clientY) <= 13) run()
      }}
      onClick={run}
    />
  )
}
