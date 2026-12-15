import * as T from 'three'
import { ball, group, mat, mesh } from '../../engine/art'
import { contact, joinParts, type Craft } from './craft'
import { sin, cos, tau, smooth, mix } from './island'
import { socksFace } from './socksFace'
import { tabby } from './tabby'

// 每圈的起點在腹側。共用頂點緩衝，讓背脊、四肢、尾巴連續彎曲。
// 長軸由尾往頭、由肩往腳。前後層共用同一張毛皮，起身時毛紋跟著肌肉走。
function skin(p: T.Group, material: T.Material, rings: number, sides: number, rounded = false) {
  const count = rounded ? rings * 2 - 1 : rings
  const shape = new T.BufferGeometry()
  const pos = new T.BufferAttribute(new Float32Array(count * (sides + 1) * 3), 3)
  pos.setUsage(T.DynamicDrawUsage)
  const uv: number[] = [],
    faces: number[] = []
  const angles = Array.from({ length: sides + 1 }, (_, i) => ({
    x: sin(tau * (i / sides - 0.5)),
    y: cos(tau * (i / sides - 0.5)),
  }))
  for (let j = 0; j < count; j++)
    for (let i = 0; i <= sides; i++) {
      const n = j * (sides + 1) + i
      uv.push(i / sides, 1 - j / (count - 1))
      if (i && j) faces.push(n - sides - 2, n - 1, n, n - sides - 2, n, n - sides - 1)
    }
  shape.setIndex(faces)
  shape.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  shape.setAttribute('position', pos)
  shape.boundingSphere = new T.Sphere(new T.Vector3(0, 0.2, 0), 0.86)
  mesh(p, shape, material)
  const average = new T.Vector3()
  return {
    ring(j: number, x: number, y: number, z: number, width: number, radius: number, slope: number) {
      const dy = cos(slope) * radius,
        dz = -sin(slope) * radius
      for (let i = 0; i <= sides; i++) {
        const a = angles[i]
        pos.setXYZ((rounded ? 2 * j : j) * (sides + 1) + i, x + a.x * width, y + dy * a.y, z + dz * a.y)
      }
    },
    curve(j: number, center: T.Vector3, side: T.Vector3, up: T.Vector3, r: number) {
      for (let i = 0; i <= sides; i++) {
        const a = angles[i],
          b = a.x * r,
          d = a.y * r
        pos.setXYZ(
          j * (sides + 1) + i,
          center.x + side.x * b + up.x * d,
          center.y + side.y * b + up.y * d,
          center.z + side.z * b + up.z * d,
        )
      }
    },
    finish() {
      // 先補齊相鄰腿節間的中點，再收圓原先的轉角，避免抬掌和踏階時腕部摺成尖角。
      if (rounded) {
        const stride = 3 * (sides + 1)
        const a = pos.array
        for (let j = 1; j < count; j += 2)
          for (let i = j * stride; i < (j + 1) * stride; i++) a[i] = (a[i - stride] + a[i + stride]) / 2
        for (let j = 2; j < count - 1; j += 2)
          for (let i = j * stride; i < (j + 1) * stride; i++)
            a[i] = 0.48 * a[i] + 0.26 * (a[i - stride] + a[i + stride])
      }
      pos.needsUpdate = true
      shape.computeVertexNormals()
      // 展開 UV 的腹側接點共用光照法線。
      const normals = shape.attributes.normal
      for (let j = 0; j < count; j++) {
        const a = j * (sides + 1),
          b = a + sides
        average
          .set(
            normals.getX(a) + normals.getX(b),
            normals.getY(a) + normals.getY(b),
            normals.getZ(a) + normals.getZ(b),
          )
          .normalize()
        normals.setXYZ(a, average.x, average.y, average.z)
        normals.setXYZ(b, average.x, average.y, average.z)
      }
    },
  }
}

