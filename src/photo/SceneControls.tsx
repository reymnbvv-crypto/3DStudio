import { Range, Toggle } from '../components'
import { Parameters } from '../viewer/Parameters'
import { basicLighting, type Lighting } from './recipe'
import type { Options } from './options'
import type { CameraSession } from './session'

export function SceneControls({
  session,
  onChange,
}: {
  session: CameraSession
  onChange: (patch: Partial<Options>) => void
}) {
  const settings = session.options.lights ?? basicLighting
  const update = (values: Partial<Lighting>) => onChange({ lights: { ...settings, ...values } })
  const controls = session.studio.stage.art.parameters?.filter((p) => p.photo)
  return (
    <>
      {controls?.length ? <Parameters controls={controls} onChange={() => onChange({})} /> : null}
      <h3>攝影燈</h3>
      <Toggle label="三點打光" checked={settings.enabled} onChange={(enabled) => update({ enabled })} />
      {settings.enabled && (
        <>
          <div className="stops light-patterns">
            <button onClick={() => update({ ...basicLighting, enabled: true })}>柔光</button>
            <button onClick={() => update({ key: 120, fill: 12, rim: 55, turn: 52, warmth: 41 })}>
              側光
            </button>
            <button onClick={() => update({ key: 22, fill: 9, rim: 180, turn: -21, warmth: 38 })}>
              逆光
            </button>
          </div>
          {(
            [
              ['key', '主光'],
              ['fill', '補光'],
              ['rim', '輪廓光'],
            ] as const
          ).map(([id, title]) => (
            <Range
              key={id}
              label={title}
              value={settings[id]}
              min={0}
              max={200}
              unit="%"
              onChange={(n) => update({ [id]: n })}
            />
          ))}
          <Range
            label="燈組方向"
            value={settings.turn}
            min={-180}
            max={180}
            unit="°"
            onChange={(turn) => update({ turn })}
          />
          <Range
            label="主光冷暖"
            value={settings.warmth}
            min={-100}
            max={100}
            onChange={(warmth) => update({ warmth })}
          />
        </>
      )}
      <p className="helper">燈組跟著相機移動。離開攝影模式會還原原本的場景，拍下的照片與鏡位會保留調整。</p>
    </>
  )
}
