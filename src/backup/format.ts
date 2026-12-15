import type { Photo, PhotoRecord } from '../photo/options'
import { dims, reopenShot } from '../photo/options.ts'
import type { Bookmark } from '../photo/library'
import { readScene, readShot } from '../photo/recipe.ts'
import type { Journal } from '../explore/journal'
import { validEvents } from '../explore/journal.ts'
import { parseSlot, slotKey, type ManualSave } from '../explore/slots.ts'
import { isKey, isWorkId, readCollection, type Collection } from '../gallery/personal.ts'
import { readSettings, type Settings } from '../settingsData.ts'
import { readWatchPrefs, type WatchPrefs } from '../works/lighthouse/watchPrefsData.ts'
import { bundle, fingerprint, readIndex } from './binary.ts'
import { checkPicture } from './images.ts'

interface CoverRef {
  workId: string
  id: string
}
export interface LibraryData {
  photos: Photo[]
  bookmarks: Bookmark[]
  covers: CoverRef[]
}
export interface Archive extends LibraryData {
  created: number
  collection: Collection
  settings: Settings
  journals: Record<string, Journal>
  slots?: ManualSave[]
  watchPrefs?: WatchPrefs
}
type BinaryRef = { size: number; mime: string; hash: string }
type FileRecord = Omit<PhotoRecord, 'preview'> & { preview: BinaryRef; original: BinaryRef }
export type Report = (done: number, total: number) => void
function invalid(): never {
  throw Error('備份記錄缺少欄位或格式不符。')
}
function object(v: unknown) {
  if (!v || typeof v !== 'object' || Array.isArray(v)) invalid()
  return v as Record<string, unknown>
}
function text(v: unknown, max = 160) {
  if (typeof v !== 'string' || !v.trim() || v.length > max) invalid()
  return v
}
function version(v: unknown) {
  const value = text(v, 80)
  if (!/^\d+\.\d+\.\d+$/.test(value)) invalid()
  return value
}
function created(v: unknown) {
  if (typeof v !== 'number' || !Number.isSafeInteger(v) || v < 0 || v > 8640000000000000) invalid()
  return v
}
function coordinate(v: unknown) {
  if (typeof v !== 'number' || !Number.isFinite(v) || Math.abs(v) > 1e6) invalid()
  return v
}
export function parseJournal(v: unknown): Journal {
  const journal = object(v),
    p = object(journal.pose)
  if (!Array.isArray(journal.found) || journal.found.length > 10000) invalid()
  const found = journal.found.map((entry) => text(entry))
  const pose = {
    x: coordinate(p.x),
    y: coordinate(p.y),
    z: coordinate(p.z),
    yaw: coordinate(p.yaw),
    pitch: coordinate(p.pitch ?? 0),
  }
  const result: Journal = {
    version: version(journal.version),
    pose,
    scene: readScene(journal.scene),
    found,
  }
  if (journal.savedAt !== undefined) result.savedAt = created(journal.savedAt)
  if (journal.zone !== undefined) result.zone = text(journal.zone)
  if (journal.game !== undefined) {
    const game = object(journal.game)
    if (!Array.isArray(game.notes) || game.notes.length > 500) invalid()
    result.game = {
      version: created(game.version),
      values: readScene(game.values),
      notes: game.notes.map((n) => text(n, 4096)),
    }
    if (game.events !== undefined) {
      if (!validEvents(game.events)) invalid()
      result.game.events = game.events.map(({ id, at, actor, value }) => ({ id, at, actor, value }))
    }
  }
  return result
}
function reference(v: unknown, max: number) {
  const r = object(v)
  const size = created(r.size)
  if (!size || size > max || typeof r.hash !== 'string' || !/^[a-f0-9]{64}$/.test(r.hash)) invalid()
  return { size, mime: text(r.mime, 20), hash: r.hash }
}
function photoRecord(raw: unknown): FileRecord {
  const v = object(raw)
  if (!isKey(v.id) || !isWorkId(v.workId)) invalid()
  const shot = readShot(v.shot, 'photo')
  const { width, height } = dims(shot.options)
  const original = reference(v.original, 170000000),
    preview = reference(v.preview, 2400000)
  if (
    width !== v.width ||
    height !== v.height ||
    v.bytes !== original.size ||
    original.mime !== 'image/' + shot.options.format ||
    !['image/webp', 'image/png'].includes(preview.mime)
  )
    invalid()
  if (v.starred !== undefined && typeof v.starred !== 'boolean') invalid()
  if (v.category !== undefined && (typeof v.category !== 'string' || v.category.length > 48)) invalid()
  return {
    id: v.id,
    workId: v.workId,
    title: text(v.title, 2048),
    version: version(v.version),
    created: created(v.created),
    shot,
    width,
    height,
    bytes: original.size,
    preview,
    original,
    starred: v.starred === true,
    category: v.category?.trim() ?? '',
  }
}

