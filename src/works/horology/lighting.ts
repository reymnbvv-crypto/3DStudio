import { studioHDR } from '../../engine/softbox'
import * as T from 'three'
import { paint, random, tau } from '../../engine/art'
import type { Context, SceneState } from '../../engine/artwork'

function softbox(ctx: Context) {
  studioHDR(ctx)
  const { scene } = ctx
  const rng = random(7234)
  const bg = paint(3072, 768, (c, w, h) => {
    const bg = c.createLinearGradient(0, 0, 0, h)
    bg.addColorStop(0, '#040710')
    bg.addColorStop(0.68, '#0d1726')
    bg.addColorStop(1, '#02050a')
    c.fillStyle = bg
    c.fillRect(0, 0, w, h)
    for (let i = 0; i < 114; i++) {
      const x = rng() * w,
        y = rng() * h * 0.97
      const r = rng() ** 3 * 29 + 3
      const color = rng() > 0.46 ? '255,179,89' : '115,180,255'
      const b = c.createRadialGradient(x, y, 0, x, y, r)
      const alpha = 0.028 + 0.23 * rng() ** 3
      b.addColorStop(0, 'rgba(' + color + ',' + alpha + ')')
      b.addColorStop(0.79, 'rgba(' + color + ',' + alpha * 1.3 + ')')
      b.addColorStop(1, 'rgba(' + color + ',0)')
      c.fillStyle = b
      c.fillRect(x - r, y - r, r * 2, r * 2)
    }
  })
  const curtain = new T.Mesh(
    new T.CylinderGeometry(6.95, 6.95, 9, 96, 1, true),
    new T.MeshBasicMaterial({ map: bg, side: T.BackSide, toneMapped: false }),
  )
  curtain.position.y = 3.3
  curtain.rotation.y = tau * 0.32
  scene.add(curtain)
  return curtain
}

export function stageLights(ctx: Context) {
  const { scene } = ctx
  const curtain = softbox(ctx)
  const key = new T.DirectionalLight('#ffe9c4', 1.33)
  key.position.set(4, 7, 3)
  const kicker = new T.PointLight('#80b6ff', 21)
  kicker.position.set(1, 2, -4)
  const edge = new T.PointLight('#ffc287', 6)
  edge.position.set(-3, 0.5, 0.9)
  scene.add(key, kicker, edge)
  let index = 0
  function set(i: number) {
    index = i
    scene.environmentIntensity = [1, 0.54, 0.76][i]
    scene.environmentRotation.y = [0, 0.91, -0.46][i]
    key.intensity = [1.33, 0.39, 1.79][i]
    key.color.set(['#ffe9c4', '#f09964', '#c9e7ff'][i])
    edge.intensity = [6, 25, 9][i]
    edge.color.set(['#ffc287', '#ffb377', '#84d6ff'][i])
    kicker.intensity = [21, 43, 37][i]
    kicker.color.set(['#80b6ff', '#ffd597', '#d1fbff'][i])
    curtain.material.color.set(['#ffffff', '#e99469', '#96d4ff'][i])
  }
  return {
    control: {
      kind: 'choice' as const,
      label: '攝影棚燈',
      choices: ['柔光', '琥珀側光', '冷調輪廓'],
      photo: true,
      get: () => index,
      set,
    },
    save: () => ({ lighting: index }),
    restore: (s: SceneState) => set(s.lighting === 1 || s.lighting === 2 ? s.lighting : 0),
  }
}
