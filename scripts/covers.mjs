import { chromium } from '@playwright/test'
import { createServer } from 'vite'
import sharp from 'sharp'
import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises'
import { launchOptions } from './browser.mjs'
import { checkManifest } from './check.mjs'

const audit = process.argv.includes('--audit')
const small = audit || process.argv.includes('--draft')
const detail = process.argv.find((s) => s.startsWith('--detail='))?.slice('--detail='.length)
if (detail !== undefined && (!audit || !['low', 'standard', 'photo'].includes(detail)))
  throw Error('請搭配 npm run inspect 使用 --detail=low、standard 或 photo。')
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
    const prefix = 'reports/' + id + (detail ? '-' + detail : '') + '-'
    const shots = []
    const page = await browser.newPage()
    const errors = []
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.text())
      if (['error', 'warning'].includes(msg.type()) && !msg.text().includes('GPU stall'))
        console.log(msg.text())
    })
    page.on('pageerror', (e) => errors.push(String(e)))
    await page.goto(server.resolvedUrls.local[0])
    const presets = await page.evaluate(
      async ({ id, modes, detail }) => {
        const { createRenderer, prepare, placeCamera, releaseRenderer } =
          await import('/src/engine/renderer.ts')
        const { default: build } = await import('/src/works/' + id + '/scene.ts')
        const renderer = createRenderer(document.createElement('canvas'), detail !== 'low')
        const { art, scene, camera, dispose } = await prepare(renderer, build, new AbortController().signal)
        art.pinSections?.(true)
        if (detail) {
          const { textureQuality } = await import('/src/engine/residency.ts')
          art.detail?.(detail)
          renderer.shadowMap.enabled = detail !== 'low'
          textureQuality(scene, detail === 'low', detail === 'low' ? 1 : 4)
        }
        if (modes.includes('walk')) {
          const { checkWorld } = await import('/src/explore/check.ts')
          checkWorld(art)
        }
        const { profileScene } = await import('/src/editor/profile.ts')
        renderer.info.autoReset = false
        const initial = art.state?.()
        let restored = false
        window.capture = ({ view, width, height, time = 2.4, state, runtime = false }) => {
          renderer.setSize(width, height)
          if (state || restored) {
            if (!art.restore || !initial) throw Error('這件作品沒有可還原的場景參數。')
            art.restore({ ...initial, ...state })
            restored = !!state
          }
          // 預設完整載入。驗收實際遊戲視角時可使用作品自己的距離與遮擋分區。
          art.pinSections?.(!runtime)
          const index = art.views.findIndex((v) => v.name === view.name)
          art.onView?.(index)
          art.tick?.({ camera, time, dt: 2 })
          placeCamera(camera, view, width / height)
          art.tick?.({ camera, time, dt: 0 })
          renderer.info.reset()
          renderer.render(scene, camera)
          let frameMs
          if (runtime) {
            const gl = renderer.getContext()
            const pixel = new Uint8Array(4)
            const sync = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel)
            sync()
            const start = performance.now()
            art.tick?.({ camera, time, dt: 0 })
            renderer.info.reset()
            renderer.render(scene, camera)
            sync()
            frameMs = Math.round(performance.now() - start)
          }
          return { pixels: renderer.domElement.toDataURL('image/png'), ...renderer.info.render, frameMs }
        }
        window.cleanup = () => {
          dispose()
          releaseRenderer(renderer)
        }
        return {
          profile: profileScene(scene),
          hero: art.hero ?? art.views[0],
          cover: art.cover ?? art.views[0],
          views: art.views,
        }
      },
      { ...entry, detail },
    )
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
      const { pixels, calls, triangles, frameMs } = await page.evaluate((shot) => window.capture(shot), {
        ...shot,
        width: Math.round(shot.width * factor),
        height: Math.round(shot.height * factor),
      })
      const buffer = Buffer.from(pixels.split(',')[1], 'base64')
      const out =
        small || process.env.STUDIO_SHOTS ? prefix + shot.name + '.webp' : dir + shot.name + '.webp'
      await sharp(buffer)
        .resize({ width: shot.width, withoutEnlargement: true })
        .webp({ quality: 91 })
        .toFile(out)
      if (audit)
        shots.push({
          name: shot.name,
          view: shot.view,
          time: shot.time ?? 2.4,
          state: shot.state,
          runtime: shot.runtime,
          frameMs,
          image: out,
          width: Math.round(shot.width * factor),
          height: Math.round(shot.height * factor),
          calls,
          triangles,
          elapsedMs: Math.round(performance.now() - start),
        })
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
    if (audit) {
      const json = prefix + 'profile.json'
      await writeFile(
        json,
        JSON.stringify({ id, version: entry.version, detail, resources: presets.profile, shots }, null, 2) +
          '\n',
      )
      const contact = prefix + 'views.webp'
      const tiles = []
      for (const [i, shot] of shots.slice(0, 80).entries()) {
        const input = await sharp(shot.image)
          .resize(420, 263, { fit: 'contain', background: '#121924' })
          .toBuffer()
        tiles.push({ input, top: Math.floor(i / 2) * 271 + 8, left: (i % 2) * 428 + 8 })
      }
      if (tiles.length)
        await sharp({
          create: {
            width: 864,
            height: Math.ceil(tiles.length / 2) * 271 + 8,
            channels: 3,
            background: '#090e16',
          },
        })
          .composite(tiles)
          .webp({ quality: 90 })
          .toFile(contact)
      console.log(json, contact)
    }
  }
} finally {
  await browser.close()
  await server.close()
}