function tail(parent: T.Group, material: T.Material) {
  const rings = 29
  const fur = skin(parent, material, rings, 12)
  const nodes = Array.from({ length: 7 }, () => new T.Vector3())
  const path = new T.CatmullRomCurve3(nodes)
  const samples = Array.from({ length: rings }, () => new T.Vector3())
  const side = new T.Vector3(),
    tangent = new T.Vector3(),
    up = new T.Vector3()
  return (t: number, standing: number, pace: number) => {
    const wave = 0.5 * sin(3 * t) + 0.5 * sin(5.4 * t)
    const k = standing
    nodes[0].set(0, 0.146 + k * 0.093, -0.172 - 0.024 * k)
    nodes[1].set(-0.032, 0.114 + k * 0.119, -0.232 - 0.036 * k)
    nodes[2].set(-0.093 + k * 0.052, 0.054 + k * 0.157, -0.225 - 0.114 * k)
    nodes[3].set(-0.145 + k * 0.097, 0.029 + k * 0.171, -0.155 - 0.247 * k)
    nodes[4].set(-0.158 + k * 0.108, 0.025 + k * 0.209, -0.064 - 0.408 * k)
    nodes[5].set(-0.142 + k * 0.145 - 0.008 * wave, 0.023 + k * 0.266, 0.033 - 0.536 * k)
    nodes[6].set(
      -0.108 + k * 0.121 - 0.027 * wave,
      0.021 + k * 0.324 + 0.013 * (1 + wave),
      0.114 - 0.589 * k,
    )
    for (let i = 1; i < 7; i++) nodes[i].x += k * 0.062 * sin(t * 3 - i * 0.56 + pace) * (i / 6)
    for (let i = 0; i < rings; i++) path.getPoint(i / (rings - 1), samples[i])
    side.set(1, 0, 0)
    for (let i = 0; i < rings; i++) {
      tangent.subVectors(samples[Math.min(i + 1, rings - 1)], samples[Math.max(i - 1, 0)]).normalize()
      up.crossVectors(tangent, side).normalize()
      side.crossVectors(up, tangent).normalize()
      fur.curve(
        i,
        samples[i],
        side,
        up,
        (0.026 - (0.01 * i) / rings) * Math.sqrt(smooth(rings - 1, rings - 3, i)),
      )
    }
    fur.finish()
  }
}

function leg(parent: T.Group, m: Craft, material: T.Material, k: number, front: boolean, white: boolean) {
  const root = group(parent)
  const fur = skin(root, material, 10, 14, true)
  const foot = group(root)
  const imprint = contact(root, m, 0.14, 0.17, 0, 0, 0)
  foot.name = white ? '襪子・白前掌' : '貓掌'
  const toe = mat(white ? '#f5ecd8' : '#ae8d60')
  ball(foot, toe, 0.03, 0, 0.021, 0, 16).scale.set(0.896, 0.71, 1.284)
  for (let n = -1; n <= 1; n++) {
    ball(foot, toe, 0.012, n * 0.015, 0.013, 0.026 - n * n * 0.004, 12).scale.set(0.974, 1.071, 1.55)
  }
  joinParts(foot)
  return (standing: number, phase: number, speed: number, bob: number, step: number) => {
    const lift = speed * (0.062 * Math.max(0, sin(phase)) ** 1.26)
    const advance = -speed * 0.113 * cos(phase)
    const land = (front ? 0.118 : 0.009 - standing * 0.164) + advance
    const h = lift + step
    const x = k * (front ? 0.04 : 0.072 - 0.012 * standing)
    const drop = -Math.PI / 2
    if (front) {
      const base = 0.254 - standing * 0.039 + bob
      const shoulder = 0.082 + 0.041 * standing
      const elbow = mix(shoulder, land, 0.39) - 0.018 + lift * 0.45
      const joint = Math.max(h + 0.078, base * 0.617 + lift * 0.61)
      const wrist = land - 0.009 - 0.014 * speed
      fur.ring(0, x, base + 0.061, shoulder, 0.003, 0.004, drop)
      fur.ring(1, x, base + 0.039, shoulder, 0.032, 0.031, drop)
      fur.ring(2, x, base, shoulder, 0.037, 0.045, drop)
      fur.ring(3, x, (base + joint) * 0.5, mix(shoulder, elbow, 0.45), 0.034, 0.041, drop)
      fur.ring(4, x, joint, elbow, 0.028, 0.032, drop)
      fur.ring(5, x, mix(joint, 0.071 + h, 0.51), mix(elbow, wrist, 0.54), 0.023, 0.025, drop)
      fur.ring(6, x, h + 0.071, wrist, 0.019, 0.022, drop)
      fur.ring(7, x, h + 0.052, mix(wrist, land, 0.36), 0.019, 0.02, drop)
    } else {
      // 蹲著時後腿摺在腹側，足跟著地。奔走時膝蓋往前，飛節則向後折。
      const k = standing
      const hip = 0.157 + k * 0.074 + bob
      const back = -0.107 - k * 0.055
      const knee = mix(back, land, 0.44) + 0.065 + lift * 0.48
      const ankle = land - 0.076 + 0.036 * k - 0.019 * speed
      const joint = 0.086 + 0.074 * k + lift * 0.52 + bob
      const heel = h + 0.026 + 0.065 * k
      fur.ring(0, x * 0.45, hip + 0.059, back + 0.016, 0.004, 0.003, drop)
      fur.ring(1, x * 0.7, hip + 0.039, back + 0.01, 0.028, 0.047, drop)
      fur.ring(2, x * 0.94, hip, mix(back, knee, 0.17), 0.045, 0.08 - 0.017 * k, drop)
      fur.ring(3, x, mix(hip, joint, 0.55), mix(back, knee, 0.34), 0.055, 0.101 - 0.026 * k, drop)
      fur.ring(4, x, joint, mix(back, knee, 0.49), 0.054 - 0.01 * k, 0.104 - 0.049 * k, drop)
      fur.ring(
        5,
        x,
        mix(joint, heel, 0.53),
        mix(knee, ankle, 0.73),
        0.045 - 0.016 * k,
        0.094 - 0.05 * k,
        drop,
      )
      fur.ring(6, x, heel, ankle, 0.037 - 0.017 * k, 0.083 - 0.058 * k, drop)
      fur.ring(
        7,
        x,
        h + 0.007 + 0.052 * k,
        mix(ankle, land, 0.45),
        0.025 - 0.006 * k,
        0.056 - 0.035 * k,
        drop,
      )
    }
    fur.ring(8, x, h + 0.026, land - 0.005, 0.02, 0.021, drop)
    fur.ring(9, x, h + 0.018, land, 0.003, 0.004, drop)
    fur.finish()
    foot.position.set(x, h, land + 0.007)
    foot.rotation.x = (0.21 * lift) / 0.062
    imprint.position.set(x, step + 0.004, land + 0.011)
    imprint.scale.setScalar(1 - smooth(0, 0.062, lift))
  }
}
const spine = [
  // 坐下 y,z 及站立 y,z、左右半徑、背腹半徑
  [0.056, -0.182, 0.219, -0.245, 0.01, 0.01],
  [0.075, -0.157, 0.223, -0.229, 0.072, 0.068],
  [0.108, -0.128, 0.221, -0.191, 0.101, 0.092],
  [0.135, -0.098, 0.217, -0.154, 0.105, 0.108],
  [0.163, -0.079, 0.213, -0.104, 0.101, 0.109],
  [0.188, -0.061, 0.211, -0.056, 0.099, 0.106],
  [0.222, -0.036, 0.211, -0.007, 0.094, 0.11],
  [0.248, -0.008, 0.218, 0.045, 0.092, 0.112],
  [0.274, 0.025, 0.227, 0.091, 0.088, 0.108],
  [0.296, 0.048, 0.231, 0.128, 0.082, 0.099],
  [0.321, 0.069, 0.248, 0.159, 0.074, 0.087],
  [0.342, 0.082, 0.261, 0.192, 0.061, 0.071],
  [0.366, 0.091, 0.277, 0.208, 0.042, 0.055],
  [0.378, 0.105, 0.299, 0.235, 0.012, 0.014],
]

