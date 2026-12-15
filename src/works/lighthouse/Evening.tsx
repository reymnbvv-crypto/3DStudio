import { useEffect } from 'react'
import { Radio, Ship } from 'lucide-react'
import { editing } from '../../engine/controls'
import { keyLabel, watchCode } from './watchPrefs'
import type { Explorer } from '../../explore/explorer'
import { WalkButton } from '../../viewer/WalkButton'
import {
  answering,
  blinking,
  canSend,
  pending,
  received,
  secondsSince,
  startAutomatic,
  titleDelay,
  titleDuration,
} from './crossing'
import { radioLine } from './firstDay'
import { smooth } from './island'
import type { Life } from './life'
import type { Session } from './session'

export function crossingLine(l: Life) {
  if (blinking(l)) return '向末班渡輪回燈……'
  if (pending(l)) {
    if (secondsSince(l, l.sentAt) < 1.8) return '廚房的燈閃了兩下，屋裡安靜下來……'
    if (l.attention === 0) return '從西窗往海上看，避開窗框。'
  }
  if (l.answerAt >= 0 && received(l) && secondsSince(l, l.answerAt) < 4.4)
    return '遠方渡輪的一扇窗，輕輕回了兩下光。'
  if (l.earlyAt >= 0 && secondsSince(l, l.earlyAt) < 4.8) return '這班船的燈還全亮著，餐廳大概還沒打烊。'
  if (l.sentAt >= 0 && !received(l) && !pending(l) && !answering(l)) {
    const at = l.answerAt >= 0 ? l.answerAt : l.sentAt
    if (secondsSince(l, at) < (l.answerAt >= 0 ? 7 : 20.6)) return '沒看清海那頭。明晚再來。'
  }
}

export function Evening({ tour, sim, hidden }: { tour: Explorer; sim: Session; hidden?: boolean }) {
  const l = sim.life
  const signal = tour.zone === '廚房' && canSend(l)
  const replay =
    tour.focused?.id === 'radio' && l.bulletinAt >= 0 && l.radioAt < 0 && (l.radio || l.d1_ruth_heard)
  function play() {
    const studio = tour.studio
    if (sim.player !== tour || tour.reading || tour.inspection || !studio.controls.enabled || studio.paused)
      return
    if (tour.zone === '廚房' && startAutomatic(l)) {
      tour.audio.cue('switch')
      sim.changed()
    } else if (tour.focused?.id === 'radio' && replay) sim.replay()
    else return
    tour.save()
    studio.changed()
    studio.canvas.focus({ preventScroll: true })
  }
  useEffect(() => {
    if (!signal && !replay) return
    function key(e: KeyboardEvent) {
      if (
        watchCode(e.code) === 'KeyB' &&
        !e.repeat &&
        !e.altKey &&
        !e.ctrlKey &&
        !e.metaKey &&
        !editing(e.target)
      )
        play()
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  })
  if (hidden || (!signal && !replay) || tour.studio.paused) return null
  return (
    <div className="keeper-held keeper-evening">
      <WalkButton run={play} aria-label={signal ? '向末班渡輪回燈' : '重聽晚間播報'}>
        {signal ? (
          <>
            <Ship size={16} />
            向末班渡輪回燈
          </>
        ) : (
          <>
            <Radio size={16} />
            重聽晚間播報
          </>
        )}
        <kbd>{keyLabel('KeyB')}</kbd>
      </WalkButton>
    </div>
  )
}

export function Story({ life: l }: { life: Life }) {
  const t = l.titleTime - titleDelay
  const line = radioLine(l)
  if (t >= 0 && t < titleDuration)
    return (
      <div
        className="keeper-title"
        role="status"
        style={{ opacity: smooth(0, 1.25, t) * smooth(titleDuration, titleDuration - 1.4, t) }}
      >
        <strong>海的另一盞燈</strong>
        <span>1998 年 9 月・灰岬島</span>
      </div>
    )
  if (line) {
    const answer = l.captions && crossingLine(l)
    return (
      <div className="keeper-voice" role="status">
        {line}
        {answer && <span>{answer}</span>}
      </div>
    )
  }
  return null
}
