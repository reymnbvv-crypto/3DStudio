import * as T from 'three'
import { beam } from '../../engine/beams'
import { skyMesh } from '../../nature/sky'
import { studioLighting, sunlight } from '../../engine/art'
import type { Context, Parameter, SceneState } from '../../engine/artwork'
import type { Encounter } from '../../explore/world'
import { coatEcho } from './echo'

/** 壁燈投射在展牆與版畫上，燈帶在地面形成反光。十幅畫共用一組光強。 */
function wallWash(concrete: T.Material, marble: T.Material, studies: Encounter[]) {
  const intensity = { value: 0 }
  const surfaces = new Set([concrete, marble])
  for (const s of studies)
    s.item?.object.traverse((node) => {
      if (node instanceof T.Mesh && node.material instanceof T.MeshLambertMaterial)
        surfaces.add(node.material)
    })
  for (const m of surfaces) {
    m.customProgramCacheKey = () => (m === marble ? 'plinth' : 'gallery')
    m.onBeforeCompile = (program) => {
      program.uniforms.wash = intensity
      const projection =
        m === marble
          ? `
        float r=abs(length(p.xz-vec2(.32,-.58))-2.02);
        float halo=exp(-r*5.)+.096*exp(-r*1.2);
        halo*=1.-smoothstep(.04,.22,p.y);
      `
          : `
        // 一樓西牆、樓梯上方與二樓版畫各有獨立的落點。
        bool rear=p.z < -7.52;
        float slot=rear?p.x+4.35:p.z+4.52;
        float dx=rear?slot-2.9*clamp(floor(slot/2.9+.5),0.,3.):slot-4.25*clamp(floor(slot/4.25+.5),0.,2.);
        float dy=p.y-(rear?6.14:(p.x<.0?2.17:5.66));
        float width=clamp(1.42-dy*.29,.42,1.8);
        float mask=rear?1.:smoothstep(6.45,6.68,abs(p.x));
        float halo=exp(-pow(abs(dx)/width,3.)-.46*(dy-.82)*(dy-.82))*mask;
        halo+=.49*exp(-abs(p.y-3.09)*1.93-abs(p.z+7.84)*1.5);
      `
      program.fragmentShader =
        'uniform float wash;\n' +
        program.fragmentShader.replace(
          '#include <lights_fragment_end>',
          `
        #include <lights_fragment_end>
        if(wash>.0){
          vec3 p=cameraPosition-vViewPosition*mat3(viewMatrix);
          ${projection}
          totalEmissiveRadiance+=wash*halo*vec3(1.,.706,.393)*diffuseColor.rgb;
        }
      `,
        )
    }
  }
  return intensity
}

