import { test } from 'node:test'
import assert from 'node:assert/strict'
import sharp from 'sharp'
import { journalKey, previousKey, saveGame } from '../src/explore/journal.ts'
import { manualSlots, parseSlot, slotKey, writeSlot } from '../src/explore/slots.ts'
import { starts, isSave } from '../src/works/lighthouse/life.ts'
import { readWatchPrefs } from '../src/works/lighthouse/watchPrefsData.ts'
import { emptyCollection } from '../src/gallery/personal.ts'
import { defaults } from '../src/settingsData.ts'
import { pack, unpack } from '../src/backup/format.ts'

const work = { id: 'lighthouse', version: '1.0.0' }
function makeJournal(savedAt, note) {
  return {
    version: work.version,
    pose: { x: 0, y: 1.62, z: 70.8, yaw: 0, pitch: 0 },
    scene: {},
    found: ['read.owen'],
    game: { version: 2, values: { ...starts }, notes: [note], events: [] },
    zone: '南碼頭',
    savedAt,
  }
}
const journal = makeJournal(100, '第一天')
const slot = { number: 1, workId: work.id, journal }
const archive = {
  created: 100,
  settings: defaults,
  collection: emptyCollection,
  journals: { lighthouse: journal },
  photos: [],
  bookmarks: [],
  covers: [],
}

test('灰岬存檔｜手動存檔獨立，額滿與其他分頁改寫時保留原檔，重複暫停不輪替上一份', (t) => {
  const before = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
  const data = new Map()
  let blocked
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: {
      getItem: (k) => data.get(k) ?? null,
      setItem(k, v) {
        if (blocked === k) throw new DOMException('額滿', 'QuotaExceededError')
        data.set(k, v)
      },
    },
  })
  t.after(() => {
    if (before) Object.defineProperty(globalThis, 'localStorage', before)
    else delete globalThis.localStorage
  })
  const key = slotKey(work.id, 1)
  writeSlot(slot, null)
  const original = data.get(key)
  const second = makeJournal(200, '第二天')
  assert.equal(saveGame(work, journal, isSave), 100)
  assert.equal(saveGame(work, second, isSave), 200)
  assert.equal(saveGame(work, { ...second, savedAt: 301 }, isSave), 200)
  assert.equal(JSON.parse(data.get(journalKey(work.id))).savedAt, 200)
  assert.deepEqual(JSON.parse(data.get(previousKey(work.id))), journal)
  assert.equal(data.get(key), original)
  const next = { ...slot, journal: second }
  assert.throws(() => writeSlot(next, null), /已更新/)
  blocked = key
  assert.throws(() => writeSlot(next, original), { name: 'QuotaExceededError' })
  assert.equal(data.get(key), original)
  blocked = undefined
  writeSlot(next, original)
  assert.deepEqual(JSON.parse(data.get(key)), next)
  assert.deepEqual(JSON.parse(data.get(previousKey(work.id))), journal)
})

test('灰岬存檔｜備份保留三個欄位、縮圖與操作偏好，仍可匯入舊檔', async () => {
  const preview =
    'data:image/jpeg;base64,' +
    (
      await sharp({ create: { width: 224, height: 126, channels: 3, background: '#102326' } })
        .jpeg()
        .toBuffer()
    ).toString('base64')
  const slots = manualSlots.map((number) => ({ ...slot, number, preview }))
  const watchPrefs = readWatchPrefs({ pointerLock: false, subtitleScale: 120, hud: 'immersive' })
  const data = await unpack(await pack({ ...archive, slots, watchPrefs }))
  assert.deepEqual(data.slots, slots)
  assert.deepEqual(data.watchPrefs, watchPrefs)
  assert.deepEqual(data.journals, archive.journals)
  const old = await unpack(await pack(archive))
  assert.equal(old.slots, undefined)
  assert.equal(old.watchPrefs, undefined)
  await assert.rejects(pack({ ...archive, slots: [slot, slot] }))
})

test('灰岬存檔｜拒絕損壞的站位、假縮圖、錯誤作品與存檔鍵', async () => {
  assert.throws(() => parseSlot(slot, slotKey('creek', 1)))
  assert.throws(() => parseSlot(slot, slotKey(work.id, 2)))
  for (const patch of [
    { number: 0 },
    { number: 4 },
    { workId: 'a:b' },
    { preview: 'https://invalid.example/img' },
    { preview: 'data:image/jpeg;base64,YWJj' },
    { journal: { ...journal, savedAt: -1 } },
    { journal: { ...journal, pose: { ...journal.pose, y: Infinity } } },
    { journal: { ...journal, game: undefined } },
    { journal: { ...journal, zone: ' '.repeat(32) } },
  ]) {
    const bad = { ...slot, ...patch }
    assert.throws(() => parseSlot(bad))
    await assert.rejects(pack({ ...archive, slots: [bad] }))
  }
})
