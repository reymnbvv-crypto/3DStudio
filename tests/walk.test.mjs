import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Walker, radius, touches } from '../src/explore/physics.ts'
import { wall, circle } from '../src/explore/world.ts'

const plane = () => ({ y: 0, material: 'stone' })
const world = (colliders = [], floor = plane) => ({
  start: { x: 0, y: 0, z: 0, yaw: 0 },
  limits: { minX: -10, maxX: 10, minZ: -10, maxZ: 10 },
  colliders,
  floor,
})
const keys = { forward: 0, right: 0, yaw: 0, sprint: false, crouch: false, speed: 1, bob: 0 }
const walk = (w, seconds, patch = {}, fps = 60) => {
  const input = { ...keys, ...patch }
  for (let i = 0; i < Math.round(seconds * fps); i++) w.step(1 / fps, input)
}

test('低幀率衝刺不穿過薄牆、旋轉門與圓柱，斜向碰牆可沿牆滑動', () => {
  const door = wall(-1, -0.01, 1, 0.01)
  door.rotation = Math.PI / 2
  door.x = 1.5
  assert.ok(touches(door, 1.5, 0, 0.84))
  assert.ok(!touches(door, 1.82, 0, 0.84))
  const p = new Walker(world([wall(-10, -1.01, 10, -1), door, circle(-2, 0, 0.14)]))
  walk(p, 1, { forward: 1, sprint: true, speed: 2 }, 5)
  assert.ok(p.feet.z >= -1 + radius && p.feet.z < -0.64)
  walk(p, 1, { forward: 1, right: 1, sprint: true }, 8)
  assert.ok(p.feet.x > 1.1 && p.feet.x <= 1.5 - radius)
  p.place(p.world.start)
  walk(p, 0.8, { right: -1, speed: 2, sprint: true }, 5)
  assert.ok(p.feet.x >= -2 + 0.14 + radius && p.feet.x < -1.4)
})
test('階梯可雙向通行，拒絕高牆與過陡的斜坡，斜向速度和不同更新率一致', () => {
  const stairs = new Walker(
    world([], (x) => ({
      y: Math.min(1.44, Math.floor(Math.max(0, x) * 2) * 0.18),
      stepped: true,
      material: 'wood',
    })),
  )
  walk(stairs, 2, { right: 1 }, 10)
  assert.ok(Math.abs(stairs.feet.y - 1.44) < 0.00001)
  walk(stairs, 2.1, { right: -1 })
  assert.equal(stairs.feet.y, 0)
  assert.ok(stairs.grounded)
  for (const floor of [
    (x) => ({ ...plane(), y: x > 1 ? 0.45 : 0, stepped: true }),
    (x) => ({ ...plane(), y: Math.max(0, x - 1) * 1.6 }),
  ]) {
    const w = new Walker(world([], floor))
    walk(w, 2, { right: 1 })
    assert.ok(w.feet.x < 1.05)
  }
  const distances = [5, 20, 60, 144].map((fps) => {
    const w = new Walker(world())
    walk(w, 1, { right: 1, forward: 1 }, fps)
    return Math.hypot(w.feet.x, w.feet.z)
  })
  assert.ok(Math.max(...distances) - Math.min(...distances) < 0.02 && Math.min(...distances) > 2.27)
})
test('跳躍受重力和樑底高度限制，低矮通道需蹲下且不會站穿天花板', () => {
  const w = new Walker(world([wall(1, -2, 2, 2, 1.28, 1.5)]))
  let steps = 0
  w.onStep = () => steps++
  walk(w, 1, { right: 1 })
  assert.ok(w.feet.x <= 1 - radius)
  walk(w, 0.68, { right: 1, crouch: true })
  assert.ok(w.feet.x > 1.2 && w.eye < 1.28)
  walk(w, 0.23)
  assert.equal(w.crouched, true)
  walk(w, 0.92, { right: 1 })
  assert.equal(w.crouched, false)
  w.jump()
  walk(w, 0.2)
  assert.ok(!w.grounded && w.feet.y > 0.4)
  walk(w, 0.6)
  assert.equal(w.feet.y, 0)
  assert.ok(w.grounded && steps >= 3)
  const ceiling = new Walker(world([wall(-2, -2, 2, 2, 2, 2.2)]))
  ceiling.jump()
  walk(ceiling, 0.09)
  assert.ok(ceiling.feet.y <= 0.22 + 0.000001)
  const low = new Walker(world([wall(0.57, -0.5, 1.66, 0.5, -0.02, 0.3)]))
  low.jump()
  walk(low, 0.5, { right: 1 })
  walk(low, 0.2)
  assert.ok(low.grounded && low.feet.y === 0.3)
})
test('跌落、無效存檔和被移動障礙擋住時回到安全位置', () => {
  const gate = wall(0.6, -1, 1.8, 1)
  let shut = false
  gate.enabled = () => shut
  const w = new Walker(world([gate], (x) => ({ ...plane(), y: x > 2 ? -20 : 0 })))
  assert.ok(!w.place({ x: 11, y: 0, z: 0 }))
  assert.ok(!w.place({ x: 0, y: 4, z: 0 }))
  assert.ok(!w.place({ x: 0, y: 0, z: NaN }))
  walk(w, 1, { right: 1 })
  walk(w, 1)
  assert.ok(w.grounded && w.feet.x > 1.9 && w.feet.x <= 2)
  w.place({ x: 1, y: 0, z: 0 })
  shut = true
  walk(w, 0.25)
  assert.equal(w.feet.x, 0)
  w.feet.y = NaN
  walk(w, 0.25)
  assert.ok(Number.isFinite(w.eye))
})

