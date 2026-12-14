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
  series?: string
  techniques?: string[]
  history?: { date: string; version: string; summary: string }[]
  related?: string[]
  version: string
  created: string
  order: number
  modes: Mode[]
  walkLink?: { start: string; resume: string }
}
export interface Work extends Manifest {
  lab?: boolean
  cover: string
  coverSet?: string
  hero: string
  heroSet?: string
  mobileHero?: string
  load: () => Promise<{ default: Build }>
}

const entries = import.meta.glob<Manifest>('./works/*/manifest.json', { eager: true, import: 'default' })
const covers = import.meta.glob<{ src: string; srcSet?: string; mobile?: string }>(
  './works/*/{cover,hero}.webp',
  {
    eager: true,
    import: 'default',
    query: '?studio',
  },
)
const loaders = import.meta.glob<{ default: Build }>('./works/*/scene.ts')
export const works: Work[] = Object.values(entries)
  .map((m) => {
    const dir = './works/' + m.id + '/'
    const preview = covers[dir + 'cover.webp'],
      banner = covers[dir + 'hero.webp']
    const cover = preview?.src || './studio.svg'
    return {
      ...m,
      cover,
      coverSet: preview?.srcSet,
      hero: banner?.src || cover,
      heroSet: banner?.srcSet,
      mobileHero: banner?.mobile,
      load: loaders[dir + 'scene.ts'],
    }
  })
  .sort((a, b) => a.order - b.order || a.id.localeCompare(b.id))
/** 展示場使用同一套觀賞器，獨立於收藏、最近開啟及正式作品清單。 */
export const laboratory: Work = {
  id: 'studio-lab',
  lab: true,
  title: '技術展示場',
  subtitle: '材質與環境',
  description: '在同一組光線下比較材質、天候和倒影。',
  category: 'scene',
  tags: [],
  order: 0,
  version: '1.0.0',
  created: '2026-12-14',
  modes: ['orbit', 'fly'],
  cover: './studio.svg',
  hero: './studio.svg',
  load: () => import('./lab/scene'),
}
const entriesById = new Map(works.map((work) => [work.id, work]))
export const byId = (id: string) => entriesById.get(id)
