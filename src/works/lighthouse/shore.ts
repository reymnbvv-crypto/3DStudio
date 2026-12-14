import * as T from 'three'
import { ball, beam, cyl, group, instances, mat, mesh, random } from '../../engine/art'
import type { Outdoors } from '../../nature/outdoors'
import { type Craft, dye, joinParts } from './craft'
import { basins, cos, ground, sin, tau, hypot, PI, grotto } from './island'
import type { land } from './land'
import type { Sections } from './sections'

type Coast = ReturnType<typeof land>
function wrinkles(scene: T.Object3D, climate: Outdoors) {
  const material = mat('#2f9894', 0.23, 0.36, { transparent: true, opacity: 0.66, depthWrite: false })
  material.onBeforeCompile = (s) => {
    s.uniforms.clock = climate.clock
    s.fragmentShader =
      'uniform float clock;\n' +
      s.fragmentShader.replace(
        '#include <normal_fragment_maps>',
        `
    #include <normal_fragment_maps>
    vec3 p=cameraPosition-vViewPosition*mat3(viewMatrix);
    float wave=sin(p.x*13.-clock*1.721+p.z*6.12)+sin(p.z*19.-clock*2.931+p.x*13.);
    float caustic=1.-smoothstep(.0,.21,abs(wave+.21*sin(p.z*42.+clock)));
    normal=normalize(normal+vec3(wave*.042,.054*cos(32.*p.x+clock),0.));
    diffuseColor.rgb+=caustic*.089;
    diffuseColor.a=.51+.412*pow(1.-max(dot(normal,normalize(vViewPosition)),0.),2.56);`,
      )
  }
  const g = group(scene)
  g.name = '退潮後的水面'
  for (const { x, z, w, d, y } of basins) {
    const o = mesh(g, new T.CircleGeometry(1, 27), material, x, y, z)
    o.rotation.x = -PI / 2
    o.scale.set(w, d, 1)
    o.castShadow = false
  }
  joinParts(g)
}
function seaLife(g: T.Object3D, m: Craft, rand: () => number, x: number, z: number) {
  const p = group(g, x, ground(x, z) + 0.014, z)
  p.rotation.y = tau * rand()
  p.rotation.z = Math.atan((ground(x + 0.08, z) - ground(x - 0.08, z)) / 0.16)
  if (rand() > 0.68) {
    const orange = m.tint('#b7532b')
    const star = group(p)
    ball(star, orange, 0.046, 0, 0.012, 0, 7).scale.y = 0.49
    for (let k = 0; k < 5; k++) {
      const a = (k * tau) / 5
      const l = 0.078 + rand() * 0.063
      const arm = group(star)
      arm.rotation.y = a
      beam(arm, orange, 0.03, [0, 0.01, 0.018], [0, 0, l], 0.005, 6)
      for (let i = 0; i < 3; i++)
        ball(arm, m.cream, 0.005, 0, 0.04 - 0.0065 * i, 0.026 + 0.021 * i, 5).scale.y = 0.61
    }
  } else {
    const scurf = ['#ae977d', '#d2bd92', '#7c7454']
    for (let i = 0; i < 6; i++) {
      const k = 0.017 + 0.019 * rand()
      const n = dye(
        cyl(p, m.stone, k, k * 1.22, rand() * 0.1 - 0.05, 0.007, rand() * 0.114 - 0.057, 8, k * 0.329),
        scurf[i % 3],
        0.23,
      )
      n.rotation.z = rand() * 0.48
    }
  }
}

function wrack(p: T.Group, m: T.Material, x: number, z: number, r: () => number) {
  const g = group(p, x, ground(x, z) - 0.032, z)
  const green = ['#594c1e', '#464b24', '#605229', '#3c461f']
  for (let j = 0; j < 6; j++) {
    const a = r() * tau,
      h = 0.177 + 0.193 * r(),
      d = 0.147 + 0.219 * r(),
      w = 0.034 + 0.042 * r()
    const geometry = new T.PlaneGeometry(1, 1, 1, 6)
    const pos = geometry.attributes.position
    for (let k = 0; k < pos.count; k++) {
      const t = (1 - pos.getY(k) * 2) / 2
      const side = pos.getX(k) * 2
      const u = side * w * (0.21 + 0.72 * sin(PI * t)) + 0.024 * sin(t * 12 + a)
      const v = d * t
      pos.setXYZ(
        k,
        u * cos(a) + v * sin(a),
        h * (sin(t * 2.69) + 0.059 * side * sin(a + t * 22)),
        v * cos(a) - u * sin(a),
      )
    }
    geometry.computeVertexNormals()
    dye(mesh(g, geometry, m, 0, 0, 0), green[Math.floor(r() * 4)], 0.39)
  }
}

