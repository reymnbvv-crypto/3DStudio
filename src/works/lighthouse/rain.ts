import type * as T from 'three'
import type { Outdoors } from '../../nature/outdoors'
import type { Craft } from './craft'

// 薄水痕留在玻璃上，細珠沿較大的水滴聚合成的路徑流走。離開窗邊後淡出次像素的高光。
export function rainGlass(m: Craft, sky: Outdoors) {
  const rain = { value: 0 }
  m.pane.customProgramCacheKey = () => 'islandRain'
  m.pane.onBeforeCompile = (s: T.WebGLProgramParametersWithUniforms) => {
    s.uniforms.rain = rain
    s.uniforms.weathered = m.wet
    s.uniforms.worldTime = sky.clock
    s.uniforms.lightness = sky.sky.material.uniforms.day
    s.vertexShader =
      'varying vec2 paneUV;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `
    #include <begin_vertex>
    paneUV=uv;
  `,
      )
    s.fragmentShader =
      `
    varying vec2 paneUV;
    uniform float weathered,rain,worldTime,lightness;
    float randCell(vec2 p){
      vec3 q=fract(vec3(p.xyx)*vec3(.1521,.1099,.1387));
      q+=dot(q,q.yxz+19.19);
      return fract((q.x+q.y)*q.z);
    }
    // x 是水珠的厚度，y 是天空反光，z 是往下流的細線
    vec3 bead(vec2 p,float t,float sliding){
      float lane=randCell(vec2(floor(p.x),81.6));
      p.y+=t*(.36+lane*.79)+lane*3.;
      float r=randCell(floor(p));
      vec2 q=fract(p)-.5;
      q.x+=.47*(lane-.5)+.04*sin(lane*57.+paneUV.y*33.);
      q.y+=.196*sin(r*7.31+lane);
      float sz=mix(.042,.134,r*r);
      float trail=(1.-smoothstep(.006,.029,abs(q.x)))*smoothstep(.0,.126,q.y)*(1.-smoothstep(.124,.45,q.y));
      vec2 d=vec2(q.x,q.y*(1.-sliding*.23)+pow(abs(q.x),2.))/sz;
      float body=1.-smoothstep(.7,1.18,length(d));
      float light=1.-smoothstep(.04,.748,length(d-vec2(.22,-.391)));
      return vec3(body,light,trail*sliding)*smoothstep(.19,.48,r);
    }
  ` +
      s.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
    float weight=weathered*(1.-smoothstep(2.7,7.7,length(vViewPosition)));
    if(weight>.01){
      vec3 drops=bead(paneUV*vec2(48.,64.),0.,0.)*.81;
      drops+=rain*bead(paneUV*vec2(22.,18.),worldTime*.754,1.);
      float glaze=min(1.,drops.x+drops.z*.42);
      outgoingLight=mix(outgoingLight,vec3(.045,.073,.098)+vec3(.82,.95,1.23)*(.32+lightness)*drops.y,weight*glaze);
      diffuseColor.a+=weight*(glaze*.449+.051);
    }
    #include <opaque_fragment>
  `,
      )
  }
  return rain
}
