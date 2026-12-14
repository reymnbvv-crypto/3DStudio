import type { Collider, Floor, Position, Surface, World } from './world.ts'

export const radius = 0.235
const standing = 1.78
const ducked = 1.12
const maxClimb = 0.275
const gravity = 18.6
const epsilon = 0.00001
const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v))
const approach = (v: number, next: number, rate: number, dt: number) =>
  next + (v - next) * Math.exp(-rate * dt)

export interface Motion {
  right: number
  forward: number
  yaw: number
  sprint: boolean
  crouch: boolean
  speed: number
  bob: number
}

/** 圓形腳印與旋轉盒、圓柱的接觸，採 Y 向重疊判斷多層空間。 */
export function touches(b: Collider, x: number, y: number, z: number, r = radius, height = standing) {
  if (y + height <= b.bottom + epsilon || y >= b.top - epsilon || (b.enabled && !b.enabled())) return false
  let dx = x - b.x,
    dz = z - b.z
  if (b.kind === 'circle') return dx * dx + dz * dz < (r + b.radius) ** 2
  if (b.rotation) {
    const c = Math.cos(b.rotation),
      s = Math.sin(b.rotation)
    const localX = c * dx - s * dz
    dz = s * dx + c * dz
    dx = localX
  }
  dx = Math.max(0, Math.abs(dx) - b.halfX)
  dz = Math.max(0, Math.abs(dz) - b.halfZ)
  return dx * dx + dz * dz < r * r
}
export function inside(world: World, x: number, z: number) {
  const { minX, maxX, minZ, maxZ } = world.limits
  return x >= minX + radius && x <= maxX - radius && z >= minZ + radius && z <= maxZ - radius
}
export function blocked(world: World, x: number, y: number, z: number, height: number) {
  for (const b of world.colliders) if (touches(b, x, y, z, radius, height)) return true
  return false
}
/** 從上方落到矮家具時，把其頂面當地面。同樣處理懸空樑柱的下緣。 */
function support(world: World, x: number, z: number, y: number): Floor {
  const terrain = world.floor(x, z, y)
  let bottom = terrain.y,
    ceiling = terrain.ceiling ?? Infinity
  for (const b of world.colliders) {
    const below = b.top <= y + epsilon && b.top > bottom
    const above = b.bottom >= y + ducked - epsilon && b.bottom < ceiling
    if (!(below || above) || !touches(b, x, b.bottom, z)) continue
    if (below) bottom = b.top
    if (above) ceiling = b.bottom
  }
  return bottom === terrain.y && ceiling === (terrain.ceiling ?? Infinity)
    ? terrain
    : { ...terrain, y: bottom, stepped: true, ceiling }
}
const bodyFits = (floor: Floor, y: number, height: number) =>
  y + height <= (floor.ceiling ?? Infinity) + epsilon

