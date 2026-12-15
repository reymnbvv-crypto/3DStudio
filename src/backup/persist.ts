import { openLibrary, libraryChanged, type Bookmark } from '../photo/library'
import type { Photo, PhotoRecord } from '../photo/options'
import { store, localKey, reloadLocal } from '../store'
import { journalKey, type Journal } from '../explore/journal'
import { parseSlot, slotKey, slotPrefix, type ManualSave } from '../explore/slots'
import { readWatchPrefs, watchPrefsKey } from '../works/lighthouse/watchPrefsData'
import { combineCollection, isWorkId, readCollection } from '../gallery/personal'
import { type Archive, type LibraryData, type Report, pack, parseJournal } from './format'

const shelves = ['photos', 'files', 'covers', 'bookmarks']
/** 同一筆唯讀交易只取 Blob 參照，之後的編碼與校驗才逐塊讀取內容。 */
async function snapshot(): Promise<LibraryData> {
  const db = await openLibrary()
  return new Promise((resolve, reject) => {
    const tx = db.transaction(shelves)
    const records = tx.objectStore('photos').getAll()
    const bookmarks = tx.objectStore('bookmarks').getAll()
    const covers = tx.objectStore('covers').getAll()
    const files = tx.objectStore('files')
    const photos: Photo[] = []
    records.onsuccess = () => {
      for (const record of records.result as PhotoRecord[]) {
        const req = files.get(record.id)
        req.onsuccess = () => {
          const original = req.result
          if (!(original instanceof Blob)) {
            tx.abort()
            return
          }
          photos.push({ ...record, original })
        }
      }
    }
    tx.oncomplete = () =>
      resolve({
        photos,
        bookmarks: bookmarks.result as Bookmark[],
        covers: covers.result.map(({ workId, id }) => ({ workId, id })),
      })
    tx.onabort = () => reject(tx.error ?? Error('缺少照片原圖，未建立不完整的備份。'))
  })
}

function journals() {
  const prefix = journalKey('')
  const entries: [string, Journal][] = []
  const slots: ManualSave[] = []
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i)
    if (key?.startsWith(slotPrefix))
      slots.push(parseSlot(JSON.parse(localStorage.getItem(key) ?? 'null'), key))
    if (!key?.startsWith(prefix)) continue
    const id = key.slice(prefix.length)
    if (isWorkId(id)) entries.push([id, parseJournal(JSON.parse(localStorage.getItem(key) ?? 'null'))])
  }
  return { journals: Object.fromEntries(entries), slots }
}
export async function exportBackup(report: Report, signal: AbortSignal) {
  const library = await snapshot()
  const local = store()
  const prefs = localStorage.getItem(watchPrefsKey)
  const archive: Archive = {
    created: Date.now(),
    collection: readCollection(local, true),
    settings: local.settings,
    ...(prefs ? { watchPrefs: readWatchPrefs(JSON.parse(prefs)) } : {}),
    ...journals(),
    ...library,
  }
  return { archive, blob: await pack(archive, report, signal) }
}

export interface Restored {
  photos: number
  bookmarks: number
  covers: number
  journals: number
  slots: number
  lists: number
  notes: number
}
export async function mergeBackup(data: Archive, settings: boolean): Promise<Restored> {
  const db = await openLibrary()
  const result: Restored = { photos: 0, bookmarks: 0, covers: 0, journals: 0, slots: 0, lists: 0, notes: 0 }
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(shelves, 'readwrite')
    const photos = tx.objectStore('photos'),
      files = tx.objectStore('files'),
      saved = tx.objectStore('bookmarks'),
      covers = tx.objectStore('covers')
    const records = photos.getAll()
    const originalKeys = files.getAllKeys()
    const bookmarkKeys = saved.getAllKeys()
    const coverKeys = covers.getAllKeys()
    const undo: { key: string; before: string | null; after: string }[] = []
    let failure: unknown
    const guard = (fn: () => void) => {
      try {
        fn()
      } catch (err) {
        failure = err
        tx.abort()
      }
    }
    const putLocal = (key: string, value: unknown) => {
      const before = localStorage.getItem(key),
        after = JSON.stringify(value)
      localStorage.setItem(key, after)
      undo.push({ key, before, after })
    }
    // 同一交易的請求依加入順序完成，讀完四個儲存區後才決定要補入哪幾筆。
    coverKeys.onsuccess = () =>
      guard(() => {
        const photosById = new Map<string, PhotoRecord>(records.result.map((record) => [record.id, record]))
        const originals = new Set(originalKeys.result),
          marks = new Set(bookmarkKeys.result),
          seen = new Set(coverKeys.result)
        for (const { original, ...photo } of data.photos) {
          const current = photosById.get(photo.id)
          if (
            current &&
            (current.workId !== photo.workId ||
              current.bytes !== photo.bytes ||
              current.created !== photo.created)
          )
            throw Error('相同識別碼對應到不同照片，已停止還原。')
          if (!current) {
            photos.add(photo)
            photosById.set(photo.id, photo)
            result.photos++
          }
          if (!originals.has(photo.id)) files.add(original, photo.id)
        }
        for (const entry of data.bookmarks)
          if (!marks.has(entry.id)) {
            saved.add(entry)
            result.bookmarks++
          }
        for (const ref of data.covers)
          if (!seen.has(ref.workId)) {
            covers.add({ ...ref, preview: photosById.get(ref.id)!.preview })
            result.covers++
          }

        // 等候所有 IDB 寫入要求完成，交易仍可中止時再存入 localStorage。
        covers.count().onsuccess = () =>
          guard(() => {
            const local = store()
            const combined = combineCollection(local, data.collection)
            result.lists = combined.lists.length - local.lists.length
            result.notes = Object.keys(combined.notes).length - Object.keys(local.notes).length
            for (const [id, journal] of Object.entries(data.journals)) {
              const key = journalKey(id)
              if (localStorage.getItem(key) !== null) continue
              putLocal(key, journal)
              result.journals++
            }
            for (const slot of data.slots ?? []) {
              const key = slotKey(slot.workId, slot.number)
              if (localStorage.getItem(key) !== null) continue
              putLocal(key, slot)
              result.slots++
            }
            if (settings && data.watchPrefs) putLocal(watchPrefsKey, data.watchPrefs)
            putLocal(localKey, { ...combined, settings: settings ? data.settings : local.settings })
          })
      })
    tx.onabort = () => {
      try {
        for (const { key, before, after } of undo.reverse()) {
          if (localStorage.getItem(key) !== after) continue
          if (before === null) localStorage.removeItem(key)
          else localStorage.setItem(key, before)
        }
      } catch {
        reject(Error('還原未完成，請檢查本機儲存權限與已有的設定。'))
        return
      }
      reject(failure ?? tx.error ?? Error('無法還原備份。'))
    }
    tx.oncomplete = () => resolve()
  })
  reloadLocal()
  libraryChanged()
  window.dispatchEvent(new Event('3dstudio:restored'))
  return result
}
