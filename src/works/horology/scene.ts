import * as T from 'three'
import { batch, box, cyl, group, mat, mesh, paint, random, shadow, shadowMap, vec } from '../../engine/art'
import type { Build, View } from '../../engine/artwork'
import { stageLights } from './lighting'
import { movement } from './movement'
import { finishing } from './finishing'
import { makeWatch } from '../../models/watch/watch'

function plinth(parent: T.Object3D) {
  const brass = mat('#d9a463', 0.31, 0.92),
    ebony = mat('#151e24', 0.34, 0.3)
  const g = group(parent)
  for (const [r, h, y, m] of [
    [0.94, 0.068, -1.137, ebony],
    [0.89, 0.017, -1.09, brass],
    [0.85, 0.064, -1.05, ebony],
    [0.846, 0.008, -1.025, brass],
  ] as const) {
    cyl(g, m, r, h, 0, y, 0, 80).scale.z = 0.61
  }
  for (const s of [-1, 1]) {
    box(g, brass, 0.029, 0.146, 0.19, s * 0.342, -0.95, 0)
    box(g, ebony, 0.06, 0.06, 0.127, s * 0.342, -0.97, 0.113)
  }
  const ao = shadowMap()
  shadow(g, ao, 3, 1.95, 0, -1.167, -0.1, 0.95)
  shadow(g, ao, 5.75, 3.1, 0, -1.165, -0.43, 0.8)
  batch(g)
  return { base: g, stand: brass }
}
function chain(parent: T.Object3D) {
  const g = group(parent)
  const path = new T.CatmullRomCurve3(
    [
      [0.17, 1.34, -0.025],
      [0.38, 1.25, -0.18],
      [0.87, 0.67, -0.39],
      [1.15, -0.15, -0.42],
      [1.21, -1.11, -0.478],
      [1.6, -1.13, -0.23],
      [1.59, -1.13, 0.17],
      [0.8, -1.13, 0.83],
      [0.92, -1.13, 1.23],
      [1.81, -1.13, 1.51],
      [2.54, -1.13, 1.29],
    ].map(([x, y, z]) => vec(x, y, z)),
  )
  const links = new T.InstancedMesh(
    new T.TorusGeometry(0.034, 0.009, 7, 20),
    mat('#db9651', 0.29, 0.9),
    Math.floor(path.getLength() / 0.085),
  )
  const dummy = new T.Object3D()
  for (let i = 0; i < links.count; i++) {
    const u = i / (links.count - 1)
    dummy.position.copy(path.getPointAt(u))
    dummy.scale.x = 1.67
    dummy.quaternion.setFromUnitVectors(vec(1, 0, 0), path.getTangentAt(u))
    dummy.rotateX((Math.PI / 2) * i + 0.61)
    dummy.updateMatrix()
    links.setMatrixAt(i, dummy.matrix)
  }
  links.castShadow = true
  g.add(links)
  return { links: g, chain: links.material }
}
const build: Build = (ctx) => {
  const { scene } = ctx
  ctx.report(0.25, '雕刻錶盤')
  scene.background = new T.Color('#080e19')
  scene.fog = new T.FogExp2('#0a1120', 0.032)
  const lights = stageLights(ctx)
  const drive = movement()
  const watch = makeWatch(scene)
  watch.state.rear = false
  watch.update(0, 0, true)
  const { base, stand } = plinth(scene)
  const { links, chain: metal } = chain(scene)
  const look = finishing(watch, stand, metal)
  let separation = 0
  function spread(n: number) {
    separation = n
    links.visible = base.visible && n === 0
    if (n > 0) {
      watch.state.rear = true
      watch.rearHinge.rotation.y = 2.44
    }
    watch.separate(n * 0.01)
  }
  const map = paint(512, 512, (c, w, h) => {
    const rnd = random(45)
    c.fillStyle = '#1e3041'
    c.fillRect(0, 0, w, h)
    for (let i = 0; i < 76000; i++) {
      c.fillStyle = rnd() < 0.5 ? '#b4dcff22' : '#00000055'
      c.fillRect(rnd() * w, rnd() * h, 2, 1)
    }
  })
  map.repeat.setScalar(16)
  const floor = mesh(scene, new T.PlaneGeometry(30, 30), mat('#2e3844', 0.9, 0, { map }), 0, -1.172, 0)
  floor.material.onBeforeCompile = (program) => {
    program.fragmentShader = program.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
      outgoingLight = mix(outgoingLight, vec3(.0015,.0028,.005), smoothstep(.5,3.25, length(vMapUv - 8.)));
      #include <opaque_fragment>
   `,
    )
  }
  floor.rotation.x = -Math.PI / 2
  const wall = mesh(
    scene,
    new T.CylinderGeometry(7, 7, 18, 96, 1, true),
    mat('#0d1726', 1, 0, { side: T.BackSide }),
  )
  wall.receiveShadow = false
  wall.castShadow = false
  const front: View = { name: '錶盤全貌', eye: [0.9, 0.76, 4.65], at: [-0.42, 0.1, 0], fov: 37 }
  const macro: View = { name: '擺輪特寫', eye: [0.46, -0.44, 1.04], at: [0, -0.255, 0.18], fov: 35 }
  const rear: View = { name: '背面機芯', eye: [-0.75, 0.38, -3.56], at: [0.18, 0, 0], fov: 42 }
  ctx.report(0.72, '組裝精密機芯')
  return {
    onView: (index) => {
      watch.state.rear = index === 2 || index >= 4
      watch.state.front = !watch.state.rear
      spread(index === 5 ? 100 : 0)
    },
    views: [
      front,
      macro,
      rear,
      { name: '星軌錶蓋', eye: [-0.61, 0.69, 2.47], at: [-1.52, 0, -0.25], fov: 42 },
      { name: '輪齒嚙合', eye: [-0.48, 0.66, -0.96], at: [-0.052, 0.247, -0.17], fov: 34 },
      { name: '機芯分解', eye: [-2.28, 0.43, -2.99], at: [0.09, 0.15, -0.47], fov: 46 },
    ],
    cover: { name: '封面', eye: [1.22, 1.32, 3.13], at: [-0.11, 0.23, 0], fov: 32, roll: -0.29 },
    hero: { name: '橫幅', eye: [1.77, 0.85, 3.46], at: [-1.38, 0.06, 0.41], fov: 31, roll: -0.25 },
    speed: 1.3,
    near: 0.007,
    far: 45,
    minDistance: 0.14,
    maxDistance: 6.3,
    actions: [
      {
        id: 'front',
        label: '前錶蓋',
        object: watch.hinge,
        active: () => watch.state.front,
        run: () => (watch.state.front = !watch.state.front),
        focus: front,
      },
      {
        id: 'rear',
        label: '後錶蓋',
        object: watch.rearHinge,
        active: () => watch.state.rear,
        run: () => {
          if (watch.state.rear) spread(0)
          watch.state.rear = !watch.state.rear
        },
        focus: rear,
      },
      {
        id: 'stand',
        label: '展示底座',
        object: base,
        active: () => base.visible,
        run: () => {
          base.visible = !base.visible
          links.visible = base.visible && separation === 0
        },
      },
    ],
    parameters: [
      ...drive.parameters,
      {
        kind: 'range',
        label: '背面機芯分解',
        min: 0,
        max: 100,
        step: 1,
        unit: '%',
        photo: true,
        get: () => separation,
        set: spread,
        presets: { 組裝: 0, 分解: 100 },
      },
      ...look.controls,
      lights.control,
    ],
    tick: ({ time, dt }) => watch.update(drive.tick(time), dt),
    state: (freeze) => ({
      ...watch.state,
      ...drive.save(),
      ...look.save(),
      ...lights.save(),
      separation,
      stand: base.visible,
      ...(freeze && { frontAngle: watch.hinge.rotation.y, rearAngle: watch.rearHinge.rotation.y }),
    }),
    restore: (state) => {
      watch.state.front = state.front !== false
      watch.state.rear = Boolean(state.rear)
      base.visible = state.stand !== false
      drive.restore(state)
      look.restore(state)
      lights.restore(state)
      spread(
        typeof state.separation === 'number' && Number.isFinite(state.separation)
          ? T.MathUtils.clamp(state.separation, 0, 100)
          : 0,
      )
      watch.update(0, 0, true)
      if (typeof state.frontAngle === 'number') watch.hinge.rotation.y = state.frontAngle
      if (!separation && typeof state.rearAngle === 'number') watch.rearHinge.rotation.y = state.rearAngle
    },
  }
}
export default build
