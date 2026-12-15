import { useEffect, useState, type ReactNode } from 'react'
import { AudioLines, Keyboard, Mouse, RotateCcw, ScanEye, Smartphone } from 'lucide-react'
import { Range, Toggle } from '../../components'
import { configure, profileNames, profiles, useLocal, type Profile, type Settings } from '../../store'
import type { Explorer } from '../../explore/explorer'
import { EffectControls } from '../../viewer/EffectControls'
import {
  actions,
  canBind,
  defaultBindings,
  keyLabel,
  setWatchPrefs,
  useWatchPrefs,
  watchKeys,
  watchPrefsUnsaved,
  type WatchAction,
} from './watchPrefs'
import './watchSettings.css'

const tabs = [
  ['聲音與畫面', AudioLines],
  ['操作', Mouse],
  ['按鍵配置', Keyboard],
  ['介面與觸控', Smartphone],
] as const
const hudOptions = { full: '完整', compact: '精簡', immersive: '沉浸' } as const

function Choices<T extends string>({
  label,
  names,
  current,
  choose,
}: {
  label: string
  names: Record<T, string>
  current: string
  choose: (value: T) => void
}) {
  return (
    <div className="wc-choices" role="group" aria-label={label}>
      {(Object.keys(names) as T[]).map((id) => (
        <button key={id} aria-pressed={current === id} onClick={() => choose(id)}>
          {names[id]}
        </button>
      ))}
    </div>
  )
}

function Graphics() {
  const { settings: s } = useLocal()
  const manual = (patch: Partial<Settings>) => configure({ quality: 'custom', ...patch })
  const shadows = [0, 512, 1024, 2048, 4096]
  return (
    <>
      <h3>畫質{s.quality === 'custom' && ' · 自訂'}</h3>
      <Choices<Profile>
        label="畫質"
        names={profileNames}
        current={s.quality}
        choose={(quality) => configure({ quality, ...profiles[quality] })}
      />
      <details>
        <summary>進階畫面設定</summary>
        <Range
          label="渲染倍率上限"
          min={0.5}
          max={2}
          step={0.25}
          value={s.density}
          unit="×"
          onChange={(density) => manual({ density })}
        />
        <Range
          label="陰影解析度"
          min={0}
          max={4}
          value={shadows.indexOf(s.shadow)}
          display={s.shadow ? String(s.shadow) : '關閉'}
          onChange={(index) => manual({ shadow: shadows[index] })}
        />
        <Range
          label="紋理過濾"
          min={0}
          max={4}
          value={Math.log2(s.filter)}
          display={s.filter + '×'}
          onChange={(n) => manual({ filter: 2 ** n })}
        />
        <EffectControls effects={s.effects} onChange={(effects) => manual({ effects })} />
      </details>
    </>
  )
}

function SoundAndImage({ tour }: { tour: Explorer }) {
  const { settings: s } = useLocal()
  const { subtitleScale } = useWatchPrefs()
  const access = tour.world.game!.accessibility!
  return (
    <div className="wc-columns">
      <section>
        <h3>聽覺與字幕</h3>
        <Toggle label="環境音效" checked={s.sound} onChange={(sound) => configure({ sound })} />
        <Range
          label="音量"
          min={0}
          max={100}
          value={s.volume}
          disabled={!s.sound}
          unit="%"
          onChange={(volume) => configure({ volume })}
        />
        <Toggle label="操作字幕" checked={access.captions} onChange={(v) => access.set('captions', v)} />
        <Range
          label="字幕大小"
          min={85}
          max={150}
          step={5}
          value={subtitleScale}
          unit="%"
          onChange={(subtitleScale) => setWatchPrefs({ subtitleScale })}
        />
        <div className="wc-sample" style={{ fontSize: (16 * subtitleScale) / 100 }}>
          西邊海面傳來汽笛聲
        </div>
        <p>關閉音效後仍可閱讀播報字幕。操作字幕與閃光偏好會隨進度保存，並套用於下次新值守。</p>
      </section>
      <section>
        <h3>視覺舒適度</h3>
        <Toggle label="減弱閃光" checked={access.reduced} onChange={(v) => access.set('reduced', v)} />
        <Toggle
          label="步行晃動"
          checked={s.motion && s.bob > 0}
          onChange={(on) => configure(on ? { motion: true, bob: s.bob || 45 } : { bob: 0 })}
        />
        <Range
          label="晃動幅度"
          min={0}
          max={100}
          step={5}
          value={s.bob}
          disabled={!s.motion || !s.bob}
          unit="%"
          onChange={(bob) => configure({ bob })}
        />
        <Graphics />
        <p>音量、環境音效、畫質與步行晃動沿用 3D Studio 偏好。</p>
      </section>
    </div>
  )
}

