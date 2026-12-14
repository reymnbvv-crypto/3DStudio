import { mkdir, mkdtemp, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import sharp from 'sharp'

export async function exampleReport() {
  await mkdir('reports', { recursive: true })
  const dir = await mkdtemp('reports/check-report-')
  await mkdir(join(dir, 'reports'))
  await mkdir(join(dir, 'src/works/river'), { recursive: true })
  const save = (name, data) => writeFile(join(dir, name), JSON.stringify(data))
  const work = {
    id: 'river',
    version: '1.0.0',
    title: '山川 </script> & 溪流',
    subtitle: '溪流',
    description: '小徑',
    category: 'scene',
    tags: [],
    order: 0,
    created: '2026-12-14',
    modes: ['orbit'],
  }
  await save('src/works/river/manifest.json', work)
  const file = (level) => 'reports/river-' + level + '-profile.json'
  const write = (level, profile) => save(file(level), profile)
  async function make(detail) {
    const low = detail === 'low'
    const color = low ? '#d7ac68' : '#117864'
    const image = await sharp({ create: { width: 160, height: 100, channels: 3, background: color } })
      .webp()
      .toBuffer()
    const shots = ['樹下', '橋邊', '溪石'].map((name, i) => ({
      name: 'view' + i,
      image: 'reports/river-' + detail + '-view' + i + '.webp',
      view: { name, eye: [0, i, 4], at: [0, 0, 0], fov: low && i === 1 ? 47 : 55 },
      time: low && i === 2 ? 10 : 2.4,
      width: 160,
      height: 100,
      calls: low ? 20 : 36,
      triangles: low ? 720 : 2160,
    }))
    for (const s of shots) await writeFile(join(dir, s.image), image)
    const profile = {
      id: work.id,
      version: work.version,
      detail,
      shots,
      resources: {
        meshes: 2,
        instances: 0,
        materials: 2,
        textures: 3,
        geometryBytes: 100000,
        mapBytes: 2048,
        largest: [{ name: '石', triangles: 360 }],
      },
    }
    await write(detail, profile)
    return profile
  }
  const photo = await make('photo')
  await make('low')
  return { work, dir, photo, write, options: { dir, detail: 'photo', compare: 'low' } }
}
