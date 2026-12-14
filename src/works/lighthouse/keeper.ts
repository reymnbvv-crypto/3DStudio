import * as T from 'three'
import { ball, beam, box, cyl, group, pipe } from '../../engine/art'
import type { XYZ } from '../../engine/artwork'
import { dye, joinParts, panel, ring, round, type Craft } from './craft'
import { clamp, cos, sin, smooth } from './island'
import type { Session } from './session'
import { touches } from '../../explore/physics'

type Gesture = 'reach' | 'pick' | 'drink' | 'write'
const down = new T.Vector3(0, -1, 0)
const forward = new T.Vector3(0, 0, -1)
const setLimb = (node: T.Object3D, start: T.Vector3, end: T.Vector3) => {
  const delta = end.clone().sub(start)
  node.position.copy(start)
  node.scale.y = delta.length() / 0.32
  node.quaternion.setFromUnitVectors(down, delta.normalize())
}

function boot(p: T.Object3D, m: Craft, side: number) {
  const g = group(p),
    leather = m.tint('#553c2b', 0.58),
    welt = m.tint('#8f6340')
  round(g, m.rubber, 0.123, 0.057, 0.291, 0, 0.045, -0.055, 0.026)
  round(g, welt, 0.124, 0.014, 0.288, 0, 0.075, -0.056, 0.007)
  round(g, leather, 0.124, 0.115, 0.278, 0, 0.121, -0.053, 0.052)
  round(g, leather, 0.125, 0.177, 0.151, 0, 0.182, 0.012, 0.044)
  round(g, m.dark, 0.117, 0.042, 0.154, 0, 0.242, 0.011, 0.018)
  for (let i = 0; i < 4; i++) {
    const z = -0.053 - i * 0.014,
      h = 0.217 - i * 0.015
    for (const k of [-1, 1]) {
      ball(g, m.bronze, 0.006, k * 0.035, h, z, 6)
      beam(g, welt, 0.003, [k * 0.035, h, z], [-k * 0.033, h - 0.017, z - 0.015], 0.003, 4)
    }
  }
  for (let i = 0; i < 3; i++)
    dye(
      cyl(g, m.cloth, 0.079 + i * 0.003, 0.029, 0, 0.234 + i * 0.026, 0.005, 12, 0.076 + i * 0.003),
      '#3c464c',
      0.21,
    ).rotation.x = side * sin(i * 3.7) * 0.08
  return joinParts(g)
}

function trousers(root: T.Group, m: Craft) {
  const thigh = group(root),
    shin = group(root)
  dye(cyl(thigh, m.cloth, 0.089, 0.32, 0, -0.16, 0, 16, 0.104), '#39484f', 0.16)
  dye(cyl(shin, m.cloth, 0.077, 0.332, 0, -0.16, 0, 16, 0.095), '#35414a', 0.26)
  dye(ball(shin, m.cloth, 0.1, 0, 0, 0, 16), '#39484f', 0.12)
  for (let i = 0; i < 4; i++) {
    dye(
      cyl(thigh, m.cloth, 0.099, 0.021, 0, -0.206 - 0.024 * i, 0, 16, 0.096),
      '#404f55',
      0.26,
    ).rotation.x = 0.1 * cos(i * 2.1)
  }
  joinParts(shin)
  joinParts(thigh)
  return { thigh, shin }
}

