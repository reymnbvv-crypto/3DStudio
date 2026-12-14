import { Vector3, type PerspectiveCamera } from 'three'
import { notify } from '../store'
import type { Encounter, Sound, Surface } from './world'

const direction = new Vector3()
const up = new Vector3()
/** 使用同一套可暫停的 Web Audio 音場。所有聲源皆由瀏覽器產生。 */
export class Soundscape {
  readonly sources: Sound[]
  #context?: AudioContext
  #master?: GainNode
  #noise?: AudioBuffer
  #timers: number[] = []
  #levels: { source: Sound; node: GainNode; last: number }[] = []
  #failed = false
  #active = false
  readonly #listenerPosition = new Vector3(Infinity, Infinity, Infinity)
  readonly #forward = new Vector3()
  readonly #listenerUp = new Vector3()
  constructor(sources: Sound[]) {
    this.sources = sources
  }
  enable(active: boolean, volume: number) {
    if (this.#failed) return
    try {
      if (active && !this.#context) this.#start()
      const ctx = this.#context
      if (!ctx) return
      this.#master!.gain.setTargetAtTime(Math.min(100, Math.max(0, volume)) * 0.007, ctx.currentTime, 0.04)
      if (this.#active === active) return
      this.#active = active
      if (active) void ctx.resume().catch(() => this.#unavailable())
      else void ctx.suspend().catch(() => {})
    } catch {
      this.#unavailable()
    }
  }
  #unavailable() {
    if (!this.#failed) notify('此瀏覽器無法啟動空間音效。')
    this.#failed = true
    this.dispose()
  }
  #start() {
    const ctx = (this.#context = new AudioContext())
    const master = (this.#master = ctx.createGain())
    master.gain.value = 0
    const compressor = ctx.createDynamicsCompressor()
    master.connect(compressor).connect(ctx.destination)
    const noise = (this.#noise = ctx.createBuffer(1, Math.round(ctx.sampleRate * 3.3), ctx.sampleRate))
    const data = noise.getChannelData(0)
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
    for (const s of this.sources) {
      const pan = ctx.createPanner()
      pan.panningModel = 'equalpower'
      pan.distanceModel = 'inverse'
      pan.refDistance = s.range
      pan.rolloffFactor = 1.62
      pan.positionX.value = s.at[0]
      pan.positionY.value = s.at[1]
      pan.positionZ.value = s.at[2]
      const group = ctx.createGain()
      group.gain.value = s.gain ? 0 : s.volume
      if (s.gain) this.#levels.push({ source: s, node: group, last: 0 })
      group.connect(pan).connect(master)
      if (s.type === 'birds') {
        const chirp = () => {
          if (ctx.state !== 'running') return
          const f = 1150 + Math.random() * 710
          this.#tone(group, f, f * 1.57, 0.119, 0.046)
          this.#tone(group, f * 1.57, f * 0.9, 0.131, 0.045, 0.155)
          this.#tone(group, f * 1.27, f * 1.5, 0.09, 0.032, 0.33)
        }
        this.#timers.push(window.setInterval(chirp, 5700 + Math.random() * 5400))
      } else if (s.type === 'clock') {
        let tick = false
        this.#timers.push(
          window.setInterval(() => {
            if (ctx.state === 'running') this.#tone(group, (tick = !tick) ? 1430 : 1160, 774, 0.032, 0.12)
          }, 500),
        )
      } else {
        const bed = (hz: number, gain: number, speed: number) => {
          const source = ctx.createBufferSource()
          source.buffer = noise
          source.loop = true
          source.playbackRate.value = speed
          const filter = ctx.createBiquadFilter()
          filter.type = 'lowpass'
          filter.frequency.value = hz
          const level = ctx.createGain()
          level.gain.value = gain
          const lfo = ctx.createOscillator(),
            depth = ctx.createGain()
          lfo.frequency.value = 0.13 + Math.random() * 0.29
          depth.gain.value = gain * 0.32
          lfo.connect(depth).connect(level.gain)
          source.connect(filter).connect(level).connect(group)
          source.start(0, Math.random() * 2)
          lfo.start()
        }
        if (s.type === 'stream') {
          bed(980, 0.74, 0.67)
          bed(4400, 0.27, 0.9)
        } else if (s.type === 'leaves') {
          bed(530, 0.71, 0.45)
          bed(3900, 0.35, 0.71)
        } else if (s.type === 'wind') {
          bed(315, 0.91, 0.386)
          bed(920, 0.24, 0.712)
        } else if (s.type === 'rain') {
          bed(5170, 0.54, 1.17)
          bed(1470, 0.61, 1.03)
        } else if (s.type === 'fire') {
          bed(363, 0.87, 0.79)
          bed(1660, 0.24, 0.89)
          this.#timers.push(
            window.setInterval(() => {
              if (ctx.state === 'running' && Math.random() < 0.37)
                this.#tone(group, 566 + Math.random() * 386, 144, 0.052, 0.052 + Math.random() * 0.047)
            }, 132),
          )
        } else {
          bed(225, 0.4, 0.45)
          for (const hz of [110, 164.81, 220.6, 330.3]) {
            const osc = ctx.createOscillator(),
              gain = ctx.createGain()
            osc.frequency.value = hz
            gain.gain.value = 0.018
            osc.connect(gain).connect(group)
            osc.start()
          }
        }
      }
    }
  }
  #tone(out: AudioNode, from: number, to: number, duration: number, level: number, delay = 0) {
    const ctx = this.#context!,
      t = ctx.currentTime + delay
    const osc = ctx.createOscillator(),
      envelope = ctx.createGain()
    osc.frequency.setValueAtTime(from, t).exponentialRampToValueAtTime(to, t + duration)
    envelope.gain
      .setValueAtTime(0, t)
      .linearRampToValueAtTime(level, t + 0.006)
      .exponentialRampToValueAtTime(0.0001, t + duration)
    osc.connect(envelope).connect(out)
    osc.start(t)
    osc.stop(t + duration + 0.01)
  }
  #tap(hz: number, volume: number, duration: number) {
    const ctx = this.#context!,
      t = ctx.currentTime
    const sound = ctx.createBufferSource(),
      f = ctx.createBiquadFilter(),
      gain = ctx.createGain()
    sound.buffer = this.#noise!
    f.type = 'bandpass'
    f.frequency.value = hz
    gain.gain
      .setValueAtTime(0, t)
      .linearRampToValueAtTime(volume, t + 0.009)
      .exponentialRampToValueAtTime(0.0001, t + duration)
    sound.connect(f).connect(gain).connect(this.#master!)
    sound.start(t, Math.random() * 2)
    sound.stop(t + duration + 0.01)
  }
  step(material: Surface, force: number) {
    if (!this.#active) return
    const volume = (0.84 + 0.24 * Math.random()) * force
    const [hz, impact, length] = {
      stone: [1700, 0.44, 0.13],
      wood: [630, 0.61, 0.19],
      soil: [2350, 0.53, 0.28],
      carpet: [540, 0.34, 0.17],
      water: [4100, 0.42, 0.32],
    }[material]
    this.#tap(hz, impact * volume, length)
    if (material === 'wood' || material === 'stone') {
      this.#tone(this.#master!, material === 'wood' ? 142 : 96, 55, 0.175, volume * 0.14)
    }
  }
  cue(type: Encounter['cue']) {
    if (!this.#active) return
    if (type === 'door') {
      this.#tap(677, 0.56, 0.2)
      this.#tone(this.#master!, 261, 119, 0.64, 0.05)
      this.#tone(this.#master!, 103, 54, 0.15, 0.095, 0.41)
    } else if (type === 'pick') {
      this.#tone(this.#master!, 690, 805, 0.29, 0.08)
      this.#tone(this.#master!, 1035, 1100, 0.41, 0.046, 0.095)
    } else this.#tap(1540, 0.43, 0.073)
  }
  listen(camera: PerspectiveCamera) {
    if (!this.#active) return
    const ctx = this.#context!,
      p = camera.position,
      d = camera.getWorldDirection(direction)
    // 人物站定後，門窗、天氣和火源仍可能改變。
    for (const layer of this.#levels) {
      const value = layer.source.volume * (layer.source.gain?.(p) ?? 1)
      if (!Number.isFinite(value) || Math.abs(value - layer.last) < 0.001) continue
      const gain = layer.node.gain
      layer.last = Math.max(0, Math.min(1, value))
      gain.setTargetAtTime(layer.last, ctx.currentTime, 0.174)
    }
    up.set(0, 1, 0).applyQuaternion(camera.quaternion)
    if (this.#listenerPosition.equals(p) && this.#forward.equals(d) && this.#listenerUp.equals(up)) return
    this.#listenerPosition.copy(p)
    this.#forward.copy(d)
    this.#listenerUp.copy(up)
    const l = ctx.listener
    const apply = (param: AudioParam, v: number) => param.setTargetAtTime(v, ctx.currentTime, 0.03)
    apply(l.positionX, p.x)
    apply(l.positionY, p.y)
    apply(l.positionZ, p.z)
    apply(l.forwardX, d.x)
    apply(l.forwardY, d.y)
    apply(l.forwardZ, d.z)
    apply(l.upX, up.x)
    apply(l.upY, up.y)
    apply(l.upZ, up.z)
  }
  dispose() {
    this.#active = false
    for (const id of this.#timers) clearInterval(id)
    this.#timers = []
    this.#levels = []
    void this.#context?.close().catch(() => {})
    this.#context = this.#noise = this.#master = undefined
  }
}