export function socksBody(parent: T.Group, m: Craft) {
  const coat = tabby()
  const torso = skin(parent, coat.body, spine.length, 28)
  const head = group(parent)
  const face = socksFace(head, coat.head)
  const paws = [
    leg(parent, m, coat.sock, 1, true, true),
    leg(parent, m, coat.leg, -1, true, false),
    leg(parent, m, coat.leg, 1, false, false),
    leg(parent, m, coat.leg, -1, false, false),
  ]
  const trail = tail(parent, coat.tail)
  const shadow = contact(parent, m, 0.545, 0.65, 0, 0, -0.024)
  return (
    t: number,
    standing: number,
    speed: number,
    phase: number,
    step: number,
    yaw: number,
    tilt: number,
    alert: number,
  ) => {
    const bob = 0.009 * cos(phase * 2) * speed
    const breath = 1 + 0.021 * sin(2.35 * t) + 0.004 * sin(4.23 * t)
    const roll = 0.013 * sin(phase) * speed
    for (let i = 0; i < spine.length; i++) {
      const [y, z, a, b, width, radius] = spine[i]
      const k = smooth(0, 7, i) * smooth(13, 8, i)
      const slope = mix(0.826, 0.01 + 0.38 * smooth(7, 13, i), standing)
      torso.ring(
        i,
        (roll * (i - 6)) / 7,
        mix(y, a, standing) + bob,
        mix(z, b, standing),
        width * (1 + k * (breath - 1)),
        radius * (1 + k * (breath - 1)),
        slope,
      )
    }
    torso.finish()
    head.position.set(
      roll,
      0.376 - 0.071 * standing + bob + 0.002 * sin(2.35 * t),
      0.107 + 0.127 * standing,
    )
    face(t, yaw, tilt, alert)
    for (const [i, paw] of paws.entries()) {
      const shift = i === 0 ? 0 : i === 1 ? Math.PI : i === 2 ? Math.PI * 1.31 : Math.PI * 0.31
      paw(standing, phase + shift, speed, bob, i < 2 ? -step : step)
    }
    shadow.scale.y = 1 + standing * 0.47
    shadow.position.y = 0.005 + step
    trail(t, standing, speed)
  }
}
