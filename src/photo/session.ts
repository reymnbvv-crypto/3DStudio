import * as T from 'three'
import { readShot } from './recipe'
import { PhotoLights } from './lamps'
import { originalEffects, readEffects } from '../engine/effects'
import { store } from '../store'
import { libraryId } from './library'
import type { Studio } from '../engine/studio'
import type { Mode } from '../catalog'
import type { Rig } from '../engine/rig'
import { solidHit } from '../engine/renderer'
import { Darkroom } from './darkroom'
import { expose, estimate, type CaptureProgress } from './expose'
import {
  baseOptions,
  focalFromFov,
  lensFov,
  presetEdge,
  ratios,
  reopenShot,
  type Photo,
  type Options,
  type Shot,
} from './options'

export class CameraSession {
  readonly studio: Studio
  readonly rig: Rig
  readonly previous: { mode: Mode; speed: number; auto: boolean; paused: boolean; index: number }
  readonly #returnTo: Shot
  start: Shot
  readonly #pass: Darkroom
  readonly #lights: PhotoLights
  side: 'A' | 'B' = 'B'
  #alternate: Shot
  #cancel?: AbortController
  #disposed = false
  #afterRead?: () => void
  #refineAt = Infinity
  options: Options
  time: number
  precise = false
  constructor(studio: Studio) {
    this.studio = studio
    const rig = (this.rig = studio.rig)
    const camera = rig.camera
    this.#pass = new Darkroom(studio.renderer)
    this.#lights = new PhotoLights(studio.stage.scene)
    this.previous = {
      mode: studio.mode,
      speed: rig.speedFactor,
      auto: rig.auto,
      paused: studio.paused,
      index: studio.viewIndex,
    }
    this.time = studio.time
    const ratio = camera.aspect < 1 ? (camera.aspect < 0.7 ? '9:16' : '4:5') : '16:9'
    this.options = {
      ...baseOptions,
      effects: { ...store().settings.effects },
      ratio,
      focal: T.MathUtils.clamp(Math.round(focalFromFov(camera.fov, ratios[ratio]) * 10) / 10, 8, 200),
      focus: Math.max(0.01, Number(camera.position.distanceTo(rig.target).toFixed(2))),
    }
    this.#returnTo = this.start = this.snapshot()
    this.#alternate = this.start
    studio.setMode('photo')
    studio.paused = true
    studio.stage.scene.overrideMaterial = null
    rig.speedFactor = 0.52
    this.update({})
  }
  snapshot(): Shot {
    return {
      view: this.rig.snapshot(),
      scene: this.studio.stage.art.state?.(true) ?? {},
      time: this.time,
      options: { ...this.options },
    }
  }
  loadInitial(shot: Shot) {
    this.restore(reopenShot(shot))
    this.#alternate = this.start = this.snapshot()
  }
  compare(side: 'A' | 'B') {
    if (this.side === side) return
    const current = this.snapshot()
    this.restore(this.#alternate)
    this.#alternate = current
    this.side = side
  }
  copyToOther() {
    this.#alternate = this.snapshot()
  }
  setPrecision(enabled: boolean) {
    this.precise = enabled
    this.rig.speedFactor = enabled ? 0.064 : 0.52
    this.studio.controls.precise = enabled
  }
  update(patch: Partial<Options>) {
    const before = this.options
    this.options = { ...before, ...patch }
    this.options.edge = presetEdge(this.options.size, this.options.edge)
    if (patch.effects) this.studio.applyLighting(patch.effects)
    const camera = this.rig.camera
    camera.rotateZ(T.MathUtils.degToRad(this.options.roll - before.roll))
    camera.fov = lensFov(this.options.focal, ratios[this.options.ratio])
    camera.updateProjectionMatrix()
    this.studio.invalidate()
  }
  restore(shot: Shot) {
    this.time = shot.time
    this.studio.stage.art.restore?.(shot.scene)
    this.rig.go(shot.view, true)
    this.options = { ...baseOptions }
    this.update({ ...shot.options, effects: readEffects(shot.options.effects, originalEffects) })
  }
  focusAt(x: number, y: number) {
    const ray = this.studio.ray(x, y)
    const hit = ray.intersectObjects(this.studio.stage.scene.children, true).find(solidHit)
    if (!hit) return false
    const distance = -this.rig.camera.worldToLocal(hit.point.clone()).z
    this.update({ focus: Math.max(0.01, Number(distance.toFixed(2))) })
    return true
  }
  get aspect() {
    return ratios[this.options.ratio]
  }
  readyToRefine(now: number) {
    return now >= this.#refineAt
  }
  preview(refine = false) {
    const { stage, canvas, renderer } = this.studio
    const { width, height } = canvas
    // 構圖靜止後僅精算一次，用兩倍邊長的線性紋理取樣改善預覽鋸齒。
    const canRefine =
      store().settings.quality !== 'low' &&
      width * height <= 900_000 &&
      Math.max(width, height) * 2 <= renderer.capabilities.maxTextureSize
    const scale = refine && canRefine ? 2 : 1
    this.#lights.sync(stage.camera, this.options.lights)
    this.#pass.draw(stage.scene, stage.camera, this.options, width * scale, height * scale)
    this.#refineAt = canRefine && !refine ? performance.now() + 270 : Infinity
  }
  private async render<T>(run: (shot: Shot, signal: AbortSignal) => Promise<T>): Promise<T> {
    if (this.busy) throw Error('照片仍在輸出。')
    const shot = readShot(this.snapshot())
    const cancel = (this.#cancel = new AbortController())
    const s = this.studio
    s.controls.reset()
    s.controls.enabled = false
    s.suspended = true
    try {
      s.applyQuality(true)
      s.stage.art.tick?.({ time: this.time, dt: 0, camera: this.rig.camera })
      this.#lights.sync(this.rig.camera, shot.options.lights)
      const data = await run(shot, cancel.signal)
      cancel.signal.throwIfAborted()
      return data
    } finally {
      this.#cancel = undefined
      if (!this.#disposed) {
        s.suspended = false
        s.controls.enabled = true
        s.applyQuality()
      } else {
        this.#afterRead?.()
        this.#afterRead = undefined
      }
    }
  }
  async capture(progress: (p: CaptureProgress) => void): Promise<Photo> {
    const { renderer, stage, work } = this.studio
    return this.render(async (shot, signal) => {
      const created = Date.now()
      const data = await expose(renderer, stage, shot.options, signal, progress)
      return {
        id: libraryId(),
        workId: work.id,
        title: work.title,
        version: work.version,
        created,
        shot,
        ...data,
      }
    })
  }
  async estimate(progress: (p: CaptureProgress) => void) {
    return this.render((shot, signal) =>
      estimate(this.studio.renderer, this.studio.stage, shot.options, signal, progress),
    )
  }
  get busy() {
    return !!this.#cancel
  }
  cancel() {
    this.#cancel?.abort()
  }
  close() {
    const s = this.studio
    this.setPrecision(false)
    this.rig.speedFactor = this.previous.speed
    this.rig.go(this.#returnTo.view, true)
    s.stage.art.restore?.(this.#returnTo.scene)
    s.setDisplay(s.display)
    s.paused = this.previous.paused
    s.viewIndex = this.previous.index
    s.setMode(this.previous.mode)
    this.rig.auto = this.previous.auto
    this.dispose()
  }
  dispose(afterRead?: () => void) {
    this.#disposed = true
    this.cancel()
    this.#lights.dispose()
    this.#pass.dispose()
    if (this.busy) this.#afterRead = afterRead
    else afterRead?.()
  }
}
