import '@fontsource-variable/manrope'
import './style.css'
import { lazy, Suspense, useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { byId, laboratory } from './catalog'
import { Gallery, Empty, sections, type Section } from './gallery/Gallery'
import { Toast } from './components'
import { useLocal } from './store'

const Viewer = lazy(() => import('./viewer/Viewer'))
function App() {
  const [route, setRoute] = useState(location.hash)
  const { settings } = useLocal()
  const [, page, id] = route.split('/')
  const section = (page || 'home') as Section
  const work = page === 'lab' ? laboratory : page === 'work' ? byId(id) : undefined
  useEffect(() => {
    const navigate = () => {
      setRoute(location.hash)
      window.scrollTo(0, 0)
    }
    addEventListener('hashchange', navigate)
    return () => removeEventListener('hashchange', navigate)
  }, [])
  useEffect(() => {
    document.title = (work?.title || sections[section] || '找不到作品') + ' · 3D Studio'
    document.documentElement.dataset.motion = settings.motion ? 'on' : 'off'
  }, [section, work, settings.motion])
  return (
    <>
      {work ? (
        <Suspense fallback={<Empty title="載入觀賞器…" />}>
          <Viewer key={work.lab ? '@lab' : work.id} work={work} />
        </Suspense>
      ) : Object.hasOwn(sections, section) ? (
        <Gallery section={section} />
      ) : (
        <Empty title="找不到作品或頁面">
          <a className="primary" href="#/">
            回作品大廳
          </a>
        </Empty>
      )}
      <Toast />
    </>
  )
}
createRoot(document.getElementById('root')!).render(<App />)
