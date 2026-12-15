import * as T from 'three'
import { box, cyl, group, mat, mesh, paint, pipe } from '../../engine/art'
import { aura } from './beacon'
import { house, PI, sin, clamp } from './island'
import { joinParts, lathe, panel, ring, type Craft } from './craft'
import type { Life } from './life'
import type { Outdoors } from '../../nature/outdoors'

/** 低畫質沒有太陽陰影與後製。以實際房間、窗位、法線和距離估算室內間接光，讓門口和屋外保持明暗落差。 */
const ambient = `
 uniform vec4 keeperLights;
 uniform vec3 outsideColor;
 uniform vec3 sunshine;
 float pool(vec3 offset, vec3 n){
   float d=dot(offset,offset);
   return (.31+.92*max(0.,dot(offset,n)*inversesqrt(d+.013)))/(1.+.63*d);
 }
 float frameLight(vec3 offset, vec3 n){
   return smoothstep(-.9,.2,dot(n,offset)+.25)*(.31+1.25*pool(offset,n))/(1.+dot(offset,offset)*.31);
 }
 void insideLight(inout vec3 outColor,vec3 albedo, vec3 p,vec3 n){
  float day=keeperLights.x;
  float lamp=keeperLights.y;
  float fire=keeperLights.z;
  float opening=keeperLights.w;
  vec3 warm=vec3(1.,.57,.229);
  vec3 skylight=outsideColor*(.06+day*.938);
  vec3 room=vec3(7.041,1.603,4.552)-abs(p-vec3(-6.,11.699,2.));
  if(min(min(room.x,room.z),room.y) > 0.){
    vec3 west=vec3(-13.,11.83,3.66)-p;
    vec3 back=vec3(-11.811,11.873,-2.47)-p;
    float westMask=1.-smoothstep(-9.9,-6.1,p.x);
    float galley=1.-smoothstep(.4,1.87,p.z);
    float kitchen=westMask*(1.-galley*smoothstep(-10.77,-10.55,p.x));
    float nearFire=smoothstep(-5.9,-2.61,p.x)*smoothstep(.71,1.19,p.z);
    float front=smoothstep(.82,1.49,p.z);
    float inWindow=frameLight(west,n)*westMask*front+
         frameLight(back,n)*kitchen*galley+
         frameLight(vec3(-10.62,11.83,6.49)-p,n)*front*.82+
         frameLight(vec3(-2.25,11.83,6.49)-p,n)*front*.92+
         (frameLight(vec3(-9.34,11.72,-2.49)-p,n)+frameLight(vec3(-5.63,11.72,-2.49)-p,n)
          +frameLight(vec3(-.632,11.93,-2.49)-p,n))*(1.-front)*.89+
         frameLight(vec3(-6.,11.44,6.5)-p,n)*opening;
    vec3 direct=vec3(0.);
    if(sunshine.x<-.01 && front>.0 && westMask>0.){
      vec2 hit=west.yz-sunshine.yz*west.x/sunshine.x;
      vec2 aperture=1.-smoothstep(vec2(.64,.964),vec2(1.021,1.36),abs(hit));
      float post=smoothstep(.028,.119,abs(hit.y))*smoothstep(.021,.132,abs(hit.x+.29));
      direct=vec3(1.,.811,.492)*day*front*aperture.x*aperture.y*post*max(0.,dot(n,sunshine));
    }
    float lampBloom=pool(vec3(-11.664,12.413,3.538)-p,n)*(.27+.73*front)+.52*pool(vec3(-11.831,12.597,-1.138)-p,n);
    float stove=pool(vec3(.124,10.77,3.143)-p,n);
    float edge=clamp(min(room.x,room.z),0.,1.);
    float ao=.65+.35*smoothstep(.013,.665,edge+min(room.y,.81));
    vec3 bounce=warm*((2.08*lampBloom+.065)*lamp*(.13+.87*kitchen)+4.56*stove*fire*nearFire);
    outColor=(outColor*(.245+.182*inWindow)+albedo*(bounce+skylight*(inWindow*.47+.044)+direct*.937))*ao;
  } else if(p.y>9.78 && p.y<14.46 && p.x>3.199 && p.x<8.81 && p.z>8.735 && p.z<13.262){
    float windows=frameLight(vec3(7.705,11.78,13.19)-p,n)+frameLight(vec3(3.2,11.773,10.851)-p,n)+frameLight(vec3(6.,11.856,8.79)-p,n);
    outColor=outColor*.33+albedo*(skylight*(.17+windows*.612)+warm*.048);
  } else if(p.y>=18.966 && p.y<36.987 && length(p.xz-vec2(6.,-34.))<3.268) {
    vec3 light=vec3(6.,21.333+4.5*floor((p.y-19.)/4.5),-32.911);
    float nearWall=smoothstep(1.81,3.236,length(p.xz-vec2(6.,-34.)));
    outColor=outColor*(.23+.123*nearWall)+albedo*(warm*(pool(light-p,n)*.622+.041)+skylight*(.043+.086*nearWall));
  } else if(lamp>.0 && p.y<13.33 && p.y>8.3 && p.x< -8.7 && p.x> -17.1 && p.z> -6.7 && p.z<10.2) {
    float v=0.;
    if(p.x< -13.05) v=pool(vec3(-13.,11.74,3.66)-p,n);
    if(p.z< -2.51) v=pool(vec3(-11.81,11.724,-2.5)-p,n);
    if(p.z>6.5) v=pool(vec3(-10.62,11.646,6.5)-p,n);
    outColor+=albedo*warm*v*lamp*.966;
  }
 }
`

