import * as T from 'three'
import { beam, box, cyl, group, mat, mesh } from '../../engine/art'
import { joinParts, type Workshop } from '../../models/architecture'
import { cloudNoise } from '../../nature/sky'

export function hearth(p: T.Group, m: Workshop) {
  const root = group(p, -8.02, 1, 1.54)
  root.name = '值夜室壁爐'
  root.rotation.y = Math.PI / 2
  const stone = group(root)
  const black = mat('#211819', 0.9)
  box(stone, m.ash, 2.494, 3.67, 0.31, 0, 1.835, 0.153)
  box(stone, m.ash, 2.887, 0.19, 0.996, 0, 0.095, 0.43)
  box(stone, m.sandstone, 2.769, 0.087, 0.911, 0, 0.23, 0.452)
  box(stone, black, 1.939, 1.347, 0.16, 0, 0.905, 0.382)
  box(stone, black, 2.189, 0.141, 0.56, 0, 0.329, 0.574)
  for (const k of [-1, 1]) {
    box(stone, m.ash, 0.405, 1.489, 0.63, k * 1.141, 0.929, 0.467)
    for (let i = 0; i < 4; i++)
      box(stone, m.sandstone, 0.44, 0.294, 0.66, k * 1.141, 0.478 + i * 0.318, 0.47)
    for (const y of [0.347, 1.62]) box(stone, m.brass, 0.462, 0.056, 0.671, k * 1.141, y, 0.474)
    box(stone, m.frame, 0.068, 1.14, 0.089, k * 0.916, 0.94, 0.848)
    box(stone, m.brass, 0.021, 1.14, 0.092, k * 0.909, 0.94, 0.854)
    box(stone, m.iron, 0.077, 0.064, 0.492, k * 0.591, 0.582, 0.633)
    cyl(stone, m.frame, 0.057, 0.425, k * 0.591, 0.542, 0.845, 8)
    for (let i = 0; i < 4; i++) {
      const x = k * (0.09 + 0.151 * i)
      beam(stone, m.dark, 0.094, [x - 0.218, 0.452, 0.605], [x + 0.124, 0.696 + i * 0.036, 0.817])
    }
  }
  box(stone, m.ash, 2.682, 0.309, 0.631, 0, 1.657, 0.497)
  box(stone, m.wood, 2.916, 0.144, 0.932, 0, 1.835, 0.438)
  box(stone, m.brass, 2.952, 0.046, 0.948, 0, 1.744, 0.448)
  box(stone, m.brass, 1.877, 0.064, 0.07, 0, 1.529, 0.837)
  box(stone, m.iron, 1.877, 0.061, 0.059, 0, 0.535, 0.903)
  for (let i = -6; i <= 6; i++) cyl(stone, m.iron, 0.012, 0.169, i * 0.138, 0.467, 0.902, 6)
  joinParts(stone)
  const flame = new T.ShaderMaterial({
    uniforms: { time: { value: 0 }, grain: { value: cloudNoise(9559) } },
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    vertexShader: `
      varying vec2 uv0;
      void main(){uv0=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
    `,
    fragmentShader: `
      uniform sampler2D grain; uniform float time; varying vec2 uv0;
      void main(){
        vec2 p=vec2(uv0.x,uv0.y*.73);
        vec2 q=p*vec2(.026,.009)-vec2(.00078,.005)*time;
        float a=texture2D(grain,q).r;
        q.x+=.006*(a-.5)*p.y;
        float f=.53*a+.3*texture2D(grain,q*2.2).b+.17*texture2D(grain,q*5.3).a;
        float mask=smoothstep(.0,.25,uv0.x)*smoothstep(.0,.22,1.-uv0.x);
        float h=(f+.13-uv0.y*.71)*mask;
        float alpha=smoothstep(.24,.33,h)*smoothstep(.0,.21,uv0.y)*smoothstep(.0,.2,1.-uv0.y);
        vec3 c=mix(vec3(1.71,.091,.007),vec3(4.71,2.,.49),smoothstep(.25,.61,h));
        gl_FragColor=vec4(c,alpha);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  })
  const flamePlane = mesh(root, new T.PlaneGeometry(1.742, 1.151), flame, 0, 0.952, 0.728)
  flamePlane.castShadow = flamePlane.receiveShadow = false
  const light = new T.PointLight('#ff892e', 4.85, 5.77, 1.76)
  light.position.set(0, 0.999, 1.124)
  root.add(light)
  return {
    root,
    update: (t: number, on: boolean) => {
      flame.uniforms.time.value = t
      flamePlane.visible = on
      light.intensity = on ? 4.25 + Math.sin(t * 7.37) * 0.504 + Math.sin(t * 15.75) * 0.549 : 0
    },
  }
}