function Controls() {
  const prefs = useWatchPrefs()
  const { settings: s } = useLocal()
  return (
    <div className="wc-columns">
      <section>
        <h3>第一人稱視角</h3>
        <Toggle
          label="自動鎖定滑鼠"
          checked={prefs.pointerLock}
          onChange={(pointerLock) => setWatchPrefs({ pointerLock })}
        />
        <p>進入島上或繼續遊戲時鎖定滑鼠。關閉後，按住左鍵拖曳即可轉向。</p>
        <Range
          label="視角靈敏度"
          min={0.2}
          max={2.5}
          step={0.1}
          value={s.sensitivity}
          unit="×"
          onChange={(sensitivity) => configure({ sensitivity })}
        />
        <Toggle label="反轉上下視角" checked={s.invert} onChange={(invert) => configure({ invert })} />
        <Range
          label="行走速度"
          min={0.5}
          max={2}
          step={0.1}
          value={s.walkSpeed}
          unit="×"
          onChange={(walkSpeed) => configure({ walkSpeed })}
        />
      </section>
      <section>
        <h3>3D Studio</h3>
        <Toggle label="鏡頭過場動畫" checked={s.motion} onChange={(motion) => configure({ motion })} />
        <p>關閉過場動畫也會停用步行晃動。視角、步速與過場動畫會同步至其他作品。</p>
        <Toggle
          label="啟用 Studio 快捷鍵"
          checked={prefs.studioKeys}
          onChange={(studioKeys) => setWatchPrefs({ studioKeys })}
        />
        <p>僅在守塔人模式套用。若擔心誤觸，可隨時從暫停選單開啟 Studio 工具。</p>
        <dl>
          <Pair name="1 / 2 / 3">觀賞、飛行、步行</Pair>
          <Pair name="F3">場景編輯</Pair>
          <Pair name="R">返回探索起點</Pair>
        </dl>
      </section>
    </div>
  )
}

