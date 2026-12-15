import { useEffect, useLayoutEffect } from 'react'
import type { Explorer } from '../../explore/explorer'
import { Soundscape } from '../../explore/sound'
import { store, subscribe } from '../../store'

/** 選單音效在第一次點按時才建立，避免為了翻頁而喚醒整座島的音場。 */
export function useWatchSound(tour: Explorer, paused: boolean) {
  useLayoutEffect(() => {
    tour.audio.setPaused(paused)
  }, [tour, paused])
  useEffect(() => {
    const buttons = new Soundscape([])
    let timeout: number | undefined
    function stop() {
      clearTimeout(timeout)
      timeout = undefined
      buttons.enable(false, 0)
    }
    function update() {
      if (timeout === undefined) return
      const { sound, volume } = store().settings
      if (!sound || !volume || document.hidden) stop()
      else buttons.enable(true, volume)
    }
    function tap(e: Event) {
      if (!e.isTrusted || !(e.target instanceof Element) || document.hidden) return
      const item = e.target.closest('button, summary')
      if (!item || item.matches(':disabled, [aria-disabled=true]')) return
      const sound = item.getAttribute('data-watch-sound')
      const paper = item.closest('.keeper-notes, .examine .turn, .examine .transcript')
      if (!sound && !paper && !item.closest('[data-watch-menu]')) return
      const settings = store().settings
      if (!settings.sound || !settings.volume) return
      buttons.enable(true, settings.volume)
      buttons.button(sound === 'back' ? 'back' : paper || sound === 'paper' ? 'paper' : 'brass')
      clearTimeout(timeout)
      timeout = window.setTimeout(stop, 420)
    }
    // WalkButton 在觸控結束時執行動作並取消接續的合成 click。
    function touch(e: TouchEvent) {
      if (e.defaultPrevented) tap(e)
    }
    const unsubscribe = subscribe(update)
    document.addEventListener('click', tap, true)
    document.addEventListener('touchend', touch)
    document.addEventListener('visibilitychange', update)
    return () => {
      unsubscribe()
      document.removeEventListener('click', tap, true)
      document.removeEventListener('touchend', touch)
      document.removeEventListener('visibilitychange', update)
      clearTimeout(timeout)
      buttons.dispose()
      tour.audio.setPaused(false)
    }
  }, [tour])
}
