import * as T from 'three'
import { ball, batch, box, cos, cyl, group, mat, mesh, pipe, sin, tau } from '../../engine/art'
import { gearRim, shaft, screw } from '../mechanics'
import { initialSeconds, pitch, trainLayout } from './train'
import { dialMap, lidMap, plateMap } from './engraving'

const metal = (color: string, roughness = 0.235) => mat(color, roughness, 0.91)
function disc(p: T.Object3D, m: T.Material, r: number, z: number, h = 0.012, x = 0, y = 0, n = 128) {
  const obj = cyl(p, m, r, h, x, y, z, n)
  obj.rotation.x = Math.PI / 2
  return obj
}
function ring(p: T.Object3D, m: T.Material, r: number, t: number, z: number, x = 0, y = 0, n = 128) {
  return mesh(p, new T.TorusGeometry(r, t, 10, n), m, x, y, z)
}
function wheel(
  p: T.Object3D,
  brass: T.Material,
  steel: T.Material,
  red: T.Material,
  x: number,
  y: number,
  z: number,
  r: number,
  teeth: number,
  spokes = 6,
  fitted = false,
) {
  const g = group(p, x, y, z)

  if (fitted) {
    const rim = gearRim(teeth, r, 0.014, r * 0.217, false)
      .rotateX(Math.PI / 2)
      .rotateZ(Math.PI / 2)
    mesh(g, rim, brass)
    ring(g, brass, r * 0.821, 0.002, 0.007, 0, 0, 64)
  } else {
    const band = new T.Shape()
    band.absarc(0, 0, r * 0.94, 0, tau, false)
    const hole = new T.Path()
    hole.absarc(0, 0, r * 0.77, 0, tau, true)
    band.holes.push(hole)
    const rim = new T.ExtrudeGeometry(band, {
      curveSegments: 32,
      depth: 0.008,
      bevelThickness: 0.0015,
      bevelSize: 0.001,
      bevelSegments: 1,
    })
    mesh(g, rim, brass, 0, 0, -0.004)
    ring(g, brass, r * 0.8, 0.002, 0.004, 0, 0, 64)
    for (let i = 0; i < teeth; i++) {
      const a = (i * tau) / teeth
      box(
        g,
        brass,
        r * 0.072,
        (r * 2.7) / teeth,
        0.008,
        r * 0.96 * cos(a),
        r * 0.96 * sin(a),
        0,
      ).rotation.z = a
    }
  }
  disc(g, brass, r * 0.24, 0, 0.012, 0, 0, 32)
  disc(g, steel, r * 0.16, 0.012, 0.008, 0, 0, 24)
  ball(g, red, r * 0.096, 0, 0, 0.015).scale.z = 0.55
  for (let i = 0; i < spokes; i++) {
    const a = (i * tau) / spokes
    box(g, brass, r * 0.65, r * 0.072, 0.007, r * 0.49 * cos(a), r * 0.49 * sin(a), 0).rotation.z = a
  }
  batch(g)
  return g
}
function hand(p: T.Object3D, m: T.Material, inlay: T.Material, length: number, width: number, z: number) {
  const h = group(p, 0, 0, z)
  const shape = new T.Shape()
  shape.moveTo(0, -0.12)
  shape.lineTo(-width * 0.42, -0.06)
  shape.lineTo(-width * 0.32, length * 0.46)
  shape.lineTo(-width, length * 0.6)
  shape.lineTo(0, length)
  shape.lineTo(width, length * 0.6)
  shape.lineTo(width * 0.32, length * 0.46)
  shape.lineTo(width * 0.42, -0.06)
  shape.closePath()
  mesh(
    h,
    new T.ExtrudeGeometry(shape, {
      depth: 0.006,
      bevelThickness: 0.002,
      bevelSize: 0.002,
      bevelSegments: 2,
    }),
    m,
  )
  box(h, inlay, 0.009, length * 0.53, 0.002, 0, length * 0.43, 0.009)
  return h
}

