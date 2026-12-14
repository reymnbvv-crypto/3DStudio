import * as T from 'three'
import type { Shelter } from './particles'
import { sway } from './garden'
import type { Outdoors } from './outdoors'

/** 將迎雨面的木料、土石和遮罩植被連到同一片天空。僅改變表面，不增加幾何。 */
export function coating(climate: Outdoors, shelter: Shelter) {
  const sky = { value: 0 }
  const tint = { value: new T.Color() }
  const low = { value: new T.Vector3(...shelter.min) }
  const high = { value: new T.Vector3(...shelter.max) }
  const dusk = new T.Color().setRGB(0.094, 0.177, 0.36)
  const daylight = new T.Color().setRGB(1.04, 1.13, 1.12)
  function update(active: boolean) {
    sky.value = active ? climate.state.sky : 0
    tint.value.setScalar(1)
    if (active)
      tint.value.copy(dusk).lerp(daylight, climate.day).multiplyScalar([1, 0.82, 0.73, 0.6, 0.8][sky.value])
  }
  function surface<TMat extends T.MeshStandardMaterial | T.MeshLambertMaterial>(mat: TMat) {
    mat.onBeforeCompile = (program) => {
      Object.assign(program.uniforms, { precipitation: sky, roofLow: low, roofHigh: high })
      program.fragmentShader =
        'uniform int precipitation; uniform vec3 roofLow,roofHigh;\n' +
        program.fragmentShader.replace(
          '#include <normal_fragment_maps>',
          `
          #include <normal_fragment_maps>
          if (precipitation>=3) {
            vec3 p = cameraPosition - vViewPosition*mat3(viewMatrix);
            bool dry=all(greaterThan(p,roofLow)) && all(lessThan(p,roofHigh));
            float slope = (normal * mat3(viewMatrix)).y;
            if(!dry && slope > .08 && p.y>.0) {
              float variation=.5+.23*sin(13.*p.x+5.*p.z)+.14*cos(31.*p.z-22.*p.x)+.09*sin(66.*p.x+59.*p.z);
              float accumulation = smoothstep(.12,.96,slope+variation*.34-.08)*smoothstep(.01,.43,p.y);
              if(precipitation==4) {
                diffuseColor.rgb = mix(diffuseColor.rgb,vec3(.69,.8,.94)*(.79+.2*variation),.92*accumulation);
                #ifdef STANDARD
                  roughnessFactor=mix(roughnessFactor,.89,accumulation);
                  metalnessFactor*=1.-accumulation;
                #endif
              } else {
                diffuseColor.rgb *= 1.-.44*accumulation;
                #ifdef STANDARD
                  roughnessFactor=mix(roughnessFactor,.17,accumulation*.91);
                #endif
              }
            }
          }
        `,
        )
    }
    mat.customProgramCacheKey = () => 'rain-and-snow'
    return mat
  }
  function foliage(
    mesh: T.InstancedMesh<T.BufferGeometry, T.MeshLambertMaterial | T.MeshBasicMaterial>,
    amount: number,
  ) {
    const m = mesh.material
    sway(m, climate, amount)
    const bend = m.onBeforeCompile
    m.onBeforeCompile = (shader, renderer) => {
      bend.call(m, shader, renderer)
      shader.uniforms.precipitation = sky
      shader.uniforms.canopy = tint
      shader.fragmentShader =
        'uniform int precipitation; uniform vec3 canopy;\n' +
        shader.fragmentShader.replace(
          '#include <color_fragment>',
          `
        #include <color_fragment>
        #ifdef USE_MAP
        if(precipitation==4) {
          float spark = smoothstep(.008,.132,diffuseColor.g+.13*diffuseColor.r);
          float frost = smoothstep(.14,.98,vMapUv.y+.055)*(.17+.94*spark);
          diffuseColor.rgb = mix(diffuseColor.rgb,vec3(.48,.57,.68),frost*.67);
        }
        #endif
        ${m instanceof T.MeshBasicMaterial ? 'diffuseColor.rgb*=canopy;' : ''}
        `,
        )
    }
    m.customProgramCacheKey = () => 'leaf-' + amount
    if (mesh.castShadow) {
      const depth = new T.MeshDepthMaterial({
        depthPacking: T.RGBADepthPacking,
        map: m.map,
        alphaTest: m.alphaTest,
        side: T.DoubleSide,
      })
      sway(depth, climate, amount)
      mesh.customDepthMaterial = depth
    }
  }
  return { surface, foliage, update }
}
export type Coating = ReturnType<typeof coating>
