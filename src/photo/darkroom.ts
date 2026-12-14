import * as T from 'three'
import { effectRadius, originalEffects } from '../engine/effects'
import { beamUniforms, updateBeams, scatterGLSL } from '../engine/beams'
import { lightGLSL } from './light'
import type { Options, Tile } from './options'

const vertex = `
 varying vec2 vUv;
 void main(){
   vUv=uv;
   gl_Position=vec4(position.xy,0.,1.);
 }`
const fragment = `
 #include <tonemapping_pars_fragment>
 varying vec2 vUv;
 uniform sampler2D image;
 uniform sampler2D depthMap;
 uniform vec2 clip;
 uniform vec2 sourceSize;
 uniform vec2 origin;
 uniform vec2 total;
 uniform float exposure;
 uniform float warmth;
 uniform float contrast;
 uniform float saturation;
 uniform float vignette;
 uniform float focus;
 uniform float radius;
 uniform float phase;
 uniform int look;
 float distanceAt(vec2 p){
   float d=texture2D(depthMap,p).r;
   return clip.x*clip.y/(clip.y+d*(clip.x-clip.y));
 }
 ${lightGLSL}
 ${scatterGLSL}
 vec3 lens(vec2 uv) {
   vec3 center=texture2D(image,uv).rgb;
   if(radius<.01)return center;
   float z=distanceAt(uv);
   float coc=clamp(abs(1.-focus/z),0.,1.);
   if(radius*coc<.35)return center;
   // 圓形散景，依深度剔除比中心更靠近相機的取樣，減少前景外溢。
   vec3 sum=center;
   float weight=1.;
   for(int i=0;i<24;i++){
     float fi=float(i)+.5;
     float angle=2.39996323*fi+phase;
     vec2 offset=vec2(cos(angle),sin(angle))*sqrt(fi/24.)*coc*radius;
     vec2 p=uv+offset/sourceSize;
     float sampleZ=distanceAt(p);
     float w=smoothstep(.67*z,.96*z,sampleZ);
     sum+=texture2D(image,p).rgb*w;
     weight+=w;
   }
   return sum/weight;
 }
 void main(){
   vec2 pos=(vUv*sourceSize+origin)/total;
   vec3 col=lens(vUv);
   if(occlusion)col*=ambient(vUv,distanceAt(vUv));
   if(bloom)col+=glow(vUv);
   if(beamCount>0)col+=scatter(vUv,distanceAt(vUv));
   col*=exp2(exposure)*vec3(1.+.36*warmth,1.+.03*warmth,1.-.43*warmth);
   col=ACESFilmicToneMapping(col);
   float light=dot(col,vec3(.2126,.7152,.0722));
   col=mix(vec3(light),col,saturation);
   if(look==1){
     col=mix(col,vec3(.004,.028,.045),.34*pow(1.-light,4.));
     col*=vec3(1.13,1.01,.94);
   }else if(look==2){
     col=col*vec3(1.22,.96,.76)+vec3(.018,.009,.003);
   }else if(look==3){
     col=vec3(smoothstep(.005,.98,light));
   }else if(look==4){
     col=col*vec3(.79,1.02,1.19)+vec3(.001,.008,.017)*(1.-light);
   }else if(look==5){
     vec3 faded=mix(vec3(light),col,.83);
     col=(.92*faded+.021)*vec3(1.065,1.,.92)+vec3(.006,.008,.017)*pow(1.-light,2.);
   }else if(look==6){
     float l=dot(col,vec3(.352,.556,.092));
     col=vec3(.007+.961*smoothstep(0.,1.,sqrt(max(l,0.))*.47+.53*l))*vec3(1.014,1.002,.964);
   }
   col=(col-.18)*contrast+.18;
   vec2 d=(pos-.5)*1.41421356;
   col*=1.-vignette*smoothstep(.15,1.,length(d));
   gl_FragColor=sRGBTransferOETF(vec4(clamp(col,0.,1.),1.));
 }`

export const blurRadius = (o: Options, width: number, height: number) =>
  (Math.min(width, height) * 0.0375 * o.depth) / 100

