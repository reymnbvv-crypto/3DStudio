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
  #levels: {
    source: Sound
    node: GainNode
    last: number
    filter?: BiquadFilterNode
    pan: PannerNode
    previous: Vector3
  }[] = []
  #failed = false
  #active = false
  #paused = false
  #volume?: number
  #fade?: number
  readonly #listenerPosition = new Vector3(Infinity, Infinity, Infinity)
  readonly #forward = new Vector3()
  readonly #listenerUp = new Vector3()
  constructor(sources: Sound[]) {
    this.sources = sources
  }
  enable(active: boolean, volume: number) {
    this.#volume = active ? volume : undefined
    this.#sync()
  }
  /** 保留原有音量與預排的聲音。選單淡出後暫停音訊時鐘，避免錯過報時。 */
  setPaused(paused: boolean) {
    if (this.#paused === paused) return
    this.#paused = paused
    this.#sync()
  }
  #sync() {
    if (this.#failed) return
    const active = !this.#paused && this.#volume !== undefined
    try {
      if (active && !this.#context) this.#start()
      const ctx = this.#context
      if (!ctx) return
      const gain = active ? Math.min(100, Math.max(0, this.#volume!)) * 0.007 : 0
      this.#master!.gain.setTargetAtTime(gain, ctx.currentTime, 0.04)
      // 隱藏分頁和關閉聲音立即生效，即使正在淡出也不能等待計時器。
      if (this.#active === active && (this.#fade === undefined || this.#volume !== undefined)) return
      clearTimeout(this.#fade)
      this.#fade = undefined
      this.#active = active
      if (active) void ctx.resume().catch(() => this.#unavailable())
      else if (this.#volume !== undefined) {
        this.#fade = window.setTimeout(() => {
          this.#fade = undefined
          void ctx.suspend().catch(() => {})
        }, 180)
      } else void ctx.suspend().catch(() => {})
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
      const filter = s.cutoff ? ctx.createBiquadFilter() : undefined
      if (s.gain || filter || s.position)
        this.#levels.push({
          source: s,
          node: group,
          last: group.gain.value,
          filter,
          pan,
          previous: new Vector3(...s.at),
        })
      if (filter) {
        filter.type = 'lowpass'
        filter.Q.value = 0.4
        group.connect(filter).connect(pan)
      } else group.connect(pan)
      pan.connect(master)
      if (s.type === 'birds') {
        const chirp = () => {
          if (ctx.state !== 'running') return
          const f = 1150 + Math.random() * 710
          this.#tone(group, f, f * 1.57, 0.119, 0.046)
          this.#tone(group, f * 1.57, f * 0.9, 0.131, 0.045, 0.155)
          this.#tone(group, f * 1.27, f * 1.5, 0.09, 0.032, 0.33)
        }
        this.#timers.push(window.setInterval(chirp, 5700 + Math.random() * 5400))
      } else if (s.type === 'gulls') {
        const call = () => {
          if (ctx.state !== 'running' || group.gain.value < 0.005) return
          const start = 764 + Math.random() * 167
          for (let i = 0; i < 3; i++) {
            const f = start - i * 70
            this.#tone(group, f, f * 1.48, 0.103, 0.093, i * 0.396)
            this.#tone(group, f * 1.45, f * 0.811, 0.331, 0.079, i * 0.396 + 0.091)
            this.#tone(group, f * 2.87, f * 1.512, 0.302, 0.028, i * 0.396 + 0.095)
          }
        }
        this.#timers.push(window.setInterval(call, 10600 + Math.random() * 6400))
      } else if (s.type === 'horn' || s.type === 'motor') {
        const horn = s.type === 'horn'
        const voices = horn
          ? [
              [114, 0.24],
              [145, 0.173],
              [228, 0.11],
              [345, 0.052],
              [436, 0.031],
            ]
          : [
              [49, 0.107],
              [98, 0.059],
              [196, 0.031],
              [393, 0.012],
            ]
        for (const [hz, level] of voices) {
          const osc = ctx.createOscillator(),
            amp = ctx.createGain()
          osc.frequency.value = hz
          amp.gain.value = level
          osc.connect(amp).connect(group)
          osc.start()
        }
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
        if (s.type === 'surf') {
          bed(264, 1.1, 0.688)
          bed(1300, 0.65, 0.841)
          bed(4840, 0.23, 1.013)
        } else if (s.type === 'boil') {
          bed(2380, 0.57, 1.06)
          this.#timers.push(
            window.setInterval(() => {
              if (ctx.state === 'running' && group.gain.value > 0.003)
                this.#tone(group, 490 + 120 * Math.random(), 946, 0.081, 0.062)
            }, 166),
          )
        } else if (s.type === 'shortwave') {
          bed(2630, 0.44, 1.03)
          bed(765, 0.19, 0.81)
        } else if (s.type === 'radio') {
          bed(2970, 0.044, 0.786)
          // 一小段原創的三拍旋律。起音錯開，模仿木弦經舊收音機窄頻喇叭的質地。
          const notes = [
            62, 69, 73, 76, 73, 69, 59, 66, 69, 73, 69, 66, 55, 62, 71, 74, 69, 66, 57, 64, 69, 73, 76, 69,
            54, 62, 69, 73, 74, 73, 55, 62, 67, 71, 66, 62, 52, 59, 66, 69, 67, 64, 57, 64, 67, 69, 64, 61,
          ]
          let j = 0
          this.#timers.push(
            window.setInterval(() => {
              if (ctx.state !== 'running' || group.gain.value < 0.002) return
              const f = 440 * 2 ** ((notes[j] - 69) / 12)
              this.#tone(group, f, f * 0.995, 0.862, 0.17)
              this.#tone(group, f * 2, f * 1.99, 0.396, 0.049, 0.006)
              if (j % 6 === 0) this.#tone(group, f * 0.5, f * 0.498, 1.23, 0.224)
              j = (j + 1) % notes.length
            }, 305),
          )
        } else if (s.type === 'stream') {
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
  button(type: 'paper' | 'back' | 'brass') {
    if (!this.#active) return
    if (type === 'paper') {
      this.#tap(1620, 0.15, 0.26)
      this.#tap(3650, 0.06, 0.14)
    } else if (type === 'back') {
      this.#tap(650, 0.16, 0.091)
      this.#tone(this.#master!, 237, 149, 0.112, 0.05)
    } else {
      this.#tap(1270, 0.17, 0.055)
      this.#tone(this.#master!, 922, 893, 0.093, 0.028)
      this.#tone(this.#master!, 1909, 1877, 0.082, 0.012, 0.012)
    }
  }
  cue(type: Encounter['cue'] | 'timeSignal' | 'standby' | 'chord') {
    if (!this.#active) return
    if (type === 'timeSignal') {
      this.#tap(2320, 0.134, 1.5)
      for (let i = 0; i < 3; i++) {
        const hz = i < 2 ? 640 : 960
        this.#tone(this.#master!, hz, hz, i < 2 ? 0.215 : 0.49, 0.06, 0.25 + i * 0.34)
      }
    } else if (type === 'standby') {
      this.#tone(this.#master!, 726, 721, 0.58, 0.04)
    } else if (type === 'chord') {
      for (const [i, hz] of [293.66, 369.99, 440].entries()) {
        this.#tone(this.#master!, hz, hz * 0.999, 4.45, 0.076, i * 0.123)
        this.#tone(this.#master!, hz * 2, hz * 1.993, 2.61, 0.025, i * 0.123 + 0.024)
      }
    } else if (type === 'door') {
      this.#tap(677, 0.56, 0.2)
      this.#tone(this.#master!, 261, 119, 0.64, 0.05)
      this.#tone(this.#master!, 103, 54, 0.15, 0.095, 0.41)
    } else if (type === 'ceramic') {
      this.#tap(893, 0.22, 0.087)
      this.#tone(this.#master!, 1483, 1474, 0.291, 0.065)
      this.#tone(this.#master!, 2251, 2242, 0.197, 0.032, 0.009)
    } else if (type === 'keys') {
      for (let j = 0; j < 6; j++)
        this.#tone(this.#master!, 1798 + j * 393, 1806 + j * 393, 0.183, 0.042, j * 0.048)
    } else if (type === 'paper') {
      this.#tap(2386, 0.255, 0.34)
    } else if (type === 'water') {
      this.#tap(2043, 0.26, 1.18)
      for (let j = 0; j < 7; j++)
        this.#tone(this.#master!, 534 + j * 33, 872 + j * 41, 0.108, 0.021, j * 0.118 + 0.2)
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
      const at = layer.source.position?.(p)
      if (
        at &&
        Math.hypot(layer.previous.x - at.x, layer.previous.y - at.y, layer.previous.z - at.z) > 0.055
      ) {
        layer.previous.set(at.x, at.y, at.z)
        layer.pan.positionX.setTargetAtTime(at.x, ctx.currentTime, 0.052)
        layer.pan.positionY.setTargetAtTime(at.y, ctx.currentTime, 0.052)
        layer.pan.positionZ.setTargetAtTime(at.z, ctx.currentTime, 0.052)
      }
      if (layer.filter && layer.source.cutoff) {
        const hz = layer.source.cutoff(p)
        if (Number.isFinite(hz) && Math.abs(layer.filter.frequency.value - hz) > 10)
          layer.filter.frequency.setTargetAtTime(hz, ctx.currentTime, 0.169)
      }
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
    this.#volume = undefined
    clearTimeout(this.#fade)
    this.#fade = undefined
    for (const id of this.#timers) clearInterval(id)
    this.#timers = []
    this.#levels = []
    void this.#context?.close().catch(() => {})
    this.#context = this.#noise = this.#master = undefined
  }
  resume() {
    if (this.#active && this.#context?.state === 'suspended')
      void this.#context.resume().catch(() => this.#unavailable())
  }
}