export function shore(scene: T.Scene, parts: Sections, m: Craft, coast: Coast, climate: Outdoors) {
  const r = random(91829)
  wrinkles(scene, climate)
  cave(scene, coast, m)
  const pools = parts.near('潮池・海星、笠貝與馬尾藻', [-37.61, 0.4, 4.45], 26)
  const kelp = mat('#ffffff', 0.361, 0, { side: T.DoubleSide, vertexColors: true })
  const stones: number[][] = []
  const ballasts = (x: number, z: number, rad: number) => {
    const y = ground(x, z)
    stones.push([x, y - rad * 0.09, z, rad])
    coast.shade(x, z, rad * 1.511, 0.479, rad * 1.331)
  }
  for (const { x, z, w, d } of basins) {
    for (let j = 0; j < 67; j++) {
      const a = (tau * (j + r() * 0.426)) / 67
      const rad = 0.047 + r() ** 1.251 * 0.314
      const q = 0.7 + 0.36 * r()
      const xx = x + w * sin(a) * q,
        zz = z + d * cos(a) * q
      ballasts(xx, zz, rad)
      if (j % 6 === 0) wrack(pools, kelp, xx, zz, r)
    }
    for (let i = 0; i < 8; i++) {
      const a = tau * r(),
        k = i < 4 ? 0.17 + r() * 0.39 : 1.136 + r() * 0.157
      seaLife(pools, m, r, x + w * sin(a) * k, z + d * cos(a) * k)
    }
  }
  for (let i = 0; i < 751; i++) {
    const x = -33 - r() * 10,
      z = r() * 14 - 3
    const y = ground(x, z)
    if (y < -0.6 || y > 1.47 || basins.some((b) => hypot((x - b.x) / b.w, (z - b.z) / b.d) < 0.86)) continue
    ballasts(x, z, 0.034 + r() ** 2.54 * (y < 0.29 ? 0.631 : 0.281))
    if (i % 17 === 0) wrack(pools, kelp, x, z, r)
  }
  joinParts(pools)
  const patches = instances(scene, new T.DodecahedronGeometry(1), coast.rock, stones.length, (i, o, c) => {
    const [x, y, z, k] = stones[i]
    o.position.set(x, y, z)
    o.scale.set(k, k * (0.34 + 0.336 * r()), k * (0.41 + 0.548 * r()))
    o.rotation.set(0.13 * r(), 0.89 + r() * 0.87, 0.43 * r() - 0.31)
    c.set('#3a3841')
      .lerp(new T.Color('#736456'), r())
      .multiplyScalar(0.83 + r() * 0.62)
  })
  patches.name = '潮間帶的扁石灘'
  coast.lod.add(patches, new T.OctahedronGeometry(1), 18)
  const g = parts.near('南灘・深色潮線與漂木', [0, 1, 57], 32)
  for (let i = 0; i < 26; i++) {
    const x = (r() - 0.5) * 28
    if (Math.abs(x) < 2.64) continue
    const z = 58.79 + r() * 2.91
    wrack(g, kelp, x, z, r)
    if (i % 3 === 0) {
      const log = group(g, x, ground(x, z) + 0.057, z)
      log.rotation.y = (r() - 0.5) * 0.834
      const h = 0.589 + 1.42 * r()
      const color = new T.Color('#a18867').multiplyScalar(0.69 + r() * 0.36)
      dye(beam(log, m.wood, 0.088, [-h / 2, 0, 0], [h / 2, 0, 0], 0.063, 8), color, 0.36)
      dye(beam(log, m.wood, 0.042, [0.021, -0.02, 0], [0.381, 0.161, 0.141], 0.017, 7), color, 0.29)
      coast.shade(x, z, h * 0.79, 0.55, 0.413)
    }
  }
  joinParts(g)
}

