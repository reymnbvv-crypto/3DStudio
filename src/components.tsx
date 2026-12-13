import { useEffect, useId, useRef, useState, type ReactNode, type MouseEventHandler } from 'react'
import { Check, ChevronDown, Heart, X, type LucideIcon } from 'lucide-react'
import { alerts, toggleFavorite, useLocal } from './store'

export function IconButton({
  icon: Icon,
  title,
  onClick,
  active,
  disabled,
  className = '',
  size = 19,
}: {
  icon: LucideIcon
  title: string
  onClick: MouseEventHandler<HTMLButtonElement>
  active?: boolean
  disabled?: boolean
  className?: string
  size?: number
}) {
  return (
    <button
      className={'icon ' + className}
      aria-label={title}
      aria-pressed={active}
      title={title}
      onClick={onClick}
      disabled={disabled}
    >
      <Icon size={size} />
    </button>
  )
}
export function Favorite({ id, className = '' }: { id: string; className?: string }) {
  const liked = useLocal().favorites.includes(id)
  const title = liked ? '取消收藏' : '加入收藏'
  return (
    <button
      className={'icon heart ' + className}
      title={title}
      aria-label={title}
      aria-pressed={liked}
      onClick={() => toggleFavorite(id)}
    >
      <Heart size={19} fill={liked ? 'currentColor' : 'none'} />
    </button>
  )
}
export function Dialog({
  title,
  onClose,
  children,
  className = '',
}: {
  title: string
  onClose: () => void
  children: ReactNode
  className?: string
}) {
  const ref = useRef<HTMLDialogElement>(null)
  const id = useId()
  useEffect(() => {
    const node = ref.current!
    node.showModal()
    return () => node.close()
  }, [])
  return (
    <dialog
      ref={ref}
      aria-labelledby={id}
      className={className}
      onCancel={(e) => {
        e.preventDefault()
        onClose()
      }}
      onClick={(e) => {
        if (e.target === ref.current) {
          const rect = ref.current.getBoundingClientRect()
          if (
            e.clientX < rect.left ||
            e.clientX > rect.right ||
            e.clientY < rect.top ||
            e.clientY > rect.bottom
          )
            onClose()
        }
      }}
    >
      <div className="dialog-heading">
        <h2 id={id}>{title}</h2>
        <IconButton icon={X} title="關閉" onClick={onClose} />
      </div>
      {children}
    </dialog>
  )
}
export function Toast() {
  const [message, set] = useState('')
  useEffect(() => {
    let id = 0
    const receive = (e: Event) => {
      set((e as CustomEvent<string>).detail)
      clearTimeout(id)
      id = window.setTimeout(() => set(''), 3800)
    }
    alerts.addEventListener('message', receive)
    return () => {
      clearTimeout(id)
      alerts.removeEventListener('message', receive)
    }
  }, [])
  return (
    <div role="status" className="toast" hidden={!message}>
      {message}
    </div>
  )
}
export function Range({
  label,
  value,
  onChange,
  min,
  max,
  step = 1,
  unit = '',
  display,
  disabled = false,
}: {
  label: string
  value: number
  onChange: (v: number) => void
  min: number
  max: number
  step?: number
  unit?: string
  display?: string
  disabled?: boolean
}) {
  const ratio = ((value - min) / (max - min)) * 100
  return (
    <label className="range">
      <span>
        {label}
        <output>{display ?? value + unit}</output>
      </span>
      <input
        type="range"
        aria-label={label}
        aria-valuetext={display ?? value + unit}
        min={min}
        max={max}
        value={value}
        step={step}
        disabled={disabled}
        onChange={(e) => onChange(e.target.valueAsNumber)}
        style={{
          background: 'linear-gradient(to right, var(--mint) ' + ratio + '%, var(--line) ' + ratio + '%)',
        }}
      />
    </label>
  )
}
export function Toggle({
  label,
  checked,
  onChange,
}: {
  label: string
  checked: boolean
  onChange: (value: boolean) => void
}) {
  return (
    <button className="setting-row" role="switch" aria-checked={checked} onClick={() => onChange(!checked)}>
      {label}
      <span className="switch" />
    </button>
  )
}
export function Select<T extends string>({
  label,
  value,
  options,
  onChange,
  icon: Icon,
  small = false,
}: {
  label: string
  value: T
  options: Record<T, string>
  onChange: (value: T) => void
  icon?: LucideIcon
  small?: boolean
}) {
  const [open, set] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  const button = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    if (!open) return
    const click = (e: PointerEvent) => {
      if (!ref.current?.contains(e.target as Node)) set(false)
    }
    const esc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        set(false)
        button.current?.focus()
      }
    }
    document.addEventListener('pointerdown', click)
    document.addEventListener('keydown', esc)
    return () => {
      document.removeEventListener('pointerdown', click)
      document.removeEventListener('keydown', esc)
    }
  }, [open])
  return (
    <div
      className={'select' + (small ? ' compact' : '')}
      ref={ref}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) set(false)
      }}
    >
      <button
        ref={button}
        aria-label={label + '，' + options[value]}
        title={label}
        aria-expanded={open}
        onClick={() => set(!open)}
      >
        {Icon && <Icon size={16} />}
        <span>{options[value]}</span>
        <ChevronDown size={15} />
      </button>
      {open && (
        <div className="popover" role="group" aria-label={label}>
          {(Object.keys(options) as T[]).map((k) => (
            <button
              key={k}
              aria-pressed={value === k}
              onClick={() => {
                onChange(k)
                set(false)
                button.current?.focus()
              }}
            >
              {options[k]}
              {value === k && <Check size={16} />}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
