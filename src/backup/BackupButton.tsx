import { lazy, Suspense, useState } from 'react'
import { Archive } from 'lucide-react'
const Backup = lazy(() => import('./Backup'))
export function BackupButton({ className = 'secondary' }: { className?: string }) {
  const [open, set] = useState(false)
  return (
    <>
      <button className={className + ' backup-button'} onClick={() => set(true)}>
        <Archive size={16} />
        備份與還原
      </button>
      {open && (
        <Suspense fallback={<span role="status">載入備份工具…</span>}>
          <Backup close={() => set(false)} />
        </Suspense>
      )}
    </>
  )
}
