import * as T from 'three'
import { ball, beam, group, mesh, random } from '../../engine/art'
import type { XYZ } from '../../engine/artwork'
import { sin, cos, house, smooth } from './island'
import { joinParts, dye } from './craft'

/** 在原點升起的小水氣。用一批粒子拼出渦流，座標跟著杯沿或煙道移動。 */
export function plume(parent: T.Object3D, point: XYZ, outside = false) {
  const n = outside ? 38 : 21
  const r = random(743)
  const data = new Float32Array(n * 4)
  for (let i = 0; i < n; i++) data.set([i / n, r(), r(), r()], 4 * i)
  const g = new T.InstancedBufferGeometry()
  g.setIndex([0, 1, 2, 0, 2, 3])
  g.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3))
  g.setAttribute('phase', new T.InstancedBufferAttribute(data, 4))
  g.instanceCount = n
  const uniforms = {
    seconds: { value: 0 },
    breeze: { value: 0 },
    strength: { value: 0 },
    day: { value: 1 },
  }
  const m = new T.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    defines: outside ? { STACK: 1 } : {},
    vertexShader: `
    attribute vec4 phase;
    uniform float seconds,breeze;
    varying vec2 q;
    varying float alpha;
    void main(){
     q=position.xy;
     #ifdef STACK
       float a=fract(phase.x+seconds*.166);
       float width=.21+(.71+phase.z)*a;
       vec3 p=vec3(breeze*8.8*pow(a,1.47)+(.31+sin(a*12.+seconds)*.23)*a,
         a*(4.77-1.695*breeze)+a*.67*phase.y,.19*a+.62*sin(seconds*.66+a*3.55)*a);
       alpha=(.091+.05*phase.w);
     #else
       float a=fract(phase.x+seconds*.533);
       float width=.014+(.053+.043*phase.z)*a;
       vec3 p=vec3((.024+sin(a*9.+seconds*2.)*.041)*a,
         a*.33,(.02+.023*cos(seconds+a*6.))*a);
       alpha=(.113+.081*phase.w);
     #endif
     p.xz+=width*(phase.yz-.5);
     alpha*=smoothstep(0.,.13,a)*(1.-smoothstep(.11,1.,a));
     vec4 v=modelViewMatrix*vec4(p,1.);
     v.xy+=position.xy*width;
     gl_Position=projectionMatrix*v;
    }`,
    fragmentShader: `
    uniform float strength,day;
    varying vec2 q;
    varying float alpha;
    void main(){
      vec3 tint=vec3(.92,.885,.76)*(.154+day*.896);
      float t=dot(q,q);
      gl_FragColor=vec4(tint,(1.-smoothstep(.0,1.,t))*strength*alpha);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
  })
  const cloud = mesh(parent, g, m, ...point)
  cloud.castShadow = cloud.receiveShadow = false
  cloud.name = outside ? '煙囪・海風裡的炊煙' : '杯裡的熱氣'
  g.boundingSphere = new T.Sphere(new T.Vector3(), outside ? 14 : 0.55)
  cloud.raycast = () => {}
  return (t: number, scale: number, day = 1, wind = 0) => {
    cloud.visible = scale > 0.017
    uniforms.strength.value = scale
    uniforms.day.value = day
    uniforms.breeze.value = wind
    uniforms.seconds.value = t
  }
}

/** 長翼的銀鷗在崖邊滑翔。轉彎內傾，趁風小時拍翅。 */
function gull() {
  const m = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })
  const base = new T.Group()
  const hull = group(base)
  dye(ball(hull, m, 0.095, 0, 0, 0.024, 9), '#dad6c1', 0.34).scale.set(0.869, 0.818, 2.31)
  dye(ball(hull, m, 0.062, 0, 0.026, -0.15, 7), '#fcf4dd', 0.18)
  dye(beam(hull, m, 0.021, [0, 0.012, -0.193], [0, 0.004, -0.272], 0.009, 6), '#f9a43b')
  for (let i = -2; i <= 2; i++)
    dye(
      beam(hull, m, 0.021, [0, 0.012, 0.137], [0.036 * i, 0.049, 0.294 - 0.007 * i * i], 0.018, 5),
      '#d6d5cd',
    )
  joinParts(hull)
  const wings = [-1, 1].map((k) => {
    const g = new T.BufferGeometry()
    const points: number[] = [],
      colors: number[] = [],
      indices: number[] = []
    for (const [x, y, a, b, fill] of [
      [0, 0.018, -0.088, 0.092, 0xdbe2e4],
      [0.198, 0.093, -0.038, 0.149, 0x9aabba],
      [0.362, 0.117, -0.101, 0.075, 0x727e8c],
      [0.524, 0.065, -0.041, 0.112, 0x47474a],
      [0.648, 0.013, 0.055, 0.121, 0x26262a],
      [0.743, -0.024, 0.166, 0.172, 0x222124],
    ]) {
      const n = points.length / 3,
        c = new T.Color(fill)
      points.push(k * x, y, a, k * x, y - 0.021, b)
      colors.push(c.r, c.g, c.b, c.r * 0.74, c.g * 0.74, c.b * 0.79)
      if (n) indices.push(n - 2, n - 1, n, n - 1, n + 1, n)
    }
    g.setIndex(indices)
    g.setAttribute('position', new T.Float32BufferAttribute(points, 3))
    g.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
    g.computeVertexNormals()
    return mesh(base, g, m)
  })
  return { base, wings }
}
export function breeze(scene: T.Scene) {
  const smoke = plume(scene, [0.272, house + 7.178, 2.28], true)
  const bird = gull()
  const flock = group(scene)
  flock.name = '北崖與碼頭上空的銀鷗'
  const birds = Array.from({ length: 6 }, (_, i) => {
    const gull = bird.base.clone()
    flock.add(gull)
    return { gull, phase: i * 1.327, span: 24 + 4 * i }
  })
  return (t: number, day: number, wind: number, fire: boolean) => {
    smoke(t, fire ? 1 : 0, day, wind)
    flock.visible = day > 0.12 && wind < 0.89
    if (!flock.visible) return
    for (const [i, { gull, phase, span: r }] of birds.entries()) {
      const angle = phase + (t * 7.48) / r
      const north = i < 4
      const lift = north ? 28 : 14
      const dx = -sin(angle),
        dz = 0.77 * cos(angle)
      gull.position.set(
        (north ? 6 : -13) + cos(angle) * r,
        lift + 3.8 * sin(angle + 0.3) + i * 1.11,
        (north ? -34 : 42) + sin(angle) * r * 0.77,
      )
      gull.rotation.set(
        0.119 * cos(angle + 0.3),
        Math.atan2(-dx, -dz),
        0.249 + 0.15 * cos(angle * 1.36),
        'YXZ',
      )
      const stroke =
        sin(t * 14.141 + phase) * smooth(0.35, 0.88, sin(t * 1.31 + phase)) * (0.621 - 0.37 * wind) +
        0.056 * cos(t * 2.121)
      gull.children[1].rotation.z = -stroke
      gull.children[2].rotation.z = stroke
    }
  }
}
