import * as T from 'three'
import { distances, tiledGround, partition } from '../../engine/regions'
import type { Context } from '../../engine/artwork'
import { group, instances, random } from '../../engine/art'
import { cloudNoise } from '../../nature/sky'
import { geology, stacks } from './geology'
import {
  grid,
  extent,
  field,
  cos,
  sin,
  ground,
  smooth,
  path,
  tau,
  openGround,
  hypot,
  clamp,
  slope,
} from './island'

const hue = (hex: string) => new T.Color(hex)
/** 全島共享地表遮蔽圖，石牆、草根與崖石各留下符合尺寸的接觸影。 */
function groundShade() {
  const n = 1024,
    scale = n / 144
  const data = new Uint8Array(n * n).fill(255)
  const texture = new T.DataTexture(data, n, n, T.RedFormat)
  texture.magFilter = T.LinearFilter
  texture.minFilter = T.LinearMipmapLinearFilter
  texture.generateMipmaps = true
  texture.needsUpdate = true
  function shade(x: number, z: number, width: number, strength: number, depth = width) {
    const a = x * scale + n * 0.5,
      b = z * scale + n * 0.5
    const w = width * scale,
      h = depth * scale
    for (let j = Math.max(0, Math.floor(b - h)); j < Math.min(n, b + h); j++) {
      const dz = (j + 0.5 - b) / h
      for (let i = Math.max(0, Math.floor(a - w)); i < Math.min(n, a + w); i++) {
        const dx = (i + 0.5 - a) / w
        const t = Math.max(0, 1 - dx * dx - dz * dz)
        if (t > 0) data[i + j * n] = Math.max(58, data[i + j * n] * (1 - strength * t * t))
      }
    }
  }
  return { texture, shade }
}
export type Shade = ReturnType<typeof groundShade>['shade']
const sod = hue('#737e3d'),
  clover = hue('#9ba453'),
  rush = hue('#b39e54'),
  heath = hue('#505832'),
  earth = hue('#a88762'),
  slate = hue('#554e48'),
  shale = hue('#796a59'),
  seaweed = hue('#423f2b'),
  gravel = hue('#bcaa87')
function contact(x: number, z: number, dx: number, dz: number) {
  return 1 - smooth(0, 1.45, hypot(Math.max(0, Math.abs(x) - dx), Math.max(0, Math.abs(z) - dz)))
}

