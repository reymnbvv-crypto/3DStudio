import { test } from 'node:test'
import assert from 'node:assert/strict'
import { indexWorks, emptyFilters, browse } from '../src/gallery/browse.ts'
import { emptyCollection } from '../src/gallery/personal.ts'

const list = Array.from({ length: 2500 }, (_, i) => ({
  id: 'item-' + i,
  title: '場景' + i,
  subtitle: '收藏',
  category: i % 3 !== 0 ? 'scene' : 'object',
  description: '測試建立多件作品',
  series: i % 2 ? '星夜' : '晨霧',
  tags: [i % 3 ? '天文' : '機械', '天空'],
  modes: i % 2 ? ['orbit', 'walk', 'photo'] : ['orbit', 'photo'],
  techniques: ['GLB'],
  created: '2026-12-14',
}))
const library = indexWorks(list)
const local = {
  ...emptyCollection,
  notes: {
    'item-3': { rating: 5, text: '要用微距', tags: ['收藏級'] },
    'item-9': { rating: 2, text: '', tags: [] },
  },
  recent: ['item-9', 'item-3'],
}
const filtered = (query = '', f = {}, sort = 'default') =>
  browse(library, list, local, 'all', query, { ...emptyFilters, ...f }, sort)

test('多標籤可交集或聯集，全文搜尋涵蓋中文筆記、技術、個人標籤與多個字詞', () => {
  assert.equal(filtered('', { tagged: ['機械', '天文'] }).length, 0)
  assert.equal(filtered('', { tagged: ['機械', '天文'], matchAll: false }).length, 2500)
  assert.equal(
    filtered('', { tagged: ['機械', '收藏級'], mode: 'walk', score: 5, series: '星夜' })[0].id,
    'item-3',
  )
  assert.equal(filtered('ＧＬＢ  星夜 微距 收藏級').length, 1)
  assert.equal(filtered('', { annotated: true }).length, 1)
  assert.equal(filtered('', { mode: 'walk', series: '晨霧' }).length, 0)
})
test('大型館藏的評分、自然排序、最近開啟及清單順序不會更動原始作品陣列', () => {
  assert.deepEqual(
    filtered('', {}, 'rating')
      .slice(0, 2)
      .map((w) => w.id),
    ['item-3', 'item-9'],
  )
  assert.deepEqual(
    filtered('', {}, 'recent')
      .slice(0, 2)
      .map((w) => w.id),
    local.recent,
  )
  assert.equal(filtered('', {}, 'name')[9].id, 'item-9')
  assert.deepEqual(
    library.lookup(['item-9', 'missing', 'item-3']).map((w) => w.id),
    local.recent,
  )
  assert.equal(list[0].id, 'item-0')
})