/** 固定上限的物理子步讓低 FPS 下的小幅落差、薄牆與欄杆保持有效。 */
export class Walker {
  readonly world: World
  readonly feet: Position = { x: 0, y: 0, z: 0 }
  readonly velocity: Position = { x: 0, y: 0, z: 0 }
  #safe: Position
  #ground: Floor
  #eyeY = 0
  #gait = 0
  #stride = 0
  #bob = 0
  #jumpBuffer = 0
  #coyote = 0
  grounded = true
  crouched = false
  onStep?: (material: Surface, force: number) => void
  onRecover?: () => void
  constructor(world: World) {
    this.world = world
    this.#ground = world.floor(world.start.x, world.start.z, world.start.y)
    this.#safe = { ...world.start }
    if (!this.place(world.start)) throw Error('作品的探索起點被遮擋，請檢查地面、碰撞和起點座標。')
  }
  get floor() {
    return this.#ground
  }
  get eye() {
    return this.#eyeY + this.#bob
  }
  get safe() {
    return { ...this.#safe }
  }
  get height() {
    return this.crouched ? ducked : standing
  }
  get moving() {
    return Math.hypot(this.velocity.x, this.velocity.z) > 0.04
  }
  stop() {
    this.velocity.x = this.velocity.y = this.velocity.z = 0
    this.#jumpBuffer = 0
    this.#stride = 0
    this.#gait = 0
    this.#bob = 0
  }
  canStand(p: Position) {
    const { x, y, z } = p
    if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(z) || !inside(this.world, x, z))
      return false
    const floor = support(this.world, x, z, y)
    return (
      !floor.blocked &&
      Number.isFinite(floor.y) &&
      Math.abs(floor.y - y) < 0.36 &&
      bodyFits(floor, floor.y, standing) &&
      !blocked(this.world, x, floor.y, z, standing)
    )
  }
  place(p: Position) {
    if (!this.canStand(p)) return false
    const { x, z } = p
    this.#ground = support(this.world, x, z, p.y)
    const y = this.#ground.y
    this.#safe = { x, y, z }
    Object.assign(this.feet, this.#safe)
    this.stop()
    this.#eyeY = y + standing - 0.16
    this.#coyote = 0.09
    this.crouched = false
    this.grounded = true
    return true
  }
  /** 門扇重新就位、家具移動或潮升時，先在相同樓層搜尋最近的乾燥空位。 */
  placeNearby(p: Position) {
    for (let j = 1; j <= 8; j++)
      for (let i = 0; i < 16; i++) {
        const a = (Math.PI * i) / 8
        if (this.place({ x: p.x + 0.2 * j * Math.cos(a), y: p.y, z: p.z + 0.2 * j * Math.sin(a) }))
          return true
      }
    return false
  }
  recover() {
    if (!this.place(this.#safe)) {
      const dry = this.world.refuge?.(this.#safe)
      if (!dry || !this.place(dry)) this.place(this.world.start)
    }
    this.onRecover?.()
  }
  jump() {
    this.#jumpBuffer = 0.14
  }
  /** 每次最多模擬 0.2 秒，避免切回分頁時累積長時間的移動。 */
  step(dt: number, input: Motion) {
    if (!Number.isFinite(dt) || dt <= 0) return
    const seconds = Math.min(dt, 0.2)
    const count = Math.ceil(seconds * 100)
    for (let i = 0; i < count; i++) this.#substep(seconds / count, input)
  }
  #tryMove(x: number, z: number, distance: number) {
    if (!inside(this.world, x, z)) return false
    const { feet, world } = this
    const floor = support(world, x, z, feet.y)
    if (floor.blocked || Number.isNaN(floor.y)) return false
    const dy = floor.y - feet.y
    if (dy > maxClimb + epsilon || (!this.grounded && dy > epsilon)) return false
    if (this.grounded && !floor.stepped && !this.#ground.stepped && dy > distance * 1.12 + epsilon)
      return false
    const y = Math.max(feet.y, floor.y)
    if (!bodyFits(floor, y, this.height) || blocked(world, x, y, z, this.height)) return false
    feet.x = x
    feet.z = z
    if (this.grounded && dy >= -maxClimb) feet.y = floor.y
    else if (dy < -maxClimb) this.grounded = false
    this.#ground = floor
    return true
  }
  #substep(dt: number, input: Motion) {
    const { feet: p, velocity: v, world } = this
    if (!Number.isFinite(p.x + p.y + p.z) || p.y < (world.fallLimit ?? -4)) {
      this.recover()
      return
    }
    this.#ground = support(world, p.x, p.z, p.y)
    if (this.#ground.blocked || blocked(world, p.x, p.y, p.z, this.height)) {
      this.recover()
      return
    }
    if (input.crouch) this.crouched = true
    else if (
      this.crouched &&
      bodyFits(this.#ground, p.y, standing) &&
      !blocked(world, p.x, p.y, p.z, standing)
    )
      this.crouched = false
    if (this.grounded) this.#coyote = 0.09
    else this.#coyote = Math.max(0, this.#coyote - dt)
    if (this.#jumpBuffer > 0 && this.#coyote > 0 && !this.crouched) {
      v.y = 4.53
      this.grounded = false
      this.#coyote = 0
      this.#jumpBuffer = 0
    }
    this.#jumpBuffer = Math.max(0, this.#jumpBuffer - dt)
    const c = Math.cos(input.yaw),
      s = Math.sin(input.yaw)
    const speed = clamp(input.speed, 0.5, 2) * (this.crouched ? 1.14 : input.sprint ? 4.65 : 2.48)
    const scale = speed / Math.max(1, Math.hypot(input.right, input.forward))
    const accel = this.grounded ? 18 : 5
    v.x = approach(v.x, (c * input.right - s * input.forward) * scale, accel, dt)
    v.z = approach(v.z, (-s * input.right - c * input.forward) * scale, accel, dt)
    if (Math.abs(v.x) < 0.003) v.x = 0
    if (Math.abs(v.z) < 0.003) v.z = 0
    const dx = v.x * dt,
      dz = v.z * dt,
      x = p.x,
      z = p.z
    if ((dx || dz) && !this.#tryMove(p.x + dx, p.z + dz, Math.hypot(dx, dz))) {
      if (dx && !this.#tryMove(p.x + dx, p.z, Math.abs(dx))) v.x = 0
      if (dz && !this.#tryMove(p.x, p.z + dz, Math.abs(dz))) v.z = 0
    }
    const floor = this.#ground
    if (p.y > floor.y + epsilon) this.grounded = false
    if (!this.grounded) {
      v.y -= gravity * dt
      const nextY = p.y + v.y * dt
      const ceiling = (floor.ceiling ?? Infinity) - this.height
      if (nextY > ceiling) {
        p.y = ceiling
        v.y = 0
      } else if (nextY <= floor.y) {
        if (v.y < -3) this.onStep?.(floor.material, 0.93)
        p.y = floor.y
        v.y = 0
        this.grounded = true
      } else if (blocked(world, p.x, nextY, p.z, this.height)) {
        v.y = 0
      } else p.y = nextY
    } else p.y = floor.y
    if (
      this.grounded &&
      Number.isFinite(p.y) &&
      p.y > (world.fallLimit ?? -4) + 0.4 &&
      (!this.crouched || this.canStand(p))
    ) {
      Object.assign(this.#safe, p)
    }
    const dist = Math.hypot(p.x - x, p.z - z)
    if (this.grounded && dist > 0) {
      const delta = dist / (this.crouched ? 0.53 : input.sprint ? 0.96 : 0.74)
      this.#gait += delta * Math.PI
      this.#stride += delta
      if (this.#stride >= 1) {
        this.onStep?.(floor.material, this.crouched ? 0.26 : input.sprint ? 1 : 0.62)
        this.#stride -= 1
      }
    }
    const sway = this.grounded && dist > 0 ? Math.sin(2 * this.#gait) * 0.022 * clamp(input.bob, 0, 1) : 0
    this.#bob = approach(this.#bob, sway, 22, dt)
    this.#eyeY = approach(this.#eyeY, p.y + this.height - 0.16, this.grounded ? 18 : 42, dt)
    this.#eyeY = Math.min(this.#eyeY, (floor.ceiling ?? Infinity) - 0.16)
  }
}