/** 遠岸與外海低岬之間留出水道。背向光的山褶略深，海拔愈低、愈遠，愈接近天際霧色。 */
function ridges(parent: T.Group) {
  const g = new T.BufferGeometry()
  const vertices: number[] = [],
    colors: number[] = [],
    indices: number[] = []
  const sample = 900
  const bg = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide })
  const r = random(46193)
  for (let layer = 0; layer < 3; layer++) {
    const offset = layer * 0.157
    const bias = 0.24 + layer * 0.163
    for (let i = 0; i <= sample; i++) {
      const a = (tau * i) / sample
      const d = 233 + 68 * layer + 22 * cos(a * 5 + layer) + 10 * sin(a * 17 + layer)
      const u = a + offset
      const rough = sin(u * 17) + 0.56 * cos(u * 43) + 0.23 * sin(u * 96) + 0.11 * cos(u * 175)
      const gap = smooth(
        -0.414,
        0.37,
        cos(a * 3 + 0.45) + 0.54 * sin(a * 5) + 0.31 * sin(a * 11 + layer) - 0.49 + 0.164 * layer,
      )
      const y =
        (6.51 + 4.89 * layer) * (1.17 + 0.318 * rough + 0.39 * sin(u * 7) + 0.095 * r()) * gap +
        0.57 * gap -
        1.31
      const fold = sin(a * 38 + layer) * 0.034 + 0.092 * cos(a * 13 + offset) + 0.041 * rough
      const k = vertices.length / 3
      for (const [height, radius, shade] of [
        [-7, d - 9, 0.73],
        [Math.min(0.59, y), d - 7, 0.531 + 0.114 * layer],
        [Math.min(y - 0.01, y * 0.483), d + 16 + sin(a * 17) * 11, bias + fold * 0.9],
        [y, d + 31, bias + fold * 0.51],
        [-6, d + 54, 0.54 + 0.15 * layer],
      ]) {
        vertices.push(radius * sin(a), height, radius * cos(a))
        colors.push(shade * 0.781, shade * 0.924, shade * 1.122)
      }
      if (i) for (let j = k; j < k + 4; j++) indices.push(j - 5, j - 4, j, j - 4, j + 1, j)
    }
  }
  g.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  g.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  g.setIndex(indices)
  parent.add(new T.Mesh(g, bg))
  return bg.color
}
export function land(ctx: Context) {
  const { scene } = ctx
  const shadow = groundShade()
  ctx.onDispose(() => shadow.texture.dispose())
  const r = random(933)
  const groundMesh = new T.PlaneGeometry(extent * 2, extent * 2, grid, grid).rotateX(-Math.PI / 2)
  const pos = groundMesh.attributes.position,
    color = new T.Color()
  const data = new Float32Array(pos.count * 3)
  const h = field()
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i),
      z = pos.getZ(i),
      y = h[i]
    pos.setY(i, y)
    const steep = slope(x, z)
    const track = path(x, z)
    const a = sin(z * 0.93 + 0.255 * x) + sin(x * 0.73 + z * 0.516) + cos(x * 0.49 - z * 0.46)
    const b = sin(x * 0.27 + z * 0.13) + cos(0.32 * z + x * 0.08)
    color
      .copy(sod)
      .lerp(clover, smooth(-2, 3, a + r()) * 0.79)
      .lerp(heath, smooth(-0.3, 2.2, b) * 0.691)
    color.lerp(rush, smooth(0.53, 2.1, -b + a * 0.16) * 0.642)
    color.lerp(earth, (1 - smooth(0.32, 1.55, track + 0.21 * a + r() * 0.3)) * 0.95)
    color.lerp(gravel, (1 - smooth(0.0, 0.92, track + 0.23 * a + r() * 0.33)) * 0.74)
    const mineral = smooth(0.57, 1.35, steep)
    color.lerp(shale, Math.max(mineral, 1 - smooth(1.55, 2.45, y + a * 0.24)))
    color.lerp(slate, smooth(1.18, 2.23, steep) * (0.58 + 0.34 * r()))
    color.lerp(seaweed, 1 - smooth(0.28, 1.13, y + r() * 0.27))
    const ao = Math.max(
      contact(x + 6, z - 2, 7, 4.5),
      contact(x - 6, z - 11, 2.8, 2.25),
      contact(x - 11, z, 3, 3.25),
      1 - smooth(3.8, 5.7, hypot(x - 6, z + 34)),
    )
    color.multiplyScalar((0.754 + 0.272 * r() + a * 0.021) * (1 - 0.55 * ao))
    color.toArray(data, i * 3)
  }
  groundMesh.setAttribute('color', new T.BufferAttribute(data, 3))
  groundMesh.computeVertexNormals()
  const turf = new T.MeshLambertMaterial({ vertexColors: true })
  const grain = cloudNoise(43)
  ctx.onDispose(() => grain.dispose())
  const weather = { value: 0 }
  const cloud = { value: new T.Vector2() }
  const tide = { value: 0 }
  turf.onBeforeCompile = (shader) => {
    shader.uniforms.fineNoise = { value: grain }
    shader.uniforms.soilShade = { value: shadow.texture }
    shader.uniforms.soaked = weather
    shader.uniforms.cloudShade = cloud
    shader.uniforms.level = tide
    shader.vertexShader =
      'varying vec3 coast;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\ncoast=position;')
    shader.fragmentShader =
      'varying vec3 coast; uniform sampler2D fineNoise,soilShade; uniform float soaked,level;uniform vec2 cloudShade;\n' +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        `
    #include <color_fragment>
    vec2 p=coast.xz+coast.y*vec2(.51,.39);
    vec4 coarse=texture2D(fineNoise,p*.013);
    vec4 dust=texture2D(fineNoise,p*.106);
    vec4 grit=texture2D(fineNoise,p*.39);
    float n=coarse.r*.23+dust.g*.36+grit.a*.41;
    float dark=max(soaked*.34, (1.-smoothstep(level-.17,level+.9,coast.y+n*.28))*.48);
    vec2 field=coast.xz*mat2(.74,.42,-.42,.74);
    vec3 broad=texture2D(fineNoise,field*vec2(.00073,.00142)).rgb;
    vec3 swath=texture2D(fineNoise,field*vec2(.0025,.0093)+broad.gr*.0101).rgb;
    float meadow=smoothstep(.071,.163,diffuseColor.g-diffuseColor.b)*smoothstep(1.66,4.16,coast.y);
    float dry=smoothstep(.356,.73,dot(vec3(broad.r,swath.g,coarse.r),vec3(.48,.37,.15)));
    vec3 grass=mix(vec3(.651,.823,.955),vec3(1.264,1.139,.918),dry);
    diffuseColor.rgb*=mix(vec3(1.),grass*(.751+swath.x*.496),meadow);
    diffuseColor.rgb*=(.5+n)*(1.-dark);
    diffuseColor.rgb+=vec3(.085,.069,.046)*smoothstep(.795,.971,dust.a*.7+grit.b*.3);
    diffuseColor.rgb*=1.-.34*smoothstep(.76,.9,dust.a*.6+grit.g*.4);
    diffuseColor.rgb*=texture2D(soilShade,coast.xz/144.+.5).r;
    vec2 coverUV=coast.xz*.000355-vec2(.00048,.000125)*cloudShade.x;
    vec2 cover=texture2D(fineNoise,coverUV).rg;
    float gloom=smoothstep(.47,.81,.29*cover.g+.71*cover.r);
    diffuseColor.rgb*=1.-gloom*(.144+.19*sin(3.14*cloudShade.y));
  `,
      )
  }
  const lod = distances(ctx)
  const root = group(scene)
  root.name = '灰岬・草坡、礫灘與山徑'
  tiledGround(root, groundMesh, turf, lod, [0, 64, 128, 160, 192, 256, 320])
  const headlands = group(scene)
  headlands.name = '對岸與外礁'
  const horizon = ridges(headlands)
  const rock = geology(grain, weather, tide)
  stacks(root, rock)
  const makeRock = (detail: number) => {
    const g = new T.IcosahedronGeometry(1, detail)
    const v = g.attributes.position
    for (let i = 0; i < v.count; i++) {
      const x = v.getX(i),
        y = v.getY(i),
        z = v.getZ(i)
      const k = 1 + 0.17 * sin(x * 16 + z * 5 + y * 22)
      v.setXYZ(i, x * k + 0.19 * y, y * (1 + 0.17 * cos(x * 20 + y * 14)), z * k)
    }
    g.computeVertexNormals()
    return g
  }
  const reefs: Array<[number, number, number, number, number]> = []
  const pebbles: typeof reefs = []
  for (let i = 0; i < 5000; i++) {
    const a = tau * r(),
      q = 0.77 + r() * 0.39,
      x = 49 * q * sin(a),
      z = 63 * q * cos(a),
      y = ground(x, z)
    if ((Math.abs(x) < 7 && z > 47) || (Math.abs(z - 4) < 7 && x < 0) || path(x, z) < 2 || y > 3.6) continue
    const size = (0.23 + Math.pow(r(), 2.5) * 2.521) * (z < 40 ? 1 : 0.73)
    if (y < -2.1 && size < 2.1) continue
    reefs.push([x, y - size * 0.29, z, size, 0.65 + r() * 0.65])
  }
  for (let i = 0; i < 4500; i++) {
    const z = r() * 110 - 49,
      x = r() * 88 - 44,
      y = ground(x, z)
    if (!openGround(x, z) || y < -0.2 || (y > 2 && path(x, z) > 1.6) || slope(x, z) > 0.751) continue
    pebbles.push([x, y, z, 0.03 + r() * (y < 2 ? 0.21 : 0.086), 0.32 + r() * 0.27])
  }
  for (let i = 0; i < 1300; i++) {
    const z = r() * 12 + 52,
      x = r() * 34 - 17
    if (slope(x, z) < 0.662) pebbles.push([x, ground(x, z), z, 0.045 + r() * 0.24, 0.36 + r() * 0.31])
  }
  for (const set of [reefs, pebbles]) {
    const isReef = set === reefs
    const bank = instances(root, makeRock(isReef ? 1 : 0), rock, set.length, (n, o, c) => {
      const [x, y, z, k, t] = set[n]
      o.position.set(x, y, z)
      shadow.shade(x, z, k * 1.48, isReef ? 0.63 : 0.42, k * 1.11)
      o.scale.set(k, k * t * (isReef ? 0.77 : 1), k * (0.42 + 0.55 * r()))
      o.rotation.set(r() * 0.3, isReef ? 0.86 + 0.42 * r() : r() * tau, r() * 0.3 - 0.34)
      c.set(isReef ? '#353339' : '#6d6556')
        .lerp(isReef ? shale : gravel, r())
        .multiplyScalar(clamp(0.7 + (y - 0.3) * 0.22, 0.42, 1) * (0.64 + r() * 0.51))
    })
    bank.name = isReef ? '迎浪斷層' : '卵石與碎礫'
    bank.castShadow = isReef
    const coarse = isReef ? makeRock(0) : new T.OctahedronGeometry(1)
    for (const cell of partition(bank, isReef ? 27 : 22)) lod.add(cell, coarse, isReef ? 24 : 13)
  }
  return { lod, weather, cloud, tide, shade: shadow.shade, rock, horizon }
}
