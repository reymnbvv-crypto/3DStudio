import { expect, btn } from './browser.mjs'
import { watchPrefsKey } from '../src/works/lighthouse/watchPrefsData.ts'

export const prepare = async (page) => {
  await page.addInitScript((key) => {
    // 低解析度保留實際 WebGL、碰撞與操作流程，讓軟體渲染集中在互動驗證。
    if (!localStorage.getItem('3dstudio:v1')) {
      const settings = {
        motion: false,
        quality: 'low',
        density: 0.5,
        shadow: 0,
        filter: 1,
        effects: { environment: false },
      }
      localStorage.setItem('3dstudio:v1', JSON.stringify({ settings }))
    }
    if (!localStorage.getItem(key))
      localStorage.setItem(key, JSON.stringify({ pointerLock: false, studioKeys: true }))
  }, watchPrefsKey)
}
export const play = async (page, name = '繼續遊戲') => {
  // 軟體 WebGL 第一次準備全島時，載入可能比一般按鈕操作久。
  const enter = btn(page, name)
  await expect(enter).toBeVisible({ timeout: 90000 })
  await enter.click()
  await expect(page.locator('canvas.surface.walk')).toBeVisible()
  await expect(page.locator('.watch-hud')).toBeVisible()
}
