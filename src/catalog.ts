import type { Build } from './engine/artwork'
export type Kind = 'object' | 'scene' | 'world'
export type Mode = 'orbit' | 'fly' | 'walk' | 'photo'
export const categories: Record<Kind, string> = { object: '物件', scene: '場景', world: '世界' }
export interface Manifest {
  id: string
  title: string
  subtitle: string
  category: Kind
  description: string
  tags: string[]
  version: string
  created: string
  order: number
  modes: Mode[]
}
export interface Work extends Manifest {
  cover: string
  hero: string
  load: () => Promise<{ default: Build }>
}

const entries = import.meta.glob<Manifest>('./works/*/manifest.json', { eager: true, import: 'default' })
const covers = import.meta.glob<string>('./works/*/*.webp', {
  eager: true,
  import: 'default',
  query: '?url',
})
const loaders = import.meta.glob<{ default: Build }>('./works/*/scene.ts')
export const works: Work[] = Object.values(entries)
  .map((m) => {
    const dir = './works/' + m.id + '/'
    const cover = covers[dir + 'cover.webp'] || './studio.svg'
    return { ...m, cover, hero: covers[dir + 'hero.webp'] || cover, load: loaders[dir + 'scene.ts'] }
  })
  .sort((a, b) => a.order - b.order || a.id.localeCompare(b.id))
export const byId = (id: string) => works.find((x) => x.id === id)
