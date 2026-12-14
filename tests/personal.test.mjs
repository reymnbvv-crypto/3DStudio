import { test } from 'node:test'
import assert from 'node:assert/strict'
import { emptyCollection, readCollection, combineCollection, noteOf } from '../src/gallery/personal.ts'

test('既有愛心和最近開啟在缺少清單、筆記時保留', () => {
  const old = { favorites: ['creek', 'orrery', 'creek'], recent: ['creek', false, 'observatory'] }
  assert.deepEqual(readCollection(old), {
    favorites: ['creek', 'orrery'],
    recent: ['creek', 'observatory'],
    lists: [],
    notes: {},
  })
  assert.equal(noteOf({}, 'constructor').rating, 0)
  assert.throws(() => readCollection({ ...emptyCollection, favorites: ['../../'] }, true))
  assert.throws(() =>
    readCollection({ ...emptyCollection, notes: { creek: { rating: 6, text: '太高', tags: [] } } }, true),
  )
})

test('還原只補入缺項、同名不同清單重新命名、重複還原不會長出副本', () => {
  const local = {
    favorites: ['orrery'],
    recent: ['orrery'],
    lists: [{ id: 'x', name: '星夜', works: ['orrery'] }],
    notes: { orrery: { text: '第一天', tags: [], rating: 3 } },
  }
  const other = {
    favorites: ['creek'],
    recent: ['creek', 'orrery'],
    lists: [
      { id: 'x', name: '星空', works: ['observatory'] },
      { id: 'y', name: '星夜', works: ['creek'] },
    ],
    notes: {
      orrery: { text: '另一本', tags: [], rating: 5 },
      creek: { text: '記得拍照', rating: 1, tags: ['早晨'] },
    },
  }
  const combined = combineCollection(local, other)
  assert.deepEqual(combined.favorites, ['orrery', 'creek'])
  assert.deepEqual(combined.lists[0], { id: 'x', name: '星夜', works: ['orrery', 'observatory'] })
  assert.equal(combined.lists[1].name, '星夜 (2)')
  assert.equal(combined.notes.orrery.rating, 3)
  assert.equal(combined.notes.creek.tags[0], '早晨')
  assert.deepEqual(combineCollection(combined, other), combined)
  assert.deepEqual(readCollection(combined, true), combined)
})