import { creekWorld, inDoorSwing } from '../src/works/creek/world.ts'
import { atriumWorld } from '../src/works/atrium/world.ts'

test('溪谷可由出生點走過橋、上三階、開門、進屋並在門口阻止關門', () => {
  const { world, updateDoor } = creekWorld()
  const player = new Walker(world)
  for (const { name, pose } of world.places) assert.ok(player.canStand(pose), name)
  const zones = []
  const move = (x, z, yaw) => {
    for (let i = 0; i < 440; i++) {
      const d = Math.hypot(x - player.feet.x, z - player.feet.z)
      if (d < 0.08) return
      player.step(1 / 60, { ...keys, forward: Math.min(1, d * 3), yaw })
      zones.push(player.floor.zone)
    }
    assert.fail('無法抵達目標 ' + JSON.stringify({ x, z, feet: player.feet }))
  }
  move(5.8, 2.8, -Math.PI / 2)
  walk(player, 0.24)
  assert.ok(zones.includes('bridge'))
  walk(player, 1.5, { forward: 1 })
  assert.ok(player.feet.z > 0.32 && player.feet.z < 0.54)
  assert.ok(!inDoorSwing(player.feet))
  updateDoor(0.7)
  walk(player, 0.1, { forward: 1 })
  assert.ok(player.feet.z > 0.31)
  updateDoor(1.54)
  walk(player, 0.22, { forward: 1 })
  assert.ok(inDoorSwing(player.feet))
  walk(player, 0.85, { forward: 1 })
  assert.equal(player.floor.zone, 'cabin')
  assert.ok(!inDoorSwing(player.feet))
  walk(player, 2, { right: -1 })
  assert.ok(player.feet.x > 4.48 && player.feet.x < 4.6)
})
test('藝廊可爬 22 階、站在二樓背面欄杆前、沿路下樓，一樓不會吸附到樓上', () => {
  const world = atriumWorld()
  const w = new Walker(world)
  for (const { name, pose } of world.places) assert.ok(w.canStand(pose), name)
  w.place(world.places[2].pose)
  walk(w, 4.28, { forward: 1 }, 7)
  assert.equal(w.floor.zone, 'gallery')
  assert.equal(w.feet.y, 3.96)
  walk(w, 2, { right: -1 }, 12)
  walk(w, 1, { forward: -1 }, 8)
  assert.ok(w.feet.z < -4.9 && w.feet.y === 3.96)
  w.place(world.places[2].pose)
  walk(w, 4.2, { forward: 1 }, 30)
  walk(w, 4.3, { forward: -1 }, 15)
  assert.equal(w.feet.y, 0)
  assert.ok(w.feet.z > 3.42)
  assert.ok(w.place({ x: 0, y: 0, z: -6 }))
  walk(w, 0.5, { right: 1 })
  assert.equal(w.feet.y, 0)
})

import { closest } from '../src/explore/encounters.ts'

test('互動依視角、距離、區域和遮擋判定，薄牆、轉動門與柱體不會漏判', () => {
  const screen = wall(-1, -0.931, 1, -0.929, 0, 2)
  const model = circle(0, -2, 0.25, 0, 1.85)
  const w = world([screen, model])
  const task = { id: 'button', at: [0, 1.5, -2], reach: 2.2, width: 0.25, zones: ['room'] }
  w.encounters = [task]
  const focus = (zone = 'room', x = 0, y = 1.5, z = 0, yaw = 0) =>
    closest(w, { x, y, z }, { x: Math.sin(yaw), y: 0, z: -Math.cos(yaw) }, zone)
  assert.equal(focus(), undefined)
  screen.enabled = () => false
  assert.equal(focus(), task)
  assert.equal(focus('outside'), undefined)
  assert.equal(focus('room', 0, 1.5, 2), undefined)
  assert.equal(focus('room', 0, 1.5, 0, Math.PI), undefined)
  screen.enabled = () => true
  screen.rotation = 0.7
  assert.equal(focus(), undefined)
  screen.top = 1.3
  assert.equal(focus(), task)
  w.colliders.push(circle(0, -0.93, 0.008, 1.4, 2))
  assert.equal(focus(), undefined)
  w.colliders.length = 0
  const next = { ...task, id: 'near', at: [0.04, 1.5, -0.85] }
  w.encounters.push(next)
  assert.equal(focus(), next)
})

import { checkWorld } from '../src/explore/check.ts'

test('新增作品時攔截被遮擋的鏡位、無效的碰撞範圍和遺失的互動', () => {
  const world = atriumWorld()
  const art = { world, actions: [{ id: 'spin' }] }
  const spot = { id: 'spin', at: [0, 1, 0], width: 0.5, reach: 3 }
  world.encounters = [spot, { ...spot, id: 'study', item: {} }]
  assert.ok(checkWorld(art).canStand(world.start))
  assert.throws(() => checkWorld({}), /缺少 world/)
  assert.throws(() => checkWorld({ ...art, actions: [] }), /spin/)
  world.places.push({ name: '壞鏡位', pose: { x: 0, y: 0, z: 0, yaw: 0 } })
  assert.throws(() => checkWorld(art), /壞鏡位/)
  world.places.pop()
  world.colliders.push(circle(1, 2, -0.3))
  assert.throws(() => checkWorld(art), /碰撞體/)
  world.colliders.pop()
  world.discoveries.push({ id: 'no', title: '消失的角落', action: 'oops' })
  assert.throws(() => checkWorld(art), /消失的角落/)
})
