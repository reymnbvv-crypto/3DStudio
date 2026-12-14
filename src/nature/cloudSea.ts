import * as T from 'three'
import type { Outdoors } from './outdoors'

/** 山腰雲海。視差與起伏由頂點處理，像素著色按日照方向估計雲頂和背光。 */
export function cloudSea(parent: T.Object3D, env: Outdoors, level = -5, radius = 230) {
  const uniforms = env.sky.material.uniforms
  const common = `
    uniform sampler2D grain;
    uniform float seconds;
    uniform float wind;
    varying vec3 world;
    float billow(vec2 point) {
      vec2 t=vec2(seconds*.00019*wind,seconds*.000031);
      vec2 p=point*.000292+t;
      mat2 spin=mat2(.86,.5,-.5,.86);
      vec4 n=textureLod(grain,p,0.);
      vec2 w=(n.gb-.5)*.00152;
      p+=w;
      float f=.46*n.r;
      p=spin*p*2.05+t*.41;
      f+=.26*textureLod(grain,p,0.).g;
      p=spin*p*2.1-t*.27;
      f+=.158*textureLod(grain,p,0.).b;
      p=spin*p*2.05;
      f+=.081*textureLod(grain,p,0.).a;
      f+=.041*textureLod(grain,p*1.93,0.).r;
      return smoothstep(.17,.913,f);
    }
  `
  function grid(steps: number) {
    const geo = new T.PlaneGeometry(2 * radius, 2 * radius, steps, steps).rotateX(-Math.PI / 2)
    // 在近處配置更多頂點。
    const p = geo.attributes.position
    for (let i = 0; i < p.count; i++) {
      const spread = (v: number) => v * (0.22 + (0.78 * Math.abs(v)) / radius)
      p.setX(i, spread(p.getX(i)))
      p.setZ(i, spread(p.getZ(i)))
    }
    return geo
  }
  const m = new T.ShaderMaterial({
    uniforms,
    side: T.DoubleSide,
    vertexShader:
      common +
      `
      void main(){
        world=(modelMatrix*vec4(position,1.)).xyz;
        world.y+=6.0*(billow(world.xz)-.5);
        gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
      }
    `,
    fragmentShader:
      common +
      `
      uniform vec3 horizon;
      uniform vec3 sun;
      uniform vec3 moon;
      uniform float day;
      uniform float dusk;
      uniform float cover;
      void main(){
        vec3 ray=normalize(world-cameraPosition);
        vec2 p=world.xz;
        float f=billow(p);
        vec3 key=normalize(mix(moon,sun,day));
        vec2 dir=normalize(key.xz+vec2(0.0001));
        float slope=f-billow(p+dir*.82);
        float ao=clamp(.58+.52*f+.58*(f-billow(p+dir*3.7))+slope*.67,.14,1.24);
        float forward=pow(max(0.,dot(sun,ray)),5.);
        float silver=smoothstep(.35,.92,f+1.22*slope);
        vec3 cool=mix(vec3(.014,.026,.075),vec3(.405,.62,.99),day);
        vec3 warm=mix(vec3(.19,.29,.54),vec3(1.70,1.82,2.04),day);
        cool=mix(cool,vec3(.237,.195,.38),.81*dusk);
        warm=mix(warm,vec3(2.3,1.07,.60),dusk*.96);
        vec3 c=mix(cool,warm,clamp(.16+silver*.51+slope*1.78+f*.25,0.,1.))*ao;
        c+=dusk*vec3(1.52,.58,.13)*forward*(.24+silver*1.4);
        c=mix(c,horizon*(.5+ao*.43),cover*.74);
        c=mix(c,horizon+vec3(1.13,.35,.14)*forward*dusk*(1.-cover),smoothstep(49.,223.,distance(world,cameraPosition)));
        gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  })
  let current = 112
  const sea = new T.Mesh(grid(current), m)
  sea.position.y = level
  sea.name = '流動雲海'
  parent.add(sea)
  return {
    sea,
    detail: (level: 'low' | 'standard' | 'photo') => {
      const steps = level === 'low' ? 64 : level === 'photo' ? 178 : 112
      if (steps === current) return
      sea.geometry.dispose()
      current = steps
      sea.geometry = grid(steps)
    },
  }
}
