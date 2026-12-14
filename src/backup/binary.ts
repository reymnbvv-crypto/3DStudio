/** 8 位元組識別碼、版本、索引長度與索引的 SHA-256，之後是 UTF-8 索引與原始圖檔。 */
const marker = '3DSTUDIO'
const schema = 1
const headerSize = 48
const indexLimit = 32 * 1024 * 1024
const chunkSize = 4 * 1024 * 1024
const encode = new TextEncoder()
const decode = new TextDecoder('utf-8', { fatal: true })

function digest(bytes: ArrayBuffer) {
  if (!globalThis.crypto?.subtle) throw Error('請在 HTTPS 或 localhost 使用備份功能。')
  return crypto.subtle.digest('SHA-256', bytes)
}

/** 逐塊雜湊後，再對按順序排列的摘要取雜湊，避免整份原圖同時進入記憶體。 */
export async function fingerprint(file: Blob, signal?: AbortSignal) {
  const pieces = new Uint8Array(Math.ceil(file.size / chunkSize) * 32)
  for (let start = 0, i = 0; start < file.size; start += chunkSize, i++) {
    signal?.throwIfAborted()
    const bytes = await file.slice(start, start + chunkSize).arrayBuffer()
    pieces.set(new Uint8Array(await digest(bytes)), i * 32)
  }
  signal?.throwIfAborted()
  return Array.from(new Uint8Array(await digest(pieces.buffer)), (c) =>
    c.toString(16).padStart(2, '0'),
  ).join('')
}

export async function bundle(index: unknown, images: Blob[]) {
  const bytes = encode.encode(JSON.stringify(index))
  if (bytes.length > indexLimit) throw Error('備份索引超過 32 MB。')
  const head = new Uint8Array(headerSize)
  head.set(encode.encode(marker))
  const view = new DataView(head.buffer)
  view.setUint32(8, schema, true)
  view.setUint32(12, bytes.length, true)
  head.set(new Uint8Array(await digest(bytes.buffer)), 16)
  const pack = new Blob([head, bytes, ...images], { type: 'application/octet-stream' })
  if (pack.size !== head.length + bytes.length + images.reduce((sum, im) => sum + im.size, 0))
    throw Error('備份檔案太大，瀏覽器無法建立完整檔案。')
  return pack
}
export async function readIndex(file: Blob) {
  const head = await file.slice(0, headerSize).arrayBuffer()
  const view = new DataView(head)
  if (
    head.byteLength !== headerSize ||
    !new Uint8Array(head, 0, 8).every((n, i) => n === marker.charCodeAt(i))
  )
    throw Error('請選擇 3D Studio 匯出的 .3dstudio 備份檔。')
  if (view.getUint32(8, true) !== schema) throw Error('不支援這個備份版本。')
  const count = view.getUint32(12, true)
  if (!count || count > indexLimit || headerSize + count > file.size)
    throw Error('備份索引長度錯誤或檔案不完整。')
  const data = await file.slice(headerSize, headerSize + count).arrayBuffer()
  const hash = new Uint8Array(await digest(data))
  if (!hash.every((v, i) => v === view.getUint8(16 + i))) throw Error('備份索引校驗失敗，請選擇完整檔案。')
  let index: unknown
  try {
    index = JSON.parse(decode.decode(data))
  } catch {
    throw Error('無法讀取備份索引。')
  }
  return { index, offset: headerSize + count }
}
