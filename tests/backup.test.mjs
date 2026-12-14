import { test } from 'node:test'
import assert from 'node:assert/strict'
import sharp from 'sharp'
import { pack, unpack, parseJournal } from '../src/backup/format.ts'
import { bundle, readIndex } from '../src/backup/binary.ts'
import { checkPicture } from '../src/backup/images.ts'
import { baseOptions } from '../src/photo/options.ts'
import { defaults, readSettings } from '../src/settingsData.ts'
import { emptyCollection } from '../src/gallery/personal.ts'

const shot = {
  view: { name: '木橋', eye: [0, 1, 1], at: [0, 0, 0] },
  time: 1.5,
  options: { ...baseOptions, size: 'custom', edge: 800 },
  scene: { lights: true, door: false },
}
const journal = {
  scene: shot.scene,
  version: '1.0.0',
  pose: { x: 0, y: 1, z: 2, yaw: 1, pitch: 0.2 },
  found: ['wood'],
}
async function record(format, i) {
  const source = sharp({ create: { width: 800, height: 450, channels: 3, background: '#4a8490' } })
  const thumb = await source.clone().resize(640).webp().toBuffer()
  const original = new Blob([await source.toFormat(format).toBuffer()], { type: 'image/' + format })
  return {
    id: 'ph-' + i,
    workId: 'creek',
    title: '靜謐之境',
    version: '1.0.0',
    created: 1234567890,
    shot: { ...shot, options: { ...shot.options, format } },
    original,
    preview: new Blob([thumb], { type: 'image/webp' }),
    bytes: original.size,
    category: '林間',
    starred: true,
    width: 800,
    height: 450,
  }
}
const archive = {
  created: Date.now(),
  collection: {
    ...emptyCollection,
    favorites: ['creek'],
    notes: { creek: { rating: 5, text: '橋上取景', tags: ['日落'] } },
  },
  settings: { ...defaults, invert: true },
  journals: { creek: journal },
  photos: await Promise.all(['png', 'jpeg'].map(record)),
  bookmarks: [{ id: 'bm-1', name: '橋景', workId: 'creek', created: 1234, shot }],
  covers: [{ workId: 'creek', id: 'ph-0' }],
}
const blob = await pack(archive)

test('單一檔案保存 PNG、JPEG、WebP、鏡位、愛心、筆記、手記、設定和封面', async () => {
  const progress = []
  const data = await unpack(blob, (n, t) => progress.push([n, t]))
  assert.deepEqual(progress, [
    [0, 2],
    [1, 2],
    [2, 2],
  ])
  for (const field of ['created', 'collection', 'settings', 'journals', 'covers'])
    assert.deepEqual(data[field], archive[field])
  assert.equal(data.bookmarks[0].shot.options.look, 'natural')
  for (const [i, photo] of data.photos.entries()) {
    assert.deepEqual(await photo.original.arrayBuffer(), await archive.photos[i].original.arrayBuffer())
    assert.deepEqual(await photo.preview.arrayBuffer(), await archive.photos[i].preview.arrayBuffer())
    assert.equal(photo.category, '林間')
    assert.equal(photo.starred, true)
  }
  const repeated = await pack(data)
  assert.deepEqual(await repeated.arrayBuffer(), await blob.arrayBuffer())
  const empty = await unpack(await pack({ ...archive, photos: [], bookmarks: [], covers: [] }))
  assert.deepEqual(empty.photos, [])
})

test('攔下截斷、破損、未知版本、假資料和尺寸不符的圖檔，允許中途取消', async () => {
  const bytes = new Uint8Array(await blob.arrayBuffer())
  for (const i of [0, 8, 14, 40, 55, bytes.length - 1]) {
    const bad = bytes.slice()
    bad[i] ^= 0x80
    await assert.rejects(unpack(new Blob([bad])))
  }
  await assert.rejects(unpack(blob.slice(0, -2)))
  await assert.rejects(unpack(new Blob([blob, 'extra'])))
  await assert.rejects(unpack(new Blob(['{}'])))
  const { index, offset } = await readIndex(blob)
  const malformed = async (patch) =>
    assert.rejects(unpack(await bundle({ ...index, ...patch }, [blob.slice(offset)])))
  await malformed({ photos: [index.photos[0], index.photos[0]] })
  await malformed({ covers: [{ id: 'ph-1', workId: 'other' }] })
  await malformed({ photos: [{ ...index.photos[0], width: 781 }, index.photos[1]] })
  await malformed({ photos: [{ ...index.photos[0], category: ['oops'] }, index.photos[1]] })
  await malformed({ bookmarks: [{ ...archive.bookmarks[0], workId: '../' }] })
  await malformed({ journals: { creek: { ...journal, pose: { x: 'na' } } } })
  await malformed({ journals: { creek: { ...journal, scene: { sky: 'oops' } } } })
  await assert.rejects(checkPicture(archive.photos[0].preview, 128, 72, true))
  await assert.rejects(checkPicture(new Blob(['<svg />'], { type: 'image/png' }), 800, 450))
  const abort = new AbortController()
  await assert.rejects(
    unpack(
      blob,
      (n) => {
        if (n === 1) abort.abort()
      },
      abort.signal,
    ),
    { name: 'AbortError' },
  )
  await assert.rejects(
    pack(archive, () => {}, abort.signal),
    { name: 'AbortError' },
  )
})
test('本機偏好和探索數值限制在支援的範圍內', () => {
  const s = readSettings({
    quality: 'ultra',
    effects: { ao: 'oops' },
    shadow: Infinity,
    density: -12,
    volume: 999,
    motion: 'yes',
    bogus: 'text',
  })
  assert.equal(s.quality, 'ultra')
  assert.equal(s.effects.ao, true)
  assert.equal(s.shadow, 4096)
  assert.equal(s.density, 2)
  assert.equal(s.volume, 50)
  assert.equal(s.motion, defaults.motion)
  assert.equal(s.bogus, undefined)
  assert.throws(() => parseJournal({ ...journal, pose: { ...journal.pose, x: Infinity } }))
})

test('舊相簿保留小數像素拍成的原圖，過大的舊書籤保留構圖並換為有效輸出', async () => {
  const photo = archive.photos[0]
  const old = { ...photo, shot: { ...photo.shot, options: { ...photo.shot.options, edge: 800.2 } } }
  const bookmarks = [
    { ...archive.bookmarks[0], shot: { ...shot, options: { ...shot.options, edge: 9999 } } },
  ]
  const result = await unpack(await pack({ ...archive, photos: [old], bookmarks }))
  assert.deepEqual(await result.photos[0].original.arrayBuffer(), await photo.original.arrayBuffer())
  assert.equal(result.photos[0].shot.options.edge, 800.2)
  assert.equal(result.bookmarks[0].shot.options.size, 'quick')
  assert.equal(result.bookmarks[0].shot.options.edge, 960)
  assert.deepEqual(result.bookmarks[0].shot.view, { ...shot.view, fov: 50 })
  assert.deepEqual(result.bookmarks[0].shot.scene, shot.scene)
  assert.equal(bookmarks[0].shot.options.edge, 9999)
  const mismatch = { ...old, shot: { ...old.shot, options: { ...old.shot.options, edge: 801.2 } } }
  await assert.rejects(pack({ ...archive, photos: [mismatch] }))
})