function bounceLighting(scene: T.Scene, sky: Outdoors) {
  const keeperLights = { value: new T.Vector4() }
  const sunshine = { value: new T.Vector3() }
  const outsideColor = { value: new T.Color() }
  const registered = new Set<T.Material>()
  scene.traverse((o) => {
    if (!(o instanceof T.Mesh) || o instanceof T.InstancedMesh) return
    const material = o.material
    if (!(material instanceof T.MeshStandardMaterial) || material.transparent || registered.has(material))
      return
    registered.add(material)
    const old = material.onBeforeCompile.bind(material)
    const cache = material.customProgramCacheKey()
    material.customProgramCacheKey = () => cache + '+island'
    material.onBeforeCompile = (shader, renderer) => {
      old(shader, renderer)
      Object.assign(shader.uniforms, { keeperLights, sunshine, outsideColor })
      shader.fragmentShader =
        ambient +
        shader.fragmentShader.replace(
          '#include <opaque_fragment>',
          `
    outgoingLight-=totalEmissiveRadiance;
    insideLight(outgoingLight,diffuseColor.rgb,cameraPosition-vViewPosition*mat3(viewMatrix),normalize(normal*mat3(viewMatrix)));
    outgoingLight+=totalEmissiveRadiance;
    #include <opaque_fragment>`,
        )
    }
  })
  return (lamp: number, fire: number, opened: boolean) => {
    keeperLights.value.set(sky.day, lamp, fire, Number(opened))
    sunshine.value
      .copy(sky.sun.position)
      .sub(sky.sun.target.position)
      .normalize()
      .multiplyScalar(sky.sun.intensity * 0.29)
    outsideColor.value.copy(sky.ambient.color)
  }
}

function pendant(g: T.Group, m: Craft, globe: T.Material, x: number, y: number, z: number) {
  const p = group(g, x, house + y, z)
  cyl(p, m.bronze, 0.124, 0.049, 0, 3.011 - y, 0)
  cyl(p, m.black, 0.009, 2.902 - y, 0, (2.902 - y) / 2 + 0.089, 0, 7)
  cyl(p, m.brass, 0.073, 0.144, 0, 0.101, 0, 16)
  lathe(
    p,
    m.blue,
    [
      [0.364, -0.133],
      [0.351, -0.104],
      [0.254, -0.046],
      [0.196, 0.017],
      [0.142, 0.084],
      [0.064, 0.124],
    ],
    0,
    0,
    0,
    32,
  )
  ring(p, m.brass, 0.36, 0.012, 0, -0.117, 0, 32)
  cyl(p, m.cream, 0.338, 0.032, 0, -0.126, 0, 32)
  lathe(
    p,
    globe,
    [
      [0, -0.288],
      [0.091, -0.266],
      [0.154, -0.189],
      [0.16, -0.139],
      [0.119, -0.089],
    ],
    0,
    0,
    0,
    24,
  )
}

