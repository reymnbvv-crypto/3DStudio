import * as T from 'three'
import type { XYZ } from './artwork'

export const maxBeams = 4
interface Beam {
  node: T.Object3D
  color: T.Color
  intensity: number
  radius: number
}
const sources = new WeakMap<T.Scene, Beam[]>()
/** 橢球形散射體，局部空間半徑為 1。光束的可見長度由畫面深度裁切。 */
export function beam(
  scene: T.Scene,
  start: XYZ,
  end: XYZ,
  radius: number,
  color: string,
  intensity: number,
) {
  const list = sources.get(scene) ?? []
  const node = new T.Object3D()
  node.name = '散射光束'
  const a = new T.Vector3(...start),
    b = new T.Vector3(...end)
  const length = a.distanceTo(b)
  if (length < 0.001 || radius <= 0) throw Error('請指定非零的光束長度與半徑。')
  node.position.copy(a).lerp(b, 0.5)
  node.scale.set(radius, radius, length * 0.5)
  node.lookAt(b)
  scene.add(node)
  const source = { node, color: new T.Color(color), intensity, radius }
  list.push(source)
  sources.set(scene, list)
  return source
}
export const hasBeams = (scene: T.Scene) => sources.has(scene)
export function beamUniforms() {
  return {
    beamCount: { value: 0 },
    cameraToBeam: { value: Array.from({ length: maxBeams }, () => new T.Matrix4()) },
    beamColor: { value: Array.from({ length: maxBeams }, () => new T.Color()) },
    projectionInv: { value: new T.Matrix4() },
  }
}
export function updateBeams(
  uniforms: ReturnType<typeof beamUniforms>,
  scene: T.Scene,
  camera: T.PerspectiveCamera,
  enabled: boolean,
) {
  let i = 0
  if (enabled && sources.has(scene)) {
    camera.updateWorldMatrix(true, false)
    uniforms.projectionInv.value.copy(camera.projectionMatrixInverse)
    for (const b of sources.get(scene)!) {
      if (!b.node.visible || b.intensity <= 0) continue
      b.node.updateWorldMatrix(true, false)
      uniforms.cameraToBeam.value[i].copy(b.node.matrixWorld).invert().multiply(camera.matrixWorld)
      uniforms.beamColor.value[i].copy(b.color).multiplyScalar(b.intensity / b.radius)
      if (++i === maxBeams) break
    }
  }
  uniforms.beamCount.value = i
}
export const scatterGLSL = `
 uniform mat4 cameraToBeam[${maxBeams}];
 uniform vec3 beamColor[${maxBeams}];
 uniform mat4 projectionInv;
 uniform int beamCount;
 // 沿視線積分密度 (1 - r²)²。終點最多到第一個不透明表面。
 float integral(float x, float k){
   return x*(k*k+x*x*(.2*x*x-.666666667*k));
 }
 vec3 scatter(vec2 uv, float depth){
   vec4 ray=projectionInv*vec4(uv*2.-1.,.0,1.);
   vec3 dir=ray.xyz / -ray.z;
   vec3 sum=vec3(0.);
   for(int i=0;i<${maxBeams};i++){
     if(i>=beamCount)break;
     vec3 o=cameraToBeam[i][3].xyz;
     vec3 d=mat3(cameraToBeam[i])*dir;
     float unit=length(d);
     d/=unit;
     float mid=-dot(o,d);
     vec3 foot=o+mid*d;
     float k=1.-dot(foot,foot);
     if(k<=0.)continue;
     float span=sqrt(k);
     float a=max(-mid,-span);
     float b=min(depth*unit-mid,span);
     if(a<b)sum+=beamColor[i]*(integral(b,k)-integral(a,k))*length(dir)/unit;
   }
   return sum;
 }
`
