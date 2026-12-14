import { statSync, existsSync, readFileSync, readdirSync } from 'node:fs'
import { join, dirname, resolve, extname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { importGLB } from './glb.mjs'

export const validId = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
const validDate = (v) =>
  typeof v === 'string' &&
  /^\d{4}-\d\d-\d\d$/.test(v) &&
  Number.isFinite(Date.parse(v)) &&
  new Date(v).toISOString().slice(0, 10) === v
const validVersion = (v) => typeof v === 'string' && /^\d+\.\d+\.\d+$/.test(v)
const words = (v) => typeof v === 'string' && !!v.trim()

export function checkManifest(entry, id) {
  const fail = (message) => {
    throw new Error(id + ' / ' + message)
  }
  if (!validId.test(id) || entry.id !== id) fail('資料夾名稱與 id 需一致且僅含小寫英數字或連字號')
  for (const k of ['title', 'subtitle', 'description', 'created', 'version']) {
    if (typeof entry[k] !== 'string' || !entry[k].trim()) fail('請填寫 ' + k)
  }
  if (!validVersion(entry.version)) fail('版本須為 x.y.z')
  if (!validDate(entry.created)) fail('創作日期無效')
  if (entry.series !== undefined && !words(entry.series)) fail('系列名稱無效')
  if (entry.walkLink !== undefined && (!words(entry.walkLink?.start) || !words(entry.walkLink?.resume)))
    fail('請設定步行和續玩連結文字')
  for (const field of ['techniques', 'related']) {
    const data = entry[field]
    if (
      data !== undefined &&
      (!Array.isArray(data) || !data.every(words) || new Set(data).size !== data.length)
    )
      fail(field + ' 請使用不重複的字串陣列')
  }
  if (entry.related?.some((key) => key === id || !validId.test(key))) fail('關聯作品不能是自己或無效 id')
  const history = entry.history
  if (
    history !== undefined &&
    (!Array.isArray(history) ||
      history.some(
        (change) =>
          !change ||
          !validDate(change.date) ||
          change.date < entry.created ||
          !validVersion(change.version) ||
          !words(change.summary),
      ))
  )
    fail('歷程需包含正確日期、版本與說明')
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
    const assets = [
      ...code.matchAll(/new URL\(\s*['"]([^'"]+)['"]\s*,\s*import\.meta\.url/g),
      ...code.matchAll(/from\s+['"]([^'"]+\.glb)\?studio['"]/g),
    ]
    for (const [, asset] of assets) {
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
  const known = new Set(ids)
  for (const id of ids) {
    const item = checkWork(join('src/works', id), id)
    for (const link of item.related ?? [])
      if (!known.has(link)) throw Error(id + ' / 找不到關聯作品 ' + link)
    console.log('✓', id, item.title)
  }
}
