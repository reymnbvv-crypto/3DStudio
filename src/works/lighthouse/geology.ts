import * as T from 'three'
import { mat, mesh, random } from '../../engine/art'
import { ground, sin, cos, tau, hypot } from './island'

type Level = { value: number }
/** 跨岩塊延續的層理，潮線以下降低粗糙度，在高潮線以上零散附著橘黃地衣。 */
export function geology(grain: T.Texture, weather: Level, tide: Level) {
  const rock = mat('#ffffff', 0.902)
  rock.customProgramCacheKey = () => 'greycape-schist'
  rock.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { fineNoise: { value: grain }, soaked: weather, waterline: tide })
    s.fragmentShader =
      'uniform sampler2D fineNoise; uniform float soaked,waterline;\n' +
      s.fragmentShader
        .replace(
          '#include <color_fragment>',
          `
     #include <color_fragment>
     vec3 coast=cameraPosition-vViewPosition*mat3(viewMatrix);
     vec2 p=vec2(coast.x+coast.z*.571,coast.y+.289*coast.x-.152*coast.z);
     vec4 bands=texture2D(fineNoise,p*.0037);
     vec4 beds=texture2D(fineNoise,p*vec2(.007,.037)+bands.xy*.018);
     vec4 rust=texture2D(fineNoise,p*.026+beds.gb*.0015);
     vec4 dust=texture2D(fineNoise,p*.239);
     float n=dot(vec3(beds.b,rust.x,dust.x),vec3(.52,.28,.2));
     float quartz=1.-smoothstep(.016,.08,abs(.659-n+rust.g*.06));
     float fault=smoothstep(.07,.29,abs(beds.y-.453))*.37+smoothstep(.66,.77,rust.g*.56+dust.r*.44)*.093;
     float strata=sin(p.y*4.7+bands.a*6.18+beds.r*4.)*.087+sin(p.y*13.17+rust.r*2.+beds.g*5.5)*.034;
     float salt=1.-smoothstep(.142,.996,abs(coast.y-1.05+n*.822));
     float algae=1.-smoothstep(.169,1.292,coast.y+.97*n-.741);
     float wet=max(.78*soaked,1.-smoothstep(waterline+.15,waterline+1.22,coast.y+.862*n));
     float ochre=smoothstep(.624,.793,rust.y*.41+beds.a*.31+dust.b*.28)*smoothstep(1.18,2.41,coast.y);
     float relief=.26*n+.28*fault+.14*dust.y+.143*strata-.132*quartz;
     diffuseColor.rgb*=.47+n*.72+strata+fault;
     diffuseColor.rgb*=.742+bands.r*.51;
     diffuseColor.rgb+=vec3(.067,.061,.044)*quartz*quartz*bands.y+salt*vec3(.042,.034,.03)*dust.y;
     diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.316,.189,.047),ochre*.446*bands.b);
     diffuseColor.rgb*=mix(vec3(1.),vec3(.55,.76,.367),algae)*(1.-wet*.38);`,
        )
        .replace(
          '#include <roughnessmap_fragment>',
          '#include <roughnessmap_fragment>\nroughnessFactor-=wet*.689;',
        )
        .replace(
          '#include <normal_fragment_maps>',
          '#include <normal_fragment_maps>\nnormal=normalize(normal+vec3(dFdx(relief),dFdy(relief),0.));',
        )
  }
  return rock
}

/** 由海向陸找崖頂，破裂面的長軸沿地層方向。底部埋進海床，崖頂仍遵守可行走的高度場。 */
export function stacks(scene: T.Object3D, rock: T.MeshStandardMaterial) {
  const randomNum = random(91276)
  const positions: number[] = [],
    colors: number[] = [],
    idx: number[] = []
  const palette = ['#414046', '#504c46', '#605549', '#625955', '#35353b', '#736963', '#595359'].map(
    (h) => new T.Color(h),
  )
  const randomColor = () => palette[Math.floor(randomNum() * palette.length)]
  const face = (ring: number[][], upper: number[][], c: T.Color, k: number) => {
    const n = ring.length
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n,
        a = positions.length / 3
      for (const [v, f] of [
        [ring[i], 0.54],
        [upper[i], 1],
        [upper[j], 0.97],
        [ring[j], 0.51],
      ] as const) {
        positions.push(...v)
        colors.push(c.r * k * f, c.g * k * f, c.b * k * f)
      }
      idx.push(a, a + 3, a + 1, a + 1, a + 3, a + 2)
    }
  }
  // 雙圈斷層。近水處斜出，外圈被海浪磨短。
  for (let i = 0; i < 281; i++) {
    const a = (tau * (i - 0.318 + randomNum() * 0.497)) / 281
    const dx = 49 * sin(a),
      dz = 63 * cos(a)
    let t = 1.12
    while (t > 0.659 && ground(dx * t, dz * t) < 0.25) t -= 0.006
    if (t < 0.67 || dz * t > 48 || (Math.abs(dz * t - 4) < 8.8 && dx < 0)) continue
    const x = dx * t,
      z = dz * t
    let drop = 0,
      c = 0
    for (let j = 0; j <= 22; j++) {
      const u = j * 0.006
      const h = ground(dx * (t - u), dz * (t - u))
      if (h > drop) {
        drop = h
        c = u
      }
    }
    if (drop < 4.1) continue
    const r = hypot(x, z),
      rx = x / r,
      rz = z / r
    for (let j = 0; j < 2; j++) {
      const w = (0.714 + randomNum() * 1.386) * (j ? 0.946 : 1)
      const lean = 0.327 + randomNum() * 0.348
      const reach =
        (drop > 12 ? 0.841 : 0.632) * (j ? 0.126 + 0.327 * randomNum() : 0.544 + 0.598 * randomNum())
      const h = drop * reach
      const sx = x + rx * j * (1.4 + randomNum() * 1.611),
        sz = z + rz * j * 1.97
      const n = 6 + Math.floor(3 * randomNum())
      const offset = randomNum() * tau
      const topDx = -c * dx * reach * lean,
        topDz = -c * dz * reach * lean
      const base: number[][] = [],
        lip: number[][] = [],
        cap: number[][] = []
      for (let k = 0; k < n; k++) {
        const b = (k * tau) / n + offset
        const xx = w * (0.74 + randomNum() * 0.43) * sin(b),
          zz = (w + 0.43) * cos(b)
        const u = xx * rz + zz * rx,
          v = zz * rz - xx * rx
        const q = h + 0.241 * u - 0.1 * v + 0.44 * randomNum()
        base.push([sx + u * 1.22, -2.571, sz + v * 1.23])
        lip.push([sx + u + topDx, q - (0.22 + randomNum() * 0.642), sz + v + topDz])
        cap.push([sx + u * 0.76 + topDx, q, sz + v * 0.76 + topDz])
      }
      const c0 = randomColor()
      face(base, lip, c0, 1)
      face(lip, cap, c0, 1.2)
      const o = positions.length / 3
      for (let k = 0; k < n; k++) {
        positions.push(...cap[k])
        colors.push(c0.r * 1.12, c0.g * 1.12, c0.b * 1.12)
        if (k >= 2) idx.push(o, o + k - 1, o + k)
      }
    }
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  geometry.setIndex(idx)
  geometry.computeVertexNormals()
  const m = rock.clone()
  m.vertexColors = true
  m.onBeforeCompile = rock.onBeforeCompile
  m.customProgramCacheKey = rock.customProgramCacheKey
  const cliff = mesh(scene, geometry, m)
  cliff.name = '灰岬・層狀海崖'
}
