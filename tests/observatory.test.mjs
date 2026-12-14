import { test } from 'node:test'
import assert from 'node:assert/strict'
import { site, footpath } from '../src/works/observatory/site.ts'
import { Walker } from '../src/explore/physics.ts'

const directions = { north: 0, east: -Math.PI / 2, west: Math.PI / 2, south: Math.PI }
const build = () => {
  const doors = { entry: 0, terrace: 0 },
    world = site(doors),
    walker = new Walker(world)
  const walk = (direction, target, expectBlock = false) => {
    const yaw = directions[direction]
    const axis = ['north', 'south'].includes(direction) ? 'z' : 'x'
    const sign = ['north', 'west'].includes(direction) ? -1 : 1
    const input = { right: 0, forward: 1, yaw, sprint: true, crouch: false, speed: 1, bob: 0 }
    const distance = () => (target - walker.feet[axis]) * sign
    for (let i = 0; i < 700 && distance() > 0.02; i++) walker.step(1 / 60, input)
    walker.stop()
    assert.equal(
      distance() > 0.1,
      expectBlock,
      direction + ' to ' + target + ' from ' + JSON.stringify(walker.feet),
    )
    return walker.floor.zone
  }
  return { world, walker, doors, walk }
}
test('天文台各個地點可站立，從林道穿過正門、進研究室、到落日露台', () => {
  const { world, walker, doors, walk } = build()
  assert.ok(world.places.every((p) => walker.canStand(p.pose)))
  assert.equal(walker.feet.y, footpath(30))
  assert.equal(walk('north', 12), '星盤庭院')
  assert.equal(walk('north', 3, true), '門廊')
  assert.equal(walker.feet.y, 1)
  doors.entry = 0.08
  walk('north', 3, true)
  doors.entry = 1
  assert.equal(walk('north', -0.22), '接待大廳')
  walk('west', -4.63)
  assert.equal(walk('north', -4.18), '研究室')
  walk('south', -0.37)
  walk('east', 0.34)
  walk('north', -4.22)
  walk('east', 1.8)
  walk('north', -12, true)
  doors.terrace = 1
  assert.equal(walk('north', -12), '落日露台')
  walk('north', -14.7, true)
})
test('天文台實際跑上二十階，從東側開口進入圓頂，並沿原路下樓', () => {
  const { walker, doors, walk } = build()
  doors.entry = 1
  walk('north', 3.75)
  walk('east', 6.54)
  assert.equal(walk('north', -0.2), '觀測梯')
  assert.equal(walker.feet.y, 3.2)
  assert.equal(walk('north', -4.59), '環景平台')
  assert.equal(walker.feet.y, 5)
  assert.equal(walk('west', 0.1), '穹頂觀測室')
  walk('south', -2.15, true)
  walk('north', -4.56)
  walk('east', 6.55)
  assert.equal(walk('south', 3.79), '接待大廳')
  assert.equal(walker.feet.y, 1)
  walk('west', 0)
  assert.equal(walk('south', 19), '雲杉步道')
})
