import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { PerspectiveCamera } from 'three'
import { editing } from '../../engine/controls'
import { useLocal } from '../../store'
import type { Explorer } from '../../explore/explorer'
import { Examine } from '../../viewer/ExploreUI'
import { fullscreen } from '../../viewer/fullscreen'
import { getWatchPrefs, watchCode } from './watchPrefs'
import { ReadingTips, WatchHUD } from './WatchHUD'
import { WatchMenu, type Page } from './WatchMenu'
import { useWatchSound } from './WatchSound'
import { tower } from './island'
import './watchMenu.css'

// 獨立的標題鏡頭。調整構圖時不移動玩家，也不把鏡頭角度寫入存檔。
function titleView(tour: Explorer) {
  const { studio } = tour
  const camera = new PerspectiveCamera(42, 1, tour.camera.near, tour.camera.far)
  const place = () => {
    const aspect = studio.canvas.clientWidth / Math.max(1, studio.canvas.clientHeight)
    const offset = Math.min(34, aspect * 13)
    camera.aspect = aspect
    camera.position.set(tower.x - 60, 21, tower.z + 43)
    camera.lookAt(tower.x - 0.58 * offset, aspect < 0.8 ? 24 : 22.5, tower.z - 0.81 * offset)
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
    studio.invalidate()
  }
  studio.menuCamera = camera
  place()
  const observer = new ResizeObserver(place)
  observer.observe(studio.canvas)
  return () => {
    observer.disconnect()
    studio.menuCamera = undefined
    studio.invalidate()
  }
}