function glove(p: T.Object3D, m: Craft, side: number) {
  const hand = group(p),
    skin = m.tint('#c78962', 0.72),
    knuckle = m.tint('#bd7553'),
    nail = m.tint('#dea182', 0.49)
  // 手背朝上，左手、右手的拇指都朝人體中線。指骨長度分別設定。
  round(hand, skin, 0.089, 0.042, 0.096, 0, 0, -0.047, 0.019)
  const wrist = cyl(hand, skin, 0.031, 0.068, 0, 0, 0.009, 12, 0.035)
  wrist.rotation.x = -Math.PI / 2
  wrist.scale.z = 0.81
  const digits = [0.079, 0.087, 0.081, 0.065]
  for (let f = 0; f < 4; f++) {
    const x = side * (-0.033 + 0.022 * f),
      l = digits[f],
      r = 0.0111 - f * 0.00061
    const root: XYZ = [x, 0, -0.08 + 0.005 * Math.abs(f - 1)]
    const j1: XYZ = [x * 1.057, -0.005, root[2] - l * 0.48]
    const j2: XYZ = [x * 1.06, -0.017, root[2] - l * 0.76]
    const tip: XYZ = [x * 1.04, -0.033, root[2] - l * 0.87]
    beam(hand, skin, r, root, j1, r * 0.94)
    beam(hand, skin, r * 0.94, j1, j2, r * 0.79)
    beam(hand, skin, r * 0.8, j2, tip, r * 0.73)
    ball(hand, skin, r * 1.1, ...root, 8)
    ball(hand, knuckle, r * 0.99, ...j1, 8)
    ball(hand, skin, r * 0.86, ...j2, 8)
    ball(hand, skin, r * 0.72, ...tip, 8)
    const end = ball(hand, nail, r * 0.56, tip[0], tip[1] + 0.004, tip[2] - 0.006, 8)
    end.scale.set(0.87, 1.17, 0.32)
    end.rotation.x = 0.37
    beam(hand, skin, 0.0033, [x * 0.66, 0.019, -0.028], [x, 0.016, -0.071], 0.0028, 5)
  }
  const thumb: XYZ = [-0.069 * side, -0.012, -0.057]
  beam(hand, skin, 0.022, [-0.027 * side, -0.004, -0.027], thumb, 0.015, 10)
  ball(hand, skin, 0.0154, ...thumb, 10)
  beam(hand, skin, 0.015, thumb, [-0.072 * side, -0.025, -0.093], 0.012, 9)
  ball(hand, skin, 0.012, -0.072 * side, -0.025, -0.093, 10)
  ball(hand, nail, 0.007, -0.082 * side, -0.021, -0.087, 8).scale.set(0.28, 0.81, 1.27)
  return joinParts(hand)
}

