import assert from 'node:assert/strict'
import test from 'node:test'
import {
  actions,
  canBind,
  defaultBindings,
  getWatchPrefs,
  keyLabel,
  readWatchPrefs,
  setWatchPrefs,
  watchCode,
  watchPrefsUnsaved,
} from '../src/works/lighthouse/watchPrefs.ts'

test('守塔人預設鎖定滑鼠，關閉 Studio 快捷鍵，未知與越界設定回到預設', () => {
  const base = readWatchPrefs(null)
  assert.equal(base.pointerLock, true)
  assert.equal(base.studioKeys, false)
  assert.equal(base.hud, 'compact')
  assert.equal(base.tutorial, true)
  assert.deepEqual(
    base,
    readWatchPrefs({
      pointerLock: 0,
      studioKeys: 'false',
      hud: 'broken',
      tutorialSeen: [null, 'x'.repeat(85)],
      subtitleScale: NaN,
      touchSize: Infinity,
      touchLift: 720,
      touchInset: -2,
      touchOpacity: 10,
    }),
  )
  assert.deepEqual(readWatchPrefs({ ...base, hud: 'immersive', touchSize: 130, touchInset: 60 }), {
    ...base,
    hud: 'immersive',
    touchSize: 130,
    touchInset: 60,
  })
})

test('拒絕儲存保留鍵或重疊配置，允許兩鍵互換', () => {
  for (const code of [
    'Escape',
    'ControlLeft',
    'ShiftRight',
    'F3',
    'KeyF',
    'KeyR',
    'Digit2',
    'Tab',
    'toString',
  ]) {
    assert(!canBind(code))
    assert.deepEqual(readWatchPrefs({ bindings: { KeyE: code } }).bindings, defaultBindings)
  }
  assert.deepEqual(readWatchPrefs({ bindings: { KeyE: 'KeyW' } }).bindings, defaultBindings)
  assert.deepEqual(readWatchPrefs({ bindings: { KeyE: 'KeyW', KeyW: 'KeyE' } }).bindings, {
    ...defaultBindings,
    KeyE: 'KeyW',
    KeyW: 'KeyE',
  })
})

test('自訂移動與互動鍵同步提示，新按鍵只會觸發一個動作，無本機空間仍能調整', () => {
  const storage = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: {
      setItem() {
        throw new Error('quota')
      },
    },
  })
  try {
    const bindings = { ...defaultBindings, KeyE: 'KeyL', KeyW: 'ArrowUp', ArrowUp: 'KeyW', KeyJ: 'Digit7' }
    setWatchPrefs({ bindings, tutorialSeen: ['look'], studioKeys: true })
    assert.equal(getWatchPrefs().studioKeys, true)
    assert(watchPrefsUnsaved())
    for (const action of actions) assert.equal(watchCode(bindings[action]), action)
    assert.equal(watchCode('KeyE'), '')
    assert.equal(watchCode('KeyJ'), '')
    assert.equal(watchCode('Escape'), 'Escape')
    assert.equal(watchCode('F3'), 'F3')
    assert.equal(keyLabel('KeyW'), '↑')
    assert.equal(keyLabel('KeyE'), 'L')
    assert.equal(keyLabel('KeyJ'), '7')
    setWatchPrefs({ tutorialSeen: [] })
    assert.deepEqual(getWatchPrefs().tutorialSeen, [])
    assert.equal(keyLabel('KeyE'), 'L')
  } finally {
    setWatchPrefs(readWatchPrefs({}))
    if (storage) Object.defineProperty(globalThis, 'localStorage', storage)
    else delete globalThis.localStorage
  }
})
