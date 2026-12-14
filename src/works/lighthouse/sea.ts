import * as T from 'three'
import { cloudNoise } from '../../nature/sky'
import type { Outdoors } from '../../nature/outdoors'
import { clamp, field, grid, mix, smooth } from './island'

// 與陸地同源的水深圖。岸邊採密集格點，外海按距離延伸到地平線。
export function sea(scene: T.Scene, sky: Outdoors) {
  const depth = new T.DataTexture(
    Uint8Array.from(field(), (h) => Math.round(255 * clamp((h + 5) / 12))),
    grid + 1,
    grid + 1,
    T.RedFormat,
  )
  depth.minFilter = depth.magFilter = T.LinearFilter
  depth.needsUpdate = true
  const uniforms = {
    bed: { value: depth },
    grain: { value: cloudNoise(721) },
    wind: sky.wind,
    seconds: sky.clock,
    flood: { value: 0 },
    light: { value: sky.sun.position.clone() },
    day: { value: 1 },
    storm: { value: 0 },
    horizon: { value: sky.horizon },
    mist: { value: 0 },
  }
  const surface = new T.ShaderMaterial({
    uniforms,
    side: T.DoubleSide,
    forceSinglePass: true,
    vertexShader: `
    uniform float seconds,wind,flood;
    uniform sampler2D bed;
    varying vec3 point;
    varying vec3 normalSea;
    varying float crest;
    void main(){
      vec2 p=position.xz;
      float h=texture2D(bed, p/160.5+.5).r*12.-5.;
      float exposed=mix(.26,1.,smoothstep(.1,4.,flood-h));
      float t=mod(seconds,2000.);
      vec2 u=p+.994*sin(p.yx*.291)+1.68*sin(vec2(.169*p.y+.18*p.x,.149*p.x-.349*p.y)+t*.149);
      vec4 phase=vec4(dot(u,vec2(.63,.36)),dot(u,vec2(.33,-.86)),dot(u,vec2(1.87,.38)),dot(u,vec2(1.3,-1.76)))
              -t*vec4(1.42,1.55,2.9,3.45);
      vec4 amp=vec4(.19,.148,.05,.037)*(.32+wind*1.46)*exposed*(1.-smoothstep(63.,92.,max(abs(p.x),abs(p.y))));
      amp*=.81+.32*sin(p.y*.271+p.x*.159-t*.183);
      vec4 deriv=cos(phase)*amp;
      crest=dot(amp,sin(phase));
      point=vec3(p.x,flood+crest,p.y);
      normalSea=vec3(-dot(deriv,vec4(.63,.33,1.87,1.3)),1.,-dot(deriv,vec4(.36,-.86,.38,-1.76)));
      gl_Position=projectionMatrix*viewMatrix*vec4(point,1.);
    }
   `,
    fragmentShader: `
    varying vec3 point;
    varying vec3 normalSea;
    varying float crest;
    uniform sampler2D bed,grain;
    uniform float wind,day,storm,seconds,mist;
    uniform vec3 light,horizon;
    float foamNoise(vec2 p){
       return texture2D(grain,p*.012).r*.47 + texture2D(grain,p*.027).g*.27
           + texture2D(grain,p*.062).b*.18+texture2D(grain,p*.11).a*.08;
    }
    void main(){
      vec2 p=point.xz;
      float t=mod(seconds,2000.);
      float depth=point.y+5.-texture2D(bed,p/160.5+.5).r*12.;
      depth=mix(depth,6.,smoothstep(72.,80.,max(abs(p.x),abs(p.y))));
      vec3 V=cameraPosition-point;
      float dist=length(V);
      V=normalize(V);
      vec2 q=(p+vec2(1.41,.89)*sin(p.yx*.257+t*.125))*vec2(.017,.063);
      vec2 chop=texture2D(grain,q-vec2(t*.023,t*.048)).xy-.5;
      chop+=(texture2D(grain,q.yx*vec2(.31,1.72)-vec2(.029*t,.04*t)).zw-.5)*.65;
      chop+=storm*(texture2D(grain,p*.097+t*.08).rg-.5)*.6;
      vec2 swell=texture2D(grain,p*vec2(.0015,.0075)-t*.006).xy-.5;
      vec3 N=normalize(normalSea+vec3(chop.x,0.,chop.y)*(.12+wind*.42)+vec3(swell.x,0.,swell.y)*(.11+.24*wind));
      float glint=max(0.,dot(normalize(light),reflect(-V,N)));
      float edge=pow(1.-clamp(dot(N,V),0.,1.),3.4);
      vec3 ocean=mix(vec3(.019,.33,.292),vec3(.006,.082,.121),smoothstep(-.2,4.7,depth));
      float wash=foamNoise(p*.34-vec2(t*.18,.0));
      ocean*=.77+wash*.5+.4*crest;
      float luma=.17+day*.83;
      vec3 col=mix(ocean*luma,horizon*(.29+.39*edge),.11+edge*.81);
      col+=mix(vec3(.43,.69,1.),vec3(1.,.63,.32),day)*
        (pow(glint,36.)*.23+pow(glint,270.)*.85+pow(glint,640.)*4.)*(.14+day*.9)*(1.-storm*.89);
      float n=foamNoise(p+chop*.24-vec2(.66*t,.11*t));
      float rim=depth+(wash-.5)*1.85+.19*sin(3.7*depth+t*1.65);
      float swash=(1.-smoothstep(-.05,1.37,rim))*smoothstep(.357,.638,n);
      float lace=1.-smoothstep(.01,.17,abs(rim-.49+(n-.5)*1.1));
      float white=smoothstep(.37,.72,crest+n*.39+wind*.1-.2);
      float foam=clamp(swash+lace*.59+white*.93,0.,1.);
      col=mix(col,vec3(.78,.91,.91)*luma,foam*.91);
      float farFade=max(smoothstep(125.,460.,dist),1.-exp(-mist*mist*dist*dist));
      col=mix(col,horizon*.77,farFade);
      gl_FragColor=vec4(col,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
  })
  function gridMesh(n: number) {
    const g = new T.PlaneGeometry(2, 2, n, n).rotateX(-Math.PI / 2)
    const pos = g.attributes.position
    function project(v: number) {
      const d = Math.abs(v)
      return Math.sign(v) * mix(d * 98, 630, smooth(0.82, 1, d) ** 2)
    }
    for (let i = 0; i < pos.count; i++) pos.setXYZ(i, project(pos.getX(i)), 0, project(pos.getZ(i)))
    g.boundingSphere = new T.Sphere(new T.Vector3(), 902)
    return g
  }
  const main = gridMesh(246),
    small = gridMesh(134)
  const mesh = new T.Mesh(main, surface)
  mesh.name = '大西洋・潮線與白沫'
  scene.add(mesh)
  return {
    mesh,
    update(tide: number, rain: number) {
      uniforms.flood.value = tide
      uniforms.day.value = sky.day
      uniforms.light.value.copy(sky.sun.position).sub(sky.sun.target.position).normalize()
      uniforms.storm.value = rain
      uniforms.mist.value = sky.fog.density
    },
    detail(low: boolean) {
      mesh.geometry = low ? small : main
    },
    dispose() {
      ;(mesh.geometry === small ? main : small).dispose()
    },
  }
}