function records(raw: unknown) {
  const v = object(raw)
  if (!Array.isArray(v.photos) || !Array.isArray(v.bookmarks) || !Array.isArray(v.covers)) invalid()
  const photos = v.photos.map(photoRecord)
  const index = new Map(photos.map((p) => [p.id, p.workId]))
  if (index.size !== photos.length) invalid()
  const covers = v.covers.map((entry) => {
    const cover = object(entry)
    if (!isKey(cover.id) || !isWorkId(cover.workId) || index.get(cover.id) !== cover.workId) invalid()
    return { id: cover.id, workId: cover.workId }
  })
  if (new Set(covers.map((c) => c.workId)).size !== covers.length) invalid()
  const bookmarks = v.bookmarks.map((entry) => {
    const b = object(entry)
    if (!isKey(b.id) || !isWorkId(b.workId)) invalid()
    return {
      id: b.id,
      workId: b.workId,
      name: text(b.name, 128),
      created: created(b.created),
      shot: readShot(b.shot),
    }
  })
  if (new Set(bookmarks.map((b) => b.id)).size !== bookmarks.length) invalid()
  const journals = Object.fromEntries(
    Object.entries(object(v.journals)).map(([id, entry]) => {
      if (!isWorkId(id)) invalid()
      return [id, parseJournal(entry)]
    }),
  )
  if (v.slots !== undefined && !Array.isArray(v.slots)) invalid()
  const slots = (v.slots ?? []).map((raw) => {
    const slot = parseSlot(raw)
    return { ...slot, journal: parseJournal(slot.journal) }
  })
  if (new Set(slots.map((s) => slotKey(s.workId, s.number))).size !== slots.length) invalid()
  return {
    created: created(v.created),
    collection: readCollection(object(v.collection), true),
    settings: readSettings(object(v.settings)),
    ...(v.watchPrefs === undefined ? {} : { watchPrefs: readWatchPrefs(object(v.watchPrefs)) }),
    journals,
    ...(slots.length ? { slots } : {}),
    photos,
    bookmarks,
    covers,
  }
}

/** 索引預先驗證並只輸出應用程式認得的欄位。檔案順序固定為每張的縮圖、原圖。 */
export async function pack(data: Archive, report: Report = () => {}, signal?: AbortSignal) {
  const files: Blob[] = [],
    photos: FileRecord[] = []
  const store = async (image: Blob) => {
    const hash = await fingerprint(image, signal)
    files.push(image)
    return { hash, mime: image.type, size: image.size }
  }
  signal?.throwIfAborted()
  report(0, data.photos.length)
  for (const { original, preview, ...item } of data.photos) {
    await checkPicture(preview, item.width, item.height, true)
    await checkPicture(original, item.width, item.height)
    photos.push({ ...item, preview: await store(preview), original: await store(original) })
    report(photos.length, data.photos.length)
  }
  signal?.throwIfAborted()
  const bookmarks = data.bookmarks.map((b) => ({ ...b, shot: reopenShot(b.shot) }))
  return bundle(records({ ...data, photos, bookmarks }), files)
}

export async function unpack(
  file: Blob,
  report: Report = () => {},
  signal?: AbortSignal,
): Promise<Archive> {
  signal?.throwIfAborted()
  const header = await readIndex(file)
  const { photos: references, ...info } = records(header.index)
  const bytes = references.reduce((total, p) => total + p.preview.size + p.original.size, header.offset)
  if (file.size !== bytes) throw Error('備份的照片區段長度不符。')
  let offset = header.offset
  const photos: Photo[] = []
  const read = async (ref: BinaryRef) => {
    signal?.throwIfAborted()
    const image = file.slice(offset, offset + ref.size, ref.mime)
    offset += ref.size
    if ((await fingerprint(image, signal)) !== ref.hash) throw Error('照片校驗失敗，請使用完整備份。')
    return image
  }
  report(0, references.length)
  for (const { original, preview, ...photo } of references) {
    const thumb = await read(preview),
      full = await read(original)
    await checkPicture(thumb, photo.width, photo.height, true)
    await checkPicture(full, photo.width, photo.height)
    photos.push({ ...photo, preview: thumb, original: full })
    report(photos.length, references.length)
  }
  signal?.throwIfAborted()
  return { ...info, photos }
}
