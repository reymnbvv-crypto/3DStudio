import type { Build, View } from '../../engine/artwork'
import { studioHDR } from '../../engine/softbox'
import { workshop } from '../../models/architecture'
import { outdoors } from '../../nature/outdoors'
import { mountain } from './mountain'
import { instruments } from './instruments'
import { rooms } from './rooms'
import { lodge } from './lodge'
import { visit } from './visit'
import { site } from './site'

const build: Build = async (ctx) => {
  const { scene, report } = ctx
  report(0.06, '匯聚山谷的雲')
  const climate = outdoors(ctx, {
    span: 28,
    target: [0, 4, 3],
    fog: 0.0034,
    defaults: { hour: 17.79, wind: 46, mist: 29, scatter: 1 },
    shelters: [
      { min: [-8.29, 0.8, -8.69], max: [8.29, 4.96, 4.74] },
      { min: [-5.1, 5, -7.22], max: [5.1, 10, 2.95] },
      { min: [5.47, 4.83, -4.54], max: [7.63, 7.53, 3.19] },
    ],
  })
  studioHDR(ctx)
  const style = workshop()
  const doors = { entry: 0, terrace: 0 }
  const world = site(doors)
  report(0.22, '種植高山雲杉')
  const ridge = mountain(scene, style, world, climate)
  report(0.36, '鋪設觀測梯與圓頂軌道')
  const house = lodge(scene, style)
  report(0.51, '整理手札與星圖')
  const interior = await rooms(scene, style)
  report(0.689, '校準望遠鏡')
  const scope = instruments(scene, style, climate)
  const tour = visit(world, climate, doors, house, interior, scope)
  const views: View[] = [
    { name: '雲端天文台', eye: [7.07, 7.94, 18.52], at: [0, 5.81, -0.475], fov: 55 },
    { name: '雲杉步道', eye: [0, 0.66, 30], at: [0, 5.63, 0], fov: 51 },
    { name: '暮色庭院', eye: [-3.5, 1.7, 17.26], at: [0, 5.14, 1.74], fov: 57 },
    { name: '露台日落', eye: [6.22, 2.71, -10.4], at: [-16, 3.72, -49], fov: 61 },
    { name: '雲上山巒', eye: [-7.16, 6.62, -7.41], at: [-31, 4, -57], fov: 48 },
    { name: '子午線', eye: [3.8, 6.57, -0.32], at: [0, 8.48, -2.15], fov: 65 },
    { name: '天窗', eye: [-11, 16, 20], at: [0, 6.5, -1.85], fov: 36 },
    { name: '目鏡', eye: [-0.142, 6.73, 0.728], at: [0, 7.78, -2.15], fov: 55 },
    { name: '接待大廳', eye: [1.37, 2.59, 3.886], at: [-4.35, 2.521, 0.422], fov: 59 },
    { name: '壁爐旁', eye: [-4.97, 2.449, 3.81], at: [-7.145, 2.168, 1.021], fov: 57 },
    { name: '圖書與星軌儀', eye: [-3.681, 2.68, -2.189], at: [-5.344, 2.496, -5.843], fov: 54 },
    { name: '研究桌', eye: [-4.164, 2.487, -3.612], at: [-2.424, 2.144, -4.695], fov: 53 },
    { name: '微縮星軌儀', eye: [-5.525, 2.713, -4.421], at: [-5.012, 2.296, -5.831], fov: 42 },
    { name: '仰望樓梯', eye: [5.687, 2.525, 4.294], at: [6.631, 4.231, -0.773], fov: 69 },
  ]
  return {
    views,
    world,
    hero: { name: '暮靄', eye: [4.7, 9.62, 19.04], at: [-9.15, 6.51, 1.25], fov: 53.5 },
    cover: views[0],
    actions: tour.actions,
    parameters: [...scope.parameters, ...climate.parameters],
    near: 0.028,
    far: 390,
    maxDistance: 115,
    speed: 6,
    pinSections: interior.model.pin,
    detail: (q) => {
      ridge.foliage(q === 'low' ? 0.28 : q === 'photo' ? 1 : 0.77)
      climate.detail(q)
      ridge.clouds.detail(q)
    },
    tick: (f) => {
      climate.update(f)
      tour.tick(f)
      ridge.lamps()
      scene.environmentIntensity = 0.14 + climate.day * 0.21
    },
    state: tour.state,
    restore: tour.restore,
  }
}
export default build
