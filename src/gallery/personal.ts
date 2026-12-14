export interface List {
  id: string
  name: string
  works: string[]
}
export interface Note {
  rating: number
  text: string
  tags: string[]
}
export interface Collection {
  favorites: string[]
  recent: string[]
  lists: List[]
  notes: Record<string, Note>
}

export const noNote: Note = { rating: 0, text: '', tags: [] }
export const emptyCollection: Collection = { favorites: [], recent: [], lists: [], notes: {} }
export const isWorkId = (id: unknown): id is string =>
  typeof id === 'string' && id.length <= 160 && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id)
export const isKey = (id: unknown): id is string =>
  typeof id === 'string' && /^[a-zA-Z0-9][a-zA-Z0-9-]{0,159}$/.test(id)
export const unique = <T>(values: T[]) => Array.from(new Set(values))
export const normalize = (s: string) => s.normalize('NFKC').toLocaleLowerCase().trim()
export const toggleItem = (list: string[], id: string) =>
  list.includes(id) ? list.filter((k) => k !== id) : [...list, id]
export const noteOf = (notes: Collection['notes'], id: string) =>
  Object.hasOwn(notes, id) ? notes[id] : noNote
export const noteFilled = (note: Note) => !!(note.text.trim() || note.rating || note.tags.length)

export function readCollection(value: unknown, strict = false): Collection {
  const data = (value && typeof value === 'object' ? value : {}) as Partial<Collection>
  const invalid = () => {
    if (strict) throw Error('收藏清單、評分或筆記格式錯誤。')
    return false
  }
  const ids = (v: unknown, max = 50000) => {
    if (!Array.isArray(v)) {
      invalid()
      return []
    }
    const valid = unique(v.filter(isWorkId)).slice(0, max)
    if (valid.length !== v.length) invalid()
    return valid
  }
  const lists: List[] = []
  const keys = new Set<string>()
  if (!Array.isArray(data.lists)) invalid()
  else
    for (const item of data.lists) {
      if (
        !item ||
        !isKey(item.id) ||
        keys.has(item.id) ||
        typeof item.name !== 'string' ||
        !item.name.trim() ||
        item.name.length > 48
      ) {
        invalid()
        continue
      }
      keys.add(item.id)
      lists.push({ id: item.id, name: item.name.trim(), works: ids(item.works) })
    }
  const entries: [string, Note][] = []
  if (!data.notes || typeof data.notes !== 'object' || Array.isArray(data.notes)) invalid()
  else
    for (const [id, item] of Object.entries(data.notes)) {
      if (
        !isWorkId(id) ||
        !item ||
        !Number.isInteger(item.rating) ||
        item.rating < 0 ||
        item.rating > 5 ||
        typeof item.text !== 'string' ||
        item.text.length > 4000 ||
        !Array.isArray(item.tags) ||
        item.tags.length > 24 ||
        item.tags.some((t) => typeof t !== 'string' || !t.trim() || t.length > 32)
      ) {
        invalid()
        continue
      }
      entries.push([
        id,
        { text: item.text, rating: item.rating, tags: unique(item.tags.map((t) => t.trim())) },
      ])
    }
  return {
    favorites: ids(data.favorites),
    recent: ids(data.recent, 40),
    notes: Object.fromEntries(entries),
    lists,
  }
}

/** 以清單的穩定 id 合併。保存本機順序與成員，外部清單同名時附加編號。 */
export function combineCollection(local: Collection, incoming: Collection): Collection {
  const names = new Set(local.lists.map((i) => normalize(i.name)))
  const lists = new Map(local.lists.map((i) => [i.id, i]))
  for (const other of incoming.lists) {
    const existing = lists.get(other.id)
    if (existing) {
      lists.set(existing.id, { ...existing, works: unique([...existing.works, ...other.works]) })
      continue
    }
    let name = other.name
    for (let i = 2; names.has(normalize(name)); i++) name = other.name.slice(0, 39) + ' (' + i + ')'
    names.add(normalize(name))
    lists.set(other.id, { ...other, name })
  }
  return {
    favorites: unique([...local.favorites, ...incoming.favorites]),
    recent: unique([...local.recent, ...incoming.recent]).slice(0, 40),
    lists: [...lists.values()],
    notes: { ...incoming.notes, ...local.notes },
  }
}
