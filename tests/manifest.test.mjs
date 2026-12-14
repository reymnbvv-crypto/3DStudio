import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, readFileSync, existsSync } from 'node:fs'
import { spawnSync } from 'node:child_process'
import { resolve, join } from 'node:path'
import { checkManifest, checkWork } from '../scripts/check.mjs'

test('作品驗證涵蓋型別、日期、目錄及模式', () => {
  const sample = checkWork('src/works/creek', 'creek')
  for (const bad of [
    { category: 'unknown' },
    { created: '2026-02-29' },
    { order: null },
    { modes: [] },
    { modes: ['orbit', 'blink'] },
    { id: '../oops' },
    { title: ' ' },
    { series: '  ' },
    { related: ['creek'] },
    { related: ['../lab'] },
    { techniques: ['GLB', 'GLB'] },
    { history: [{ date: '2026-02-29', version: '1.0.0', summary: '舊版本' }] },
    { history: [{ date: '2026-12-14', version: '0.1', summary: '版本格式' }] },
  ])
    assert.throws(() => checkManifest({ ...sample, ...bad }, 'creek'))
})
test('指令能建立三類作品並拒絕覆寫或越界', () => {
  mkdirSync('.cache', { recursive: true })
  const cwd = mkdtempSync('.cache/catalog-')
  const run = (id, kind) =>
    spawnSync(process.execPath, [resolve('scripts/new.mjs'), id, kind, '測試作品'], {
      cwd,
      encoding: 'utf8',
    })
  for (const kind of ['object', 'scene', 'world']) {
    const id = 'sample-' + kind
    const result = run(id, kind)
    assert.equal(result.status, 0, result.stderr)
    const dir = join(cwd, 'src', 'works', id)
    assert.ok(existsSync(join(dir, 'scene.ts')))
    const item = JSON.parse(readFileSync(join(dir, 'manifest.json'), 'utf8'))
    assert.equal(item.category, kind)
    assert.equal(item.modes.includes('walk'), kind === 'world')
    if (kind === 'world') assert.match(readFileSync(join(dir, 'scene.ts'), 'utf8'), /encounters:/)
    checkManifest(item, id)
    assert.notEqual(run(id, kind).status, 0)
    assert.throws(() => checkWork(dir, id), /cover/)
  }
  assert.notEqual(run('../test', 'object').status, 0)
})
