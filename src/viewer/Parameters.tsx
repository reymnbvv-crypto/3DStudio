import { useEffect, useState } from 'react'
import type { Parameter } from '../engine/artwork'
import { Range, Toggle } from '../components'
import './parameters.css'

export function Parameters({ controls, onChange }: { controls: Parameter[]; onChange: () => void }) {
  const [, refresh] = useState(0)
  useEffect(() => {
    // 作品可能自行推進時間。只有面板開啟時才同步數值。
    const id = window.setInterval(() => refresh((n) => n + 1), 400)
    return () => window.clearInterval(id)
  }, [])
  return (
    <div className="parameters">
      {controls.map((p) => {
        const value = p.get()
        const change = (n: number) => {
          p.set(n)
          onChange()
          refresh((t) => t + 1)
        }
        return (
          <div className="parameter" key={p.label}>
            {p.section && <h3>{p.section}</h3>}
            {p.kind === 'range' ? (
              <>
                <Range
                  label={p.label}
                  min={p.min}
                  max={p.max}
                  step={p.step}
                  unit={p.unit}
                  display={p.display?.(value)}
                  value={value}
                  onChange={change}
                />
                {p.presets && (
                  <div className="choices">
                    {Object.entries(p.presets).map(([label, n]) => (
                      <button key={label} aria-pressed={value === n} onClick={() => change(n)}>
                        {label}
                      </button>
                    ))}
                  </div>
                )}
              </>
            ) : p.kind === 'choice' ? (
              <div role="group" aria-label={p.label}>
                <span>{p.label}</span>
                <div className="choices">
                  {p.choices.map((label, i) => (
                    <button key={label} aria-pressed={i === value} onClick={() => change(i)}>
                      {label}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <Toggle label={p.label} checked={!!value} onChange={(on) => change(Number(on))} />
            )}
          </div>
        )
      })}
    </div>
  )
}
