import * as T from 'three'
import { disposeTree } from './renderer.ts'

/**
 * 保留可點選、可編輯的根節點。內容由工廠在附近建造，持續遠離後釋放。
 * 工廠內的幾何、材質和貼圖必須由該區獨占。持久狀態放在區外。
 */
export function section<TItem extends object>(
  parent: T.Object3D,
  name: string,
  build: (root: T.Group) => TItem,
  linger = 8,
) {
  const root = new T.Group()
  root.visible = false
  root.name = name
  parent.add(root)
  let content: TItem | undefined
  let pinned = false
  let away = 0
  function obtain() {
    return (content ??= build(root))
  }
  function pin(on: boolean) {
    pinned = on
    if (on) obtain()
  }
  function update(visible: boolean, dt: number) {
    root.visible = visible
    if (visible) {
      away = 0
      return obtain()
    }
    if (!pinned && content) {
      away += dt
      if (away >= linger) {
        content = undefined
        disposeTree(root)
      }
    }
  }
  return { root, pin, update }
}

// 程序繪製的靜態貼圖在低畫質使用小圖，上傳前切換，不覆寫原圖。
// 弱鍵讓分區卸載後可釋放兩種尺寸。以 Source 為單位處理複製的貼圖。
const surfaces = new WeakMap<T.Texture['source'], { full: HTMLCanvasElement; small: HTMLCanvasElement }>()
export function textureQuality(scene: T.Scene, low: boolean, anisotropy: number) {
  const maps = new Set<T.Texture>()
  scene.traverse((item) => {
    if (!(item instanceof T.Mesh)) return
    for (const m of Array.isArray(item.material) ? item.material : [item.material]) {
      if (m.map instanceof T.Texture) maps.add(m.map)
    }
  })
  const changes = new Map<T.Texture['source'], HTMLCanvasElement>()
  for (const map of maps) {
    const source = map.source
    let pair = surfaces.get(source)
    if (low && !pair && map.userData.staticPainting && map.image instanceof HTMLCanvasElement) {
      const full = map.image as HTMLCanvasElement
      const scale = 1024 / Math.max(full.width, full.height)
      if (scale < 1 && full.width * full.height >= 1024 * 1024) {
        const small = document.createElement('canvas')
        small.width = Math.round(full.width * scale)
        small.height = Math.round(full.height * scale)
        const c = small.getContext('2d')
        if (c) {
          c.imageSmoothingQuality = 'high'
          c.drawImage(full, 0, 0, small.width, small.height)
          pair = { full, small }
          surfaces.set(source, pair)
        }
      }
    }
    const target = low ? pair?.small : pair?.full
    if (target && target !== map.image) changes.set(source, target)
  }
  for (const map of maps) {
    if (changes.has(map.source)) map.dispose()
    if (changes.has(map.source) || map.anisotropy !== anisotropy) {
      map.anisotropy = anisotropy
      map.needsUpdate = true
    }
  }
  for (const [source, canvas] of changes) source.data = canvas
}