/** 虎口貼著杯把，上方拇指壓住把沿，其餘四指從外側向內扣。 */
function grip(p: T.Object3D, m: Craft, k: number) {
  const g = group(p),
    skin = m.tint('#c78962', 0.72),
    crease = m.tint('#bd7553'),
    nail = m.tint('#dea182', 0.49)
  round(g, skin, 0.046, 0.086, 0.092, 0, 0, -0.043, 0.022)
  const wrist = cyl(g, skin, 0.032, 0.067, 0, 0, 0.01, 12, 0.035)
  wrist.rotation.x = -Math.PI / 2
  wrist.scale.x = 0.819
  for (let f = 0; f < 4; f++) {
    const r = 0.011 - f * 0.00059,
      y = 0.031 - f * 0.02,
      z = -0.074 + 0.002 * (2 - f) ** 2
    const a: XYZ = [0, y, z],
      b: XYZ = [-0.013 * k, y - 0.004, z - 0.029],
      c: XYZ = [-0.034 * k, y - 0.005, z - 0.032],
      d: XYZ = [-0.046 * k, y - 0.005, z - 0.015]
    beam(g, skin, r, a, b, r * 0.951)
    beam(g, skin, r * 0.951, b, c, r * 0.827)
    beam(g, skin, r * 0.827, c, d, r * 0.713)
    ball(g, skin, r * 1.04, ...a, 8)
    ball(g, crease, r, ...b, 8)
    ball(g, skin, r * 0.848, ...c, 8)
    ball(g, skin, r * 0.736, ...d, 8)
    beam(g, skin, 0.0031, [0.022 * k, y * 0.68, -0.03], [0.021 * k, y, -0.064], 0.0026, 6)
  }
  const j: XYZ = [-0.032 * k, 0.037, -0.043],
    t: XYZ = [-0.041 * k, 0.043, -0.077]
  beam(g, skin, 0.021, [-0.008 * k, 0.021, -0.023], j, 0.016, 10)
  ball(g, skin, 0.016, ...j, 10)
  beam(g, skin, 0.016, j, t, 0.013, 10)
  ball(g, skin, 0.013, ...t, 10)
  ball(g, nail, 0.008, t[0], t[1] + 0.011, t[2] + 0.003, 9).scale.set(0.861, 0.284, 1.221)
  return joinParts(g)
}
function arm(p: T.Object3D, m: Craft, side: number) {
  const upper = group(p),
    lower = group(p),
    hand = group(p)
  const fingers = glove(hand, m, side),
    closed = grip(hand, m, side)
  const navy = '#283946'
  dye(cyl(upper, m.cloth, 0.072, 0.34, 0, -0.16, 0, 12, 0.091), navy, 0.23)
  dye(cyl(lower, m.cloth, 0.054, 0.265, 0, -0.118, 0, 16, 0.077), navy, 0.14)
  dye(ball(lower, m.cloth, 0.073, 0, 0, 0, 12), navy)
  for (let j = 0; j < 5; j++) {
    const r = 0.056 + (4 - j) * 0.003
    dye(
      cyl(lower, m.cloth, r, 0.023, 0, -0.108 - j * 0.026, 0, 16, r + 0.006),
      '#233746',
      0.22,
    ).rotation.z = side * 0.069 * cos(j * 3.4)
  }
  const knit = '#465663'
  dye(cyl(lower, m.cloth, 0.042, 0.074, 0, -0.256, 0, 16, 0.056), knit, 0.14)
  for (let j = 0; j < 28; j++) {
    const a = (j * Math.PI) / 14
    beam(
      lower,
      m.tint('#354653'),
      0.0022,
      [0.055 * cos(a), -0.22, 0.055 * sin(a)],
      [0.042 * cos(a), -0.292, 0.042 * sin(a)],
      0.0016,
      4,
    )
  }
  if (side < 0) {
    panel(lower, m.cloth, '#645840', 0.049, 0.065, 0.009, 0, -0.165, -0.065).rotation.z = 0.08
    for (let i = 0; i < 6; i++) box(lower, m.cream, 0.003, 0.005, 0.001, -0.017 + i * 0.006, -0.193, -0.07)
    cyl(lower, m.dark, 0.042, 0.024, 0, -0.301, 0, 18)
    const dial = cyl(lower, m.brass, 0.023, 0.009, 0.009, -0.302, -0.042, 22)
    dial.rotation.x = Math.PI / 2
    cyl(lower, m.cream, 0.018, 0.01, 0.009, -0.302, -0.043, 20).rotation.x = Math.PI / 2
    box(lower, m.dark, 0.002, 0.015, 0.002, 0.008, -0.306, -0.049)
    box(lower, m.black, 0.014, 0.002, 0.002, 0.015, -0.302, -0.049)
  } else ring(lower, m.dark, 0.033, 0.003, 0, -0.3, 0)
  joinParts(upper)
  joinParts(lower)
  function pose(shoulder: T.Vector3, target: T.Vector3, hold: boolean, point: boolean) {
    const line = target.clone().sub(shoulder)
    const d = clamp(line.length(), 0.18, 0.65)
    line.normalize()
    const wrist = shoulder.clone().addScaledVector(line, d)
    const bend = new T.Vector3(0.85 * side, -1, 0.23)
    bend.addScaledVector(line, -bend.dot(line)).normalize()
    const elbow = shoulder
      .clone()
      .addScaledVector(line, d * 0.52)
      .addScaledVector(bend, Math.sqrt(Math.max(0, 0.329 ** 2 - (d * 0.5) ** 2)))
    setLimb(upper, shoulder, elbow)
    setLimb(lower, elbow, wrist)
    hand.position.copy(wrist)
    fingers.visible = !hold
    closed.visible = hold
    if (hold) hand.quaternion.identity()
    else {
      const dir = point ? line : wrist.clone().sub(elbow).normalize()
      hand.quaternion.setFromUnitVectors(forward, dir)
      hand.rotateZ(side * -0.46)
    }
  }
  return { pose, hand }
}

