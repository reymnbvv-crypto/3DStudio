import { useRef, useState } from 'react'
import { Download, Upload } from 'lucide-react'
import { downloadBlob } from '../download'
import { notify } from '../store'
import type { CameraSession } from './session'
import { decodeRecipe, encodeRecipe, recipeLimit } from './recipe'

export function Transfer({ session, onLoad }: { session: CameraSession; onLoad: () => void }) {
  const field = useRef<HTMLInputElement>(null)
  const [error, warn] = useState('')
  const work = session.studio.work
  const message = (e: unknown) => warn(e instanceof Error ? e.message : '無法處理鏡位檔。')
  const save = () => {
    try {
      const json = encodeRecipe(work, session.snapshot())
      downloadBlob(new Blob([json], { type: 'application/json' }), work.id + '-camera.json')
      warn('')
    } catch (e) {
      message(e)
    }
  }
  const read = async (file: File) => {
    try {
      if (file.size > recipeLimit) throw Error('鏡位檔不可超過 128 KB。')
      const settings = decodeRecipe(await file.text(), work)
      if (!field.current) return
      session.restore(settings)
      onLoad()
      notify('已載入鏡位與攝影設定')
    } catch (e) {
      message(e)
    }
  }
  return (
    <div className="transfer">
      <div className="photo-actions">
        <button className="secondary" onClick={save}>
          <Download size={15} />
          匯出鏡位
        </button>
        <button className="secondary" onClick={() => field.current?.click()}>
          <Upload size={15} />
          匯入鏡位
        </button>
        <input
          hidden
          ref={field}
          type="file"
          aria-label="鏡位 JSON"
          accept=".json,application/json"
          onChange={(e) => {
            const file = e.currentTarget.files?.[0]
            e.currentTarget.value = ''
            if (file) void read(file)
          }}
        />
      </div>
      <p>JSON 檔包含作品版本、構圖、場景與拍攝設定。匯入會套用到目前取景。</p>
      {error && <p role="alert">{error}</p>}
    </div>
  )
}