function Interface() {
  const prefs = useWatchPrefs()
  const [reset, setReset] = useState(false)
  return (
    <div className="wc-columns">
      <section>
        <h3>遊戲介面</h3>
        <Choices
          label="遊戲介面"
          names={hudOptions}
          current={prefs.hud}
          choose={(hud) => setWatchPrefs({ hud })}
        />
        <p>精簡模式會在需要時顯示提示。喜歡沿岸看海，可以選擇沉浸模式。</p>
        <h3>操作引導</h3>
        <Toggle
          label="新手教學"
          checked={prefs.tutorial}
          onChange={(tutorial) => {
            setReset(false)
            setWatchPrefs({ tutorial })
          }}
        />
        <button
          className="wc-reset"
          onClick={() => {
            setWatchPrefs({ tutorial: true, tutorialSeen: [] })
            setReset(true)
          }}
        >
          <RotateCcw size={15} /> 重新顯示教學
        </button>
        <p role="status">
          {reset
            ? '已重新開啟教學，回到島上後會依操作逐步提示。'
            : '教學紀錄只保留在這台裝置，重新顯示不會影響值班進度。'}
        </p>
      </section>
      <section>
        <h3>觸控佈局</h3>
        <Range
          label="按鈕大小"
          min={85}
          max={130}
          step={5}
          unit="%"
          value={prefs.touchSize}
          onChange={(touchSize) => setWatchPrefs({ touchSize })}
        />
        <Range
          label="按鈕不透明度"
          min={40}
          max={100}
          step={5}
          unit="%"
          value={prefs.touchOpacity}
          onChange={(touchOpacity) => setWatchPrefs({ touchOpacity })}
        />
        <Range
          label="向內移動"
          min={0}
          max={60}
          step={2}
          unit=" px"
          value={prefs.touchInset}
          onChange={(touchInset) => setWatchPrefs({ touchInset })}
        />
        <Range
          label="向上移動"
          min={0}
          max={60}
          step={2}
          unit=" px"
          value={prefs.touchLift}
          onChange={(touchLift) => setWatchPrefs({ touchLift })}
        />
        <button
          className="wc-reset"
          onClick={() => setWatchPrefs({ touchSize: 100, touchOpacity: 90, touchInset: 0, touchLift: 0 })}
        >
          <RotateCcw size={15} /> 還原觸控佈局
        </button>
      </section>
    </div>
  )
}

function Bindings() {
  const { bindings } = useWatchPrefs()
  const [target, setTarget] = useState<WatchAction>()
  const [conflict, setConflict] = useState<WatchAction>()
  const [message, setMessage] = useState('')
  function select(action?: WatchAction) {
    setTarget(action)
    setConflict(undefined)
    setMessage('')
  }
  function swap() {
    if (!target || !conflict) return
    setWatchPrefs({
      bindings: { ...bindings, [target]: bindings[conflict], [conflict]: bindings[target] },
    })
    select()
  }
  useEffect(() => {
    if (!target) return
    const action = target
    function capture(e: KeyboardEvent) {
      if (e.code === 'Tab' || e.ctrlKey || e.metaKey || e.altKey) {
        select()
        return
      }
      e.preventDefault()
      e.stopImmediatePropagation()
      if (e.repeat || e.isComposing) return
      if (conflict && e.code === 'Enter') {
        swap()
        return
      }
      if (e.code === 'Escape') {
        select()
        return
      }
      if (e.shiftKey || !canBind(e.code)) {
        setConflict(undefined)
        setMessage('請選一個可用按鍵，Esc 取消。')
        return
      }
      const other = actions.find((k) => k !== action && bindings[k] === e.code)
      if (other) {
        setConflict(other)
        setMessage(keyLabel(other) + ' 已用於「' + watchKeys[other] + '」。')
        return
      }
      setWatchPrefs({ bindings: { ...bindings, [action]: e.code } })
      select()
    }
    const cancel = () => select()
    window.addEventListener('keydown', capture, true)
    window.addEventListener('blur', cancel)
    return () => {
      window.removeEventListener('keydown', capture, true)
      window.removeEventListener('blur', cancel)
    }
  }, [target, bindings, conflict])
  return (
    <section>
      <p>
        選擇動作，再按一次新按鍵。可用字母、方向鍵、空白鍵與部分數字鍵。Esc、Shift、F、R、F3、1～3
        保留給系統。
      </p>
      <div className="wc-keys">
        {actions.map((action) => (
          <div key={action}>
            <button
              data-watch-binding={target === action || undefined}
              aria-label={'更改' + watchKeys[action] + '按鍵'}
              aria-description={'目前為 ' + keyLabel(action)}
              aria-pressed={target === action}
              onClick={() => select(target === action ? undefined : action)}
            >
              {watchKeys[action]}
              <kbd>{target === action ? '請按鍵' : keyLabel(action)}</kbd>
            </button>
            {target === action && (
              <div className="wc-conflict" role="status">
                {message || '按 Esc 取消。'}
                {conflict && (
                  <button className="wc-reset" aria-label="交換按鍵" onClick={swap}>
                    交換按鍵
                    <kbd>Enter</kbd>
                  </button>
                )}
              </div>
            )}
          </div>
        ))}
      </div>
      <button
        className="wc-reset"
        onClick={() => {
          select()
          setWatchPrefs({ bindings: defaultBindings })
        }}
      >
        <RotateCcw size={15} /> 還原預設按鍵
      </button>
    </section>
  )
}

