import { readFile, readdir, writeFile } from 'node:fs/promises'
import { isDeepStrictEqual, parseArgs } from 'node:util'
import { resolve, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'
import { checkManifest, validId } from './check.mjs'

const levels = { default: '原始細節', low: '低畫質', standard: '一般', photo: '攝影細節' }
const template = (file) => readFile(new URL('./templates/report.' + file, import.meta.url), 'utf8')

/** 只讀取對應到該作品的檢查產物。檔名由檢查程式的規格推算。 */
async function profile(dir, work, level) {
  const prefix = 'reports/' + work.id + (level === 'default' ? '' : '-' + level) + '-'
  const hint = '請先執行 npm run inspect -- ' + work.id + (level === 'default' ? '' : ' --detail=' + level)
  const data = JSON.parse(
    await readFile(join(dir, prefix + 'profile.json'), 'utf8').catch(() => {
      throw Error(hint)
    }),
  )
  if (data.id !== work.id || data.version !== work.version || (data.detail ?? 'default') !== level)
    throw Error('報告版本或細節等級不符。' + hint)
  if (!data.resources || !Array.isArray(data.shots) || !data.shots.length) throw Error('缺少鏡位。' + hint)
  const count = (n) => Number.isSafeInteger(n) && n >= 0
  const metrics = ['meshes', 'instances', 'materials', 'textures', 'geometryBytes', 'mapBytes']
  const r = data.resources
  if (
    !metrics.every((key) => count(r[key])) ||
    !Array.isArray(r.largest) ||
    !r.largest.every((m) => typeof m?.name === 'string' && count(m.triangles))
  )
    throw Error('場景統計格式不符。' + hint)
  const names = new Set()
  for (const shot of data.shots) {
    const { name, view, width, height } = shot
    const image = prefix + name + '.webp'
    if (
      typeof name !== 'string' ||
      !/^[a-zA-Z0-9_-]+$/.test(name) ||
      names.has(name) ||
      shot.image !== image ||
      typeof view?.name !== 'string' ||
      !count(shot.calls) ||
      !count(shot.triangles) ||
      (shot.frameMs !== undefined && !count(shot.frameMs)) ||
      (shot.runtime !== undefined && typeof shot.runtime !== 'boolean') ||
      ![view.fov ?? 50, view.roll ?? 0, shot.time ?? 2.4].every(Number.isFinite) ||
      ![view.eye, view.at].every((v) => Array.isArray(v) && v.length === 3 && v.every(Number.isFinite))
    )
      throw Error('無效或重複的鏡位。' + hint)
    names.add(name)
    const file = await readFile(join(dir, image))
    const meta = await sharp(file).metadata()
    if (meta.format !== 'webp' || meta.width !== width || meta.height !== height)
      throw Error('檢查圖尺寸或格式不符。' + hint)
    shot.image = 'data:image/webp;base64,' + file.toString('base64')
  }
  return data
}

async function load(dir, id, detail, compare) {
  if (!validId.test(id)) throw Error('作品 ID 無效')
  const work = JSON.parse(await readFile(join(dir, 'src/works', id, 'manifest.json'), 'utf8'))
  checkManifest(work, id)
  const main = await profile(dir, work, detail)
  const other = compare ? await profile(dir, work, compare) : undefined
  const byName = new Map(other?.shots.map((s) => [s.name, s]))
  const shots = main.shots.map((shot) => {
    const second = byName.get(shot.name)
    const matched =
      second &&
      (shot.time ?? 2.4) === (second.time ?? 2.4) &&
      shot.width === second.width &&
      shot.height === second.height &&
      !!shot.runtime === !!second.runtime &&
      isDeepStrictEqual(shot.state, second.state) &&
      isDeepStrictEqual(shot.view, second.view)
    return { ...shot, other: matched ? second : undefined }
  })
  // 先看展品預設鏡位。大廳的橫幅和卡片圖排在最後，保留原本的名稱。
  const publicity = (s) => Number(s.name === 'hero' || s.name === 'cover')
  shots.sort((a, b) => publicity(a) - publicity(b))
  return {
    id,
    title: work.title,
    version: work.version,
    order: work.order,
    resources: main.resources,
    alternate: other?.resources,
    shots,
  }
}

export async function buildReport({ dir = '.', ids = [], detail = 'default', compare } = {}) {
  if (
    !Object.hasOwn(levels, detail) ||
    (compare !== undefined && (!Object.hasOwn(levels, compare) || compare === detail))
  )
    throw Error('請使用 default、low、standard 或 photo，對照組需選不同等級。')
  const list = ids.length
    ? [...new Set(ids)]
    : (await readdir(join(dir, 'src/works'), { withFileTypes: true }))
        .filter((d) => d.isDirectory())
        .map((d) => d.name)
  if (!list.length) throw Error('沒有可用作品')
  const works = []
  for (const id of list) works.push(await load(dir, id, detail, compare))
  if (!ids.length) works.sort((a, b) => a.order - b.order || a.id.localeCompare(b.id))
  const data = JSON.stringify({ main: levels[detail], compare: levels[compare], works }).replaceAll(
    '<',
    '\\u003c',
  )
  const [page, css, js, logo] = await Promise.all([
    template('html'),
    template('css'),
    template('js'),
    readFile(new URL('../public/studio.svg', import.meta.url)),
  ])
  const html = page
    .replace('/* STYLES */', () => css)
    .replace('/* SCRIPT */', () => js)
    .replace('STUDIO_LOGO', () => logo.toString('base64'))
    .replace('"REPORT_DATA"', () => data)
  const name = '3DStudio-Inspection-' + detail + (compare ? '-vs-' + compare : '') + '.html'
  return {
    html,
    name,
    works: works.length,
    shots: works.reduce((n, w) => n + w.shots.length, 0),
    matched: works.reduce((n, w) => n + w.shots.filter((s) => s.other).length, 0),
  }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: { detail: { type: 'string' }, compare: { type: 'string' } },
  })
  const page = await buildReport({ ids: positionals, ...values })
  const path = join('reports', page.name)
  await writeFile(path, page.html)
  console.log(
    path,
    page.works +
      ' 件作品，共 ' +
      page.shots +
      ' 個畫面' +
      (values.compare ? '，' + page.matched + ' 組可比較' : ''),
  )
}
