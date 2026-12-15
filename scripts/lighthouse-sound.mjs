// 在同一個瀏覽器裡取 Web Audio 壓縮器輸出。只記音量與頻段，不錄製聲音。
import { PerspectiveCamera } from 'three'
export async function checkSound() {
  const { Soundscape } = await import('/src/explore/sound.ts')
  const { soundSources } = await import('/src/works/lighthouse/sound.ts')
  const { starts } = await import('/src/works/lighthouse/life.ts')
  const make = AudioContext.prototype.createDynamicsCompressor
  let meter
  AudioContext.prototype.createDynamicsCompressor = function () {
    const compressor = make.call(this)
    meter = this.createAnalyser()
    meter.fftSize = 2048
    meter.smoothingTimeConstant = 0.18
    compressor.connect(meter)
    return compressor
  }
  const c = new PerspectiveCamera()
  const l = { ...starts, weather: 4, prior: 4, fire: false }
  const mixer = new Soundscape(soundSources(l))
  const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
  const sample = async (name, act) => {
    const waveform = new Float32Array(meter.fftSize)
    const spectrum = new Float32Array(meter.frequencyBinCount)
    mixer.listen(c)
    await delay(930)
    let level = 0,
      air = 0
    for (let j = 0; j < 14; j++) {
      if (j === 0) act?.()
      await delay(31)
      meter.getFloatTimeDomainData(waveform)
      meter.getFloatFrequencyData(spectrum)
      for (const v of waveform) level += (v * v) / waveform.length
      for (let i = 162; i < 620; i++) air += 10 ** (spectrum[i] / 10)
    }
    return { name, rms: Math.sqrt(level / 14), high: Math.sqrt(air / 14) }
  }
  const assert = (ok, why) => {
    if (!ok) throw Error(why)
  }
  try {
    mixer.setPaused(true)
    mixer.enable(true, 58)
    assert(!meter, '主選單已提前啟動環境音訊')
    mixer.setPaused(false)
    await delay(240)
    assert(meter?.context.state === 'running', '無法啟動音訊圖形')
    c.position.set(0, 3.24, 70.8)
    const coast = await sample('南碼頭')
    c.position.set(-11.27, 11.78, 3.66)
    c.lookAt(-13, 11.78, 3.66)
    const shut = await sample('雨中關窗')
    l.window = true
    const opened = await sample('雨中開窗')
    l.window = false
    c.position.set(-6, 11.78, 5.49)
    c.lookAt(-6, 11.78, 6.5)
    const closedDoor = await sample('雨中關門')
    l.front = true
    const openDoor = await sample('雨中開門')
    Object.assign(l, { ...starts, fire: true })
    c.position.set(-1.786, 11.78, 3.36)
    const fire = await sample('壁爐')
    l.fire = false
    l.radio = true
    const music = await sample('收音機')
    c.position.set(6, 28.61, -31.8)
    const stairs = await sample('石階', () => mixer.step('stone', 1))
    c.position.set(-1.786, 11.78, 3.36)
    l.radioAt = l.bulletinAt = l.minutes
    const bulletin = await sample('短波報時', () => mixer.cue('timeSignal'))
    l.radioAt = -1
    l.radio = false
    const standby = await sample('待機報時燈', () => mixer.cue('standby'))
    const chord = await sample('片名三和弦', () => mixer.cue('chord'))
    const data = [coast, shut, opened, closedDoor, openDoor, fire, music, stairs, bulletin, standby, chord]
    assert(
      data.every((d) => d.rms > 1e-5 && Number.isFinite(d.high)),
      '有音場未輸出 ' + JSON.stringify(data),
    )
    assert(
      opened.high > shut.high * 1.49 && opened.rms > shut.rms,
      '開窗聲音沒有拉近 ' + JSON.stringify(data),
    )
    assert(
      openDoor.high > closedDoor.high * 1.49 && openDoor.rms > closedDoor.rms,
      '開門聲音沒有拉近 ' + JSON.stringify(data),
    )
    mixer.setPaused(true)
    mixer.enable(true, 32)
    mixer.resume()
    await delay(260)
    assert(meter.context.state === 'suspended', '暫停期間調整音量不應喚醒音場')
    mixer.setPaused(false)
    mixer.setPaused(true)
    mixer.setPaused(false)
    await delay(260)
    assert(meter.context.state === 'running', '快速開關選單後音場未恢復')
    mixer.enable(false, 0)
    await delay(200)
    assert(meter.context.state === 'suspended', '靜音未停下音訊')
    mixer.enable(true, 58)
    mixer.resume()
    await delay(200)
    assert(meter.context.state === 'running', '重新開啟音效失敗')
    return data.map(({ name, rms, high }) => ({ name, rms: +rms.toFixed(6), high: +high.toFixed(6) }))
  } finally {
    AudioContext.prototype.createDynamicsCompressor = make
    mixer.dispose()
  }
}
