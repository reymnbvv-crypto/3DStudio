import { notify } from '../store'

export async function fullscreen() {
  try {
    if (document.fullscreenElement) await document.exitFullscreen()
    else await document.documentElement.requestFullscreen()
  } catch {
    notify('目前的瀏覽器無法使用全螢幕。')
  }
}
