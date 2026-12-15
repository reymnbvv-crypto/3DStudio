import {
  circle,
  wall,
  type World,
  type Floor,
  type Wall,
  type Pose,
  type Position,
  type Collider,
} from '../../explore/world.ts'
import { touches } from '../../explore/physics.ts'
import {
  cottage,
  shed,
  glasshouse,
  house,
  quay,
  ground,
  hill,
  tower,
  inDock,
  within,
  slope,
  path,
  tau,
  sin,
  cos,
  clamp,
  hypot,
  inCave,
  grotto,
  basins,
} from './island.ts'
import { doors, type Door, type Life } from './life.ts'
import { furniture, clothesLine } from './layout.ts'
import { edges } from './boundaries.ts'

export const spiral = { count: 32, steps: 25, turns: 4, rise: 0.18, start: 0.53, inner: 1.02, outer: 3.22 }
export const stride = tau / spiral.count
export const storey = spiral.steps * spiral.rise,
  summit = hill + storey * spiral.turns
export const railRadius = 4.53
export const roomRadius = 3.28
export const deckRadius = 4.68
export const atAngle = (angle: number, r: number) => ({
  x: tower.x + r * sin(angle),
  z: tower.z + r * cos(angle),
})
export const station = { ...atAngle(-0.557, 2.881), angle: -0.557 }
export function helicalFloor(x: number, z: number, feet: number): Floor {
  const r = hypot(x - tower.x, z - tower.z)
  if (r > 3.24 && feet > summit - 1.3)
    return { y: summit, material: 'stone', zone: '環形平台', blocked: r > deckRadius }
  if (r > 3.23) return { y: hill, material: 'stone', zone: '燈塔前庭' }
  const theta = (Math.atan2(x - tower.x, z - tower.z) + tau - spiral.start) % tau
  const step = Math.min(spiral.steps, Math.floor(theta / stride) + 1)
  const offset = step * spiral.rise
  const level = Math.round((feet - hill - offset) / storey)
  let y = hill + level * storey + offset
  if (level < 0) y = hill
  if (level >= spiral.turns) y = summit
  const top = y >= summit
  const zone = top
    ? r > roomRadius
      ? '環形平台'
      : '燈室'
    : y <= hill
      ? '塔底儲藏室'
      : step === spiral.steps
        ? (['水泵層', '通訊層', '值班層'][level] ?? '螺旋梯')
        : '螺旋梯'
  return {
    y,
    stepped: true,
    material: 'stone',
    ceiling: top
      ? summit + 3.87
      : level < 0
        ? hill + offset - 0.13
        : Math.min(summit + 3.87, y + storey - 0.14),
    zone,
  }
}
// 漲潮後不再讓人走進洞口。先前沿反光鈕進入的人仍可涉水循原路離開。
export const highWater = 0.261
function crossing(x: number, z: number) {
  return x > -42.15 && x < -37.759 && z > -4.48 && z < 3.932
}
export function floor(x: number, z: number, feet: number, tide: number, retreat = false): Floor {
  if (inDock(x, z)) return { y: quay, material: 'wood', zone: '南碼頭', stepped: true }
  if (within(cottage, x, z))
    return {
      y: house,
      material: 'wood',
      stepped: true,
      ceiling: house + 3.06,
      zone:
        z < 1
          ? x < -10.67
            ? '廚房'
            : x < -8
              ? '書房'
              : x < -2
                ? '臥室'
                : '盥洗間'
          : x < -8
            ? '廚房'
            : '起居室',
    }
  if (Math.abs(x + 6) < 2.3 && z >= 6.5 && z < 8.8)
    return { y: house - 0.08, material: 'stone', stepped: true, zone: '前廊' }
  if (within(shed, x, z))
    return { y: house, material: 'wood', zone: '工具間', stepped: true, ceiling: house + 2.68 }
  if (within(glasshouse, x, z))
    return { y: house, material: 'stone', zone: '溫室', stepped: true, ceiling: house + 2.64 }
  if (hypot(x - tower.x, z - tower.z) < deckRadius + 0.25) return helicalFloor(x, z, feet)
  const y = ground(x, z)
  const beach = y < 1.86
  const rock = slope(x, z) > 0.78
  const track = path(x, z) < 1.25
  const cave = inCave(x, z)
  const flooded =
    y < tide ||
    (beach && x < 0 && basins.some((b) => y < b.y && hypot((x - b.x) / b.w, (z - b.z) / b.d) < 1))
  const escape = retreat && crossing(x, z)
  return {
    y,
    material: flooded ? 'water' : rock || beach || track ? 'stone' : 'soil',
    ceiling: cave ? 2.71 : undefined,
    blocked:
      (escape ? y < tide - 0.76 : (cave && tide > highWater) || y < tide - 0.19) || slope(x, z) > 1.08,
    zone: cave
      ? '海蝕洞'
      : beach
        ? x < -18
          ? '西岸潮池'
          : '卵石灘'
        : x > 14 && z > -5 && z < 8
          ? '菜園'
          : z < -24
            ? '北崖'
            : z > 15
              ? '南坡小徑'
              : z < -6
                ? '石牆坡道'
                : x < -13
                  ? '西側露台'
                  : '守塔人小院',
  }
}
export const portals: Record<
  Door,
  { name: string; x: number; y: number; z: number; w: number; inward?: boolean }
