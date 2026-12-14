import * as T from 'three'
import { group } from '../../engine/art'
import type { Artwork, XYZ } from '../../engine/artwork'
import { sight, type Interior } from './sight'

/** 遠處保留屋殼與透窗的光。小零件分區隱藏，編輯器或攝影仍能取回每一件。 */
export function sections(scene: T.Scene) {
  const sets: { root: T.Object3D; center: T.Vector3; range: number; far: boolean }[] = []
  const windows = sight()
  let pinned = false,
    quality: Parameters<NonNullable<Artwork['detail']>>[0] = 'standard'
  function limit(root: T.Object3D, point: XYZ, range: number, far = false) {
    if (far) root.visible = false
    sets.push({ root, center: new T.Vector3(...point), range, far })
  }
  function near(name: string, point: XYZ, range: number, room?: Interior) {
    const root = group(scene)
    root.name = name
    limit(root, point, range)
    if (room) windows.inside(root, room)
    return root
  }
  function pin(on: boolean) {
    pinned = on
    if (on) {
      windows.release()
      for (const { root, far } of sets) root.visible = !far
    }
  }
  function update(camera: T.PerspectiveCamera) {
    if (pinned) return
    const angle = Math.tan((camera.getEffectiveFOV() * Math.PI) / 360)
    const weight = quality === 'photo' ? 0 : (quality === 'low' ? 1.36 : 1) * Math.min(1, angle / 0.51)
    for (const { root, center, range, far } of sets) {
      const d = center.distanceTo(camera.position) * weight
      root.visible = far !== d < range * (root.visible !== far ? 1.1 : 1)
    }
  }
  return {
    near,
    limit,
    update,
    pin,
    exterior: windows.register,
    outside: windows.outside,
    cull: (camera: T.PerspectiveCamera) => {
      if (!pinned) windows.update(camera, quality === 'low')
    },
    detail: (level: typeof quality) => {
      quality = level
    },
  }
}
export type Sections = ReturnType<typeof sections>
