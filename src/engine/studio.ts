import * as T from 'three'
import type { Draft } from '../editor/draft'
import { type Mode, type Work } from '../catalog'
import { notify, store, subscribe, type Settings } from '../store'
import { CameraSession } from '../photo/session'
import { baseOptions, type Shot } from '../photo/options'
import { Darkroom } from '../photo/darkroom'
import { originalEffects, type Effects } from './effects'
import { hasBeams } from './beams'
import { Rig } from './rig'
import { textureQuality } from './residency'
import { Explorer } from '../explore/explorer'
import { CollisionOverlay } from '../explore/overlay'
import { Controls } from './controls'
import { createRenderer, prepare, releaseRenderer, solidHit, type Prepared } from './renderer'
import type { Action, View } from './artwork'

export interface Monitor {
  fps: number
  ms: number
  calls: number
  triangles: number
  geometries: number
  textures: number
  size: string
}
export type Display = 'normal' | 'wire' | 'normals'
export type Progress = (amount: number, caption: string) => void
const nextFrame = () => new Promise<void>((resolve) => requestAnimationFrame(() => resolve()))

export class Studio {
  readonly work: Work
  readonly renderer: T.WebGLRenderer
  readonly rig: Rig
  readonly controls: Controls
  readonly stage: Prepared
  readonly canvas: HTMLCanvasElement
  /** 畫布送到螢幕前擷取一次，無須保留整個 WebGL 繪圖緩衝區。 */
  copyNextFrame?: (canvas: HTMLCanvasElement) => void
  readonly #redraw: () => void
  readonly #raycaster = new T.Raycaster()
  readonly #debugBackdrop = new T.Color('#091117')
  readonly #debugMaterials = {
    wire: new T.MeshBasicMaterial({ color: 0x89e6cd, wireframe: true, toneMapped: false, fog: false }),
    normals: new T.MeshNormalMaterial(),
  }
  readonly #observer: ResizeObserver
  readonly #unsubscribe: () => void
  readonly #signal: AbortSignal
  #post?: Darkroom
  #msaa = 0
  readonly #environment: T.Texture | null
  #animation = 0
  #last = 0
  #inputTime = 0
  #meterStart = 0
  #frames = 0
  #dirty = true
  #settings: Settings
  #ratio = 1
  #disposed = false
  #autoDpr = Infinity
  #limited = false
  #fence: WebGLSync | null = null
  #clock = 0
  #still = false
  #contextLost = false
  #movedLast = 0
  paused = false
  // 主選單的運鏡不會改動第一人稱視角或存檔。
  menuCamera?: T.PerspectiveCamera
  viewIndex = 0
  display: Display = 'normal'
  stats?: Monitor
  draft?: Draft
  selected?: Action
  photo?: CameraSession
  readonly explorer?: Explorer
  #overlay?: CollisionOverlay
  showCollisions = false

  static async open(
    work: Work,
    canvas: HTMLCanvasElement,
    signal: AbortSignal,
    progress: Progress,
    redraw: () => void,
  ) {
    progress(0.08, '載入作品')
    const { default: build } = await work.load()
    signal.throwIfAborted()
    const renderer = createRenderer(canvas, store().settings.quality !== 'low')
    let stage: Prepared | undefined
    let instance: Studio | undefined
    try {
      await nextFrame()
      stage = await prepare(renderer, build, signal, progress)
      progress(0.82, '準備光影與材質')
      await nextFrame()
      signal.throwIfAborted()
      instance = new Studio(work, renderer, stage, signal, redraw)
      instance.start()
      signal.addEventListener('abort', () => instance?.dispose(), { once: true })
      return instance
    } catch (error) {
      if (instance) instance.dispose()
      else {
        stage?.dispose()
        releaseRenderer(renderer)
      }
      throw error
    }
  }

  private constructor(
    work: Work,
    renderer: T.WebGLRenderer,
    stage: Prepared,
    signal: AbortSignal,
    redraw: () => void,
  ) {
    this.work = work
    this.stage = stage
    this.#environment = stage.scene.environment
    this.#redraw = redraw
    this.#signal = signal
    this.renderer = renderer
    this.canvas = renderer.domElement
    this.rig = new Rig(stage)
    this.controls = new Controls(
      this.canvas,
      this.rig,
      signal,
      (...args) => this.pick(...args),
      () => this.moved(),
    )
    this.#settings = store().settings
    if (work.modes.includes('walk')) {
      if (!stage.art.world) throw Error('這件作品尚未提供探索場地。')
      this.explorer = new Explorer(this, stage.art.world, signal, redraw)
    }
    this.#unsubscribe = subscribe(() => {
      const next = store().settings
      if (next !== this.#settings) {
        const old = this.#settings
        this.#settings = next
        this.explorer?.updateSound()
        if (
          old.quality === next.quality &&
          old.shadow === next.shadow &&
          old.density === next.density &&
          old.filter === next.filter &&
          old.effects === next.effects
        )
          return
        this.#autoDpr = Infinity
        this.#limited = false
        this.applyQuality()
      }
    })
    this.#observer = new ResizeObserver(() => this.resize())
    this.#observer.observe(this.canvas)
    this.canvas.addEventListener(
      'webglcontextlost',
      (e) => {
        e.preventDefault()
        this.#contextLost = true
        this.#fence = null
        this.photo?.cancel()
        notify('顯示裝置暫時中斷，正在等待恢復。')
      },
      { signal },
    )
    this.canvas.addEventListener(
      'webglcontextrestored',
      () => {
        this.#contextLost = false
        this.applyQuality()
        notify('顯示裝置已恢復。')
      },
      { signal },
    )
  }
  private start() {
    this.applyQuality()
    this.rig.frame(0, true)
    this.renderer.info.autoReset = false
    this.draw(0)
    this.#animation = requestAnimationFrame(this.loop)
  }
  get mode() {
    return this.rig.mode
  }
  get time() {
    return this.#clock
  }
  get suspended() {
    return this.#still
  }
  set suspended(value: boolean) {
    this.#still = value
    this.#last = this.#inputTime = 0
  }
  resize() {
    if (this.#disposed || this.#still) return
    const { clientWidth: w, clientHeight: h } = this.canvas
    if (!w || !h) return
    const cam = this.stage.camera
    // 拿起時只重繪單件展品。即使場景降低了解析度，仍能辨識錶盤和地圖上的細節。
    const item = this.explorer?.inspection
    const ratio = item
      ? Math.min(this.#settings.quality === 'low' ? 1.25 : 1.75, Math.sqrt(2_400_000 / (w * h)))
      : Math.min(
          this.#settings.density,
          window.devicePixelRatio || 1,
          this.photo ? 1.5 : this.#autoDpr,
          Math.sqrt((this.photo ? 2_000_000 : 8_600_000) / (w * h)),
        )
    this.#ratio = ratio
    this.renderer.setSize(Math.round(w * ratio), Math.round(h * ratio), false)
    cam.aspect = this.photo?.aspect ?? w / h
    if (this.mode === 'walk') cam.fov = cam.aspect < 0.76 ? 84 : 66
    else if (this.mode === 'orbit' && this.viewIndex >= 0 && !this.rig.moving)
      cam.fov = this.rig.frameFov(this.viewIndex)
    cam.updateProjectionMatrix()
    this.invalidate()
  }
  get limited() {
    return this.#limited
  }
  applyLighting(effects: Effects) {
    this.stage.scene.environment = effects.environment ? this.#environment : null
    this.stage.scene.traverse((item) => {
      if (item instanceof T.DirectionalLight && item.castShadow) item.shadow.radius = effects.soft ? 2.6 : 1
    })
    this.invalidate()
  }
  private releasePost() {
    this.#post?.dispose()
    this.#post = undefined
  }
  applyQuality(photo = false) {
    this.applyLighting(
      this.photo ? (this.photo.options.effects ?? originalEffects) : this.#settings.effects,
    )
    const low = !photo && (this.#limited || this.#settings.quality === 'low')
    const shadow = Math.min(this.#limited && !photo ? 512 : 4096, this.#settings.shadow)
    const anisotropy = Math.min(
      this.renderer.capabilities.getMaxAnisotropy(),
      low ? 1 : this.#settings.filter,
    )
    this.stage.art.detail?.(photo ? 'photo' : low ? 'low' : 'standard')
    this.renderer.shadowMap.enabled = shadow > 0
    this.stage.scene.traverse((item) => {
      if (item instanceof T.DirectionalLight && item.castShadow) {
        if (item.shadow.mapSize.x !== shadow) {
          item.shadow.mapSize.setScalar(shadow || 512)
          item.shadow.map?.dispose()
          item.shadow.map = null
        }
        item.shadow.needsUpdate = true
      }
    })
    textureQuality(this.stage.scene, low, anisotropy)
    this.resize()
  }
  private loop = (now: number) => {
    if (this.#signal.aborted || this.#disposed) return
    this.#animation = requestAnimationFrame(this.loop)
    if (this.#still || this.#contextLost || document.hidden) {
      this.#last = this.#inputTime = this.#frames = this.#meterStart = 0
      return
    }
    // 輸入與物理持續按時間前進，等待上一張圖時不會減慢腳步。
    const dt = this.#inputTime ? Math.min(0.18, (now - this.#inputTime) / 1000) : 0
    this.#inputTime = now
    this.controls.step(dt)
    if (this.mode === 'walk') this.explorer?.step(dt, this.#dirty)
    const gl = this.renderer.getContext() as WebGL2RenderingContext
    // GPU 尚未完成上一幀時，先讓瀏覽器處理輸入，避免在低速裝置累積畫面。
    if (this.#fence) {
      if (gl.clientWaitSync(this.#fence, 0, 0) === gl.TIMEOUT_EXPIRED) return
      gl.deleteSync(this.#fence)
      this.#fence = null
    }
    const elapsed = this.#last ? Math.max(0.001, (now - this.#last) / 1000) : 0
    this.#last = now
    const moving = this.rig.auto || this.rig.moving
    this.rig.animate(elapsed)
    const refine = !this.#dirty && this.photo?.readyToRefine(now)
    const still = this.paused || !!this.explorer?.inspection
    if (still && !this.#dirty && !moving && !refine) return
    this.draw(still ? 0 : Math.min(elapsed, 1), refine)
    this.measure(now)
  }
  private draw(dt: number, refine = false) {
    this.#dirty = false
    const { scene, art } = this.stage
    const camera = this.menuCamera ?? this.stage.camera
    this.#clock += dt
    const item = this.explorer?.inspection
    if (!item) art.tick?.({ dt, time: this.photo?.time ?? this.#clock, camera })
    this.draft?.apply()
    this.renderer.info.reset()
    if (item) item.draw(this.renderer)
    else if (this.photo) this.photo.preview(refine)
    else {
      const backdrop = scene.background
      try {
        if (this.display === 'wire') scene.background = this.#debugBackdrop
        const effects = this.#settings.effects
        if (
          this.display === 'normal' &&
          !this.#limited &&
          (effects.ao || effects.bloom || (effects.beams && hasBeams(scene)))
        ) {
          const { width, height } = this.canvas
          // 全解析度 HDR 與深度各一張，僅在中小型畫面保留硬體多重採樣。
          const samples =
            width * height <= 2_100_000 && this.renderer.getContext().getContextAttributes()?.antialias
              ? 4
              : 0
          if (samples !== this.#msaa) this.releasePost()
          this.#msaa = samples
          this.#post ??= new Darkroom(this.renderer, samples)
          this.#post.draw(scene, camera, { ...baseOptions, effects }, width, height)
        } else {
          this.releasePost()
          this.renderer.render(scene, camera)
        }
      } finally {
        scene.background = backdrop
      }
      if (this.showCollisions && art.world) {
        this.#overlay ??= new CollisionOverlay(art.world)
        this.#overlay.draw(this.renderer, camera, art.world)
      }
      this.draft?.draw(this.renderer, camera)
    }
    if (this.copyNextFrame) {
      const copy = this.copyNextFrame
      this.copyNextFrame = undefined
      copy(this.canvas)
    }
    if (this.paused || !this.stats) this.recordStats(0, 0)
    const gl = this.renderer.getContext() as WebGL2RenderingContext
    this.#fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0)
  }
  private recordStats(fps: number, ms: number) {
    const info = this.renderer.info
    this.stats = {
      fps,
      ms,
      calls: info.render.calls,
      triangles: info.render.triangles,
      geometries: info.memory.geometries,
      textures: info.memory.textures,
      size: this.canvas.width + ' × ' + this.canvas.height,
    }
  }
  private measure(now: number) {
    if (this.paused || this.explorer?.inspection) {
      this.#frames = this.#meterStart = 0
      return
    }
    if (!this.#meterStart) this.#meterStart = now
    const elapsed = now - this.#meterStart
    this.#frames++
    if (elapsed < 950) return
    const fps = (this.#frames * 1000) / elapsed
    this.recordStats(fps, elapsed / this.#frames)
    if (this.#settings.quality !== 'custom' && fps < 23 && this.#ratio > 0.6) {
      this.#autoDpr = Math.max(0.6, this.#ratio * (fps < 10 ? 0.6 : 0.8))
      if (fps < 9 && !this.#limited) {
        this.#limited = true
        this.applyQuality()
      } else this.resize()
    }
    this.#frames = 0
    this.#meterStart = now
  }
  invalidate() {
    this.#dirty = true
  }
  private moved() {
    this.invalidate()
    if (this.viewIndex !== -1 || performance.now() - this.#movedLast > 300) {
      this.viewIndex = -1
      this.#redraw()
      this.#movedLast = performance.now()
    }
  }
  setMode(mode: Mode) {
    if (!this.work.modes.includes(mode) || (mode === 'walk' && !this.explorer) || this.explorer?.inspection)
      return
    this.closeDraft()
    const previous = this.mode
    if (previous === 'walk' && mode !== 'walk') this.explorer?.leave(mode === 'photo')
    this.rig.cancel()
    this.controls.reset()
    this.rig.mode = mode
    if (mode === 'walk' && previous !== 'walk') {
      if (this.explorer?.holdSaves) this.explorer.audio.setPaused(true)
      this.explorer?.enter(previous === 'photo')
    }
    this.selected = undefined
    this.invalidate()
    this.#redraw()
  }
  preset(index: number) {
    this.setMode('orbit')
    this.viewIndex = index
    this.rig.frame(index, !this.#settings.motion)
    if (this.paused) this.stage.art.restore?.(this.stage.art.state?.() ?? {})
    this.#redraw()
  }
  toggleAuto() {
    if (this.mode !== 'orbit') this.setMode('orbit')
    this.rig.auto = !this.rig.auto
    if (this.rig.auto) this.viewIndex = -1
    this.#redraw()
  }
  closeDraft() {
    if (this.draft) this.stage.art.pinSections?.(false)
    this.draft?.dispose()
    this.draft = undefined
  }
  beginPhoto(shot?: Shot) {
    if (this.photo || this.explorer?.inspection || !this.work.modes.includes('photo')) return
    this.#meterStart = 0
    this.#frames = 0
    this.releasePost()
    this.closeDraft()
    this.photo = new CameraSession(this)
    if (shot) this.photo.loadInitial(shot)
    this.#redraw()
  }
  endPhoto() {
    if (!this.photo || this.photo.busy) return
    this.photo.close()
    this.photo = undefined
    this.applyLighting(this.#settings.effects)
    this.#meterStart = 0
    this.#frames = 0
    this.resize()
    this.#redraw()
  }
  togglePaused() {
    this.paused = !this.paused
    if (this.paused && this.mode === 'walk' && this.explorer?.world.game) this.explorer.save()
    this.#meterStart = 0
    this.#frames = 0
    this.invalidate()
    this.#redraw()
  }
  toggleCollisions() {
    this.showCollisions = !this.showCollisions
    this.invalidate()
    this.#redraw()
  }
  setDisplay(value: Display) {
    this.display = value
    this.stage.scene.overrideMaterial = value === 'normal' ? null : this.#debugMaterials[value]
    this.invalidate()
    this.#redraw()
  }
  ray(x: number, y: number) {
    const bounds = this.canvas.getBoundingClientRect()
    this.#raycaster.setFromCamera(
      new T.Vector2(((x - bounds.left) / bounds.width) * 2 - 1, 1 - ((y - bounds.top) / bounds.height) * 2),
      this.stage.camera,
    )
    return this.#raycaster
  }
  pick(x: number, y: number, focus: boolean) {
    if (this.draft?.picking) {
      this.draft.pick(this.ray(x, y))
      return
    }
    if (this.photo) {
      if (this.photo.focusAt(x, y)) {
        notify('對焦距離 ' + this.photo.options.focus.toFixed(2) + ' m')
        this.#redraw()
      }
      return
    }
    if (this.mode === 'walk') {
      if (this.explorer?.focused) this.explorer.activate()
      else if (
        !this.explorer?.world.game?.Shell &&
        focus &&
        !this.controls.locked &&
        matchMedia('(pointer:fine)').matches
      )
        void this.controls.toggleLock()
      return
    }
    const ray = this.ray(x, y)
    if (focus && this.mode === 'orbit') {
      const hit = ray.intersectObjects(this.stage.scene.children, true).find(solidHit)
      if (hit) {
        this.rig.focus(hit.point, hit.distance, !this.#settings.motion)
        this.moved()
      }
    } else {
      const actions = this.stage.art.actions ?? []
      let next: Action | undefined,
        closest = Infinity
      for (const action of actions) {
        if (action.walkOnly || !action.object?.visible) continue
        const hit = ray.intersectObject(action.object, true).find(solidHit)
        if (hit && hit.distance < closest) {
          closest = hit.distance
          next = action
        }
      }
      this.selected = next
      this.#redraw()
    }
  }
  changed() {
    this.explorer?.markAction()
    this.invalidate()
    this.#redraw()
  }
  act(action: Action) {
    this.explorer?.markAction()
    action.run()
    this.selected = undefined
    if (this.paused) this.stage.art.restore?.(this.stage.art.state?.() ?? {})
    this.invalidate()
    this.#redraw()
  }
  go(view: View) {
    this.setMode('orbit')
    this.rig.go(view, !this.#settings.motion)
    this.moved()
  }
  dispose() {
    if (this.#disposed) return
    this.#disposed = true
    cancelAnimationFrame(this.#animation)
    this.#observer.disconnect()
    if (this.#fence) (this.renderer.getContext() as WebGL2RenderingContext).deleteSync(this.#fence)
    this.#unsubscribe()
    for (const m of Object.values(this.#debugMaterials)) m.dispose()
    this.releasePost()
    this.closeDraft()
    this.explorer?.dispose()
    this.#overlay?.dispose()
    const release = () => {
      this.stage.dispose()
      releaseRenderer(this.renderer)
    }
    // 尚有非同步讀回時，等最後一塊取消並釋放渲染目標後再終止 context。
    if (this.photo) this.photo.dispose(release)
    else release()
  }
}
