import * as T from 'three'
import { focalFromFov } from '../photo/options'
import type { Studio } from '../engine/studio'
import { journalKey, readJournal, resumeGame, saveGame, validJournal, type Journal } from './journal'
import { notify, store } from '../store'
import type { Walker } from './physics'
import { checkWorld } from './check'
import { Soundscape } from './sound'
import { closest } from './encounters'
import { Inspection, Eyepiece } from './inspection'
import type { Encounter, World, Pose, Place } from './world'

const direction = new T.Vector3()
const rotation = new T.Euler(0, 0, 0, 'YXZ')
const facing = (camera: T.Camera) => rotation.setFromQuaternion(camera.quaternion, 'YXZ')
export class Explorer {
  readonly studio: Studio
  readonly world: World
  readonly player: Walker
  readonly found = new Set<string>()
  readonly audio: Soundscape
  readonly #key: string
  readonly #redraw: () => void
  #saved?: Journal
  #notice?: string
  #entered = false
  #changed = false
  #error = false
  #last = 0
  #zone?: string
  #lastLabel?: string
  #crouch = false
  #running = false
  // 標題畫面可預覽上次站位，但按下繼續前不得改寫自動存檔。
  holdSaves = false
  lastSavedAt = 0
  reading = false
  focused?: Encounter
  inspection?: Inspection | Eyepiece
  constructor(studio: Studio, world: World, signal: AbortSignal, redraw: () => void) {
    this.studio = studio
    this.#redraw = redraw
    this.world = world
    this.player = checkWorld(studio.stage.art)
    this.audio = new Soundscape(world.sounds ?? [])
    window.addEventListener('pointerdown', () => this.audio.resume(), { signal, passive: true })
    window.addEventListener('keydown', () => this.audio.resume(), { signal })
    this.player.onStep = (material, power) => this.audio.step(material, power)
    this.player.onRecover = () => notify('已回到最近的安全位置')
    this.#key = journalKey(studio.work.id)
    if (world.game) {
      const { entry, message } = resumeGame(studio.work, world.game.accepts)
      this.#saved = entry
      this.lastSavedAt = entry?.savedAt ?? 0
      this.#notice = message
    } else this.#saved = readJournal(studio.work)
    for (const entry of world.discoveries ?? [])
      if (this.#saved?.found.includes(entry.id)) this.found.add(entry.id)
    window.addEventListener('pagehide', () => this.save(), { signal })
    document.addEventListener(
      'visibilitychange',
      () => {
        if (document.hidden) this.save()
        this.updateSound()
      },
      { signal },
    )
  }
  get camera() {
    return this.studio.rig.camera
  }
  get zone() {
    return this.#zone
  }
  get crouch() {
    return this.#crouch
  }
  get running() {
    return this.#running
  }
  get unsaved() {
    return this.#error
  }
  get hasProgress() {
    return !!this.#saved?.game
  }
  toggleCrouch() {
    this.#crouch = !this.#crouch
    if (this.#crouch) this.#running = false
    this.#redraw()
  }
  toggleRun() {
    this.#running = !this.#running
    if (this.#running) this.#crouch = false
    this.#redraw()
  }
  get pose(): Pose {
    const look = facing(this.camera)
    return { ...this.player.safe, yaw: look.y, pitch: look.x }
  }
  #face(pose: Pose) {
    const camera = this.camera
    camera.rotation.set(T.MathUtils.clamp(pose.pitch ?? 0, -1.55, 1.55), pose.yaw, 0, 'YXZ')
    camera.fov = camera.aspect < 0.76 ? 84 : 66
    camera.updateProjectionMatrix()
    this.#sync()
  }
  #sync() {
    const p = this.player
    this.camera.position.set(p.feet.x, p.eye, p.feet.z)
    this.camera.updateMatrixWorld()
    this.studio.rig.sync(3.25)
    const next = closest(
      this.world,
      this.camera.position,
      this.camera.getWorldDirection(direction),
      p.floor.zone,
      this.world.game?.Shell ? this.focused : undefined,
    )
    const changed = next !== this.focused || this.#zone !== p.floor.zone
    this.focused = next
    const label = this.label
    this.#zone = p.floor.zone
    this.audio.listen(this.camera)
    if (changed || label !== this.#lastLabel) {
      this.#lastLabel = label
      if (p.grounded) this.#discover()
      this.#redraw()
    }
    this.studio.invalidate()
  }
  markAction() {
    this.#changed = true
  }
  updateSound() {
    const { sound, volume } = store().settings
    this.audio.enable(sound && !document.hidden && this.studio.mode === 'walk' && !this.inspection, volume)
    this.audio.listen(this.camera)
  }
  enter(fromPhoto = false, replacing = false) {
    const s = this.studio
    s.viewIndex = -1
    this.updateSound()
    const game = this.world.game
    game?.enter(this, this.#saved?.game, replacing)
    if (!fromPhoto || game) {
      const saved = this.#saved
      if (!game && !this.#entered && !this.#changed && saved?.scene) s.stage.art.restore?.(saved.scene)
      const useSaved = !!saved && this.player.place(saved.pose)
      if (!useSaved) {
        if (saved && game) {
          const dry = this.world.refuge?.(saved.pose)
          if (!this.player.placeNearby(saved.pose) && (!dry || !this.player.place(dry)))
            this.player.place(this.world.start)
          this.#notice = '原站位已被擋住，已保留進度並移到安全位置。'
        } else this.player.place(this.world.start)
      }
      this.#face(saved && (useSaved || game) ? saved.pose : this.world.start)
      if (!this.#entered && useSaved && !game) notify('已回到上次探索的位置')
    } else this.#sync()
    this.#entered = true
    if (this.#notice) notify(this.#notice)
    if (game && (!this.#saved || this.#notice || this.#saved.version !== s.work.version)) this.save()
    this.#notice = undefined
    s.canvas.focus({ preventScroll: true })
  }
  leave(forPhoto = false) {
    this.world.game?.stopAssist?.()
    this.save()
    this.world.game?.leave()
    this.studio.controls.unlock()
    if (!forPhoto) this.#crouch = this.#running = false
    this.audio.enable(false, 0)
    this.focused = undefined
  }
  snapshot(): Journal {
    const game = this.world.game
    return {
      version: this.studio.work.version,
      pose: this.pose,
      scene: game ? {} : (this.studio.stage.art.state?.() ?? {}),
      found: [...this.found],
      ...(game ? { game: game.save(), zone: this.zone, savedAt: Date.now() } : {}),
    }
  }
  save() {
    if (this.holdSaves || this.studio.mode !== 'walk' || !this.#entered) return false
    const game = this.world.game
    this.#saved = this.snapshot()
    this.#last = performance.now()
    try {
      if (game) {
        this.lastSavedAt = saveGame(this.studio.work, this.#saved, game.accepts) ?? 0
        this.#saved.savedAt = this.lastSavedAt
      } else localStorage.setItem(this.#key, JSON.stringify(this.#saved))
      const redraw = game || this.#error
      this.#error = false
      if (redraw) this.#redraw()
      return true
    } catch {
      if (!this.#error) {
        this.#error = true
        notify('無法寫入探索紀錄。請檢查儲存空間與瀏覽器權限。')
        this.#redraw()
      }
      return false
    }
  }
  restartGame() {
    const { game, start, floor } = this.world
    if (!game?.fresh) return false
    return this.loadGame({
      version: this.studio.work.version,
      pose: { ...start },
      scene: {},
      found: [],
      game: game.fresh(),
      zone: floor(start.x, start.z, start.y).zone,
    })
  }
  // 先確認可以替換自動存檔，才重設玩家、手記和場景。失敗時原本的遊戲可繼續。
  loadGame(entry: Journal) {
    const game = this.world.game
    if (
      !game ||
      this.studio.mode !== 'walk' ||
      this.inspection ||
      !validJournal(entry) ||
      !entry.game ||
      !game.accepts(entry.game)
    )
      return false
    const next = { ...entry, savedAt: Date.now() }
    try {
      this.lastSavedAt = saveGame(this.studio.work, next, game.accepts) ?? 0
      this.#error = false
    } catch {
      if (this.hasProgress) {
        notify('無法替換自動存檔，原進度已保留。請檢查本機空間和權限。')
        return false
      }
      this.#error = true
      notify('本次進度尚未儲存，請檢查本機空間和權限。')
    }
    game.stopAssist?.()
    this.studio.controls.reset()
    this.#running = this.#crouch = false
    this.found.clear()
    for (const item of this.world.discoveries ?? [])
      if (entry.found.includes(item.id)) this.found.add(item.id)
    this.#last = performance.now()
    this.#saved = next
    this.holdSaves = false
    this.enter(false, true)
    this.#redraw()
    return true
  }
  travel(place?: Place) {
    const blocked = place?.guard?.()
    if (blocked) {
      notify(blocked)
      return
    }
    this.world.game?.stopAssist?.()
    const target = place?.pose ?? this.world.start
    if (!this.player.place(target)) {
      notify('該位置目前無法站立。')
      return
    }
    this.studio.controls.reset()
    this.#running = this.#crouch = false
    this.#face(target)
    this.save()
    this.studio.canvas.focus({ preventScroll: true })
    this.#redraw()
  }
  #discover(action?: string) {
    if (this.holdSaves) return
    for (const entry of this.world.discoveries ?? []) {
      if (this.found.has(entry.id)) continue
      if ((entry.zone && entry.zone === this.zone) || (action && entry.action === action)) {
        this.found.add(entry.id)
        notify('探索手記 · ' + entry.title)
        this.save()
        this.#redraw()
      }
    }
  }
  step(dt: number, dirty = false) {
    const { controls } = this.studio
    if (!controls.enabled || this.inspection || this.reading) return
    const { walkSpeed, motion, bob } = store().settings
    const key = (code: string) => Number(controls.down.has(code))
    const moving = this.player.moving
    const last = this.player.eye
    const input = {
      right: key('KeyD') - key('KeyA') + controls.stick.x,
      forward: key('KeyW') - key('KeyS') + controls.stick.y,
      yaw: facing(this.camera).y,
      sprint: this.#running || !!key('ShiftLeft') || !!key('ShiftRight'),
      crouch: this.#crouch || !!key('KeyC'),
      speed: walkSpeed,
      bob: motion ? bob / 100 : 0,
    }
    this.world.game?.assist?.(input, dt)
    this.player.step(dt, input)
    if (
      !this.studio.paused ||
      dirty ||
      moving ||
      this.player.moving ||
      Math.abs(this.player.eye - last) > 0.00001 ||
      this.#zone !== this.player.floor.zone ||
      controls.down.size
    )
      this.#sync()
    if (this.player.grounded) this.#discover()
    if (performance.now() - this.#last > 3500 && (moving || this.player.moving || this.world.game))
      this.save()
  }
  get label() {
    const l = this.focused?.label
    return typeof l === 'function' ? l() : l
  }
  activate() {
    this.world.game?.stopAssist?.()
    if (this.inspection) {
      this.putBack()
      return
    }
    const s = this.studio
    if (s.mode !== 'walk' || !s.controls.enabled || this.reading) return
    this.#sync()
    const task = this.focused
    if (!task) {
      notify('靠近物件並將準心對準它。')
      return
    }
    const blocked = task.guard?.(this.player.feet)
    if (blocked) {
      notify(blocked)
      return
    }
    if (task.item) {
      s.controls.reset()
      s.controls.unlock()
      s.controls.enabled = false
      this.inspection = task.item.optics
        ? new Eyepiece(task.item, task.item.optics, s.stage.scene)
        : new Inspection(task.item, s.renderer, s.stage.scene.environment)
      s.resize()
      this.updateSound()
    } else {
      const action = s.stage.art.actions?.find((a) => a.id === task.id)
      if (!action) return
      s.act(action)
    }
    this.audio.cue(task.cue)
    this.#discover(task.id)
    this.save()
    this.#redraw()
  }
  photoThroughScope() {
    const view = this.inspection
    const s = this.studio
    if (!(view instanceof Eyepiece) || !s.work.modes.includes('photo')) return
    const cam = view.sync(s.renderer)
    const at = cam.position.clone().addScaledVector(cam.getWorldDirection(direction), 100)
    this.putBack()
    s.beginPhoto()
    const session = s.photo
    if (!session) return
    const shot = session.snapshot()
    shot.view = { name: view.item.title, eye: cam.position.toArray(), at: at.toArray(), fov: cam.fov }
    // 延續目鏡的垂直視角，另以攝影模式的輸出比例裁切。
    shot.options.focal = T.MathUtils.clamp(
      Number(focalFromFov(cam.fov, session.aspect).toFixed(1)),
      8,
      1200,
    )
    shot.options.focus = session.rig.camera.far * 0.8
    session.loadInitial(shot)
    s.invalidate()
  }
  putBack() {
    if (!this.inspection) return
    this.inspection.dispose()
    this.save()
    this.inspection = undefined
    this.studio.resize()
    this.studio.controls.reset()
    this.studio.controls.enabled = true
    this.studio.canvas.focus({ preventScroll: true })
    this.updateSound()
    this.audio.cue(this.focused?.cue === 'paper' ? 'paper' : 'pick')
    this.#sync()
    this.#redraw()
  }
  dispose() {
    this.save()
    if (this.studio.mode === 'walk') this.world.game?.leave()
    this.studio.controls.unlock()
    this.inspection?.dispose()
    this.audio.dispose()
  }
}
