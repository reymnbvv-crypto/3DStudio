export const watchPrefsKey = '3dstudio:watch-prefs:v1'

// 動作沿用原本的鍵碼。遊戲輸入才將實體按鍵翻回動作，選單與輸入框保留原鍵。
export const watchKeys = {
  KeyW: '前進',
  KeyS: '後退',
  KeyA: '向左移動',
  KeyD: '向右移動',
  KeyC: '蹲下',
  Space: '跳躍',
  KeyE: '互動',
  KeyJ: '值班手記',
  KeyG: '沿梯行走',
  KeyB: '回燈或重聽',
  KeyV: '喝完',
  KeyX: '放回',
  KeyP: '攝影',
  KeyH: '顯示或隱藏介面',
  ArrowUp: '抬頭',
  ArrowDown: '低頭',
  ArrowLeft: '向左看',
  ArrowRight: '向右看',
} as const
export type WatchAction = keyof typeof watchKeys
export const actions = Object.keys(watchKeys) as WatchAction[]
type Bindings = Record<WatchAction, string>
export const defaultBindings = Object.fromEntries(actions.map((k) => [k, k])) as Bindings
export const names: Record<string, string> = {
  Space: '空白鍵',
  ArrowUp: '↑',
  ArrowDown: '↓',
  ArrowLeft: '←',
  ArrowRight: '→',
  Minus: '−',
  Equal: '=',
  Comma: ',',
  Period: '.',
  Slash: '/',
  BracketLeft: '[',
  BracketRight: ']',
}
export const canBind = (code: string) =>
  Object.hasOwn(names, code) || /^(?:Key(?![FR])[A-Z]|Digit[04-9]|Numpad[0-9])$/.test(code)

export interface WatchPrefs {
  bindings: Bindings
  pointerLock: boolean
  studioKeys: boolean
  captions: boolean
  reduced: boolean
  subtitleScale: number
  hud: 'compact' | 'full' | 'immersive'
  tutorial: boolean
  tutorialSeen: string[]
  touchSize: number
  touchOpacity: number
  touchInset: number
  touchLift: number
}

// 完整檢查實體鍵是否唯一，避免損壞的設定讓人無法行走或互動。
export function readWatchPrefs(input: unknown): WatchPrefs {
  const data = (input && typeof input === 'object' ? input : {}) as Partial<WatchPrefs>
  const bindings = { ...defaultBindings }
  if (data.bindings && typeof data.bindings === 'object') {
    const keys = actions.map((k) => data.bindings?.[k] ?? k)
    if (keys.every((k) => typeof k === 'string' && canBind(k)) && new Set(keys).size === keys.length)
      actions.forEach((k, i) => (bindings[k] = keys[i]))
  }
  const number = (value: unknown, min: number, max: number, fallback: number) =>
    typeof value === 'number' && value >= min && value <= max ? value : fallback
  return {
    bindings,
    pointerLock: data.pointerLock !== false,
    studioKeys: data.studioKeys === true,
    captions: data.captions !== false,
    reduced: data.reduced === true,
    subtitleScale: number(data.subtitleScale, 85, 150, 100),
    hud: data.hud === 'full' || data.hud === 'immersive' ? data.hud : 'compact',
    tutorial: data.tutorial !== false,
    tutorialSeen: Array.isArray(data.tutorialSeen)
      ? data.tutorialSeen.filter((id) => typeof id === 'string' && id.length <= 80).slice(0, 128)
      : [],
    touchSize: number(data.touchSize, 85, 130, 100),
    touchOpacity: number(data.touchOpacity, 40, 100, 90),
    touchInset: number(data.touchInset, 0, 60, 0),
    touchLift: number(data.touchLift, 0, 60, 0),
  }
}
