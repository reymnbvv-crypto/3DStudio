import * as T from 'three'
import { effectBorder, originalEffects } from '../engine/effects'
import { apertureSpread, estimateSeconds, lensOffset } from './aperture'
import { Accumulator } from './accumulation'
import { Darkroom, blurRadius } from './darkroom'
import { checkDimensions, dims, jitter, tiles, type Options } from './options'
import type { Prepared } from '../engine/renderer'
export interface CaptureProgress {
  done: number
  total: number
  eta: number
  phase: string
}

export function maxPixels() {
  const gb = (navigator as Navigator & { deviceMemory?: number }).deviceMemory
  return (gb && gb <= 4) || matchMedia('(pointer:coarse)').matches ? 16_000_000 : 34_000_000
}
export const encode = (canvas: HTMLCanvasElement, type: string, quality = 0.96) =>
  new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) reject(Error('瀏覽器無法編碼照片，請降低解析度。'))
        else resolve(blob)
      },
      type,
      quality,
    )
  })

function plan(renderer: T.WebGLRenderer, stage: Prepared, opt: Options, tileLimit = 1536) {
  const { width, height } = dims(opt)
  checkDimensions(width, height, opt.samples, maxPixels())
  const pixelFocal = height / (2 * Math.tan(T.MathUtils.degToRad(stage.camera.fov * 0.5)))
  const blur = opt.lens === 'aperture' && opt.samples > 1 ? blurRadius(opt, width, height) : 0
  const { shift: radius, filter } = apertureSpread(blur, opt.samples, opt.focus, pixelFocal)
  const passOptions = radius > 0 ? { ...opt, depth: opt.depth * filter } : opt
  const border = effectBorder(
    blurRadius(passOptions, width, height),
    opt.effects ?? originalEffects,
    width,
    height,
  )
  const maxSide = Math.min(renderer.capabilities.maxTextureSize - 2 * border, tileLimit)
  if (maxSide < 64) throw Error('顯示裝置的可用紋理尺寸不足。')
  const grid = tiles(width, height, maxSide)
  return { width, height, radius, pixelFocal, passOptions, border, grid, total: grid.length * opt.samples }
}

/** 只測量中央兩個局部範圍，不配置成品畫布、編碼或存入相簿。 */
export async function estimate(
  renderer: T.WebGLRenderer,
  stage: Prepared,
  opt: Options,
  signal: AbortSignal,
  progress: (p: CaptureProgress) => void,
) {
  const { width, height, border, passOptions, grid, total } = plan(renderer, stage, opt)
  const camera = stage.camera.clone(),
    pass = new Darkroom(renderer)
  const target = new T.WebGLRenderTarget(1, 1, { depthBuffer: false })
  const probe = async (side: number, done: number) => {
    signal.throwIfAborted()
    progress({ done, total: 2, eta: 0, phase: '測量局部取樣時間' })
    await new Promise((resolve) => setTimeout(resolve, 24))
    signal.throwIfAborted()
    const w = Math.min(side, grid[0].w),
      h = Math.min(side, grid[0].h)
    const source = { x: Math.floor((width - w) * 0.5), y: Math.floor((height - h) * 0.5), w, h }
    target.setSize(w, h)
    const pixels = new Uint8Array(w * h * 4)
    camera.setViewOffset(width, height, source.x, source.y, w, h)
    const start = performance.now()
    pass.draw(stage.scene, camera, passOptions, width, height, target, source)
    await renderer.readRenderTargetPixelsAsync(target, 0, 0, w, h, pixels)
    signal.throwIfAborted()
    return { ms: performance.now() - start, area: w * h }
  }
  try {
    const small = await probe(160, 0)
    const large = await probe(576, 1)
    const edge = 2 * border
    const average =
      ((width + (new Set(grid.map((t) => t.x)).size - 1) * edge) *
        (height + (new Set(grid.map((t) => t.y)).size - 1) * edge)) /
      grid.length
    return { ...estimateSeconds(small, large, average, total), total }
  } finally {
    pass.dispose()
    target.dispose()
  }
}

/** 分塊渲染，逐塊讀回以限制 GPU 記憶體。保留景深外圈，最後只拷貝中央有效像素。 */
export async function expose(
  renderer: T.WebGLRenderer,
  stage: Prepared,
  opt: Options,
  signal: AbortSignal,
  progress: (status: CaptureProgress) => void,
  tileLimit = 1536,
) {
  const { width, height, radius, pixelFocal, passOptions, border, grid, total } = plan(
    renderer,
    stage,
    opt,
    tileLimit,
  )
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const final = canvas.getContext('2d', { alpha: false })
  if (!final) throw Error('瀏覽器無法配置照片畫布，請降低解析度。')
  const camera = stage.camera.clone()
  const pass = new Darkroom(renderer)
  const out = new T.WebGLRenderTarget(1, 1, { depthBuffer: false })
  const started = performance.now()
  let done = 0
  try {
    progress({ done, total, eta: 0, phase: '準備取景' })
    await new Promise((r) => setTimeout(r, 24))
    for (const tile of grid) {
      signal.throwIfAborted()
      const { x, y, w, h } = tile
      const left = Math.min(x, border),
        top = Math.min(y, border)
      const source = {
        x: x - left,
        y: y - top,
        w: w + left + Math.min(width - x - w, border),
        h: h + top + Math.min(height - y - h, border),
      }
      out.setSize(source.w, source.h)
      const pixels = new Uint8Array(w * h * 4)
      const accum = new Accumulator(w, h)
      for (let i = 0; i < opt.samples; i++) {
        signal.throwIfAborted()
        if (renderer.getContext().isContextLost()) throw Error('顯示裝置中斷，請降低輸出設定。')
        const [dx, dy] = jitter(i, opt.samples)
        const shift = lensOffset(i, opt.samples, opt.focus, pixelFocal, radius)
        camera.position.copy(stage.camera.position)
        camera.translateX(shift.x)
        camera.translateY(shift.y)
        camera.setViewOffset(
          width,
          height,
          source.x + dx + shift.left,
          source.y + dy + shift.top,
          source.w,
          source.h,
        )
        pass.draw(stage.scene, camera, passOptions, width, height, out, source, i * 2.399963)
        await renderer.readRenderTargetPixelsAsync(out, left, source.h - top - h, w, h, pixels)
        signal.throwIfAborted()
        accum.add(pixels)
        done++
        progress({
          done,
          total,
          eta: ((performance.now() - started) / 1000 / done) * (total - done),
          phase: '合成超採樣照片',
        })
        await new Promise((r) => setTimeout(r, 0))
      }
      final.putImageData(new ImageData(accum.finish(), w, h), x, y)
    }
    progress({ done, total, eta: 0, phase: '儲存照片' })
    signal.throwIfAborted()
    const thumb = document.createElement('canvas')
    const scale = Math.min(1, 640 / Math.max(width, height))
    thumb.width = Math.max(1, Math.round(width * scale))
    thumb.height = Math.max(1, Math.round(height * scale))
    const pen = thumb.getContext('2d')!
    pen.imageSmoothingQuality = 'high'
    pen.drawImage(canvas, 0, 0, thumb.width, thumb.height)
    const preview = await encode(thumb, 'image/webp', 0.9)
    signal.throwIfAborted()
    const original = await encode(canvas, 'image/' + opt.format)
    signal.throwIfAborted()
    return { original, preview, width, height, bytes: original.size }
  } finally {
    canvas.width = canvas.height = 1
    pass.dispose()
    out.dispose()
  }
}
