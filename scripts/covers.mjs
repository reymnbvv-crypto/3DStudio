import { chromium } from '@playwright/test'
import { createServer } from 'vite'
import sharp from 'sharp'
import { mkdir, readdir, readFile } from 'node:fs/promises'
import { launchOptions } from './browser.mjs'
import { checkManifest } from './check.mjs'

const small = process.argv.includes('--draft')
const list = process.argv.slice(2).filter((s) => !s.startsWith('--'))
const works = (await readdir('src/works', { withFileTypes: true }))
  .filter((d) => d.isDirectory() && (!list.length || list.includes(d.name)))
  .map((d) => d.name)
for (const id of list) if (!works.includes(id)) throw Error('找不到作品 ' + id)
if (!works.length) throw new Error('請指定存在的作品 ID')
const server = await createServer({ server: { host: '127.0.0.1', port: 5181, hmr: false, watch: null } })
await server.listen()
const browser = await chromium.launch(launchOptions)
try {
  await mkdir('reports', { recursive: true })
  for (const id of works) {
    const dir = 'src/works/' + id + '/'
    const entry = JSON.parse(await readFile(dir + 'manifest.json', 'utf8'))
    checkManifest(entry, id)
    const page = await browser.newPage()
    const errors = []
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.text())
      if (['error', 'warning'].includes(msg.type()) && !msg.text().includes('GPU stall'))
        console.log(msg.text())
    })
    page.on('pageerror', (e) => errors.push(String(e)))
    await page.goto(server.resolvedUrls.local[0])
    const presets = await page.evaluate(async ({ id, modes }) => {
      const { createRenderer, prepare, placeCamera } = await import('/src/engine/renderer.ts')
      const { default: build } = await import('/src/works/' + id + '/scene.ts')
      const renderer = createRenderer(document.createElement('canvas'))
      const { art, scene, camera, dispose } = await prepare(renderer, build, new AbortController().signal)
      if (modes.includes('walk')) {
        const { checkWorld } = await import('/src/explore/check.ts')
        checkWorld(art)
      }
      window.capture = ({ view, width, height, time = 2.4 }) => {
        renderer.setSize(width, height)
        const index = art.views.findIndex((v) => v.name === view.name)
        art.onView?.(index)
        art.tick?.({ camera, time, dt: 2 })
        placeCamera(camera, view, width / height)
        art.tick?.({ camera, time, dt: 0 })
        renderer.render(scene, camera)
        return { pixels: renderer.domElement.toDataURL('image/png'), ...renderer.info.render }
      }
      window.cleanup = () => {
        dispose()
        renderer.dispose()
      }
      return { hero: art.hero ?? art.views[0], cover: art.cover ?? art.views[0], views: art.views }
    }, entry)
    const configs = process.env.STUDIO_SHOTS
      ? JSON.parse(await readFile(process.env.STUDIO_SHOTS, 'utf8'))
      : [
          { name: 'hero', view: presets.hero, width: 2400, height: 840 },
          { name: 'cover', view: presets.cover, width: 1280, height: 784 },
          ...(small
            ? presets.views.map((view, i) => ({ name: 'view' + i, view, width: 1440, height: 900 }))
            : []),
        ]
    for (const shot of configs) {
      if (
        !/^[a-zA-Z0-9_-]+$/.test(shot.name) ||
        ![shot.width, shot.height].every((v) => Number.isInteger(v) && v > 0 && v <= 8192) ||
        shot.width * shot.height > 16_000_000
      )
        throw Error('封面檔名或尺寸無效，請檢查 STUDIO_SHOTS。')
      const start = performance.now()
      const factor = small ? 0.5 : 1.5
      const { pixels, calls, triangles } = await page.evaluate((shot) => window.capture(shot), {
        ...shot,
        width: Math.round(shot.width * factor),
        height: Math.round(shot.height * factor),
      })
      const buffer = Buffer.from(pixels.split(',')[1], 'base64')
      const out =
        small || process.env.STUDIO_SHOTS
          ? 'reports/' + id + '-' + shot.name + '.webp'
          : dir + shot.name + '.webp'
      await sharp(buffer)
        .resize({ width: shot.width, withoutEnlargement: true })
        .webp({ quality: 91 })
        .toFile(out)
      console.log(
        out,
        calls + ' calls',
        triangles + ' triangles',
        Math.round(performance.now() - start) + 'ms',
      )
    }
    await page.evaluate(() => window.cleanup())
    await page.close()
    if (errors.length) throw Error(errors.join('\n'))
  }
} finally {
  await browser.close()
  await server.close()
}
