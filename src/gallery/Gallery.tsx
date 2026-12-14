import { useEffect, useRef, useState, type ReactNode } from 'react'
import {
  ArrowDownWideNarrow,
  Box,
  ChevronLeft,
  ChevronRight,
  CircleHelp,
  Clock3,
  Compass,
  Footprints,
  Heart,
  Info,
  Images,
  LayoutGrid,
  MountainSnow,
  Play,
  Search,
  Settings,
  Star,
  Sparkles,
  X,
} from 'lucide-react'
import { categories, works, type Kind, type Work } from '../catalog'
import { Dialog, Favorite, IconButton, Select } from '../components'
import { SettingsDialog } from '../Settings'
import { useLocal, write } from '../store'
import Album from './Album'
import { PageGrid } from './PageGrid'
import { useLibrary, useUrl } from '../photo/library'
import { readJournal } from '../explore/journal'
import { Creation, WorkNotes } from './WorkNotes'
import { catalog, Lists, Refine, FilterButton } from './Refine'
import { browse, sorts, emptyFilters } from './browse'
import { noteOf } from './personal'
import './gallery.css'
import './collection.css'

export const sections = { home: '作品大廳', favorites: '我的收藏', recent: '最近開啟', album: '攝影相簿' }
export type Section = keyof typeof sections
const icons = { home: LayoutGrid, favorites: Heart, recent: Clock3, album: Images }
const kinds = { object: Box, scene: MountainSnow, world: Compass }
const kindsText = { object: '3D 物件', scene: '3D 場景', world: '探索世界' }
const types = { all: '全部', ...categories }
export const workUrl = (id: string) => '#/work/' + id

function Header({ section }: { section: Section }) {
  const [dialog, set] = useState<'settings' | 'help'>()
  return (
    <>
      <header className="topbar">
        <div className="page-width header-grid">
          <a className="brand" href="#/" aria-label="3D Studio 首頁">
            <img src="./studio.svg" alt="" />
            3D Studio
          </a>
          <nav aria-label="主要導覽">
            {(Object.keys(sections) as Section[]).map((k) => {
              const Icon = icons[k]
              return (
                <a
                  key={k}
                  href={k === 'home' ? '#/' : '#/' + k}
                  aria-current={section === k ? 'page' : undefined}
                >
                  <Icon size={18} />
                  {sections[k]}
                </a>
              )
            })}
          </nav>
          <div className="header-tools">
            <IconButton title="使用說明" icon={CircleHelp} onClick={() => set('help')} size={20} />
            <IconButton title="偏好設定" icon={Settings} onClick={() => set('settings')} size={20} />
          </div>
        </div>
      </header>
      {dialog === 'settings' && <SettingsDialog onClose={() => set(undefined)} />}
      {dialog === 'help' && (
        <Dialog title="收藏館導覽" onClose={() => set(undefined)}>
          <div className="prose">
            <h3>欣賞作品</h3>
            <p>
              點選封面開啟作品，拖曳環繞、用滾輪縮放，或切換至自由飛行。按下作品內的「操作說明」查看各模式按鍵。
            </p>
            <h3>步行探索</h3>
            <p>
              在「雲海天文台」、「靜謐之境」或「光影藝廊」選擇步行，使用 WASD
              或左側搖桿移動。將準心對準物件，按 E 或點提示互動。手記會記下足跡。
            </p>
            <h3>個人收藏</h3>
            <p>
              點選愛心把作品收進「我的收藏」。也可以在那裡建立清單。打開作品資訊裡的「我的紀錄」可加上評分、筆記和標籤。用搜尋旁的進階篩選組合條件。清除網站資料會一併移除個人紀錄與設定，可先從「偏好設定」裡的「備份與還原」下載一份。
            </p>
            <h3>攝影與相簿</h3>
            <p>按 P 凍結場景，移動鏡頭、調整焦距和構圖，靜態照片可從相簿下載或設為封面。</p>
            <h3>裝置與畫質</h3>
            <p>3D 檢視需要 WebGL 2。若畫面不順暢，可在偏好設定降低渲染倍率或陰影解析度。</p>
          </div>
        </Dialog>
      )}
    </>
  )
}

