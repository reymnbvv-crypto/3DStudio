import { chromium } from '@playwright/test'
import { mkdir, readdir, stat, writeFile } from 'node:fs/promises'
import { preview } from 'vite'
import { launchOptions } from './browser.mjs'

const loops = Number(process.argv[2] ?? 2)
if (!Number.isSafeInteger(loops) || loops < 1 || loops > 100)
  throw Error('用法：npm run stress -- 回合數（1 到 100）')
if (!(await stat('dist/index.html').catch(() => null))) throw Error('請先執行 npm run build。')
const ids = (await readdir('src/works', { withFileTypes: true }))
  .filter((d) => d.isDirectory())
  .map((d) => d.name)
  .sort()
const server = await preview({ preview: { host: '127.0.0.1', port: 4191, open: false } })
const browser = await chromium.launch(launchOptions)
const errors = [],
  rounds = []
try {
  const page = await browser.newPage({ viewport: { width: 720, height: 442 } })
  const client = await page.context().newCDPSession(page)
  await client.send('Performance.enable')
  page.setDefaultTimeout(60000)
  page.on('pageerror', (e) => errors.push(String(e)))
  page.on('console', (msg) => {
    if (
      msg.type() === 'error' ||
      /too many active webgl contexts|GL_INVALID_|WebGL: INVALID_/i.test(msg.text())
    )
      errors.push(msg.text())
  })
  page.on('response', (r) => {
    if (r.status() >= 400) errors.push(r.status() + ' ' + r.url())
  })
  await page.addInitScript(() => {
    localStorage.setItem(
      '3dstudio:v1',
      JSON.stringify({ settings: { quality: 'low', motion: false, showHints: false } }),
    )
    const get = HTMLCanvasElement.prototype.getContext
    const seen = new WeakSet()
    window.studioContexts = { created: 0, lost: 0 }
    HTMLCanvasElement.prototype.getContext = function (...args) {
      const gl = get.apply(this, args)
      if (args[0] === 'webgl2' && gl && this.matches('canvas.surface') && !seen.has(gl)) {
        seen.add(gl)
        window.studioContexts.created++
        this.addEventListener('webglcontextlost', () => window.studioContexts.lost++, { once: true })
      }
      return gl
    }
  })
  await page.goto(server.resolvedUrls.local[0])
  const btn = (name) => page.getByRole('button', { name, exact: true })
  for (let i = 0; i < loops; i++) {
    const round = { round: i + 1, visits: [] }
    for (const id of ids) {
      const start = performance.now()
      await page.evaluate((id) => (location.hash = '#/work/' + id), id)
      await btn('暫停動畫').click()
      const openedMs = Math.round(performance.now() - start)
      await btn('鏡位').click()
      await page.locator('.view').last().click()
      await page.waitForFunction(() => document.querySelector('canvas.surface')?.width > 0)
      await page.getByRole('link', { name: '回作品大廳', exact: true }).click()
      await page.locator('canvas.surface').waitFor({ state: 'detached' })
      await page.waitForFunction(() => window.studioContexts.created === window.studioContexts.lost)
      round.visits.push({ id, openedMs })
      if (errors.length) throw Error(errors.join('\n'))
    }
    const { created, lost } = await page.evaluate(() => window.studioContexts)
    if (created !== (i + 1) * ids.length || lost !== created)
      throw Error('WebGL context 建立、釋放數量與造訪數不符。')
    // 收集垃圾後的 JS heap 只供觀察趨勢，不能用來推算 GPU 用量。
    await client.send('HeapProfiler.collectGarbage')
    const { metrics } = await client.send('Performance.getMetrics')
    round.contexts = { created, lost }
    round.retained = Object.fromEntries(
      metrics
        .filter((m) => ['JSHeapUsedSize', 'Nodes', 'JSEventListeners', 'Documents'].includes(m.name))
        .map((m) => [m.name, m.value]),
    )
    rounds.push(round)
    console.log('第 ' + round.round + ' 回合', round.contexts, round.retained)
  }
  await mkdir('reports', { recursive: true })
  await writeFile('reports/stress.json', JSON.stringify({ loops, rounds, errors }, null, 2) + '\n')
  if (errors.length) throw Error(errors.join('\n'))
  console.log('連續換館檢查完成，詳見 reports/stress.json')
} finally {
  await browser.close()
  await server.close()
}