export function lights(scene: T.Scene, m: Craft, sky: Outdoors, life: Life) {
  const globe = mat('#ffebbd', 0.36, 0, { emissive: '#ffb545' })
  const fittings = group(scene)
  fittings.name = '廚房搪瓷吊燈與牆燈'
  pendant(fittings, m, globe, -11.664, 2.489, 3.538)
  pendant(fittings, m, globe, -11.807, 2.64, -1.138)
  pipe(
    fittings,
    m.black,
    0.014,
    [
      [-11.66, 2.995 + house, 3.538],
      [-11.646, 3.003 + house, 3],
      [-11.66, 2.99 + house, 0.319],
      [-11.81, 3.015 + house, -1.14],
    ],
    11,
  )
  const sconces = group(fittings, -7.551, house + 2.16, 6.153)
  panel(sconces, m.wood, '#705039', 0.222, 0.308, 0.046, 0, 0, 0.029, 0.22)
  box(sconces, m.brass, 0.047, 0.136, 0.219, 0, 0.032, -0.062)
  cyl(sconces, globe, 0.116, 0.181, 0, 0.125, -0.179, 16, 0.16)
  ring(sconces, m.bronze, 0.16, 0.008, 0, 0.219, -0.179)
  joinParts(fittings)
  const bulbs = [
    aura(scene, '#ffb94e', -11.664, house + 2.172, 3.538, 2.178),
    aura(scene, '#ffad45', -11.807, house + 2.33, -1.138, 1.922),
  ]
  // 光暈只向窗外畫。夜間從北崖能讀到窗格，人在室內仍能透過玻璃看海。
  const map = paint(148, 148, (c, w, h) => {
    const halo = c.createRadialGradient(w * 0.52, h * 0.458, 0, w * 0.52, h * 0.458, w * 0.79)
    halo.addColorStop(0, '#fff5c1')
    halo.addColorStop(0.46, '#ffc269')
    halo.addColorStop(1, '#df762c')
    c.fillStyle = halo
    c.fillRect(0, 0, w, h)
  })
  const panelLight = new T.MeshBasicMaterial({
    color: '#ffc977',
    transparent: true,
    opacity: 0,
    depthWrite: false,
    blending: T.AdditiveBlending,
    map,
  })
  const window = (x: number, y: number, z: number, w: number, h: number, a: number) => {
    const pane = mesh(scene, new T.PlaneGeometry(w, h), panelLight, x, y, z)
    pane.rotation.y = a
    pane.castShadow = false
    pane.name = '廚房窗光'
    const glow = aura(scene, '#ff932b', x + 0.396 * sin(a), y, z + 0.396 * Math.cos(a), w * 3.11)
    return glow
  }
  const windows = [
    window(-11.814, house + 1.823, -2.474, 1.413, 1.431, PI),
    window(-10.62, house + 1.698, 6.477, 2.14, 1.526, 0),
    window(-12.956, house + 1.752, 3.66, 2.384, 1.603, -PI / 2),
    window(-12.953, house + 1.705, -0.752, 1.567, 1.526, -PI / 2),
  ]
  const diffuse = bounceLighting(scene, sky)
  let level = Number(life.lamp)
  return (time: number, camera: T.PerspectiveCamera, dt: number, reset: boolean) => {
    const target = Number(life.lamp)
    const step = dt / 0.56
    level = reset || !life.reduced ? target : level + clamp(target - level, -step, step)
    const lamp = level * level * (3 - 2 * level)
    const hearth = life.fire
      ? life.reduced
        ? 0.775
        : 0.792 + 0.09 * sin(time * 5.19) + 0.032 * sin(time * 13.21) + 0.058 * sin(time * 2.653)
      : 0
    diffuse(lamp, hearth, life.front)
    globe.emissiveIntensity = lamp * 3.776
    panelLight.opacity = lamp * (0.071 + 0.89 * (1 - sky.day))
    for (const b of bulbs) b.material.opacity = 0.368 * lamp
    for (const w of windows) {
      const d = camera.position.distanceTo(w.position)
      w.material.opacity = clamp((d - 3) / 12) * lamp * (0.085 + 0.53 * (1 - sky.day))
    }
  }
}
