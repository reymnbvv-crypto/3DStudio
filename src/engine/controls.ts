import type { Rig } from './rig'
import { store, notify } from '../store'

type Pointer = { x: number; y: number; drag: number }
const keys = [
  'KeyW',
  'KeyA',
  'KeyS',
  'KeyD',
  'KeyC',
  'KeyQ',
  'KeyE',
  'ShiftLeft',
  'ShiftRight',
  'ArrowLeft',
  'ArrowUp',
  'ArrowRight',
  'ArrowDown',
]
export const editing = (target: EventTarget | null) =>
  target instanceof HTMLElement &&
  Boolean(target.closest('input,textarea,select,dialog,[contenteditable=true]'))

export class Controls {
  readonly canvas: HTMLCanvasElement
  readonly rig: Rig
  readonly down = new Set<string>()
  readonly stick = { x: 0, y: 0 }
  readonly #pointers = new Map<number, Pointer>()
  readonly #pick: (x: number, y: number, focus: boolean) => void
  readonly #move: () => void
  enabled = true
  precise = false
  mapKey?: (code: string) => string
  key(code: string) {
    return this.mapKey?.(code) ?? code
  }
  constructor(
    canvas: HTMLCanvasElement,
    rig: Rig,
    signal: AbortSignal,
    pick: Controls['onPick'],
    onMove: () => void,
  ) {
    this.canvas = canvas
    this.rig = rig
    this.#pick = pick
    this.#move = onMove
    const opts = { signal }
    canvas.addEventListener('contextmenu', (e) => e.preventDefault(), opts)
    // 畫布手勢完全交由 Pointer Events 處理，避免瀏覽器在捏合後吞掉下一次按鈕點擊。
    canvas.addEventListener(
      'touchstart',
      (e) => {
        if (this.enabled && e.cancelable) e.preventDefault()
      },
      { ...opts, passive: false },
    )
    canvas.addEventListener(
      'pointerdown',
      (e) => {
        if (!this.enabled) return
        if (this.locked) {
          if (e.button === 0) this.onPick(e.clientX, e.clientY, false)
          return
        }
        canvas.focus({ preventScroll: true })
        this.#pointers.set(e.pointerId, { x: e.clientX, y: e.clientY, drag: 0 })
        canvas.setPointerCapture(e.pointerId)
        if (this.#pointers.size > 1) this.#pointers.forEach((p) => (p.drag = 10))
      },
      opts,
    )
    canvas.addEventListener('pointermove', (e) => this.#drag(e), opts)
    canvas.addEventListener(
      'mousemove',
      (e) => {
        if (!this.enabled || !this.locked || this.rig.mode !== 'walk') return
        const s = store().settings
        const factor = (this.precise ? 0.5 : 1) * s.sensitivity * 0.00088
        this.rig.drag(e.movementX * factor, e.movementY * factor * (s.invert ? -1 : 1))
        this.#move()
      },
      opts,
    )
    document.addEventListener(
      'pointerlockchange',
      () => {
        this.reset()
        if (this.locked && this.rig.mode !== 'walk') this.unlock()
        this.#move()
      },
      opts,
    )
    document.addEventListener(
      'pointerlockerror',
      () => notify('瀏覽器未能鎖定滑鼠，可以按住畫面拖曳轉向。'),
      opts,
    )
    canvas.addEventListener(
      'pointerup',
      (e) => {
        const p = this.#pointers.get(e.pointerId)
        this.#pointers.delete(e.pointerId)
        if (!this.enabled || !p || p.drag > 5 || e.button !== 0) return
        const now = performance.now()
        this.onPick(
          e.clientX,
          e.clientY,
          now - this.#lastTap < 310 && Math.hypot(p.x - this.#lastX, p.y - this.#lastY) < 25,
        )
        this.#lastTap = now
        this.#lastX = p.x
        this.#lastY = p.y
      },
      opts,
    )
    canvas.addEventListener('pointercancel', (e) => this.#pointers.delete(e.pointerId), opts)
    canvas.addEventListener('lostpointercapture', (e) => this.#pointers.delete(e.pointerId), opts)
    canvas.addEventListener(
      'wheel',
      (e) => {
        if (!this.enabled) return
        e.preventDefault()
        rig.zoom(e.deltaY * (e.deltaMode ? 0.052 : 0.00125))
        onMove()
      },
      { ...opts, passive: false },
    )
    window.addEventListener(
      'keydown',
      (e) => {
        if (
          !this.enabled ||
          editing(e.target) ||
          e.altKey ||
          e.metaKey ||
          e.ctrlKey ||
          !keys.includes(this.key(e.code))
        )
          return
        const code = this.key(e.code)
        if (code.startsWith('Arrow') || (e.code.startsWith('Arrow') && code !== 'KeyE')) e.preventDefault()
        this.down.add(code)
      },
      opts,
    )
    window.addEventListener('keyup', (e) => this.down.delete(this.key(e.code)), opts)
    window.addEventListener('blur', () => this.reset(), opts)
    document.addEventListener('visibilitychange', () => this.reset(), opts)
  }
  get locked() {
    return document.pointerLockElement === this.canvas
  }
  unlock() {
    if (this.locked) document.exitPointerLock()
  }
  async toggleLock() {
    if (this.locked) {
      this.unlock()
      return
    }
    if (this.rig.mode !== 'walk' || !this.enabled) return
    try {
      this.canvas.focus({ preventScroll: true })
      await this.canvas.requestPointerLock()
    } catch {
      notify('此瀏覽器無法鎖定滑鼠，請拖曳畫面轉向。')
    }
  }
  #lastTap = -500
  #lastX = 0
  #lastY = 0
  onPick(x: number, y: number, focus: boolean) {
    this.#pick(x, y, focus)
  }
  reset() {
    this.down.clear()
    this.#pointers.clear()
    this.stick.x = 0
    this.stick.y = 0
  }
  #drag(e: PointerEvent) {
    if (!this.enabled) return
    const p = this.#pointers.get(e.pointerId)
    if (!p) return
    const dx = e.clientX - p.x,
      dy = e.clientY - p.y
    const s = store().settings
    const k = ((this.precise ? 0.25 : 1) * s.sensitivity) / Math.max(260, this.canvas.clientHeight)
    p.drag += Math.hypot(dx, dy)
    if (this.#pointers.size === 2) {
      const other = Array.from(this.#pointers.values()).find((v) => p !== v)!
      const last = Math.hypot(p.x - other.x, p.y - other.y)
      const distance = Math.hypot(e.clientX - other.x, e.clientY - other.y)
      if (last > 0 && distance > 0) this.rig.zoom(Math.log(last / distance))
      this.rig.drag(dx * k * 0.5, dy * k * 0.5, true)
    } else if (this.#pointers.size === 1) {
      this.rig.drag(dx * k, dy * k * (s.invert ? -1 : 1), e.buttons === 2 || e.shiftKey)
    }
    this.#move()
    p.x = e.clientX
    p.y = e.clientY
  }
  step(dt: number) {
    if (!this.enabled) return
    const get = (key: string) => +this.down.has(key)
    const yaw = get('ArrowRight') - get('ArrowLeft'),
      pitch = get('ArrowDown') - get('ArrowUp')
    const x = get('KeyD') - get('KeyA') + this.stick.x
    const z = get('KeyW') - get('KeyS') + this.stick.y
    const y = get('KeyE') - get('KeyQ')
    if (yaw || pitch) {
      this.rig.drag(yaw * dt * 0.58, pitch * dt * 0.58)
      this.#move()
    }
    if (this.rig.mode === 'walk' || (!x && !z && !y)) return
    if (this.rig.mode === 'orbit') {
      if (x) this.rig.drag(x * dt * 0.33, 0)
      if (z) this.rig.zoom(-z * dt)
    } else {
      const rate = get('ShiftLeft') || get('ShiftRight') ? 2.65 : 1
      this.rig.fly(x, y, z, dt * rate)
    }
    this.#move()
  }
}
