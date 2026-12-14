import * as T from 'three'
import { Reflector } from 'three/addons/objects/Reflector.js'
import type { Context } from '../engine/artwork'

export const currents = ['溪流', '湖泊', '海面'] as const
interface WaterOptions {
  width?: number
  length?: number
  y?: number
  kind?: number
}
export function water(ctx: Context, options: WaterOptions = {}) {
  const flow = { value: options.kind ?? 0 }
  const wind = { value: 0.35 }
  const direction = { value: new T.Vector3(-0.18, 0.27, -1) }
  const sunPower = { value: 1 }
  const reflected = { value: true }
  const tint = { value: new T.Color(0.16, 0.25, 0.38) }
  const drizzle = { value: 0 }
  const shader = {
    uniforms: {
      color: { value: null },
      tDiffuse: { value: null },
      textureMatrix: { value: null },
      seconds: { value: 0 },
      flow,
      wind,
      direction,
      sunPower,
      reflected,
      tint,
      drizzle,
    },
    vertexShader: `
    uniform mat4 textureMatrix;
    varying vec4 reflection;
    varying vec3 world;
    void main(){
      reflection=textureMatrix*vec4(position,1.);
      world=(modelMatrix*vec4(position,1.)).xyz;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`,
    fragmentShader: `
    varying vec4 reflection;
    varying vec3 world;
    uniform sampler2D tDiffuse;
    uniform float seconds,wind,sunPower,drizzle;
    uniform int flow;
    uniform bool reflected;
    uniform vec3 direction,tint;
    float hash(vec2 p){
     vec3 a=fract(p.xyx*vec3(.1031,.1030,.0973));
     a+=dot(a,a.yzx+33.33);
     return fract((a.x+a.y)*a.z);
    }
    float noise(vec2 st){
      vec2 i=floor(st),f=fract(st);
      f=f*f*(3.-2.*f);
      return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);
    }
    void main(){
     vec2 p=world.xz;
     float t=seconds;
     float a=noise(p*vec2(1.8,8.)-vec2(.24,t*.68))-.5;
     float b=noise(p*vec2(4.,18.)+vec2(t*.21,-t*1.64))-.5;
     float c=noise(p*vec2(8.,33.)-vec2(t*.74,t*2.6))-.5;
     vec2 wave=vec2(b-.2*c, a+b*.63+c*.4);
     if(flow==0)wave*=1.+(wind-.35)*.9;
     if(flow==1)wave=vec2(.53*b+.2*c,.17*a+.49*b-.08*c)*(.12+wind*1.95);
     if(flow==2)wave+=vec2(sin(.65*p.x+1.6*p.y+t),cos(p.y*3.-t*1.3))*(.24+wind*.62);
     if(drizzle>.0){
       vec2 cell=p*2.8;
       float stepTime=t*1.75+hash(floor(cell));
       float age=fract(stepTime);
       vec2 seed=floor(cell)+floor(stepTime);
       vec2 q=fract(cell)-.5+.32*(vec2(hash(seed),hash(seed-9.1))-.5);
       float h=length(q)-age*.36;
       wave+=drizzle*q*exp(-h*h*610.)*(1.-age)*3.;
     }
     vec2 uv=reflection.xy/reflection.w;
     uv+=wave*vec2(.012,.066)/max(1.,reflection.w*.14);
     vec3 mirror=reflected?texture2D(tDiffuse,clamp(uv,.002,.998)).rgb:tint;
     vec3 dir=normalize(cameraPosition-world);
     float fresnel=.23+.72*pow(1.-clamp(dir.y+.12*a,0.,1.),2.);
     vec3 bed=vec3(.029,.116,.096)*(.48+noise(p*2.)*.5+b*.42);
     if(flow==0)bed*=.14+.86*sunPower;
     if(flow!=0)bed=(flow==1?vec3(.028,.113,.115):vec3(.01,.055,.124))*(.31+.68*sunPower+.25*c);
     vec3 col=mix(bed,mirror*vec3(.83,.96,1.),fresnel);
     vec3 ray=reflect(-dir,normalize(vec3(wave.x*.18,1.,wave.y*.24)));
     float light=max(dot(ray,normalize(direction)),0.);
     col+=sunPower*vec3(1.,.74,.34)*(pow(light,160.)*.32+pow(light,1100.)*3.4);
     col+=smoothstep(.61,.76,a+b*.5+c*.31)*.054*(.24+.76*sunPower);
     gl_FragColor=vec4(col,1.);
     #include <tonemapping_fragment>
     #include <colorspace_fragment>
    }`,
  }
  const water = new Reflector(new T.PlaneGeometry(options.width ?? 16, options.length ?? 94), {
    textureWidth: 896,
    textureHeight: 448,
    multisample: 0,
    shader,
  })
  water.name = '水面'
  water.position.y = options.y ?? 0
  // Reflector 會複製 uniforms，將可調參數指向相同物件。
  Object.assign((water.material as T.ShaderMaterial).uniforms, {
    flow,
    wind,
    direction,
    sunPower,
    reflected,
    tint,
    drizzle,
  })
  water.rotation.x = -Math.PI / 2
  ctx.scene.add(water)
  ctx.onDispose(() => water.getRenderTarget().dispose())
  const draw = water.onBeforeRender
  const matrix = new T.Matrix4(),
    projection = new T.Matrix4()
  let dirty = true
  // 鏡頭靜止時只更新漣漪。分塊輸出時用完整視錐，避免各塊的水面斷開。
  water.onBeforeRender = function (renderer, scene, camera, ...args) {
    if (!reflected.value || scene.overrideMaterial || !(camera instanceof T.PerspectiveCamera)) return
    const enabled = camera.view?.enabled
    if (enabled) camera.clearViewOffset()
    if (dirty || !matrix.equals(camera.matrixWorld) || !projection.equals(camera.projectionMatrix)) {
      matrix.copy(camera.matrixWorld)
      projection.copy(camera.projectionMatrix)
      draw.call(water, renderer, scene, camera, ...args)
      dirty = false
    }
    if (enabled && camera.view) {
      camera.view.enabled = true
      camera.updateProjectionMatrix()
    }
  }
  return {
    object: water,
    flow,
    wind,
    direction,
    sunPower,
    reflected,
    tint,
    drizzle,
    resize: (width: number) => {
      water.getRenderTarget().setSize(width, width * 0.5)
      dirty = true
    },
    invalidate: () => (dirty = true),
    animate: (time: number, visible = true) => {
      water.visible = visible
      ;(water.material as T.ShaderMaterial).uniforms.seconds.value = time
    },
  }
}
