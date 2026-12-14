import { Toggle } from '../components'
import { effectLabels, type Effects } from '../engine/effects'
export function EffectControls({
  effects,
  onChange,
}: {
  effects: Effects
  onChange: (e: Effects) => void
}) {
  return (
    <>
      {(Object.keys(effectLabels) as (keyof Effects)[]).map((key) => (
        <Toggle
          key={key}
          label={effectLabels[key]}
          checked={effects[key]}
          onChange={(v) => onChange({ ...effects, [key]: v })}
        />
      ))}
    </>
  )
}
