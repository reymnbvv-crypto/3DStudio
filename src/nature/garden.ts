import * as T from 'three'
import { partition } from '../engine/regions'
import { instances, random, tau } from '../engine/art'
import type { XYZ } from '../engine/artwork'
import { crossed, firMap, grassMap, type Tree } from './foliage'
import type { Outdoors } from './outdoors'

// 使用實例的世界位置決定相位，根部保持固定。用同一段頂點程式處理陰影。
function sway(material: T.Material, weather: Outdoors, amount: number) {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.breeze = weather.wind
    shader.uniforms.elapsed = weather.clock
    shader.vertexShader =
      'uniform float elapsed; uniform float breeze;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
    #include <begin_vertex>
    #ifdef USE_INSTANCING
       vec3 anchor=instanceMatrix[3].xyz;
       float gust=sin(1.31*elapsed+dot(anchor.xz,vec2(.79,.26)))+.43*cos(elapsed*2.53+anchor.z*1.71);
       transformed.x+=uv.y*uv.y*breeze*${amount.toFixed(4)}*(.45+gust);
    #endif`,
      )
  }
  material.customProgramCacheKey = () => String(amount)
}
export function conifers(parent: T.Object3D, weather: Outdoors, trees: Tree[], seed = 85) {
  const rng = random(seed)
  const mat = new T.MeshLambertMaterial({
    map: firMap(seed),
    side: T.DoubleSide,
    alphaTest: 0.38,
    emissive: '#14201b',
  })
  const depth = new T.MeshDepthMaterial({
    depthPacking: T.RGBADepthPacking,
    map: mat.map,
    alphaTest: 0.38,
    side: T.DoubleSide,
  })
  sway(mat, weather, 0.049)
  sway(depth, weather, 0.049)
  const pines = instances(parent, crossed(1, 1, 3), mat, trees.length, (i, obj, c) => {
    const { x, y, z, h, w } = trees[i]
    obj.position.set(x, y - 0.075, z)
    obj.rotation.y = rng() * tau
    obj.scale.set(w, h, w)
    c.setRGB(0.53, 0.87, 0.82).multiplyScalar(0.65 + rng() * 0.61)
  })
  pines.name = '松針'
  pines.customDepthMaterial = depth
  pines.addEventListener('dispose', () => depth.dispose())
  const trunks = instances(
    parent,
    new T.CylinderGeometry(0.33, 1, 1, 7),
    new T.MeshLambertMaterial({ color: '#705342' }),
    trees.length,
    (i, obj, c) => {
      const { x, y, z, h } = trees[i]
      obj.position.set(x, y + h * 0.14 - 0.19, z)
      obj.scale.set(h * 0.017, h * 0.39, h * 0.017)
      c.setScalar(0.65 + rng() * 0.57)
    },
  )
  trunks.name = '樹幹'
  return { pines, trunks }
}
export function meadow(parent: T.Object3D, weather: Outdoors, positions: XYZ[], seed = 552) {
  const rng = random(seed)
  const wild = Math.floor(positions.length * 0.16)
  const spots = [...positions]
  // 打散位置，降低密度時每一區仍有植被。
  for (let i = spots.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    ;[spots[i], spots[j]] = [spots[j], spots[i]]
  }
  const layers = [spots.slice(0, wild), spots.slice(wild)]
    .map((pts, k) => {
      const m = new T.MeshLambertMaterial({
        map: grassMap(seed, k === 0),
        alphaTest: 0.43,
        side: T.DoubleSide,
      })
      sway(m, weather, 0.15)
      const layer = instances(parent, crossed(1, 1, 2, 0.055), m, pts.length, (i, obj, c) => {
        const [x, y, z] = pts[i]
        obj.position.set(x, y - 0.035, z)
        const h = (k === 0 ? 0.41 : 0.19) + rng() ** 2 * 0.29
        obj.scale.set(h * 1.25, h, h * 1.25)
        obj.rotation.y = rng() * tau
        c.setRGB(0.72 + rng() * 0.4, 0.84 + rng() * 0.18, 0.7 + rng() * 0.25)
      })
      layer.name = k ? '草甸' : '野花'
      layer.castShadow = false
      return k && pts.length > 3500 ? partition(layer, 14, 0.3) : [layer]
    })
    .flat()
  return (density: number) => {
    for (const layer of layers)
      layer.count = Math.floor(layer.instanceMatrix.count * T.MathUtils.clamp(density, 0, 1))
  }
}