export function WatchSettings({ tour }: { tour: Explorer }) {
  const [tab, setTab] = useState(0)
  useWatchPrefs()
  return (
    <div className="watch-config">
      <nav aria-label="設定類別">
        {tabs.map(([name, Icon], index) => (
          <button key={name} aria-pressed={tab === index} onClick={() => setTab(index)}>
            <Icon size={17} />
            {name}
          </button>
        ))}
      </nav>
      {watchPrefsUnsaved() && <p role="alert">無法儲存操作偏好。這次調整只保留到關閉頁面。</p>}
      {tab === 0 && <SoundAndImage tour={tour} />}
      {tab === 1 && <Controls />}
      {tab === 2 && <Bindings />}
      {tab === 3 && <Interface />}
    </div>
  )
}

function Pair({ name, children }: { name: string; children: ReactNode }) {
  return (
    <div>
      <dt>{name}</dt>
      <dd>{children}</dd>
    </div>
  )
}

export function WatchHelp({ tour }: { tour: Explorer }) {
  const prefs = useWatchPrefs()
  const movement = ['KeyW', 'KeyA', 'KeyS', 'KeyD'].map(keyLabel).join(' ')
  return (
    <div className="watch-config">
      <div className="wc-columns">
        <section>
          <h3>鍵盤與滑鼠</h3>
          <dl>
            <Pair name={movement}>前、左、後、右</Pair>
            <Pair name="滑鼠">{prefs.pointerLock ? '移動轉向' : '左鍵拖曳轉向'}，按住右鍵聚焦</Pair>
            <Pair name={keyLabel('KeyE') + ' / 左鍵'}>對準物品互動</Pair>
            <Pair name="Shift">按住跑步</Pair>
            {(['KeyC', 'Space', 'KeyJ', 'KeyV', 'KeyX', 'KeyB', 'KeyP', 'KeyH'] as const).map((key) => (
              <Pair key={key} name={keyLabel(key)}>
                {watchKeys[key]}
              </Pair>
            ))}
            <Pair name={keyLabel('KeyG')}>沿梯行走，再按停步</Pair>
            <Pair name={'Shift + ' + keyLabel('KeyG')}>沿梯下樓</Pair>
            <Pair name="F">切換全螢幕</Pair>
            <Pair name="Esc">暫停或返回上一層</Pair>
          </dl>
        </section>
        <section>
          <h3>觸控</h3>
          <dl>
            <Pair name="左手">推動搖桿行走</Pair>
            <Pair name="右手">拖曳畫面轉向，點互動鍵</Pair>
            <Pair name="聚焦">
              <ScanEye size={16} /> 按住看遠處
            </Pair>
          </dl>
          <p>可在「設定」的「介面與觸控」調整按鈕大小、位置與透明度。</p>
          <h3>翻閱與記錄</h3>
          <p>拿起紙張後拖曳查看，用滾輪或雙指縮放。選擇「翻面」查看背面，或「閱讀全文」查看謄本。</p>
          <p>在手記記下今日值班，讀信或查閱手記時，島上時間會暫停。</p>
          <h3>保留進度</h3>
          <p>進度自動儲存在本機。暫停後可另存進度，換裝置前記得在 3D Studio 備份。</p>
          {tour.unsaved && <p role="alert">進度尚未寫入，請檢查本機空間和權限。</p>}
        </section>
      </div>
    </div>
  )
}
