import { downloadBlob } from '../download'
import { useEffect, useState } from 'react'
import type { Photo, PhotoRecord, Shot } from './options'
import { notify } from '../store'

export interface Bookmark {
  id: string
  name: string
  workId: string
  shot: Shot
  created: number
}
type Shelf = 'photos' | 'files' | 'covers' | 'bookmarks'
// LAN 上的 HTTP 開發網址可能無法使用 randomUUID。
export const libraryId = () =>
  crypto.randomUUID?.() ??
  Array.from(crypto.getRandomValues(new Uint8Array(16)), (v) => v.toString(16).padStart(2, '0')).join('')
const events = new EventTarget()
export const libraryChanged = () => events.dispatchEvent(new Event('change'))
let opening: Promise<IDBDatabase> | undefined
export function openLibrary() {
  if (!opening) {
    opening = new Promise<IDBDatabase>((resolve, reject) => {
      const req = indexedDB.open('3d-studio-library', 1)
      req.onupgradeneeded = () => {
        const db = req.result
        db.createObjectStore('photos', { keyPath: 'id' })
        db.createObjectStore('files')
        db.createObjectStore('covers', { keyPath: 'workId' })
        db.createObjectStore('bookmarks', { keyPath: 'id' }).createIndex('work', 'workId')
      }
      req.onerror = () => reject(req.error)
      req.onblocked = () => reject(Error('請關掉其他正在使用本相簿的分頁再重試。'))
      req.onsuccess = () => {
        const db = req.result
        db.onversionchange = () => {
          db.close()
          opening = undefined
        }
        db.onclose = () => {
          opening = undefined
        }
        resolve(db)
      }
    }).catch((err) => {
      opening = undefined
      throw err
    })
  }
  return opening
}
async function read<T>(shelf: Shelf, get: (store: IDBObjectStore) => IDBRequest): Promise<T> {
  const db = await openLibrary()
  return new Promise<T>((resolve, reject) => {
    const tx = db.transaction(shelf)
    const req = get(tx.objectStore(shelf))
    tx.oncomplete = () => resolve(req.result)
    tx.onabort = () => reject(tx.error)
  })
}
async function write(shelves: Shelf[], apply: (tx: IDBTransaction) => void) {
  const db = await openLibrary()
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(shelves, 'readwrite')
    tx.oncomplete = () => resolve()
    tx.onabort = () => reject(tx.error)
    try {
      apply(tx)
    } catch (e) {
      tx.abort()
      reject(e)
    }
  })
  libraryChanged()
}
export const getRecord = (id: string) => read<PhotoRecord | undefined>('photos', (s) => s.get(id))
export const getOriginal = (id: string) => read<Blob | undefined>('files', (s) => s.get(id))
export async function savePhoto({ original, ...record }: Photo) {
  // 原圖與小圖分開存取，同一筆交易成功後才通知相簿。
  await write(['photos', 'files'], (tx) => {
    tx.objectStore('photos').add(record)
    tx.objectStore('files').add(original, record.id)
  })
}
export function classifyPhoto(id: string, changes: { starred?: boolean; category?: string }) {
  return write(['photos'], (tx) => {
    const photos = tx.objectStore('photos')
    const req = photos.get(id)
    req.onsuccess = () => {
      const photo = req.result as PhotoRecord | undefined
      if (!photo) {
        tx.abort()
        return
      }
      if (changes.starred !== undefined) photo.starred = changes.starred
      if (changes.category !== undefined) photo.category = changes.category.trim().slice(0, 48)
      photos.put(photo)
    }
  })
}
export function removePhoto(record: PhotoRecord) {
  return write(['photos', 'files', 'covers'], (tx) => {
    tx.objectStore('photos').delete(record.id)
    tx.objectStore('files').delete(record.id)
    const covers = tx.objectStore('covers')
    const current = covers.get(record.workId)
    current.onsuccess = () => {
      if (current.result?.id === record.id) covers.delete(record.workId)
    }
  })
}
export async function chooseCover(record: PhotoRecord, clear: boolean) {
  try {
    await write(['covers', 'photos'], (tx) => {
      const covers = tx.objectStore('covers')
      if (clear) covers.delete(record.workId)
      else {
        const request = tx.objectStore('photos').get(record.id)
        request.onsuccess = () => {
          if (!request.result) tx.abort()
          else covers.put({ workId: record.workId, id: record.id, preview: record.preview })
        }
      }
    })
    notify(clear ? '已還原作品封面' : '已將照片設為作品封面')
  } catch {
    notify('封面更新失敗，請確認照片仍在相簿內。')
  }
}
export function saveBookmark(name: string, workId: string, shot: Shot) {
  return write(['bookmarks'], (tx) => {
    tx.objectStore('bookmarks').add({ name, workId, shot, id: libraryId(), created: Date.now() })
  })
}
export const removeBookmark = (id: string) =>
  write(['bookmarks'], (tx) => {
    tx.objectStore('bookmarks').delete(id)
  })
export const bookmarks = (workId: string) =>
  read<Bookmark[]>('bookmarks', (s) => s.index('work').getAll(workId)).then((items) =>
    items.sort((a, b) => b.created - a.created),
  )
export function saveFile(photo: PhotoRecord, original: Blob) {
  const name =
    photo.workId +
    '-' +
    new Date(photo.created).toISOString().replace(/[-:T]/g, '').slice(0, 14) +
    '.' +
    (photo.shot.options.format === 'jpeg' ? 'jpg' : 'png')
  downloadBlob(original, name)
}
interface Cover {
  id: string
  workId: string
  preview: Blob
}
export function useLibrary(shelf: 'photos' | 'covers') {
  const [items, setItems] = useState<PhotoRecord[]>([])
  const [covers, setCovers] = useState<Record<string, Cover>>({})
  const [status, setStatus] = useState<'loading' | 'ok' | 'error'>('loading')
  useEffect(() => {
    let version = 0
    const update = async () => {
      const id = ++version
      try {
        const [photos, images] = await Promise.all([
          shelf === 'photos' ? read<PhotoRecord[]>('photos', (s) => s.getAll()) : Promise.resolve([]),
          read<Cover[]>('covers', (s) => s.getAll()),
        ])
        if (id !== version) return
        setItems(photos.sort((a, b) => b.created - a.created))
        setCovers(Object.fromEntries(images.map((i) => [i.workId, i])))
        setStatus('ok')
      } catch {
        if (id === version) setStatus('error')
      }
    }
    update()
    events.addEventListener('change', update)
    window.addEventListener('focus', update)
    return () => {
      version++
      events.removeEventListener('change', update)
      window.removeEventListener('focus', update)
    }
  }, [shelf])
  return { items, covers, status }
}
export function useUrl(data?: Blob) {
  const [url, setUrl] = useState<string>()
  useEffect(() => {
    if (!data) {
      setUrl(undefined)
      return
    }
    const url = URL.createObjectURL(data)
    setUrl(url)
    return () => URL.revokeObjectURL(url)
  }, [data])
  return url
}