> = {
  front: { name: '小屋紅門', x: -6, y: house, z: 6.5, w: 1.38, inward: true },
  study: { name: '書房門', x: -9.58, y: house, z: 1, w: 1.13, inward: true },
  bedroom: { name: '臥室門', x: -5.17, y: house, z: 1, w: 1.15, inward: true },
  bath: { name: '盥洗間門', x: -0.6, y: house, z: 1, w: 1.12, inward: true },
  shed: { name: '工具間門', x: 6, y: house, z: 13.25, w: 1.35, inward: true },
  glasshouse: { name: '溫室門', x: 11, y: house, z: 3.25, w: 1.26, inward: true },
  tower: { name: '塔門', x: 6, y: hill, z: tower.z + 3.61, w: 1.66 },
  balcony: { name: '平台門', x: 6, y: summit, z: tower.z + roomRadius, w: 1.41 },
}
export function doorAngle(id: Door, t: number) {
  return id === 'balcony' ? -t * 0.61 : t * (portals[id].inward ? 1 : -1) * 1.51
}
export const leafWidth = (id: Door) => portals[id].w / (id === 'tower' ? 2 : 1)
export function doorCenter(id: Door, t: number, side = 1) {
  const { x, z, w } = portals[id],
    a = doorAngle(id, t)
  return id === 'balcony'
    ? atAngle(a, roomRadius + 0.148)
    : { x: x + side * 0.5 * (leafWidth(id) * cos(a) - w), z: z - leafWidth(id) * 0.5 * sin(a) }
}
export function doorShape(id: Door, t: number, collider: Wall, side = 1) {
  const center = doorCenter(id, t, side)
  collider.rotation = doorAngle(id, t) * side
  collider.x = center.x
  collider.z = center.z
  return collider
}
export function doorHandle(id: Door, t: number): [number, number, number] {
  const { x, z } = doorCenter(id, t),
    { y } = portals[id],
    a = doorAngle(id, t),
    w = leafWidth(id)
  return [x + (w / 2 - 0.13) * cos(a), y + 1.07, z - (w / 2 - 0.13) * sin(a)]
}
export function arcCollider(r: number, a: number, b: number, bottom: number, top: number, width: number) {
  const mid = (a + b) / 2
  const p = atAngle(mid, r * cos((b - a) * 0.5))
  const half = r * sin((b - a) * 0.5)
  const c = wall(p.x - half, p.z - width / 2, p.x + half, p.z + width / 2, bottom, top)
  c.rotation = mid
  return c
}
export function barriers(colliders: Collider[]) {
  function edges(x: number, z: number, w: number, d: number, y: number, entry: Door) {
    const door = portals[entry]
    colliders.push(
      wall(x - w / 2, z - d / 2 - 0.1, x + w / 2, z - d / 2 + 0.1, y - 0.3, y + 3.35),
      wall(x - w / 2, z + d / 2 - 0.11, door.x - door.w / 2, z + d / 2 + 0.11, y - 0.3, y + 3.35),
      wall(door.x + door.w / 2, z + d / 2 - 0.11, x + w / 2, z + d / 2 + 0.11, y - 0.3, y + 3.35),
    )
    for (const k of [-1, 1])
      colliders.push(
        wall(x + (k * w) / 2 - 0.12, z - d / 2, x + (k * w) / 2 + 0.12, z + d / 2, y - 0.3, y + 3.35),
      )
  }
  for (const [r, key] of [
    [cottage, 'front'],
    [shed, 'shed'],
    [glasshouse, 'glasshouse'],
  ] as const)
    edges(r.x, r.z, r.w, r.d, house, key)
  let left = -10.67
  for (const key of ['study', 'bedroom', 'bath'] as const) {
    const p = portals[key]
    colliders.push(wall(left, 0.917, p.x - p.w / 2, 1.083, house - 0.1, house + 3.2))
    left = p.x + p.w / 2
  }
  colliders.push(wall(left, 0.917, 1, 1.083, house - 0.1, house + 3.2))
  for (const x of [-10.67, -8, -2])
    colliders.push(wall(x - 0.08, -2.5, x + 0.08, 1, house - 0.1, house + 3.2))
  for (const x of [-8.04, -3.96]) colliders.push(circle(x, 8.47, 0.105, 10, 13))
  const { x, lip, end: back, width } = grotto
  for (const k of [-1, 1]) {
    const cx = x + (width + 1.123) * k
    colliders.push(wall(cx - 1.123, back, cx + 1.123, lip + 0.386, -1.3, 6.7))
  }
  colliders.push(wall(x - 3.751, back - 1.93, x + 3.751, back, -1, 6.87))
  for (const x of [-1, 1]) {
    colliders.push(wall(x * 1.56 - 0.08, 55.4, x * 1.56 + 0.08, 66.9, 1.3, 2.46))
    for (let i = 6; i < 10; i++)
      colliders.push(circle(x * 4.94, 55.6 + i * 2.21, 0.17, quay - 1, quay + 0.72))
  }
  colliders.push(
    wall(-1.62, 67, -0.67, 68.38, quay, quay + 0.49),
    wall(0.92, 68.31, 1.43, 68.74, quay, quay + 0.45),
    wall(0.53, 68.75, 1.32, 69.2, quay, quay + 0.39),
    wall(0.71, 65.43, 1.64, 66.6, quay, quay + 0.417),
  )
  for (let i = 0; i < 40; i++) {
    const a = (i * tau) / 40,
      b = ((i + 1) * tau) / 40
    if (i >= 2 && i < 38) colliders.push(arcCollider(3.49, a, b, hill - 0.21, summit - 0.1, 0.43))
    else colliders.push(arcCollider(3.49, a, b, hill + 2.5, summit - 0.1, 0.43))
    if (i >= 2 && i < 38) colliders.push(arcCollider(roomRadius, a, b, summit - 0.08, summit + 3.8, 0.15))
    colliders.push(arcCollider(railRadius, a, b, summit - 0.05, summit + 1.14, 0.089))
  }
  colliders.push(circle(6, -34, 0.965, hill, summit + 3.9))
  for (let i = 0; i < 4; i++) {
    const { x, z, angle } = station
    const rack = wall(
      x - 0.582,
      z - 0.271,
      x + 0.582,
      z + 0.271,
      hill + i * storey - 0.021,
      hill + i * storey + 2.19,
    )
    rack.rotation = angle
    colliders.push(rack)
  }
  // 平台北側覆蓋最後一圈樓梯的前半部。落差處沿踏面邊界設欄杆。
  const a = spiral.start + 11 * stride
  const end = atAngle(a, 3.27),
    start = atAngle(a, 0.96)
  const gate = wall(
    (start.x + end.x) / 2 - 0.04,
    (start.z + end.z) / 2 - 1.185,
    (start.x + end.x) / 2 + 0.04,
    (start.z + end.z) / 2 + 1.185,
    summit - 0.12,
    summit + 1.16,
  )
  gate.rotation = a
  colliders.push(gate)
  for (const [door, r] of [
    ['tower', 3.59],
    ['balcony', roomRadius],
  ] as const) {
    const port = portals[door]
    for (const k of [-1, 1]) {
      const x = 6 + k * (port.w / 2 + 0.085)
      colliders.push(
        wall(x - 0.106, -34 + r - 0.27, x + 0.106, -34 + r + 0.12, port.y - 0.05, port.y + 2.53),
      )
    }
  }
}
export function aim(x: number, y: number, z: number, tx: number, ty: number, tz: number): Pose {
  return {
    x,
    y,
    z,
    yaw: Math.atan2(x - tx, z - tz),
    pitch: Math.atan2(ty - y - 1.62, hypot(x - tx, z - tz)),
  }
}
export function site(l: Life, water: () => number) {
  const colliders: Collider[] = []
  barriers(colliders)
  furniture(colliders)
  const wash = wall(
    clothesLine.x - 2.54,
    clothesLine.z - 0.061,
    clothesLine.x + 2.536,
    clothesLine.z + 0.076,
    11.092,
    12.266,
  )
  wash.enabled = () => l.laundry
  colliders.push(wash)
  edges(colliders)
  const leaves = doors.map((id) => {
    const port = portals[id]
    let t = Number(l[id])
    const w = leafWidth(id)
    const slabs = (id === 'tower' ? [1, -1] : [1]).map((side) =>
      doorShape(id, t, wall(-w / 2, -0.047, w / 2, 0.047, port.y - 0.1, port.y + 2.34), side),
    )
    colliders.push(...slabs)
    const sync = (value: number) => {
      t = value
      slabs.forEach((slab, i) => doorShape(id, t, slab, i ? -1 : 1))
    }
    function step(dt: number, p?: Position) {
      const goal = Number(l[id])
      if (goal === t) return
      const start = t
      const next = clamp(t + Math.sign(goal - t) * dt * 1.44)
      for (let n = 1; n <= 12; n++) {
        sync(start + ((next - start) * n) / 12)
        if (p && slabs.some((slab) => touches(slab, p.x, p.y, p.z, 0.242))) {
          sync(start)
          l[id] = !l[id]
          return
        }
      }
    }
    return {
      id,
      slab: slabs[0],
      slabs,
      step,
      sync,
      get amount() {
        return t
      },
    }
  })
  const start = aim(0, quay, 70.8, -0.65, 2.31, 57.8)
  const world: World = {
    limits: { minX: -65, maxX: 65, minZ: -68, maxZ: 76.22 },
    start,
    colliders,
    floor: (x, z, y) => floor(x, z, y, water(), l.retreat),
    refuge: ({ x, z }) =>
      x < -18 && z < 20 ? { x: -32, y: ground(-32, 4), z: 4 } : { x: 0, y: ground(0, 53), z: 53 },
    places: [
      { name: '南碼頭', pose: start },
      { name: '紅門前廊', pose: aim(-6, house - 0.08, 8.32, -5.58, house + 1.1, 6.5) },
      {
        name: '西窗餐桌',
        pose: aim(-11.27, house, 3.93, -13, house + 1.46, 3.93),
        guard: () =>
          l.d1_door_unlocked
            ? undefined
            : l.key
              ? '先到前廊用紅牌鑰匙打開小屋。'
              : '紅門鎖著。紅牌鑰匙留在南碼頭的木箱上。',
      },
      { name: '北崖塔門', pose: aim(6, 19, -28.75, 6.57, 20.07, -30.39) },
      { name: '環形平台', pose: aim(6, summit, -30.23, -6, 11, 3) },
      { name: '溫室門前', pose: aim(11, 10, 5, 11.39, 11.36, 3.25) },
      { name: '工具間外', pose: aim(6, 10, 15, 6.53, 11.28, 13.25) },
      { name: '西岸潮池', pose: aim(-32, ground(-32, 4), 4, -39, 0, 5) },
    ],
    discoveries: [
      {
        id: 'quay',
        zone: '南碼頭',
        title: '繫纜樁旁',
        description: '石堤的背風面，幾只藍漆浮標曬得發白。',
      },
      { id: 'hearth', zone: '起居室', title: '爐火邊', description: '進門後把沾了海水的靴子留在門邊。' },
      {
        id: 'top',
        zone: '環形平台',
        title: '塔頂的小屋',
        description: '從上面看，屋頂斜向海風，煙囪向著島的另一頭。',
      },
      { id: 'pool', zone: '西岸潮池', title: '退潮時', description: '水退了，海藻中間留下許多小小的海。' },
      {
        id: 'seaCave',
        zone: '海蝕洞',
        title: '潮痕之下',
        description: '洞口釘了幾枚反光鈕。跟著它們往高處走，能回到小屋的西牆。',
      },
    ],
  }
  function trackCoast(p: Position) {
    l.retreat = crossing(p.x, p.z) && (water() <= highWater || l.retreat)
  }
  return { world, leaves, trackCoast }
}
export type Site = ReturnType<typeof site>
