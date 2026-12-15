import * as T from 'three'
import { box, mat, mesh } from '../../engine/art'
import { aura } from './beacon'
import { smooth, PI } from './island'
import { lastFerry } from './crossing'

/** 舷窗共用一筆繪製，但各自保留靠岸側、樓層與座號。航行燈有自己的電路。 */
export function cabin(ship: T.Group) {
  const slots = new T.InstancedMesh(new T.BoxGeometry(0.044, 0.74, 1.06), new T.MeshBasicMaterial(), 33)
  slots.name = '西航道・客艙舷窗'
  ship.add(slots)
  const matrix = new T.Matrix4()
  const panes: { side: number; deck: number; index: number }[] = []
  const glass = mat('#354247', 0.24, 0.34, { emissive: '#ffb052' })
  const galley = box(ship, glass, 0.05, 0.74, 1.06, 2.94, 2.33, 5.8)
  galley.name = '西航道・船尾餐廳的窗'
  for (const side of [-1, 1])
    for (let deck = 0; deck < 2; deck++) {
      for (let index = 0; index < 10 - 3 * deck; index++) {
        if (side === 1 && deck === 0 && index === 0) continue
        slots.setMatrixAt(
          panes.length,
          matrix.makeTranslation(
            side * (2.94 - deck * 0.55),
            2.33 + deck * 1.94,
            5.8 - deck * 3 - index * 1.42,
          ),
        )
        panes.push({ side, deck, index })
      }
    }
  // 局部光暈與舷邊反光不依賴 Bloom。深度測試保留窗框與岸上物件的遮擋。
  const glow = aura(ship, '#ffb451', 3.29, 2.33, 5.8, 6.92)
  glow.material.fog = false
  const spill = mesh(
    ship,
    new T.PlaneGeometry(3.5, 3.6),
    new T.MeshBasicMaterial({
      map: glow.material.map,
      transparent: true,
      depthWrite: false,
      fog: false,
      color: '#ff9830',
      blending: T.AdditiveBlending,
    }),
    3.22,
    1.78,
    5.8,
  )
  spill.rotation.y = PI / 2
  spill.castShadow = false
  const target = new T.Vector3()
  const light = new T.Color('#ffc47d'),
    dark = new T.Color('#344750'),
    fill = new T.Color(),
    tint = new T.Color()
  return (day: number, minutes: number, reply: number) => {
    const late = 1 - smooth(18, 45, Math.abs((minutes % 1440) - lastFerry))
    const power = (1 - day) * (1 - 0.895 * late)
    for (const [i, { deck, index }] of panes.entries()) {
      fill
        .copy(dark)
        .multiplyScalar(0.21 + day)
        .add(tint.copy(light).multiplyScalar(power * (2.97 + deck * 0.44 + (index % 3) * 0.18)))
      slots.setColorAt(i, fill)
    }
    slots.instanceColor!.needsUpdate = true
    glass.emissiveIntensity = 0.033 + power * 3.57 + reply * 17
    glow.visible = spill.visible = reply > 0
    glow.material.opacity = reply * 1.31
    spill.material.opacity = reply * 0.77
    return ship.localToWorld(target.copy(galley.position))
  }
}
