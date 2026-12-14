import { test } from 'node:test'
import assert from 'node:assert/strict'
import { baseOptions } from '../src/photo/options.ts'
import {
  decodeRecipe,
  encodeRecipe,
  readShot,
  readScene,
  basicLighting,
  recipeLimit,
} from '../src/photo/recipe.ts'

const work = { id: 'observatory', version: '1.0.0' }
const legacy = {
  view: { name: '第一夜', eye: [2.4, 5.6, -0.95], at: [0, 7.2, -2.15], fov: 46 },
  scene: { hour: 22, shutters: true },
  time: 3.92,
  options: { ...baseOptions },
}
test('鏡位檔保留構圖、環境、臨時燈具與光圈，支援舊版鏡位預設值', () => {
  const restored = readShot(legacy)
  assert.deepEqual(restored.options.lights, basicLighting)
  assert.equal(restored.options.lens, 'screen')
  const shot = {
    ...legacy,
    options: {
      ...legacy.options,
      lights: { ...basicLighting, enabled: true, key: 112 },
      lens: 'aperture',
      depth: 31,
      samples: 16,
    },
  }
  const text = encodeRecipe(work, shot)
  assert.deepEqual(decodeRecipe(text, work), readShot(shot))
  assert.throws(() => decodeRecipe(text, { ...work, id: 'creek' }), /其他作品/)
  assert.throws(() => decodeRecipe(text, { ...work, version: '2.0.0' }), /版本不同/)
})
test('拒絕異常的鏡位、輸出量、數字和原型欄位', () => {
  assert.throws(() => decodeRecipe(' '.repeat(recipeLimit + 1), work))
  assert.throws(() => decodeRecipe('[]', work))
  for (const patch of [
    { ratio: 'constructor' },
    { samples: 62 },
    { ev: NaN },
    { size: 'custom', edge: 99999 },
    { lights: { ...basicLighting, key: -1 } },
  ]) {
    assert.throws(() => readShot({ ...legacy, options: { ...baseOptions, ...patch } }))
  }
  assert.throws(() => readShot({ ...legacy, view: { ...legacy.view, eye: legacy.view.at } }))
  assert.throws(() => readScene(JSON.parse('{"__proto__":2}')))
  assert.throws(() => readScene({ hour: Infinity }))
})
