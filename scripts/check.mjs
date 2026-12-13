import { statSync, existsSync, readFileSync, readdirSync } from 'node:fs'
import { join, dirname, resolve, extname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { importGLB } from './glb.mjs'

export const validId = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
export function checkManifest(entry, id) {
  const fail = (message) => {
    throw new Error(id + ' / ' + message)
  }
  if (!validId.test(id) || entry.id !== id) fail('資料夾名稱與 id 需一致且僅含小寫英數字或連字號')
  for (const k of ['title', 'subtitle', 'description', 'created', 'version']) {
    if (typeof entry[k] !== 'string' || !entry[k].trim()) fail('請填寫 ' + k)
  }
  if (!/^\d+\.\d+\.\d+$/.test(entry.version)) fail('版本須為 x.y.z')
  if (
    !/^\d{4}-\d\d-\d\d$/.test(entry.created) ||
    !Number.isFinite(Date.parse(entry.created)) ||
    new Date(entry.created).toISOString().slice(0, 10) !== entry.created
  )
    fail('創作日期無效')
  if (!['object', 'scene', 'world'].includes(entry.category)) fail('作品類型無效')
  if (!Number.isFinite(entry.order)) fail('請設定排序')
  if (!Array.isArray(entry.tags) || entry.tags.some((t) => typeof t !== 'string' || !t.trim()))
    fail('標籤格式無效')
  if (
    !Array.isArray(entry.modes) ||
    !entry.modes.includes('orbit') ||
    entry.modes.some((mode) => !['orbit', 'fly', 'photo', 'walk'].includes(mode)) ||
    new Set(entry.modes).size !== entry.modes.length
  )
    fail('模式需包含 orbit，且不得重複或未知')
}
export function checkWork(dir, id) {
  const entry = JSON.parse(readFileSync(join(dir, 'manifest.json'), 'utf8'))
  checkManifest(entry, id)
  for (const name of ['scene.ts', 'cover.webp', 'hero.webp']) {
    const path = join(dir, name)
    if (!existsSync(path) || !statSync(path).size)
      throw Error(path + ' 不存在或為空，請檢查作品或執行 npm run covers -- ' + id)
    if (name.endsWith('.webp') && readFileSync(path).toString('ascii', 8, 12) !== 'WEBP')
      throw Error(path + ' 不是 WebP')
  }
  for (const file of readdirSync(dir, { recursive: true }).filter((p) => p.endsWith('.ts'))) {
    const path = join(dir, file)
    const code = readFileSync(path, 'utf8')
    for (const [, asset] of code.matchAll(/new URL\(\s*['"]([^'"]+)['"]\s*,\s*import\.meta\.url/g)) {
      const source = resolve(dirname(path), asset)
      if (!existsSync(source)) throw Error(id + ' 找不到素材 ' + asset)
      if (extname(source).toLowerCase() === '.glb') {
        try {
          importGLB(source)
        } catch (err) {
          throw Error(id + ' / ' + asset + ' / ' + err.message)
        }
      }
    }
  }
  return entry
}
if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) {
  const ids = readdirSync('src/works', { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .map((d) => d.name)
  if (!ids.length) throw Error('至少需要一件作品')
  for (const id of ids) console.log('✓', id, checkWork(join('src/works', id), id).title)
}
