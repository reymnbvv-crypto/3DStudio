import * as T from 'three'
import { random } from '../engine/art'

/** 四通道週期雜訊。材質可在同一次取樣取得不同尺度的雲層細節。 */
export function cloudNoise(seed = 9107) {
  const r = random(seed),
    n = 256
  const tile = new Uint8Array(n * n * 4)
  for (let i = 0; i < tile.length; i++) tile[i] = Math.floor(r() * 256)
  const map = new T.DataTexture(tile, n, n)
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.generateMipmaps = true
  map.minFilter = T.LinearMipmapLinearFilter
  map.magFilter = T.LinearFilter
  map.needsUpdate = true
  return map
}

export const skyVertex = `
 varying vec3 ray;
 void main(){
   ray=position;
   vec4 p=projectionMatrix*viewMatrix*vec4(position,0.);
   gl_Position=p.xyww;
 }
`
export const skyFragment = `
 varying vec3 ray;
 uniform sampler2D grain;
 uniform vec3 sun;
 uniform vec3 moon;
 uniform sampler2D lunar;
 uniform bool detailed;
 uniform float day;
 uniform float dusk;
 uniform float cover;
 uniform float seconds;
 uniform float wind;
 uniform float rotation;
 uniform float stars;
 uniform vec3 horizon;
 uniform vec3 zenith;
 float field(vec2 p){
    return texture2D(grain,p).r*.5+texture2D(grain,p*2.13).g*.26
          +texture2D(grain,p*4.17).b*.155+texture2D(grain,p*8.32).a*.085;
 }
 vec3 galaxy(vec3 dir){
    vec3 axis=normalize(vec3(.85,-.33,.6));
    float b=dot(dir,axis);
    vec2 uv=vec2(dot(dir,normalize(cross(axis,vec3(0.,1.,0.)))),b);
    float f=field(uv*.14);
    float s=field(uv*.035);
    float dust=exp(-abs(b)*6.)*smoothstep(.13,.8,f)*s;
    vec3 col=mix(vec3(.22,.18,.51),vec3(.68,.37,.28),s)*dust*.66;
    col*=1.-.72*smoothstep(.44,.61,f)*exp(-abs(b-.04)*11.);
    // 向量格點取樣，不在經線接合處重複星點。
    vec3 p=dir*159.;
    vec3 cell=floor(p);
    vec4 h=texture2D(grain,(cell.xy+cell.z*vec2(13.,77.)+.5)/256.,-12.);
    vec3 q=fract(p)-mix(vec3(.19),vec3(.81),h.xyz);
    float size=.068+h.y*.050;
    float v=exp(-dot(q,q)/(size*size));
    col+=mix(vec3(.43,.7,1.),vec3(1.,.75,.42),h.z)*v*pow(h.a,7.)*6.;
    return col;
 }
 void main(){
   vec3 d=normalize(ray);
   float alt=max(0.,d.y);
   float sd=clamp(dot(d,sun),0.,1.);
   float md=clamp(dot(d,moon),0.,1.);
   float glow=dusk*(1.-cover*.94);
   float noon=day*(1.-cover*.76);
   vec3 rgb=mix(horizon,zenith,pow(smoothstep(-.017,.82,alt),.38));
   rgb+=vec3(1.3,.41,.17)*glow*(pow(sd,7.)+pow(sd,42.)*.62);
   rgb+=vec3(.62,.59,.54)*pow(sd,60.)*noon;
   rgb+=mix(vec3(1.,.5,.145),vec3(1.,.96,.87),smoothstep(.09,.46,sun.y))*
        (pow(sd,580.)*1.42+smoothstep(.999815,.999855,sd)*37.)*smoothstep(-.06,.01,sun.y)*(1.-cover);
   if(day<.999){
     float c=cos(rotation),s=sin(rotation);
     vec3 moving=vec3(c*d.x+s*d.z,d.y,c*d.z-s*d.x);
     vec3 light=galaxy(moving)*smoothstep(.0,.24,d.y)*stars;
     if(detailed){
       vec3 right=normalize(cross(moon,vec3(0.,1.,0.)));
       vec2 v=vec2(dot(d,right),dot(d,cross(right,moon)))/.027;
       float r=length(v);
       float edge=max(.001,fwidth(r));
       if(md>.999 && r<1.+edge) {
         float disk=1.-smoothstep(1.-edge,1.+edge,r);
         vec3 sampleMap=texture2D(lunar,v*.49+.5).rgb;
         vec3 n=normalize(vec3(v+(.51*sampleMap.gb-.255),sqrt(max(0.,1.-r*r))));
         float lit=max(0.,dot(n,normalize(vec3(-.63,.21,.83))));
         vec3 body=mix(vec3(.049,.078,.158),vec3(1.62,1.76,1.9),pow(lit,.63))*sampleMap.r;
         light=mix(light,body-rgb,disk);
       }
       light+=vec3(.14,.25,.47)*(.19*pow(md,850.)+.038*pow(md,21.));
     }else{
       float disk=smoothstep(.9996,.99966,md);
       float craters=field(d.xy*1.45);
       light+=vec3(.57,.75,1.)*((1.3+craters*2.4)*disk+.19*pow(md,225.)+.028*pow(md,14.));
     }
     rgb+=light*(1.-day)*(1.-cover);
   }
   vec2 uv=d.xz/(.15+alt)*.014+vec2(wind*seconds*.00014,seconds*.000023);
   float layer=field(uv);
   float cloud=smoothstep(.53-.34*cover,.75-.29*cover,layer);
   vec3 tone=mix(vec3(.013,.022,.05),vec3(1.11,1.21,1.35),day);
   tone=mix(tone,vec3(1.53,.62,.39),dusk*.77);
   tone*=1.45-.88*layer;
   tone+=vec3(1.,.65,.47)*pow(sd,9.)*(1.-layer)*day;
   rgb=mix(rgb,tone*(1.-.7*cover),cloud*smoothstep(.001,.09,alt)*.86);
   rgb=mix(rgb,horizon,smoothstep(.0,.065,-d.y));
   gl_FragColor=vec4(rgb,1.);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
 }`
export function skyMesh(scene: T.Object3D) {
  const uniforms = {
    grain: { value: cloudNoise() },
    sun: { value: new T.Vector3() },
    moon: { value: new T.Vector3() },
    lunar: { value: null as T.Texture | null },
    detailed: { value: false },
    day: { value: 1 },
    dusk: { value: 0 },
    cover: { value: 0 },
    seconds: { value: 0 },
    wind: { value: 0 },
    rotation: { value: 0 },
    stars: { value: 1 },
    horizon: { value: new T.Color() },
    zenith: { value: new T.Color() },
  }
  const sky = new T.Mesh(
    new T.BoxGeometry(2, 2, 2),
    new T.ShaderMaterial({
      uniforms,
      side: T.BackSide,
      depthWrite: false,
      vertexShader: skyVertex,
      fragmentShader: skyFragment,
    }),
  )
  sky.name = '天穹'
  sky.frustumCulled = false
  sky.raycast = () => {}
  sky.renderOrder = 900
  scene.add(sky)
  return { sky, uniforms }
}
