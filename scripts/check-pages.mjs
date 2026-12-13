import { createHash } from 'node:crypto'
import { readdir, readFile } from 'node:fs/promises'
import { setTimeout as wait } from 'node:timers/promises'

const sha = (contents) => createHash('sha256').update(contents).digest('hex')

if (process.argv.includes('--prepare')) {
  const release = {}
  for (const entry of await readdir('dist', { recursive: true, withFileTypes: true })) {
    if (!entry.isFile()) continue
    const file = entry.parentPath + '/' + entry.name
    release[file.slice('dist/'.length)] = sha(await readFile(file))
  }
  if (!release['index.html']) throw Error('缺少網站首頁')
  console.log('release=' + JSON.stringify(release))
} else {
  const site = new URL(process.env.PAGE_URL)
  const expected = JSON.parse(process.env.RELEASE_FILES)
  if (!expected['index.html']) throw Error('缺少部署比對資料')
  // 等待 Pages 切換版本，僅重試尚未更新的檔案。
  const pending = new Map(Object.entries(expected))
  for (let attempt = 0; pending.size && attempt < 8; attempt++) {
    if (attempt) await wait(6000)
    const batch = [...pending]
    const verify = async () => {
      while (batch.length) {
        const [path, hash] = batch.shift()
        const url = new URL(path === 'index.html' ? './' : path, site)
        url.searchParams.set('release', hash.slice(0, 12) + '-' + attempt)
        try {
          const res = await fetch(url, { signal: AbortSignal.timeout(12000) })
          if (!res.ok) throw Error('HTTP ' + res.status)
          if (sha(Buffer.from(await res.arrayBuffer())) !== hash) throw Error('內容與建置結果不一致')
          console.log('✓', path)
          pending.delete(path)
        } catch (e) {
          console.warn(path, e.message)
        }
      }
    }
    await Promise.all(Array.from({ length: 4 }, verify))
  }
  if (pending.size) throw Error('未通過驗證的檔案 ' + [...pending.keys()].join(', '))
  console.log(site.href, Object.keys(expected).length, '個檔案符合建置結果')
}
