/**
 * 網站輸出的畫布原圖只有 PNG / JPEG，縮圖為 WebP 或 PNG。
 * 先讀圖頭確認長寬與格式，避免在匯入時將多張大圖解碼到記憶體。
 */
export function dimensions(data: ArrayBuffer, mime: string) {
  const view = new DataView(data)
  const bytes = new Uint8Array(data)
  const word = (offset: number) => String.fromCharCode(...bytes.subarray(offset, offset + 4))
  if (bytes.length < 30) return
  if (
    mime === 'image/png' &&
    view.getUint32(0) === 0x89504e47 &&
    view.getUint32(4) === 0x0d0a1a0a &&
    word(12) === 'IHDR'
  )
    return [view.getUint32(16), view.getUint32(20)]
  if (mime === 'image/webp' && word(0) === 'RIFF' && word(8) === 'WEBP') {
    switch (word(12)) {
      case 'VP8 ':
        return [view.getUint16(26, true) & 0x3fff, view.getUint16(28, true) & 0x3fff]
      case 'VP8L': {
        const packed = view.getUint32(21, true)
        return [1 + (packed & 0x3fff), 1 + ((packed >>> 14) & 0x3fff)]
      }
      case 'VP8X':
        return [1 + (view.getUint32(24, true) & 0xffffff), 1 + (view.getUint32(26, true) >>> 8)]
    }
  }
  if (mime === 'image/jpeg' && view.getUint16(0) === 0xffd8) {
    let i = 2
    while (i + 9 < bytes.length && bytes[i] === 0xff) {
      const kind = bytes[i + 1]
      if (kind === 0xc0 || kind === 0xc1 || kind === 0xc2)
        return [view.getUint16(i + 7), view.getUint16(i + 5)]
      const skip = view.getUint16(i + 2)
      if (skip < 2) break
      i += 2 + skip
    }
  }
}
export async function checkPicture(image: Blob, width: number, height: number, preview = false) {
  const side = preview ? Math.min(1, 640 / Math.max(width, height)) : 1
  const size = dimensions(await image.slice(0, 65536).arrayBuffer(), image.type)
  if (
    !size ||
    size[0] !== Math.max(1, Math.round(width * side)) ||
    size[1] !== Math.max(1, Math.round(height * side))
  )
    throw Error('照片或縮圖的檔案格式和尺寸不符。')
}
