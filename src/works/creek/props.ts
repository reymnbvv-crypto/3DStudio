import * as T from 'three'
import { box, cyl, group, mat } from '../../engine/art'
import { section } from '../../engine/residency'
import { makeWatch } from '../../models/watch/watch'
import type { Encounter } from '../../explore/world'
import { interior } from './interior'
import { inDoorSwing } from './world'

export function keepsakes(scene: T.Scene, state: { lights: boolean; door: boolean }) {
  const furnishings = group(scene)
  const chart = interior(furnishings)
  const walnut = mat('#663721', 0.58)
  const brass = mat('#c9985f', 0.38, 0.59)
  const plate = group(scene, 6.55, 2.58, 0.14)
  box(plate, walnut, 0.204, 0.302, 0.071, 0, 0, 0)
  box(plate, brass, 0.173, 0.266, 0.027, 0, 0, 0.046)
  const switchLight = mat('#fff6ca', 0.44, 0, { emissive: 0xff992a, emissiveIntensity: 1.2 })
  const key = box(plate, switchLight, 0.101, 0.153, 0.051, 0, 0, 0.079)
  const travel = section(furnishings, '旅人的懷錶', (parent) => {
    const watch = makeWatch(parent, false)
    watch.state.rear = true
    watch.update(0, 0, true)
    return watch
  })
  travel.root.position.set(3.93, 2.266, -2.34)
  travel.root.scale.setScalar(0.118)
  travel.root.rotation.set(-0.36, Math.PI / 2, 0, 'YXZ')
  cyl(furnishings, walnut, 0.158, 0.033, 3.91, 2.132, -2.34, 32)
  cyl(furnishings, brass, 0.135, 0.009, 3.91, 2.153, -2.34, 32)
  box(furnishings, brass, 0.032, 0.108, 0.047, 3.832, 2.198, -2.34)
  const lights = () => (state.lights ? '熄滅木屋燈火' : '點亮木屋燈火')
  const encounters: Encounter[] = [
    {
      id: 'door',
      label: () => (state.door ? '關上木門' : '打開木門'),
      at: () => (state.door ? [5.32, 2.59, -0.72] : [5.8, 2.59, 0.108]),
      reach: 2.74,
      width: 0.8,
      cue: 'door',
      guard: (p) => (inDoorSwing(p) ? '請往後退一步，留出開關門的空間。' : undefined),
    },
    {
      id: 'lights',
      at: [6.55, 2.58, 0.22],
      label: lights,
      width: 0.32,
      reach: 1.93,
      cue: 'switch',
      zones: ['porch', 'grove'],
    },
    {
      id: 'lights',
      at: [3.74, 2.34, -1.88],
      label: lights,
      width: 0.24,
      reach: 1.93,
      cue: 'switch',
      zones: ['cabin'],
    },
    {
      id: 'map',
      at: [5.75, 2.96, -5.19],
      label: '查看溪谷地圖',
      reach: 3.12,
      width: 0.92,
      cue: 'pick',
      zones: ['cabin'],
      item: {
        object: chart,
        title: '溪谷手繪圖',
        description: '順著虛線從杉林步道出發，經過拱木橋，轉個彎就會回到這間木屋。',
      },
    },
    {
      id: 'watch',
      at: [3.93, 2.266, -2.34],
      label: '拿起旅人的懷錶',
      reach: 2.39,
      width: 0.37,
      cue: 'pick',
      zones: ['cabin'],
      item: {
        object: travel.root,
        workId: 'horology',
        prepare: () => travel.update(true, 0),
        title: '旅人的懷錶',
        description:
          '指針在木屋裡嘀嗒作響。這是「時光之心」的旅行版，兩面的錶蓋都已打開，翻面能看到六組齒輪。',
      },
    },
  ]
  return {
    encounters,
    pin: travel.pin,
    update(time: number, dt: number, camera: T.Camera, visible: boolean) {
      key.rotation.x = state.lights ? 0.26 : -0.26
      switchLight.emissiveIntensity = state.lights ? 1.2 : 0.16
      furnishings.visible = visible
      const near = visible && camera.position.distanceToSquared(travel.root.position) < 100
      travel.update(near, dt)?.update(time, 0)
    },
  }
}
