import { isWorkId } from '../gallery/personal.ts'
import { dimensions } from '../backup/images.ts'
import { validJournal, type Journal } from './journal.ts'

export const manualSlots = [1, 2, 3] as const
export const slotPrefix = '3dstudio:slot:'
export const slotKey = (id: string, number: number) => slotPrefix + id + ':' + number
export const thumbSize = { width: 224, height: 126 }
export interface ManualSave {
  workId: string
  number: (typeof manualSlots)[number]
  journal: Journal
  preview?: string
}

function validThumbnail(data: string) {
  const prefix = 'data:image/jpeg;base64,'
  if (typeof data !== 'string' || !data.startsWith(prefix) || data.length > 65536) return false
  try {
    const bytes = Uint8Array.from(atob(data.slice(prefix.length)), (s) => s.charCodeAt(0))
    const size = dimensions(bytes.buffer, 'image/jpeg')
    return size?.[0] === thumbSize.width && size[1] === thumbSize.height
  } catch {
    return false
  }
}

/** 欄位、作品與儲存鍵須一致。不同版本的遊戲內容另外由作品判斷能否載入。 */
export function parseSlot(value: unknown, key?: string): ManualSave {
  const s = value as ManualSave
  if (
    !isWorkId(s?.workId) ||
    !manualSlots.includes(s.number) ||
    (key && slotKey(s.workId, s.number) !== key) ||
    !validJournal(s.journal) ||
    !s.journal.game ||
    !s.journal.savedAt ||
    (s.preview !== undefined && !validThumbnail(s.preview))
  )
    throw Error('手動存檔的欄位或縮圖格式不符。')
  return { workId: s.workId, number: s.number, journal: s.journal, preview: s.preview }
}

/** 單次寫入同時替換進度與縮圖。其他分頁剛寫入的存檔必須先重新核對。 */
export function writeSlot(save: ManualSave, expected: string | null) {
  const key = slotKey(save.workId, save.number)
  if (localStorage.getItem(key) !== expected) throw Error('這格存檔已更新，請重新選擇。')
  localStorage.setItem(key, JSON.stringify(parseSlot(save)))
}