function WalkLink({ work }: { work: Work }) {
  const [resume, setResume] = useState(false)
  useEffect(() => {
    const update = () => setResume(!!(readJournal(work) || readJournal(work, true)?.game))
    update()
    window.addEventListener('storage', update)
    window.addEventListener('3dstudio:restored', update)
    return () => {
      window.removeEventListener('storage', update)
      window.removeEventListener('3dstudio:restored', update)
    }
  }, [work])
  return (
    <a className="secondary walk-link" href={workUrl(work.id) + '/walk'}>
      <Footprints size={17} />
      {resume ? (work.walkLink?.resume ?? '繼續探索') : (work.walkLink?.start ?? '步行探索')}
    </a>
  )
}
function Hero({ index, setIndex }: { index: number; setIndex: (index: number) => void }) {
  const work = works[index]
  const firstPage = Math.max(0, Math.min(index - 2, works.length - 5))
  const two = (i: number) => String(i).padStart(2, '0')
  const change = (delta: number) => setIndex((index + delta + works.length) % works.length)
  const start = useRef<number | null>(null)
  return (
    <section
      className="hero"
      aria-label="精選作品"
      aria-roledescription="輪播"
      onTouchStart={(e) => {
        start.current = e.touches[0].clientX
      }}
      onTouchEnd={(e) => {
        if (start.current === null) return
        const d = e.changedTouches[0].clientX - start.current
        if (Math.abs(d) > 60) change(d < 0 ? 1 : -1)
        start.current = null
      }}
    >
      <picture key={work.id}>
        {work.mobileHero && <source media="(max-width: 720px)" srcSet={work.mobileHero} />}
        <img
          className="hero-image"
          src={work.hero}
          srcSet={work.heroSet}
          sizes="(max-width: 720px) 1350px, (max-width: 1050px) 1000px, (min-width: 2050px) 1860px, 92vw"
          fetchPriority="high"
          alt=""
        />
      </picture>
      <div className="hero-inner">
        <span className="featured">
          <Sparkles size={16} fill="currentColor" />
          精選作品
        </span>
        <div key={index} className="hero-copy" aria-live="polite">
          <h1 title={work.title}>{work.title}</h1>
          <p>{work.description}</p>
        </div>
        <div className="hero-actions">
          <a className="primary" href={workUrl(work.id)}>
            <Play size={17} fill="currentColor" />
            進入作品
          </a>
          {work.modes.includes('walk') && <WalkLink work={work} />}
          <Favorite id={work.id} className="glass" />
        </div>
      </div>
      {works.length > 1 && (
        <div className="carousel">
          <div className="hero-pager">
            <span>{two(index + 1)}</span>
            <div>
              {works.slice(firstPage, firstPage + 5).map((w, i) => (
                <button
                  key={w.id}
                  onClick={() => setIndex(i + firstPage)}
                  aria-label={'精選作品 ' + w.title}
                  aria-pressed={index === i + firstPage}
                />
              ))}
            </div>
            <span>{two(works.length)}</span>
          </div>
          <IconButton className="glass" title="上一件" icon={ChevronLeft} onClick={() => change(-1)} />
          <IconButton className="glass" title="下一件" icon={ChevronRight} onClick={() => change(1)} />
        </div>
      )}
    </section>
  )
}
export function Details({ work, onClose }: { work: Work; onClose: () => void }) {
  const [tab, select] = useState<'about' | 'personal' | 'history'>('about')
  const tabs = { about: '作品介紹', personal: '我的紀錄', history: '創作歷程' } as const
  return (
    <Dialog title="作品資訊" onClose={onClose} className="details">
      {tab === 'about' && <img className="detail-image" alt="" src={work.cover} />}
      <div className="detail-content">
        <div className="row">
          <h2>{work.title}</h2>
          <Favorite id={work.id} />
        </div>
        <div className="detail-tabs" role="group" aria-label="作品資訊分頁">
          {(Object.keys(tabs) as Array<keyof typeof tabs>).map((key) => (
            <button key={key} aria-pressed={tab === key} onClick={() => select(key)}>
              {tabs[key]}
            </button>
          ))}
        </div>
        {tab === 'personal' ? (
          <WorkNotes id={work.id} />
        ) : tab === 'history' ? (
          <Creation work={work} />
        ) : (
          <>
            <p>{work.description}</p>
            <div className="tags">
              {work.tags.map((tag) => (
                <span key={tag}>{tag}</span>
              ))}
            </div>
            <dl>
              <dt>作品類型</dt>
              <dd>{kindsText[work.category]}</dd>
              <dt>操作模式</dt>
              <dd>
                環繞觀賞{work.modes.includes('fly') ? '、自由飛行' : ''}
                {work.modes.includes('walk') ? '、步行探索' : ''}
                {work.modes.includes('photo') ? '、攝影' : ''}
              </dd>
              {work.series && (
                <>
                  <dt>作品系列</dt>
                  <dd>{work.series}</dd>
                </>
              )}
              <dt>創作日期</dt>
              <dd>{work.created}</dd>
              <dt>版本</dt>
              <dd>{work.version}</dd>
            </dl>
          </>
        )}
        <div className="detail-actions">
          <a className="primary" href={workUrl(work.id)}>
            <Play fill="currentColor" size={16} />
            進入作品
          </a>
          {work.modes.includes('walk') && <WalkLink work={work} />}
        </div>
      </div>
    </Dialog>
  )
}
function Card({ work, onInfo, cover }: { work: Work; onInfo: () => void; cover?: Blob }) {
  const photo = useUrl(cover)
  const Icon = kinds[work.category]
  const rating = noteOf(useLocal().notes, work.id).rating
  return (
    <article className="work-card">
      <a href={workUrl(work.id)} aria-label={'開啟' + work.title}>
        <div className="thumb">
          <img
            alt={work.subtitle}
            src={photo ?? work.cover}
            srcSet={photo ? undefined : work.coverSet}
            sizes="(max-width: 565px) 96vw, (max-width: 960px) 46vw, (min-width: 1850px) 620px, 31vw"
            loading="lazy"
            decoding="async"
            draggable="false"
          />
          {rating > 0 && (
            <span className="work-rating" aria-label={'評分 ' + rating + ' 星'}>
              <Star size={12} fill="currentColor" />
              {rating}
            </span>
          )}
          <span className={'badge ' + work.category}>
            <Icon size={15} />
            {kindsText[work.category]}
          </span>
        </div>
        <div className="caption">
          <h3 title={work.title}>{work.title}</h3>
          <span>{work.subtitle}</span>
        </div>
      </a>
      <Favorite className="glass" id={work.id} />
      <IconButton className="info" title={work.title + '作品資訊'} icon={Info} onClick={onInfo} size={18} />
    </article>
  )
}
export function Empty({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="empty">
      <Box size={40} strokeWidth={1.25} />
      <h2>{title}</h2>
      {children}
    </div>
  )
}
export function Gallery({ section }: { section: Section }) {
  const personal = useLocal()
  const { favorites, recent } = personal
  const [filters, refine] = useState(emptyFilters)
  const [expanded, expand] = useState(false)
  const [chosen, choose] = useState('')
  const { covers } = useLibrary('covers')
  const [sort, setSort] = useState<keyof typeof sorts>('default')
  const [category, setCategory] = useState<Kind | 'all'>('all')
  const [query, setQuery] = useState('')
  const [detail, show] = useState<Work>()
  const [index, setIndex] = useState(0)
  const [confirm, setConfirm] = useState(false)
  function reset() {
    setQuery('')
    setCategory('all')
    setSort('default')
    refine(emptyFilters)
  }
  useEffect(() => {
    reset()
    choose('')
    expand(false)
    show(undefined)
    setConfirm(false)
  }, [section])
  if (section === 'album')
    return (
      <>
        <Header section={section} />
        <Album />
      </>
    )
  const home = section === 'home'
  const favorite = section === 'favorites'
  const selected = favorite ? personal.lists.find((l) => l.id === chosen) : undefined
  const list = home ? works : catalog.lookup(favorite ? (selected?.works ?? favorites) : recent)
  const items = browse(catalog, list, personal, category, query, filters, sort)
  return (
    <>
      <Header section={section} />
      <main className="gallery page-width">
        {home && <Hero index={index} setIndex={setIndex} />}
        <section aria-label="作品清單" className="library">
          {favorite && (
            <Lists
              active={selected?.id ?? ''}
              select={(id) => {
                choose(id)
                reset()
              }}
            />
          )}
          <div className="library-head">
            <div className="library-heading">
              <h2>{home ? '作品庫' : sections[section]}</h2>
              <span>{items.length}</span>
            </div>
            <div className="categories" role="group" aria-label="作品類型">
              {(Object.keys(types) as (Kind | 'all')[]).map((t) => (
                <button key={t} aria-pressed={category === t} onClick={() => setCategory(t)}>
                  {types[t]}
                </button>
              ))}
            </div>
            <div className="filters">
              <label className="search">
                <Search size={17} />
                <input
                  value={query}
                  aria-label="搜尋作品"
                  placeholder="搜尋作品…"
                  onChange={(e) => setQuery(e.target.value)}
                />
                {query && <IconButton title="清除搜尋" icon={X} size={15} onClick={() => setQuery('')} />}
              </label>
              <FilterButton filters={filters} expanded={expanded} show={() => expand(!expanded)} />
              <Select
                label="排序"
                options={sorts}
                icon={ArrowDownWideNarrow}
                value={sort}
                onChange={setSort}
                small
              />
            </div>
          </div>
          <Refine expanded={expanded} value={filters} change={refine} />
          {items.length ? (
            <PageGrid
              className="cards"
              items={items}
              key={JSON.stringify([section, chosen, sort, category, query, filters])}
            >
              {(w) => <Card key={w.id} work={w} cover={covers[w.id]?.preview} onInfo={() => show(w)} />}
            </PageGrid>
          ) : list.length ? (
            <Empty title="沒有符合的作品">
              <button className="text-button" onClick={reset}>
                清除搜尋與篩選
              </button>
            </Empty>
          ) : (
            <Empty title={selected ? '清單內還沒有作品' : favorite ? '還沒有收藏作品' : '還沒有開啟紀錄'}>
              <p>
                {selected
                  ? '選擇「編輯清單」即可加入作品。'
                  : favorite
                    ? '點選作品上的愛心，就能在這裡找到它。'
                    : '開啟過的作品會依時間順序顯示在這裡。'}
              </p>
              <a className="primary" href="#/">
                前往作品大廳
              </a>
            </Empty>
          )}
          {section === 'recent' && list.length > 0 && (
            <button className="text-button clear-history" onClick={() => setConfirm(true)}>
              清除開啟紀錄
            </button>
          )}
        </section>
      </main>
      {detail && <Details work={detail} onClose={() => show(undefined)} />}
      {confirm && (
        <Dialog title="清除最近開啟的紀錄？" onClose={() => setConfirm(false)}>
          <div className="prose">
            <p>收藏與作品都會保留。</p>
            <div className="row">
              <button className="secondary" onClick={() => setConfirm(false)}>
                取消
              </button>
              <button
                className="primary"
                onClick={() => {
                  write({ recent: [] })
                  setConfirm(false)
                }}
              >
                確認清除
              </button>
            </div>
          </div>
        </Dialog>
      )}
    </>
  )
}
