import type { Work, Mode, Kind } from '../catalog'
import { type Collection, normalize, noteOf, unique } from './personal.ts'

export const sorts = {
  default: '預設排序',
  newest: '最新加入',
  name: '作品名稱',
  recent: '最近開啟',
  rating: '個人評分',
}
export const modes = { '': '所有模式', walk: '步行探索', fly: '自由飛行', photo: '攝影' }
export const scores = { 0: '不限評分', 1: '已評分', 2: '2 星以上', 3: '3 星以上', 4: '4 星以上', 5: '5 星' }
export interface Filters {
  series: string
  mode: Mode | ''
  score: number
  tagged: string[]
  matchAll: boolean
  annotated: boolean
}
export const emptyFilters: Filters = {
  series: '',
  mode: '',
  score: 0,
  tagged: [],
  matchAll: true,
  annotated: false,
}

export function indexWorks(works: Work[]) {
  const byId = new Map(works.map((w) => [w.id, w]))
  const series = unique(works.flatMap((w) => (w.series ? [w.series] : [])))
  const tags = unique(works.flatMap((w) => w.tags))
  const findText = new Map(
    works.map((w) => [
      w.id,
      normalize(
        [
          w.id,
          w.title,
          w.subtitle,
          w.description,
          w.series,
          ...w.tags,
          ...(w.techniques ?? []),
          ...w.modes.map((m) => (m === 'orbit' ? '環繞觀賞' : modes[m])),
        ].join(' '),
      ),
    ]),
  )
  const lookup = (order: string[]) => order.flatMap((id) => byId.get(id) ?? [])
  return { byId, series, tags, lookup, findText }
}

export function browse(
  index: ReturnType<typeof indexWorks>,
  list: Work[],
  personal: Collection,
  category: Kind | 'all',
  query: string,
  filters: Filters,
  sort: keyof typeof sorts,
) {
  const words = normalize(query).split(/\s+/).filter(Boolean)
  const { score, series, mode, annotated, tagged, matchAll } = filters
  const result = list.filter((w) => {
    if (
      (category !== 'all' && w.category !== category) ||
      (series && w.series !== series) ||
      (mode && !w.modes.includes(mode))
    )
      return false
    const note = noteOf(personal.notes, w.id)
    if (note.rating < score || (annotated && !note.text.trim())) return false
    if (tagged.length) {
      const includes = (tag: string) => w.tags.includes(tag) || note.tags.includes(tag)
      if (matchAll ? !tagged.every(includes) : !tagged.some(includes)) return false
    }
    if (!words.length) return true
    const text = index.findText.get(w.id) + ' ' + normalize(note.text + ' ' + note.tags.join(' '))
    return words.every((word) => text.includes(word))
  })
  if (sort === 'recent') {
    const order = new Map(personal.recent.map((id, i) => [id, i]))
    result.sort((a, b) => (order.get(a.id) ?? Infinity) - (order.get(b.id) ?? Infinity))
  }
  if (sort === 'name') {
    const collator = new Intl.Collator('zh-TW', { numeric: true })
    result.sort((a, b) => collator.compare(a.title, b.title))
  }
  if (sort === 'newest') result.sort((a, b) => b.created.localeCompare(a.created))
  if (sort === 'rating')
    result.sort((a, b) => noteOf(personal.notes, b.id).rating - noteOf(personal.notes, a.id).rating)
  return result
}
