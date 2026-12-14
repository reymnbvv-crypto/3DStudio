import * as T from 'three'
import { random, tau } from '../engine/art'
import type { XYZ } from '../engine/artwork'
import type { Climate } from './weather'

export interface Shelter {
  min: XYZ
  max: XYZ
}
/** 以公尺為單位的相機周圍粒子。渲染分塊共用世界座標與亂數種子，避免接縫。 */
export function air(scene: T.Object3D, roofs: Shelter[] = [], seed = 937) {
  const rng = random(seed)
  const geometry = new T.InstancedBufferGeometry()
  geometry.setIndex([0, 1, 2, 0, 2, 3])
  geometry.setAttribute(
    'position',
    new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3),
  )
  const data = []
  for (let i = 0; i < 2400; i++) data.push(rng(), rng(), rng(), tau * rng())
  geometry.setAttribute('seed', new T.InstancedBufferAttribute(new Float32Array(data), 4))
  const mask = roofs.map(({ min, max }, i) => ({
    a: 'roofMin' + i,
    b: 'roofMax' + i,
    min: new T.Vector3(...min),
    max: new T.Vector3(...max),
  }))
  const material = (precipitation: boolean) =>
    new T.ShaderMaterial({
      depthWrite: false,
      transparent: true,
      side: T.DoubleSide,
      forceSinglePass: true,
      uniforms: {
        seconds: { value: 0 },
        traveled: { value: 0 },
        wind: { value: 0 },
        typeId: { value: 1 },
        day: { value: 1 },
        ...Object.fromEntries(
          mask.flatMap((o) => [
            [o.a, { value: o.min }],
            [o.b, { value: o.max }],
          ]),
        ),
      },
      vertexShader: `
     uniform float seconds;
     uniform float traveled;
     uniform float wind;
     uniform int typeId;
     attribute vec4 seed;
     varying vec2 vUv;
     varying float alpha;
     varying float shade;
     ${mask.map((o) => 'uniform vec3 ' + o.a + ', ' + o.b + ';').join('\n')}
     void main(){
       float t=seconds;
       float a=seed.w;
       float v=sin(t*.85+a);
       vec3 offset=vec3(seed.xyz)*vec3(26.,16.,26.);
       vec2 q=position.xy;
       vUv=q;
       shade=seed.z;
       float fade=1.;
       vec2 span=vec2(.019);
       if(typeId==5){
         offset+=vec3(traveled*4.3+t*.21,-t*(10.+seed.z*4.),0.);
         span=vec2(.013,.214);
         fade=.67;
       }else if(typeId==6){
         offset+=vec3(t*wind*1.63+v*.22,-t*(.87+seed.z*.54),cos(t*.64+a)*.18);
         span=vec2(.021+seed.y*.028);
       }else if(typeId==1||typeId==2){
         offset+=vec3(wind*t*.37+v*.39,.38*sin(t*.68+a),.42*cos(t*.84+a));
         fade=.32+.58*(.5+.5*cos(t*2.5+a*6.));
         span=vec2(typeId==1?.036:.09);
       }else{
         offset+=vec3(t*(wind*1.5+.25)+v*.42,-t*(.6+.43*seed.z),cos(a+t*.68)*.39);
         float b=t*(.38+seed.x)+a;
         q=mat2(cos(b),sin(b),-sin(b),cos(b))*q;
         span=vec2(.043,.088)*(typeId==4?.62:1.)*(.94+.32*sin(t*2.+a));
       }
       vec3 p=cameraPosition+mod(offset-cameraPosition+vec3(13.,8.,13.),vec3(26.,16.,26.))-vec3(13.,8.,13.);
       vec3 delta=p-cameraPosition;
       alpha=fade*(1.-smoothstep(9.,13.,length(delta)))*smoothstep(.35,1.7,length(delta))*(1.-smoothstep(6.,8.,abs(delta.y)));
       ${mask.map((o) => 'if(all(greaterThan(p,' + o.a + '))&&all(lessThan(p,' + o.b + ')))alpha=0.;').join('\n')}
       if(alpha<.005){gl_Position=vec4(2.,2.,2.,1.);return;}
       vec4 eye=viewMatrix*vec4(p,1.);
       if(typeId==5){
          eye+=viewMatrix*vec4(vec3(-wind*.32,1.,0.)*q.y*span.y,0.);
          eye.x+=q.x*span.x;
       }else eye.xy+=q*span;
       gl_Position=projectionMatrix*eye;
     }`,
      fragmentShader: `
      varying vec2 vUv;
      varying float alpha;
      varying float shade;
      uniform int typeId;
      uniform float day;
      void main(){
       float r=dot(vUv,vUv);
       vec3 color=vec3(.9,.94,1.);
       float k=1.-smoothstep(.28,1.,r);
       if(typeId==1||typeId==2){
         color=typeId==1?vec3(1.3,.83,.4):vec3(2.2,2.9,.58);
         k=exp(-r*5.)+.67*exp(-r*74.);
       }else if(typeId==3||typeId==4){
         k=1.-smoothstep(.02,.26,abs(vUv.x)+abs(vUv.y)*.53-.51);
         color=typeId==3?mix(vec3(.3,.066,.008),vec3(.98,.37,.01),shade):vec3(.95,.58,.78);
       }else if(typeId==5){ k*=.76; color=vec3(.62,.77,1.); }
       if(typeId>2)color*=.38+.8*day;
       gl_FragColor=vec4(color,k*alpha);
       #include <tonemapping_fragment>
       #include <colorspace_fragment>
      }`,
      blending: precipitation ? T.NormalBlending : T.AdditiveBlending,
    })
  const make = (rain: boolean) => {
    const geo = rain ? geometry : geometry.clone()
    const field = new T.Mesh(geo, material(rain))
    field.name = rain ? '降水' : '飄散物'
    field.visible = false
    field.frustumCulled = false
    field.renderOrder = rain ? 8 : 7
    field.raycast = () => {}
    scene.add(field)
    return field
  }
  const rain = make(true),
    dust = make(false)
  return (w: Climate, t: number, day: number, low: boolean, intensity = 1, drift = t * w.wind * 0.01) => {
    for (const field of [rain, dust]) {
      const type = field === rain ? (w.sky >= 3 ? w.sky + 2 : 0) : w.scatter
      field.visible = type !== 0
      if (!field.visible) continue
      field.geometry.instanceCount = Math.round(
        (low ? 0.48 : 1) * (field === rain ? 2400 * intensity : type < 3 ? 560 : 400),
      )
      const u = field.material.uniforms
      u.seconds.value = t
      u.traveled.value = drift
      u.wind.value = w.wind * 0.01
      u.day.value = day
      u.typeId.value = type
      field.material.blending = type <= 2 ? T.AdditiveBlending : T.NormalBlending
    }
  }
}
