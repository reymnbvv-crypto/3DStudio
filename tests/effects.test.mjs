import { test } from 'node:test'
import assert from 'node:assert/strict'
import { effectBorder, originalEffects, readEffects, richEffects } from '../src/engine/effects.ts'

test('舊版鏡位沿用原始光影設定，布林選項可個別調整', () => {
  assert.deepEqual(readEffects(undefined), originalEffects)
  assert.deepEqual(readEffects({ ao: 'yes', bloom: true }), { ...originalEffects, bloom: true })
  assert.deepEqual(readEffects({ bloom: false }, richEffects), { ...richEffects, bloom: false })
})
test('分塊保留所有光影與散景需要的邊界', () => {
  assert.equal(effectBorder(0, originalEffects, 7680, 4320), 0)
  assert.equal(effectBorder(0, richEffects, 480, 270), 9)
  assert.equal(effectBorder(0, richEffects, 7680, 4320), 42)
  assert.equal(effectBorder(74.1, richEffects, 7680, 4320), 77)
})
