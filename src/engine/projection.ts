import * as T from 'three'

/** 適用於缺少 UV 的靜態模型。沿模型三軸投射可重複的色彩及法線，旋轉時紋理跟著模型。 */
export function triplanar<M extends T.MeshStandardMaterial>(material: M, tilesPerUnit = 1) {
  if (!material.map) return material
  if (material.normalMap) material.normalMapType = T.ObjectSpaceNormalMap
  material.onBeforeCompile = (shader) => {
    const vary = 'varying vec3 localPoint,modelNormal;\n'
    shader.uniforms.tilesPerUnit = { value: tilesPerUnit }
    shader.vertexShader =
      vary +
      'uniform float tilesPerUnit;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
       localPoint=position*tilesPerUnit;
       modelNormal=normal;`,
      )
    shader.fragmentShader =
      vary +
      shader.fragmentShader
        .replace(
          '#include <map_fragment>',
          `
      vec3 tri=abs(modelNormal);
      tri*=tri;
      tri*=tri;
      tri/=max(dot(tri,vec3(1.)),.000001);
      #ifdef USE_MAP
        diffuseColor*=texture2D(map,localPoint.zy)*tri.x
                     +texture2D(map,localPoint.xz)*tri.y
                     +texture2D(map,localPoint.xy)*tri.z;
      #endif
      `,
        )
        .replace(
          '#include <normal_fragment_maps>',
          `
      #ifdef USE_NORMALMAP_OBJECTSPACE
        vec2 nx=(texture2D(normalMap,localPoint.zy).rg*2.-1.)*normalScale;
        vec2 ny=(texture2D(normalMap,localPoint.xz).rg*2.-1.)*normalScale;
        vec2 nz=(texture2D(normalMap,localPoint.xy).rg*2.-1.)*normalScale;
        vec3 d=vec3(0.,nx.y,nx.x)*tri.x+vec3(ny.x,0.,ny.y)*tri.y+vec3(nz,0.)*tri.z;
        normal=normalize(normalMatrix*(modelNormal+d));
        #ifdef DOUBLE_SIDED
          normal*=faceDirection;
        #endif
      #endif
    `,
        )
  }
  material.customProgramCacheKey = () => 'triplanar'
  return material
}