export function keeper(scene: T.Scene, m: Craft, sim: Session) {
  const root = group(scene)
  root.name = '守塔人・毛衣、袖補與綁帶短靴'
  const body = group(root)
  dye(cyl(body, m.cloth, 0.164, 0.58, 0, -0.36, 0.109, 16, 0.211), '#253744', 0.3).scale.z = 0.648
  for (let i = 0; i < 4; i++)
    dye(cyl(body, m.cloth, 0.176, 0.03, 0, -0.588 - i * 0.023, 0.104, 16, 0.178), '#34434b', 0.16).scale.z =
      0.67
  for (const k of [-1, 1]) {
    beam(body, m.dark, 0.004, [k * 0.017, -0.153, -0.027], [k * 0.017, -0.613, 0.001])
    panel(body, m.cloth, '#344650', 0.092, 0.119, 0.015, 0.087 * k, -0.471, 0.003, 0.11).rotation.y =
      -k * 0.366
    panel(body, m.cloth, '#465662', 0.096, 0.013, 0.017, 0.087 * k, -0.418, 0, 0.11).rotation.y = -k * 0.366
  }
  pipe(
    body,
    m.bronze,
    0.003,
    [
      [0.036, -0.444, -0.018],
      [0.071, -0.486, -0.019],
      [0.119, -0.42, 0.007],
    ],
    8,
  )
  joinParts(body)
  const moving = [-1, 1].map((k) => ({
    k,
    boot: boot(root, m, k),
    ...trousers(root, m),
    arm: arm(root, m, k),
  }))
  root.visible = false
  let action: { kind: Gesture; point: XYZ | (() => XYZ); t: number } | undefined
  let stride = 0,
    motion = 0,
    lastX = 0,
    lastZ = 0
  const heading = new T.Euler(0, 0, 0, 'YXZ')
  function use(point: XYZ | (() => XYZ), kind: Gesture = 'reach') {
    if (sim.player) action = { point, kind, t: 0 }
  }
  function hide() {
    root.visible = false
    action = undefined
    motion = 0
    lastX = lastZ = 0
  }
  function tick(
    frame: T.PerspectiveCamera,
    dt: number,
    held?: T.Object3D,
    pouring?: { left: T.Vector3; right: T.Vector3; amount: number },
    watering = 0,
  ) {
    const tour = sim.player
    if (!tour) {
      hide()
      return
    }
    const p = tour.player
    const { x, y, z } = p.feet
    const prev = root.visible
    const a = heading.setFromQuaternion(frame.quaternion, 'YXZ')
    root.position.set(x, y, z)
    root.rotation.y = a.y
    root.visible = true
    const eye = p.eye - y
    const dip = clamp((1.62 - eye) / 0.66)
    const d = Math.hypot(lastX - x, lastZ - z)
    const delta = dt > 0 ? dt : 1 / 60
    const speed = !prev || d > 0.85 ? 0 : clamp(d / (2.5 * delta))
    lastX = x
    lastZ = z
    if (d < 0.85) stride += d * 4.41
    motion += ((p.grounded ? speed : 0.12) - motion) * (1 - Math.exp(-delta * 16))
    body.position.y = eye
    const lean = smooth(0.61, 1.51, -a.x)
    body.position.z = 0.016 + lean * 0.076 + dip * 0.028
    body.rotation.x = 0.105 + 0.13 * dip
    const localPoint = action
      ? root.worldToLocal(
          new T.Vector3(...(typeof action.point === 'function' ? action.point() : action.point)),
        )
      : null
    const nearWall = (depth: number) => {
      const xx = x + 0.143 * cos(a.y) - depth * sin(a.y)
      const zz = z - 0.143 * sin(a.y) - depth * cos(a.y)
      return tour.world.colliders.some((b) => touches(b, xx, p.eye - 0.424, zz, 0.123, 0.318))
    }
    for (const { k, boot: shoe, thigh, shin, arm } of moving) {
      const swing = sin(stride) * motion * k
      const shoeX = k * (0.118 + 0.051 * dip)
      const shoeZ = -0.077 - 0.17 * swing + k * 0.035 - 0.019 * dip
      const lift = p.grounded ? Math.max(0, k * cos(stride)) * motion * 0.085 : 0.09
      shoe.position.set(shoeX, lift, shoeZ)
      shoe.rotation.z = k * 0.04
      shoe.rotation.y = -k * 0.132
      const knee = new T.Vector3(
        shoeX + 0.044 * k * dip,
        0.551 + lift * 0.6 - 0.058 * dip,
        shoeZ * 0.21 - 0.141 * dip - 0.048 * motion,
      )
      setLimb(thigh, new T.Vector3(k * 0.103, eye - 0.632 + 0.114 * dip, 0.116 + 0.14 * dip), knee)
      setLimb(shin, knee, new T.Vector3(shoeX, 0.211 + lift, shoeZ + 0.008))
      const shoulder = new T.Vector3(0.191 * k, eye - 0.232, 0.077 + lean * 0.078)
      const wrist = new T.Vector3(
        k * (0.255 + 0.026 * motion + 0.09 * dip),
        eye - 0.806 + 0.315 * dip,
        -0.029 + 0.18 * swing - 0.154 * dip,
      )
      const holding = !!held && k === 1
      if (holding) {
        const sip = action?.kind === 'drink' ? sin(Math.PI * action.t) : 0
        const fall = clamp(-a.x, -0.43, 1)
        const reach = nearWall(0.421) ? (nearWall(0.296) ? 0.114 : 0.229) : 0.377
        wrist.set(
          0.219 - 0.09 * sip,
          eye - 0.21 - 0.19 * fall + 0.134 * sip,
          -reach + 0.115 * sip + 0.02 * swing,
        )
        if (sim.life.pail) wrist.add(new T.Vector3(0.092 - 0.07 * watering, -0.074, -0.093 * watering))
      }
      const acting = !!action && action.kind !== 'drink' && k === (held && action.kind !== 'pick' ? -1 : 1)
      if (acting && action && localPoint) {
        const dir = localPoint.clone().sub(shoulder)
        const reach = Math.min(0.643, Math.max(0.21, dir.length() - 0.132))
        const blend = smooth(0, 0.264, action.t) * (1 - smooth(0.555, 1, action.t))
        wrist.lerp(shoulder.clone().addScaledVector(dir.normalize(), reach), blend)
        if (action.kind === 'write') wrist.x += sin(action.t * Math.PI) * 0.096
      }
      if (pouring) {
        const target = root.worldToLocal((k < 0 ? pouring.left : pouring.right).clone())
        wrist.lerp(target, pouring.amount)
      }
      arm.pose(shoulder, wrist, holding || (pouring?.amount ?? 0) > 0.75, acting)
      if (held && holding) {
        const angle = action?.kind === 'drink' ? 0.76 * sin(Math.PI * action.t) : 0
        arm.hand.rotation.set(angle, -0.57 * watering, 0.94 * watering, 'YXZ')
        held.rotation.set(angle, a.y - 0.57 * watering, 0.94 * watering, 'YXZ')
        const pt = sim.life.pail
          ? new T.Vector3(-0.205, -0.151, -0.084)
          : sim.life.carrying === 2
            ? new T.Vector3(-0.121, -0.127, -0.084)
            : new T.Vector3(-0.104, -0.056, -0.084)
        held.position.copy(arm.hand.localToWorld(pt))
      }
    }
    if (action) {
      action.t += dt / (action.kind === 'drink' ? 1.36 : 0.91)
      if (action.t >= 1 || tour.studio.paused) action = undefined
    }
  }
  return {
    tick,
    use,
    hide,
    grip: (out: T.Vector3) => moving[1].arm.hand.localToWorld(out.set(-0.052, -0.028, -0.074)),
  }
}
export type Keeper = ReturnType<typeof keeper>