export function Watch({ tour, openDebug }: { tour: Explorer; openDebug: () => void }) {
  const { studio, world } = tour
  const { controls, canvas } = studio
  const game = world.game!
  const Book = game.Notebook!
  const [page, setPage] = useState<Page>(() => (tour.holdSaves ? 'title' : 'pause'))
  const [hidden, setHidden] = useState(false)
  const [retryLock, setRetryLock] = useState(false)
  const bookFromPlay = useRef(false)
  const bookRoot = useRef<HTMLDivElement>(null)
  const inspecting = !!tour.inspection
  const playing = page === 'play' && !inspecting
  const title = tour.holdSaves
  const { settings } = useLocal()
  const animateTitle = page === 'title' && settings.motion
  useWatchSound(tour, !playing)

  useLayoutEffect(() => {
    if (title) return titleView(tour)
  }, [tour, title])

  const focus = useCallback(
    (zoom: boolean) => {
      const cam = tour.camera
      controls.precise = zoom
      cam.zoom = zoom ? 1.85 : 1
      cam.updateProjectionMatrix()
      studio.invalidate()
    },
    [tour, controls, studio],
  )

  const pause = useCallback(() => {
    if (studio.mode !== 'walk' || tour.reading || tour.inspection) return
    setPage('pause')
    tour.save()
  }, [studio, tour])
  const journal = useCallback(() => {
    bookFromPlay.current = !tour.reading
    setPage('book')
  }, [tour])
  const resume = useCallback(() => {
    if (tour.holdSaves) {
      tour.holdSaves = false
      tour.save()
    }
    // 第一幀 HUD 便須能顯示剛進入時段的回燈、樓梯等操作，不能等下一次時鐘更新。
    studio.paused = false
    tour.reading = false
    controls.enabled = true
    setPage('play')
    setRetryLock(false)
    canvas.focus({ preventScroll: true })
    // 在點擊或按鍵的同一個使用者手勢內請求。鎖定被拒時仍能拖曳轉向。
    if (
      getWatchPrefs().pointerLock &&
      matchMedia('(pointer:fine)').matches &&
      document.pointerLockElement !== undefined &&
      !controls.locked
    )
      void controls.toggleLock()
  }, [tour, canvas, controls, studio])
  const back = useCallback(() => {
    if (page === 'views') setPage('studio')
    else if (page === 'pause' || (page === 'book' && bookFromPlay.current)) resume()
    else setPage(tour.holdSaves ? 'title' : 'pause')
  }, [page, resume, tour])

  useLayoutEffect(() => {
    game.openNotebook = journal
    controls.mapKey = watchCode
    return () => {
      game.openNotebook = undefined
      controls.mapKey = undefined
      controls.enabled = true
      controls.reset()
      controls.unlock()
      tour.reading = false
      if (!studio.photo) studio.paused = false
      focus(false)
    }
  }, [game, controls, tour, studio, journal, focus])

  useLayoutEffect(() => {
    tour.reading = page !== 'play'
    if (page === 'book') bookRoot.current?.querySelector('button')?.focus({ preventScroll: true })
    studio.paused = !animateTitle && page !== 'play'
    controls.enabled = playing
    controls.reset()
    if (!playing) {
      controls.unlock()
      tour.player.stop()
      game.stopAssist?.()
      focus(false)
    }
    studio.invalidate()
  }, [tour, page, animateTitle, playing, controls, studio, game, focus])

  useEffect(() => {
    const lost = () => {
      if (playing) pause()
    }
    const visibility = () => {
      if (document.hidden) lost()
    }
    const lock = () => {
      if (controls.locked) {
        if (!playing || tour.inspection || studio.mode !== 'walk') controls.unlock()
        else setRetryLock(false)
      } else if (playing && !tour.inspection) pause()
    }
    const denied = () => {
      if (playing) setRetryLock(true)
    }
    const near = (e: PointerEvent) => {
      if (playing && e.button === 2 && e.pointerType === 'mouse') focus(true)
    }
    const far = (e: PointerEvent) => {
      if (e.button === 2 && controls.precise) focus(false)
    }
    const key = (e: KeyboardEvent) => {
      if (
        e.defaultPrevented ||
        e.isComposing ||
        e.altKey ||
        e.metaKey ||
        e.ctrlKey ||
        e.repeat ||
        tour.inspection
      )
        return
      const code = watchCode(e.code)
      if (code === 'Escape') {
        if (document.querySelector('[data-watch-binding]')) return
        e.preventDefault()
        if (playing) pause()
        else if (page !== 'title') back()
        return
      }
      if (editing(e.target)) return
      if (!playing) {
        if (page === 'book' && code === 'KeyJ') back()
        return
      }
      switch (code) {
        case 'KeyJ':
          journal()
          break
        case 'KeyP':
          focus(false)
          studio.beginPhoto()
          break
        case 'KeyE':
          tour.activate()
          break
        case 'KeyH':
          setHidden((v) => !v)
          break
        case 'Space':
          tour.player.jump()
          break
        case 'KeyF':
          void fullscreen()
          break
        default:
          if (!getWatchPrefs().studioKeys) return
          if (code === 'F3') openDebug()
          else if (code === 'Digit1') studio.setMode('orbit')
          else if (code === 'Digit2') studio.setMode('fly')
          else if (code === 'KeyR') tour.travel()
          else return
      }
      e.preventDefault()
    }
    const controller = new AbortController()
    const opts = { signal: controller.signal }
    window.addEventListener('blur', lost, opts)
    document.addEventListener('visibilitychange', visibility, opts)
    document.addEventListener('pointerlockchange', lock, opts)
    document.addEventListener('pointerlockerror', denied, opts)
    canvas.addEventListener('pointerdown', near, opts)
    window.addEventListener('pointerup', far, opts)
    window.addEventListener('keydown', key, opts)
    return () => controller.abort()
  }, [tour, studio, canvas, controls, playing, page, back, focus, pause, journal, openDebug])

  if (inspecting)
    return (
      <Examine
        tour={tour}
        tips={<ReadingTips />}
        putBack={() => {
          tour.putBack()
          resume()
        }}
      />
    )
  if (page === 'play')
    return (
      <div className="watch-play">
        <WatchHUD tour={tour} pause={pause} journal={journal} focus={focus} hidden={hidden} />
        {retryLock && !hidden && (
          <div className="watch-retry">
            <button onClick={resume}>點此恢復滑鼠視角</button>
            <button onClick={() => setRetryLock(false)}>使用拖曳</button>
          </div>
        )}
      </div>
    )
  if (page === 'book')
    return (
      <div className="watch-book" ref={bookRoot} role="dialog" aria-modal="true" aria-label="守塔人的手記">
        <Book tour={tour} close={back} />
      </div>
    )
  return (
    <WatchMenu
      tour={tour}
      page={page}
      navigate={(next) => {
        if (next === 'title') setHidden(false)
        setPage(next)
      }}
      back={back}
      resume={resume}
      journal={journal}
      openDebug={openDebug}
    />
  )
}