export function makeWatch(parent: T.Object3D, detail = true) {
  const gold = metal('#efb365'),
    light = metal('#ffda83', 0.21),
    bronze = metal('#a15823', 0.33)
  const steel = metal('#b4c4d0', 0.32),
    dark = metal('#222634', 0.37),
    ruby = mat('#8e1231', 0.15, 0.24)
  const glow = mat('#f9edca', 0.34, 0.2, { emissive: 0xa48038, emissiveIntensity: 0.3 })
  const body = group(parent)
  body.name = detail ? '時光之心' : '旅行懷錶'
  const resolution = detail ? 2048 : 512
  const outer = lidMap(true, resolution)
  const shell = group(body)
  shell.name = '錶殼與面盤'
  // 外殼、滾花與錶圈
  disc(shell, bronze, 0.994, 0, 0.253)
  for (const z of [-0.114, 0.114]) {
    ring(shell, light, 0.976, 0.033, z)
    ring(shell, gold, 0.984, 0.015, z * 0.69)
    ring(shell, gold, 0.907, 0.045, z * 1.22)
    ring(shell, bronze, 0.952, 0.008, z * 1.31)
    ring(shell, light, 0.86, 0.013, z * 1.38)
  }
  if (detail) {
    for (let i = 0; i < 260; i++) {
      const a = (i * tau) / 260
      const line = box(shell, gold, 0.011, 0.009, 0.126, 0.994 * sin(a), 0.994 * cos(a), 0)
      line.rotation.z = -a
      line.rotateX(0.22)
    }
    for (let i = 0; i < 144; i++) {
      const a = (tau * i) / 144
      ball(shell, light, 0.009, 0.954 * sin(a), 0.954 * cos(a), 0.164, 6)
    }
  }
  // 錶冠與吊環
  cyl(shell, gold, 0.081, 0.193, 0, 1.022, 0)
  for (const y of [1.01, 1.04, 1.11, 1.2]) cyl(shell, light, 0.092, 0.012, 0, y, 0)
  ball(shell, bronze, 0.11, 0, 1.159, 0).scale.y = 0.56
  for (let i = 0; i < 32; i++) {
    const a = (tau * i) / 32
    cyl(shell, light, 0.008, 0.066, 0.098 * cos(a), 1.158, 0.098 * sin(a), 6)
  }
  ring(shell, gold, 0.186, 0.026, 0, 0, 1.26, 64)
  ring(shell, light, 0.211, 0.008, 0, 0, 1.26, 64)
  // 錶盤與立體刻度
  const dial = mesh(
    shell,
    new T.CircleGeometry(0.856, 160),
    mat('white', 0.53, 0.18, { map: dialMap(resolution) }),
    0,
    0,
    0.145,
  )
  dial.castShadow = false
  for (let i = 0; i < 12; i++) {
    const a = (tau * i) / 12
    box(shell, light, 0.017, 0.064, 0.012, 0.788 * sin(a), 0.788 * cos(a), 0.153).rotation.z = -a
    ball(shell, glow, 0.011, 0.744 * sin(a), 0.744 * cos(a), 0.155, 8)
  }
  // 正面鏤空擺輪
  const slot = group(body, 0, -0.29, 0.154)
  disc(slot, dark, 0.167, 0)
  ring(slot, gold, 0.169, 0.011, 0.008, 0, 0, 80)
  ring(slot, light, 0.155, 0.004, 0.011, 0, 0, 80)
  const escapement = wheel(slot, gold, steel, ruby, 0.068, 0.033, 0.008, 0.081, 22)
  const balance = wheel(slot, light, steel, ruby, -0.027, -0.006, 0.021, 0.107, 0, 3)
  ring(balance, bronze, 0.066, 0.005, 0.005, 0, 0, 36)
  const coil = Array.from({ length: 160 }, (_, i): [number, number, number] => {
    const a = i * 0.26,
      r = 0.021 + i * 0.00025
    return [r * cos(a), r * sin(a), 0.007]
  })
  pipe(balance, steel, 0.0017, coil, 160, false, 4)
  for (let i = 0; i < 12; i++) {
    const a = (tau * i) / 12
    ball(balance, light, 0.006, 0.093 * cos(a), 0.093 * sin(a), 0.007, 6)
  }
  // 指針
  const hours = hand(body, gold, glow, 0.474, 0.04, 0.183)
  const minutes = hand(body, light, glow, 0.726, 0.029, 0.198)
  const seconds = group(body, 0, 0, 0.223)
  hours.name = '時針'
  minutes.name = '分針'
  seconds.name = '秒針'
  box(seconds, light, 0.008, 1.013, 0.004, 0, 0.272, 0)
  ring(seconds, light, 0.032, 0.005, 0, 0, -0.194, 24)
  disc(shell, gold, 0.061, 0.209, 0.048)
  disc(shell, bronze, 0.043, 0.237, 0.009)
  ball(shell, ruby, 0.026, 0, 0, 0.242).scale.z = 0.45
  if (detail) {
    const glass = mesh(
      body,
      new T.SphereGeometry(0.866, 96, 24, 0, tau, 0, Math.PI / 2),
      new T.MeshPhysicalMaterial({
        color: 0xabcde9,
        roughness: 0.09,
        metalness: 0.12,
        clearcoat: 1,
        transparent: true,
        opacity: 0.043,
        depthWrite: false,
      }),
      0,
      0,
      0.18,
    )
    glass.rotation.x = Math.PI / 2
    glass.scale.y = 0.102
    glass.castShadow = false
  }
  // 兩面嵌花錶蓋，前蓋開啟時內面朝外。
  const inlays = [dial.material]
  const hinge = group(body, -0.976, 0, 0.167)
  const lid = group(hinge, 0.976, 0, 0)
  disc(lid, gold, 0.967, 0.13, 0.062)
  for (const facing of [1, -1]) {
    const z = 0.13 + facing * 0.035
    ring(lid, light, 0.957, 0.019, z)
    ring(lid, bronze, 0.878, 0.019, z)
    ring(lid, light, 0.838, 0.009, z)
    const inset = mesh(
      lid,
      new T.CircleGeometry(0.873, 128),
      mat('white', 0.39, 0.46, { map: facing === 1 ? outer : lidMap(false, resolution) }),
      0,
      0,
      z + facing * 0.002,
    )
    if (facing === -1) {
      inset.rotation.y = Math.PI
      inlays.push(inset.material)
    }
  }
  if (detail) {
    for (let i = 0; i < 96; i++) {
      const a = (tau * i) / 96
      ball(lid, gold, 0.015, 0.918 * cos(a), 0.918 * sin(a), 0.097, 8).scale.y = 1.2
    }
  }
  for (const i of [-1, 0, 1]) cyl(hinge, i ? gold : bronze, 0.045, 0.127, 0, i * 0.13, 0)
  // 背面機芯與固定夾板
  const back = group(body)
  back.name = '背面機芯'
  back.rotation.y = Math.PI
  if (detail) {
    const plate = mesh(
      back,
      new T.CircleGeometry(0.813, 128),
      mat('white', 0.45, 0.63, { map: plateMap(trainLayout) }),
      0,
      0,
      0.144,
    )
    plate.name = '魚鱗紋底板'
    plate.castShadow = false
    ring(back, bronze, 0.663, 0.003, 0.147)
    ring(back, light, 0.715, 0.003, 0.147)
  }
  disc(back, dark, 0.867, 0.137)
  ring(back, light, 0.816, 0.009, 0.161)
  const bridges = group(back)
  bridges.name = '機芯夾板'
  const gears = trainLayout.map(({ x, y, teeth, angle, ratio, layer }, i) => {
    const g = wheel(back, gold, steel, ruby, x, y, 0.17, pitch * teeth, teeth, 6, true)
    g.name = '輪軸 ' + (i + 1) + ' · ' + teeth + ' 齒'
    const spindle = group(back, x, y, 0.141)
    spindle.rotation.x = Math.PI / 2
    if (detail) {
      disc(back, bronze, 0.035, 0.148, 0.006, x, y, 24)
      ring(back, light, 0.035, 0.003, 0.153, x, y, 28)
    }
    const travel = 0.19 * layer
    if (detail) {
      shaft(spindle, steel, bronze, 0.015, 0, travel / 2, 0, travel)
      screw(spindle, light, dark, 0.013, 0, travel, 0, i * 0.57)
      batch(spindle)
    }
    spindle.visible = false
    return { g, spindle, angle, ratio, travel }
  })
  if (detail) {
    for (let i = 0; i < 16; i++) {
      const a = (tau * (i + 0.5)) / 16
      const x = 0.759 * cos(a),
        y = 0.759 * sin(a)
      disc(back, bronze, 0.047, 0.155, 0.018, x, y, 24)
      disc(back, steel, 0.032, 0.172, 0.012, x, y, 24)
      box(back, dark, 0.051, 0.006, 0.004, x, y, 0.18).rotation.z = a
    }
    for (const [index, baseX, baseY, bendX, bendY] of [
      [0, -0.75, 0.08, -0.48, 0.32],
      [1, 0.14, 0.73, 0.13, 0.46],
      [3, 0.13, -0.747, 0.09, -0.445],
    ]) {
      const { x, y } = trainLayout[index]
      pipe(
        bridges,
        bronze,
        0.032,
        [
          [baseX, baseY, 0.205],
          [bendX, bendY, 0.205],
          [x, y, 0.205],
        ],
        24,
      ).scale.z = 0.97
      disc(bridges, light, 0.061, 0.218, 0.034, x, y, 48)
      ring(bridges, bronze, 0.051, 0.004, 0.235, x, y, 40)
      ball(bridges, ruby, 0.036, x, y, 0.236).scale.z = 0.5
      const head = group(bridges, baseX, baseY, 0.205)
      head.rotation.x = Math.PI / 2
      cyl(head, bronze, 0.045, 0.075, 0, -0.002, 0, 32)
      screw(head, steel, dark, 0.032, 0, 0.039, 0, index * 0.81)
    }
    batch(bridges)
  }
  function separate(amount: number) {
    const f = detail ? T.MathUtils.clamp(amount, 0, 1) : 0
    for (const part of gears) {
      part.g.position.z = 0.17 + part.travel * f
      part.spindle.visible = f > 0.001
      part.spindle.scale.y = f + 0.029 / part.travel
    }
    bridges.position.z = 0.755 * f
  }
  // 後蓋鉸鏈
  const rearHinge = group(body, 0.978, 0, -0.159)
  const rear = group(rearHinge, -0.978, 0, 0)
  disc(rear, bronze, 0.966, -0.139, 0.05)
  ring(rear, light, 0.937, 0.028, -0.153)
  const outside = mesh(
    rear,
    new T.CircleGeometry(0.911, 128),
    mat('white', 0.37, 0.69, { map: outer }),
    0,
    0,
    -0.166,
  )
  outside.rotation.y = Math.PI
  for (const i of [-1, 0, 1]) cyl(rearHinge, i ? light : bronze, 0.04, 0.098, 0, i * 0.1, 0)
  batch(shell)
  batch(lid)
  batch(back)
  batch(rear)
  const state = { front: true, rear: detail }
  const update = (time: number, dt: number, snap = false) => {
    const k = snap ? 1 : 1 - Math.exp(-dt * 6)
    hinge.rotation.y = T.MathUtils.lerp(hinge.rotation.y, state.front ? 2.5 : 0, k)
    rearHinge.rotation.y = T.MathUtils.lerp(rearHinge.rotation.y, state.rear ? 2.44 : 0, k)
    const t = initialSeconds + time
    seconds.rotation.z = (-t * tau) / 60
    minutes.rotation.z = (-t * tau) / 3600
    hours.rotation.z = (-t * tau) / 43200
    escapement.rotation.z = -Math.floor(time * 6) * 0.105
    balance.rotation.z = 0.73 * sin(time * 16)
    for (const { g, angle, ratio } of gears) g.rotation.z = angle + time * 0.23 * ratio
  }
  update(0, 0, true)
  return {
    body,
    hinge,
    rearHinge,
    state,
    update,
    separate,
    materials: { gold, light, bronze, steel, inlays },
  }
}
