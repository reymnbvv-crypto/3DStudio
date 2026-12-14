import * as T from 'three'
import { beam } from '../../engine/beams'
import { group, sunlight } from '../../engine/art'
import { distances } from '../../engine/regions'
import type { Build, View } from '../../engine/artwork'
import { cabin } from './cabin'
import { grove, maples, undergrowth } from './grove'
import { horizon } from './sky'
import { terrain } from './terrain'
import { water } from './water'
import { creekWorld } from './world'
import { keepsakes } from './props'
import { circle } from '../../explore/world'

const build: Build = (ctx) => {
  const { scene, report } = ctx
  report(0.17, '鋪設溪谷')
  const dust = horizon(scene)
  scene.add(new T.HemisphereLight('#cbdeff', '#9a8166', 1.03))
  const sun = sunlight(scene, [-21, 17, 6], '#ffb867', 3.17, 21, [1, 0, -1])
  for (const [x, z, r] of [
    [-5.7, 5.75, 0.99],
    [-4.2, 7.3, 0.54],
    [-11.17, -1.2, 1.29],
  ]) {
    beam(scene, [x, 8.5, z], [x + 11.65, -0.56, z - 3.71], r, '#ffc46e', 0.057)
  }
  const landscape = group(scene)
  landscape.name = '兩岸山林'
  const lod = distances(ctx)
  const rocks = terrain(landscape, lod)
  const creek = water(ctx)
  report(0.35, '搭建木屋')
  const hut = cabin(scene)
  report(0.53, '栽植杉林')
  const trees = grove(landscape, lod)
  const trunks = maples(landscape, lod)
  const { world, updateDoor } = creekWorld([
    ...rocks,
    ...trees.map(({ x, y, z, h }) => circle(x, z, h * 0.017, y - 0.3, y + h)),
    ...trunks.map(([x, z, h]) => circle(x, z, h * 0.083, -1, h + 3)),
  ])
  const density = undergrowth(landscape)
  const overview: View = { name: '溪畔暮色', eye: [-0.4, 2.05, 15.2], at: [1.43, 2.72, -1], fov: 42 }
  const bridge: View = { name: '過橋', eye: [-5.26, 2.24, 3.48], at: [5.8, 2.73, 0.31], fov: 53 }
  const door: View = { name: '木屋門前', eye: [5.23, 2.44, 4.36], at: [5.8, 2.6, 0], fov: 53 }
  const state = hut.state
  const props = keepsakes(scene, state)
  world.encounters = props.encounters
  return {
    world,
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
    pinSections: props.pin,
    detail: (level) => {
      lod.detail(level)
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
    tick: ({ dt, time, camera }) => {
      const last = hut.door.rotation.y
      hut.update(dt)
      // 窗戶為不透光的彩繪玻璃。關門時可省去被遮蔽的室內物件及室外水面反射。
      const { x, y, z } = camera.position
      const open = hut.door.rotation.y > 0.001
      const inside = Math.abs(x - 5.8) < 2.82 && z > -5.56 && z < 0.16 && y >= 1.1 && y < 6.35
      const enclosed = inside && Math.abs(x - 5.8) < 2.56 && y > 1.28 && y < 3.85 && z < -0.17 && z > -5.29
      hut.decorate.visible = inside || open
      props.update(time, dt, camera, inside || open)
      updateDoor(hut.door.rotation.y)
      dust(time)
      const outside = open || !enclosed
      creek.animate(time, outside)
      const refresh = (outside && lod.update(camera)) || landscape.visible !== outside
      landscape.visible = outside
      if (refresh || Math.abs(last - hut.door.rotation.y) > 0.002) {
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
      updateDoor(hut.door.rotation.y)
      creek.invalidate()
      sun.shadow.needsUpdate = true
    },
  }
}
export default build
