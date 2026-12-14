import { dialSeconds, initialSeconds } from '../../models/watch/train.ts'
import type { SceneState, Parameter } from '../../engine/artwork.ts'

/** 用場景時間和偏移量表示走時。切換倍率及方向時保持所有齒輪、擺輪和指針的相位。 */
export function movement() {
  let time = 0
  const drive = { direction: 1, speed: 1, offset: 0 }
  const elapsed = () => time * drive.direction * drive.speed + drive.offset
  const second = () => dialSeconds(elapsed())
  const minutes = () => Math.floor(second() / 60)
  const set = (direction: number, speed = drive.speed, phase = elapsed()) => {
    Object.assign(drive, { direction, speed, offset: phase - time * direction * speed })
  }
  const parameters: Parameter[] = [
    {
      kind: 'choice',
      label: '機芯走時',
      choices: ['正轉', '停錶', '倒轉'],
      get: () => 1 - drive.direction,
      set: (n) => set(1 - n),
    },
    {
      kind: 'range',
      label: '走時速度',
      unit: '×',
      min: 0.125,
      max: 8,
      step: 0.125,
      get: () => drive.speed,
      set: (n) => set(drive.direction, n),
      presets: { 慢動作: 0.125, 原速: 1, 加速: 4 },
    },
    {
      kind: 'range',
      label: '錶面時間',
      min: 0,
      max: 719,
      step: 1,
      photo: true,
      get: minutes,
      set: (n) => set(0, drive.speed, n * 60 + (second() % 60) - initialSeconds),
      display: (n) =>
        String(Math.floor(n / 60) || 12).padStart(2, '0') + ':' + String(n % 60).padStart(2, '0'),
      presets: { '12:00': 0, '08:20': 500, '10:10': 610 },
    },
    {
      kind: 'range',
      label: '秒針',
      min: 0,
      max: 59.9,
      step: 0.1,
      unit: ' 秒',
      photo: true,
      get: () => Math.min(599, Math.floor((second() % 60) * 10 + 1e-6)) / 10,
      set: (n) => set(0, drive.speed, minutes() * 60 + n - initialSeconds),
    },
  ]
  return {
    parameters,
    tick(t: number) {
      time = t
      return elapsed()
    },
    save: () => ({ ...drive }),
    restore(s: SceneState) {
      drive.direction = s.direction === 0 || s.direction === -1 ? s.direction : 1
      drive.speed =
        typeof s.speed === 'number' && Number.isFinite(s.speed) ? Math.min(8, Math.max(0.125, s.speed)) : 1
      drive.offset = typeof s.offset === 'number' && Number.isFinite(s.offset) ? s.offset : 0
    },
  }
}
