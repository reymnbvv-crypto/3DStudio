import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { disposeTree } from './renderer'
import type { Context } from './artwork'

/** 作品素材由本機提供。GLB 可包含網格、內嵌材質與動畫。 */
export async function loadModel(ctx: Context, url: string) {
  const response = await fetch(url, { signal: ctx.signal })
  if (!response.ok) throw new Error('模型載入失敗（' + response.status + '）')
  const content = await response.arrayBuffer()
  ctx.signal.throwIfAborted()
  // Vite 可能把很小的單檔模型轉為 data URL，這類網址無法用作相對路徑的基準。
  const base = /^(data|blob):/.test(response.url) ? document.baseURI : new URL('.', response.url).href
  const file = await new GLTFLoader().parseAsync(content, base)
  if (ctx.signal.aborted) {
    disposeTree(file.scene)
    ctx.signal.throwIfAborted()
  }
  file.scene.traverse((node) => {
    node.castShadow = true
    node.receiveShadow = true
  })
  ctx.scene.add(file.scene)
  return file
}