function cave(scene: T.Scene, coast: Coast, m: Craft) {
  const { x, lip, end } = grotto
  const r = random(563484)
  const bank = group(scene)
  bank.name = '西灣海蝕洞與退潮路徑'
  const blocks: number[][] = []
  for (let j = 0; j < 9; j++) {
    const z = lip - j * 0.771
    const h = 3.958 + j * 0.234 + 0.282 * r()
    for (const k of [-1, 1]) {
      const d = 1.18 + r() * 0.331
      const spread = 0.39 + 0.193 * sin(j * 3.171 + k * 1.785)
      blocks.push([
        x + k * (1.365 + d + spread),
        1.06,
        z - 0.311 + spread * k,
        d,
        2.13 + r() * 0.581,
        1.117,
        (0.105 + spread * 0.421) * k,
      ])
      blocks.push([
        x + k * (1.952 + r() * 0.278),
        h - 0.881,
        z - 0.337,
        1.064,
        1.246,
        1.118,
        (0.49 + 0.291 * sin(j * 2)) * k,
      ])
      if (j % 2 === 0)
        blocks.push([
          x + k * (2.01 + r() * 0.849),
          0.288,
          z + 0.68,
          1.045,
          0.855 + 0.438 * r(),
          0.971,
          -k * 0.33,
        ])
      if (j > 0)
        blocks.push([
          x + k * (4.16 + 0.717 * r()),
          0.079,
          z - 1.045,
          1.926,
          1.19 + j * 0.515,
          1.31,
          -0.347 * k,
        ])
    }
    blocks.push([x + r() - 0.5, h, z - 0.371, 2.869, h - 3.063 + 0.168 * r(), 1.137, 0.143 * sin(j + 0.27)])
    coast.shade(x, z - 0.12, 3.83, 0.527, 2.438)
  }
  for (let i = 0; i < 4; i++)
    blocks.push([x - 1.884 + i * 1.263, 2.31, end - 0.864, 0.997, 3.61, 1.08, 0.133])
  // 側壁延伸到西窗下的坡腳，露出海風侵蝕的層理。
  for (let i = 0; i < 138; i++) {
    const z = -2.3 - 10 * r(),
      x = -37.3 + r() * 16.115
    const d = 0.71 + r() * 1.84,
      y = ground(x, z)
    if (y < 3 || y > 13.46) continue
    blocks.push([x, y - d * 0.38, z, d, d * (0.8 + r() * 0.9), d * 0.953, -0.28 + r() * 0.184])
    coast.shade(x, z, d * 1.35, 0.69, d * 1.44)
  }
  const g = new T.DodecahedronGeometry(1, 1)
  const v = g.attributes.position
  const flatten = (v: number) => Math.sign(v) * Math.pow(Math.abs(v), 0.42)
  for (let i = 0; i < v.count; i++) {
    const xx = v.getX(i),
      yy = v.getY(i),
      zz = v.getZ(i)
    const k = 0.934 + 0.124 * sin(xx * 17.13 + yy * 12.68 + zz * 9.3)
    v.setXYZ(i, flatten(xx) * k, flatten(yy) * k, flatten(zz) * k)
  }
  g.computeVertexNormals()
  const patch = instances(scene, g, coast.rock, blocks.length, (i, o, c) => {
    const [x, y, z, w, h, d, a] = blocks[i]
    o.position.set(x, y, z)
    o.scale.set(w, h, d)
    o.rotation.set(0.117 * (r() - 0.5), 0.317 * (r() - 0.5), a)
    c.set('#454049')
      .lerp(new T.Color('#746354'), r())
      .multiplyScalar(0.794 + r() * 0.382)
  })
  patch.name = '西灣・向海倒伏的岩床'
  coast.lod.add(patch, new T.DodecahedronGeometry(1), 29)
  const marker = mat('#e5d588', 0.35, 0.07, { emissive: '#f99824', emissiveIntensity: 0.92 })
  for (const [xx, zz] of [
    [x + 0.883, -2.118],
    [x + 1, 1.196],
    [-38.841, 2.957],
    [-36.826, 4.115],
    [-34.623, 3.665],
    [-32.471, 4.22],
    [-30.533, 4.432],
  ]) {
    const y = ground(xx, zz)
    const h = Math.max(0.117 + r() * 0.048, 0.732 - y)
    dye(cyl(bank, m.iron, 0.054, h, xx, y + h * 0.5, zz, 8), '#624739', 0.34)
    cyl(bank, marker, 0.049, 0.043, xx, y + h, zz, 9, 0.041)
  }
  joinParts(bank)
}