/** 預覽與成品使用同一個調色及景深流程。分塊時提供全圖原點，避免暗角和散景出現接縫。 */
export class Darkroom {
  readonly #input: T.WebGLRenderTarget
  readonly #quad: T.Mesh<T.PlaneGeometry, T.ShaderMaterial>
  readonly #scene = new T.Scene()
  readonly #camera = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1)
  readonly #renderer: T.WebGLRenderer
  readonly #beams = beamUniforms()
  constructor(renderer: T.WebGLRenderer, samples = 0) {
    this.#renderer = renderer
    const hdr = renderer.extensions.has('EXT_color_buffer_float')
    this.#input = new T.WebGLRenderTarget(1, 1, {
      type: hdr ? T.HalfFloatType : T.UnsignedByteType,
      samples: Math.min(renderer.capabilities.maxSamples, samples),
      depthTexture: new T.DepthTexture(1, 1, T.UnsignedIntType),
    })
    this.#quad = new T.Mesh(
      new T.PlaneGeometry(2, 2),
      new T.ShaderMaterial({
        vertexShader: vertex,
        fragmentShader: fragment,
        depthTest: false,
        depthWrite: false,
        toneMapped: false,
        uniforms: {
          ...this.#beams,
          bloom: { value: false },
          occlusion: { value: false },
          reach: { value: 0 },
          pixelAngle: { value: 0 },
          image: { value: this.#input.texture },
          depthMap: { value: this.#input.depthTexture },
          clip: { value: new T.Vector2() },
          sourceSize: { value: new T.Vector2() },
          total: { value: new T.Vector2() },
          origin: { value: new T.Vector2() },
          toneMappingExposure: { value: 1 },
          exposure: { value: 0 },
          warmth: { value: 0 },
          contrast: { value: 1 },
          saturation: { value: 1 },
          vignette: { value: 0 },
          focus: { value: 1 },
          radius: { value: 0 },
          phase: { value: 0 },
          look: { value: 0 },
        },
      }),
    )
    this.#quad.frustumCulled = false
    this.#scene.add(this.#quad)
  }
  draw(
    scene: T.Scene,
    camera: T.PerspectiveCamera,
    opt: Options,
    width: number,
    height: number,
    output: T.WebGLRenderTarget | null = null,
    source: Tile = { x: 0, y: 0, w: width, h: height },
    phase = 0,
  ) {
    const renderer = this.#renderer,
      old = renderer.getRenderTarget()
    const u = this.#quad.material.uniforms
    this.#input.setSize(source.w, source.h)
    const effects = opt.effects ?? originalEffects
    u.occlusion.value = effects.ao
    u.bloom.value = effects.bloom
    u.reach.value = effectRadius(width, height)
    u.pixelAngle.value = (2 * Math.tan(T.MathUtils.degToRad(camera.fov * 0.5))) / height
    updateBeams(this.#beams, scene, camera, effects.beams)
    u.clip.value.set(camera.near, camera.far)
    u.sourceSize.value.set(source.w, source.h)
    u.total.value.set(width, height)
    u.origin.value.set(source.x, height - source.y - source.h)
    u.exposure.value = opt.ev
    u.warmth.value = opt.warmth * 0.01
    u.saturation.value = 1 + opt.saturation * 0.01
    u.contrast.value = 1 + opt.contrast * 0.007
    u.focus.value = opt.focus
    u.radius.value = blurRadius(opt, width, height)
    u.vignette.value = opt.vignette * 0.01
    u.look.value = { natural: 0, cinema: 1, warm: 2, mono: 3, cool: 4, film: 5, silver: 6 }[opt.look]
    u.phase.value = phase
    try {
      renderer.setRenderTarget(this.#input)
      renderer.render(scene, camera)
      renderer.setRenderTarget(output)
      renderer.render(this.#scene, this.#camera)
    } finally {
      renderer.setRenderTarget(old)
    }
  }
  dispose() {
    this.#input.dispose()
    this.#quad.material.dispose()
    this.#quad.geometry.dispose()
  }
}
