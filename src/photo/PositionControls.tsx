import * as T from 'three'
import { useEffect, useState } from 'react'
import { RotateCcw, AlignHorizontalJustifyCenter } from 'lucide-react'
import type { CameraSession } from './session'

function coordinate(session: CameraSession) {
  const c = session.rig.camera
  const orientation = new T.Euler().setFromQuaternion(c.quaternion, 'YXZ')
  const degrees = (n: number) => Number(T.MathUtils.radToDeg(n).toFixed(2))
  const meters = (n: number) => Number(n.toFixed(4))
  return {
    x: meters(c.position.x),
    y: meters(c.position.y),
    z: meters(c.position.z),
    yaw: degrees(orientation.y),
    pitch: degrees(orientation.x),
    roll: degrees(orientation.z),
  }
}
type Pose = ReturnType<typeof coordinate>

function Value({
  title,
  val,
  step,
  limit,
  change,
}: {
  title: string
  val: number
  step: number
  limit: number
  change: (v: number) => void
}) {
  const [typing, setText] = useState<string>()
  return (
    <label>
      <span>{title}</span>
      <input
        type="number"
        step={step}
        min={-limit}
        max={limit}
        value={typing ?? val}
        onChange={(e) => {
          const value = e.target.valueAsNumber
          setText(e.target.value)
          if (Number.isFinite(value) && Math.abs(value) <= limit) change(value)
        }}
        onBlur={() => setText(undefined)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') e.currentTarget.blur()
        }}
      />
    </label>
  )
}

export function PositionControls({ session, refresh }: { session: CameraSession; refresh: () => void }) {
  const [pose, show] = useState(() => coordinate(session))
  useEffect(() => {
    const timer = window.setInterval(() => {
      const next = coordinate(session)
      show((p) => (Object.keys(p).every((k) => p[k as keyof Pose] === next[k as keyof Pose]) ? p : next))
    }, 200)
    return () => clearInterval(timer)
  }, [session])
  const move = (patch: Partial<Pose>) => {
    const { rig } = session,
      c = rig.camera
    const { yaw, pitch, roll } = { ...coordinate(session), ...patch }
    rig.cancel()
    for (const key of ['x', 'y', 'z'] as const) if (patch[key] !== undefined) c.position[key] = patch[key]
    if (patch.roll !== undefined) session.update({ roll })
    if (patch.yaw !== undefined || patch.pitch !== undefined || patch.roll !== undefined) {
      const rad = T.MathUtils.degToRad
      c.rotation.set(rad(pitch), rad(yaw), rad(roll), 'YXZ')
    }
    rig.sync()
    session.studio.invalidate()
    show(coordinate(session))
    refresh()
  }
  return (
    <>
      <h3>相機位置（公尺）</h3>
      <div className="photo-values">
        {(['x', 'y', 'z'] as const).map((k) => (
          <Value
            key={k}
            title={k.toUpperCase()}
            val={pose[k]}
            step={0.01}
            limit={100000}
            change={(v) => move({ [k]: v })}
          />
        ))}
      </div>
      <h3>方向（度）</h3>
      <div className="photo-values">
        <Value title="水平角" val={pose.yaw} step={0.1} limit={180} change={(yaw) => move({ yaw })} />
        <Value
          title="俯仰角"
          val={pose.pitch}
          step={0.1}
          limit={89.9}
          change={(pitch) => move({ pitch })}
        />
        <Value title="傾斜角" val={pose.roll} step={0.1} limit={90} change={(roll) => move({ roll })} />
      </div>
      <div className="photo-actions">
        <button className="secondary" onClick={() => move({ roll: 0 })}>
          <RotateCcw size={15} />
          回正傾斜
        </button>
        <button className="secondary" onClick={() => move({ pitch: 0, roll: 0 })}>
          <AlignHorizontalJustifyCenter size={15} />
          水平校正
        </button>
      </div>
      <p className="helper">
        Y 是高度。水平角 0° 朝向 −Z，正值往左轉。水平校正會讓相機平視，並消除畫面傾斜。
      </p>
    </>
  )
}
