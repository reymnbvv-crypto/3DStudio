import * as T from 'three'
import type { Kind } from '../catalog'
import type { Build } from './artwork'
import { box, cyl, mat, shadow, shadowMap, studioLighting, sunlight } from './art'
import { loadModel } from './model'
import { exhibitView, fitModel, ModelClips } from './modelFit'
import { circle, type World } from '../explore/world'

interface ModelOptions {
  kind: Kind
  /** 模型朝向，單位為弧度。 */
  front?: number
  background?: string
  /** 初始循環播放的動畫編號，從 0 開始。 */
  clip?: number
}

function walkway(y: number, spinning: () => boolean): World {
  const pose = (z: number) => ({ x: 0, y: 0, z, yaw: 0, pitch: Math.atan2(y - 1.62, z) })
  const start = pose(5.72)
  return {
    start,
    limits: { minX: -7, maxX: 7, minZ: -7, maxZ: 7 },
    floor: () => ({ y: 0, material: 'stone' }),
    colliders: [circle(0, 0, 1.53, 0, 3.35)],
    places: [
      { name: '入口', pose: start },
      { name: '展台旁', pose: pose(3) },
    ],
    encounters: [
      {
        id: 'spin',
        label: () => (spinning() ? '停止旋轉' : '開始旋轉'),
        at: [0, y, 0],
        reach: 3.72,
        width: 1.38,
        cue: 'switch',
      },
    ],
    discoveries: [
      { id: 'visit', action: 'spin', title: '環繞展台', description: '靠近展台，讓作品停在喜歡的角度。' },
    ],
    sounds: [{ type: 'room', at: [0, 3, 0], range: 5, volume: 0.24 }],
  }
}

/** 供 work:new 建立可替換的 GLB 展示。世界範本允許走到模型旁，不推測模型內部動線。 */
export function modelExhibit(url: string, options: ModelOptions): Build {
  return async (ctx) => {
    const { scene, report } = ctx
    const walk = options.kind === 'world'
    const stage = options.kind === 'scene'
    const radius = stage ? 6 : 1.4
    const base = stage ? 0 : walk ? 0.39 : 0.19
    report(0.15, '讀取 GLB 模型')
    const file = await loadModel(ctx, url)
    report(0.4, '調整比例與構圖')
    const { pivot, height } = fitModel(file.scene, radius, base)
    const y = pivot.position.y
    const facing = options.front ?? 0
    pivot.rotation.y = facing
    scene.add(pivot)

    scene.background = new T.Color(options.background ?? '#12202b')
    studioLighting(ctx, 0.76)
    const sun = sunlight(scene, [radius * 3, radius * 4.9, radius * 2.6], '#fff3df', 2.48, radius * 2.35, [
      0,
      y,
      0,
    ])
    const rim = new T.DirectionalLight('#b3dcff', 1.95)
    rim.position.set(-3, 3, -5)
    scene.add(rim)

    if (walk) box(scene, mat('#283740', 0.63), 14, 0.24, 14, 0, -0.12, 0)
    else {
      const floor = new T.Mesh(
        new T.PlaneGeometry(radius * 40, radius * 40),
        new T.ShadowMaterial({ opacity: 0.37 }),
      )
      floor.rotation.x = -Math.PI / 2
      floor.receiveShadow = true
      scene.add(floor)
    }
    if (!stage) {
      const graphite = mat('#364551', 0.52, 0.43)
      cyl(scene, graphite, 1.48, base * 0.62, 0, base * 0.31, 0, 96)
      cyl(scene, mat('#efbf73', 0.34, 0.72), 1.506, base * 0.12, 0, base * 0.68, 0, 96)
      cyl(scene, graphite, 1.53, base * 0.26, 0, base * 0.87, 0, 96)
    }
    const ao = shadowMap()
    shadow(scene, ao, radius * 3.68, radius * 3.68, 0, 0.002, 0, 0.8)
    if (!stage) shadow(scene, ao, 2.25, 2.25, 0, base + 0.001, 0, 0.69)

    let spin = walk
    const clips = new ModelClips(file.scene, file.animations)
    if (options.clip) clips.select(options.clip)
    ctx.onDispose(() => clips.dispose())
    report(0.72, '準備展示燈光')
    const main = exhibitView('正面', y, radius, 0, 0.12)
    const oblique = exhibitView('斜側', y, radius, 0.62, 0.35)
    const coverYaw = stage ? 0.64 : 0.37
    const elevation = height < radius ? 0.54 : 0.23
    return {
      views: [
        main,
        oblique,
        exhibitView('背面', y, radius, Math.PI, 0.16),
        exhibitView('俯瞰', y, radius, -0.27, 1.24),
      ],
      hero: exhibitView('橫幅', y, radius, coverYaw, elevation, 36, 1.33),
      cover: exhibitView('封面', y, radius, coverYaw, elevation, 38),
      speed: radius * 1.35,
      near: radius * 0.004,
      far: radius * 85,
      maxDistance: radius * 26,
      world: walk ? walkway(y, () => spin) : undefined,
      actions: [
        {
          id: 'spin',
          label: '旋轉展示',
          object: pivot,
          active: () => spin,
          run: () => {
            spin = !spin
          },
        },
        ...file.animations.map((clip, i) => ({
          id: 'clip-' + i,
          label: '動畫 ' + (i + 1) + (clip.name ? ' · ' + clip.name : ''),
          active: () => clips.playing && clips.index === i,
          run: () => {
            clips.toggle(i)
            sun.shadow.needsUpdate = true
          },
        })),
      ],
      tick({ dt }) {
        if (!dt) return
        if (spin) pivot.rotation.y += dt * 0.23
        clips.advance(dt)
        if (spin || (clips.playing && file.animations.length)) sun.shadow.needsUpdate = true
      },
      state: () => ({
        angle: pivot.rotation.y,
        spin,
        clip: clips.index,
        elapsed: clips.time,
        playing: clips.playing,
      }),
      restore(state) {
        spin = typeof state.spin === 'boolean' ? state.spin : walk
        pivot.rotation.y = typeof state.angle === 'number' ? state.angle : facing
        clips.playing = state.playing !== false
        clips.select(Number(state.clip ?? options.clip ?? 0), Number(state.elapsed ?? 0))
        sun.shadow.needsUpdate = true
      },
    }
  }
}