export function exhibition(
  ctx: Context,
  sculpture: T.Object3D,
  studies: Encounter[],
  concrete: T.Material,
  marble: T.Material,
  warm: T.MeshStandardMaterial,
) {
  const { scene } = ctx
  const state = { lights: true, spin: true, lighting: 0, finish: 0, brightness: 100, rate: 1 }
  const coating = coatEcho(ctx, sculpture)
  const wash = wallWash(concrete, marble, studies)
  const daylight = new T.Color('#b0cee6')
  scene.background = daylight
  const ambient = new T.HemisphereLight('#e6f3ff', '#ffe0ad', 0.36)
  scene.add(ambient)
  const sun = sunlight(scene, [6.1, 15, -6.3], '#ffebce', 6.76, 11)
  sun.shadow.normalBias = 0.009
  const shafts = [-3.6, -2.4, 0].map((z) =>
    beam(scene, [3.27, 8.42, z], [-0.28, -0.38, z + 3.69], 0.59, '#ffe8bf', 0.043),
  )
  const spot = new T.SpotLight('#ffdcad', 82, 12, 0.51, 0.7)
  spot.position.set(-2, 6.95, 2.5)
  spot.target.position.set(0.35, 2.45, -0.59)
  scene.add(spot, spot.target)
  const rim = new T.SpotLight('#7fbfff', 0, 12, 0.53, 0.8)
  rim.name = '背面輪廓光'
  rim.position.set(3.6, 5.1, -3.91)
  rim.target = spot.target
  scene.add(rim)
  const { sky, uniforms: u } = skyMesh(scene)
  u.sun.value.copy(sun.position).normalize()
  u.moon.value.set(-0.192, 0.935, 0.293).normalize()
  u.cover.value = 0.15
  u.wind.value = 0.28
  studioLighting(ctx, 0.31)
  function update() {
    const n = state.lighting
    const power = state.lights ? state.brightness / 100 : 0
    ambient.intensity = [0.36, 0.32, 0.26][n]
    ambient.color.set(['#e6f3ff', '#ffdccd', '#a4c4ff'][n])
    ambient.groundColor.set(['#ffe0ad', '#e2b192', '#9274a6'][n])
    sun.color.set(['#ffebce', '#ffab59', '#a2baff'][n])
    sun.intensity = [6.76, 4.08, 0.69][n]
    scene.environmentIntensity = [0.31, 0.23, 0.105][n]
    for (const b of shafts) {
      b.intensity = [0.043, 0.091, 0.012][n]
      b.color.set(['#ffe8bf', '#ffb059', '#94b5fa'][n])
    }
    spot.intensity = [82, 89, 142][n] * power
    spot.color.set(['#ffdcad', '#fff4da', '#ffe9ce'][n])
    rim.visible = n > 0
    rim.intensity = [0, 81, 126][n] * power
    warm.emissiveIntensity = 2.1 * power
    wash.value = [0, 0.28, 0.88][n] * power
    sky.visible = n > 0
    u.day.value = n === 2 ? 0 : 1
    u.dusk.value = n === 1 ? 0.82 : 0
    u.horizon.value.set(n === 2 ? '#293967' : '#ffb679')
    u.zenith.value.set(n === 2 ? '#081132' : '#524574')
    coating(state.finish)
    sun.shadow.needsUpdate = true
  }
  update()
  function restore(s: SceneState) {
    const read = (k: keyof typeof state, initial: number, min: number, max: number) => {
      const v = s[k]
      return typeof v === 'number' && Number.isFinite(v) ? T.MathUtils.clamp(v, min, max) : initial
    }
    state.lights = s.lights !== false
    state.spin = s.spin !== false
    state.lighting = Math.round(read('lighting', 0, 0, 2))
    state.finish = Math.round(read('finish', 0, 0, 3))
    state.brightness = read('brightness', 100, 10, 200)
    state.rate = read('rate', 1, 0.25, 4)
    sculpture.rotation.y = typeof s.angle === 'number' && Number.isFinite(s.angle) ? s.angle : -0.31
    update()
  }
  const parameters: Parameter[] = [
    {
      kind: 'choice',
      label: '展間光線',
      choices: ['日光', '夕照', '夜展'],
      photo: true,
      get: () => state.lighting,
      set: (n) => {
        state.lighting = n
        update()
      },
    },
    {
      kind: 'range',
      label: '展燈亮度',
      unit: '%',
      min: 10,
      max: 200,
      step: 5,
      photo: true,
      get: () => state.brightness,
      set: (n) => {
        state.lights = true
        state.brightness = n
        update()
      },
    },
    {
      kind: 'choice',
      label: '雕塑表面',
      choices: ['原作朱紅', '拉絲鋼', '銅綠', '藍色琺瑯'],
      photo: true,
      get: () => state.finish,
      set: (n) => {
        state.finish = n
        coating(n)
      },
    },
    {
      kind: 'range',
      label: '雕塑角度',
      unit: '°',
      min: -180,
      max: 180,
      step: 1,
      photo: true,
      get: () =>
        Math.round(
          T.MathUtils.euclideanModulo(T.MathUtils.radToDeg(sculpture.rotation.y) + 180, 360) - 180,
        ),
      set: (n) => {
        state.spin = false
        sculpture.rotation.y = T.MathUtils.degToRad(n)
        sun.shadow.needsUpdate = true
      },
    },
    {
      kind: 'range',
      label: '旋轉速度',
      unit: '×',
      min: 0.25,
      max: 4,
      step: 0.25,
      get: () => state.rate,
      set: (n) => {
        state.spin = true
        state.rate = n
      },
    },
  ]
  let cheap = false
  return {
    state,
    parameters,
    restore,
    update,
    detail(level: 'low' | 'standard' | 'photo') {
      cheap = level === 'low'
      sun.shadow.needsUpdate = true
    },
    tick({ dt, time }: { dt: number; time: number }) {
      if (state.spin) {
        sculpture.rotation.y += 0.121 * dt * state.rate
        if (!cheap && dt > 0) sun.shadow.needsUpdate = true
      }
      u.seconds.value = time
    },
  }
}
