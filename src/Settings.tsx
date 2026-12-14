import { BackupButton } from './backup/BackupButton'
import { Dialog, Range, Toggle } from './components'
import { EffectControls } from './viewer/EffectControls'
import { configure, defaults, profileNames, profiles, useLocal, type Profile, type Settings } from './store'
export function Preferences() {
  const { settings: s } = useLocal()
  const manual = (patch: Partial<Settings>) => configure({ quality: 'custom', ...patch })
  return (
    <div className="preferences">
      <h3>渲染畫質</h3>
      <div className="segmented">
        {(Object.keys(profiles) as Profile[]).map((k) => (
          <button
            key={k}
            aria-pressed={s.quality === k}
            onClick={() => configure({ quality: k, ...profiles[k] })}
          >
            {profileNames[k]}
          </button>
        ))}
        <button aria-pressed={s.quality === 'custom'} onClick={() => manual({})}>
          自訂
        </button>
      </div>
      <Range
        label="渲染倍率上限"
        value={s.density}
        min={0.5}
        max={2}
        step={0.25}
        unit="×"
        onChange={(density) => manual({ density })}
      />
      <Range
        label="陰影解析度"
        value={[0, 512, 1024, 2048, 4096].indexOf(s.shadow)}
        min={0}
        max={4}
        display={s.shadow ? String(s.shadow) : '關閉'}
        onChange={(i) => manual({ shadow: [0, 512, 1024, 2048, 4096][i] })}
      />
      <Range
        label="紋理過濾"
        value={Math.log2(s.filter)}
        min={0}
        max={4}
        display={s.filter + '×'}
        onChange={(i) => manual({ filter: 2 ** i })}
      />
      <h3>光影效果</h3>
      <EffectControls effects={s.effects} onChange={(effects) => manual({ effects })} />
      <h3>操作偏好</h3>
      <Range
        label="視角靈敏度"
        value={s.sensitivity}
        min={0.2}
        max={2.5}
        step={0.1}
        unit="×"
        onChange={(sensitivity) => configure({ sensitivity })}
      />
      <Toggle label="反轉上下視角" checked={s.invert} onChange={(invert) => configure({ invert })} />
      <Toggle label="鏡頭過場動畫" checked={s.motion} onChange={(motion) => configure({ motion })} />
      <Toggle
        label="顯示操作提示"
        checked={s.showHints}
        onChange={(showHints) => configure({ showHints })}
      />
      <h3>第一人稱探索</h3>
      <Range
        label="行走速度"
        value={s.walkSpeed}
        min={0.5}
        max={2}
        step={0.1}
        unit="×"
        onChange={(walkSpeed) => configure({ walkSpeed })}
      />
      <Range
        label="行走晃動"
        value={s.bob}
        min={0}
        max={100}
        step={5}
        unit="%"
        disabled={!s.motion}
        onChange={(bob) => configure({ bob })}
      />
      <Toggle label="環境聲音與腳步" checked={s.sound} onChange={(sound) => configure({ sound })} />
      <Range
        label="音量"
        value={s.volume}
        min={0}
        max={100}
        unit="%"
        disabled={!s.sound}
        onChange={(volume) => configure({ volume })}
      />
      <button className="text-button" onClick={() => configure(defaults)}>
        還原預設值
      </button>
    </div>
  )
}
export function SettingsDialog({ onClose }: { onClose: () => void }) {
  return (
    <Dialog title="偏好設定" onClose={onClose}>
      <div className="settings-links">
        <BackupButton />
        <a href="#/lab" className="secondary lab-link">
          開啟技術展示場
        </a>
      </div>
      <Preferences />
    </Dialog>
  )
}
