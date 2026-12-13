import * as T from 'three'
import { sunlight } from '../../engine/art'
import type { Build, View } from '../../engine/artwork'
import { cabin } from './cabin'
import { grove, maples, undergrowth } from './grove'
import { horizon } from './sky'
import { terrain } from './terrain'
import { water } from './water'

const build: Build = (ctx) => {
  const { scene, report } = ctx
  report(0.17, '鋪設溪谷')
  const dust = horizon(scene)
  scene.add(new T.HemisphereLight('#cbdeff', '#9a8166', 1.03))
  const sun = sunlight(scene, [-21, 17, 6], '#ffb867', 3.17, 21, [1, 0, -1])
  terrain(scene)
  const creek = water(ctx)
  report(0.35, '搭建木屋')
  const hut = cabin(scene)
  report(0.53, '栽植杉林')
  grove(scene)
  maples(scene)
  const density = undergrowth(scene)
  const overview: View = { name: '溪畔暮色', eye: [-0.4, 2.05, 15.2], at: [1.43, 2.72, -1], fov: 42 }
  const bridge: View = { name: '過橋', eye: [-5.26, 2.24, 3.48], at: [5.8, 2.73, 0.31], fov: 53 }
  const door: View = { name: '木屋門前', eye: [5.23, 2.44, 4.36], at: [5.8, 2.6, 0], fov: 53 }
  const state = hut.state
  return {
    views: [
      overview,
      bridge,
      door,
      { name: '林間俯瞰', eye: [-3.57, 11.59, 12.28], at: [1.8, 1.96, -2], fov: 50 },
    ],
    cover: { ...overview, eye: [-3.38, 2.36, 9.4], at: [3.51, 2.67, -0.8], fov: 40 },
    hero: { ...overview, eye: [-0.4, 2.68, 16.6], at: [0.42, 2.86, 0], fov: 31 },
    minDistance: 0.35,
    maxDistance: 39,
    near: 0.05,
    far: 265,
    speed: 4.2,
    detail: (level) => {
      creek.resize(level === 'photo' ? 1536 : level === 'low' ? 416 : 896)
      density(level === 'low' ? 0.55 : 1)
    },
    actions: [
      {
        id: 'door',
        label: '木屋門',
        object: hut.door,
        run: () => {
          state.door = !state.door
        },
        active: () => state.door,
        focus: door,
      },
      {
        id: 'lights',
        label: '暮光燈火',
        object: hut.lights,
        run: () => {
          state.lights = !state.lights
          creek.invalidate()
        },
        active: () => state.lights,
      },
    ],
    tick: ({ dt, time }) => {
      const last = hut.door.rotation.y
      hut.update(dt)
      dust(time)
      creek.animate(time)
      if (Math.abs(last - hut.door.rotation.y) > 0.002) {
        creek.invalidate()
        sun.shadow.needsUpdate = true
      }
    },
    state: (freeze) => ({ ...state, ...(freeze && { doorAngle: hut.door.rotation.y }) }),
    restore: (s) => {
      state.door = Boolean(s.door)
      state.lights = s.lights !== false
      hut.update(0, true)
      if (typeof s.doorAngle === 'number') hut.door.rotation.y = s.doorAngle
      creek.invalidate()
      sun.shadow.needsUpdate = true
    },
  }
}
export default build
