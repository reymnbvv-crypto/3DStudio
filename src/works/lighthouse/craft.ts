import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { box, mat, mesh, paint, random, shadowMap, tau } from '../../engine/art'
import type { Context, XYZ } from '../../engine/artwork'
import { cloudNoise } from '../../nature/sky'
import { joinParts } from '../../models/architecture'

/** 色斑、細孔、流掛依實際公尺取樣。連續座標保留跨石縫的雨痕，木工另給每塊板獨立的順紋座標。 */
export function materials(ctx: Context) {
  const grain = cloudNoise(38562)
  const wet = { value: 0 }
  const all = new Map<string, T.MeshStandardMaterial>()
  type Kind = 'ashlar' | 'oak' | 'chalk' | 'iron' | 'wool' | 'slate'
  const coat = (kind: Kind, base: string, roughness = 0.82, metalness = 0) => {
    const m = mat(base, roughness, metalness)
    m.name = kind + ' ' + base
    m.vertexColors = true
    m.customProgramCacheKey = () => kind
    m.onBeforeCompile = (s) => {
      s.uniforms.grain = { value: grain }
      s.uniforms.raincoat = wet
      s.vertexShader =
        'varying vec3 surf; varying vec2 board;\n' +
        s.vertexShader.replace(
          '#include <begin_vertex>',
          `
    #include <begin_vertex>
    surf=(modelMatrix*vec4(position,1.)).xyz;
    board=uv;
   `,
        )
      const skin: Record<Kind, string> = {
        ashlar: `
     vec2 q=board*vec2(.017,.031);
     vec4 bed=texture2D(grain,q+grit.xy*.00117);
     vec4 inclusion=texture2D(grain,q*4.06+bed.ba*.0047);
     vec4 fleck=texture2D(grain,board*.327+bed.ar*.0031);
     float crack=1.-smoothstep(.003,.049,abs(.64*bed.g+.19*inclusion.b+.17*grit.b-.528));
     float quartz=smoothstep(.65,.817,bed.a*.42+inclusion.r*.32+pores.r*.26);
     float vein=crack*smoothstep(.46,.73,cloud.g*.34+bed.r*.48+fleck.y*.18);
     float pit=smoothstep(.678,.89,fleck.z*.46+pores.a*.25+grit.r*.29);
     float grainMix=.31*bed.x+.25*grit.x+.21*inclusion.y+.23*fleck.g;
     pigment=.455+.81*grainMix+.184*cloud.z+.23*vein+.39*quartz-.57*pit;
     relief=(inclusion.z*.59+grit.b*.37+fleck.g*.58+quartz*.3-pit*.86)*.49;
     float colony=stain.x*.43+cloud.y*.26+grit.y*.16+fleck.y*.15;
     float moss=smoothstep(.554,.837,colony);
     float lichen=smoothstep(.642,.717,colony+pores.x*.074);
     dye=mix(vec3(1.),vec3(.52,.68,.25),moss*.79);
     dye=mix(dye,vec3(1.26,1.,.38),lichen*smoothstep(.61,.781,pores.w*.6+cloud.b*.4)*.71);
     wash=.62;`,
        oak: `
     vec2 wood=board*vec2(.009,.144);
     vec2 plank=board*vec2(1.085,3.78);
     vec3 scar=texture2D(grain,(floor(plank)+.5)/256.,-10.).rgb;
     vec2 dist=(fract(plank)-(.248+.504*scar.xy))*vec2(1.83,1.);
     float knot=max(0.,1.-length(dist)*5.3)*smoothstep(.346,.748,scar.b);
     float curl=texture2D(grain,wood*vec2(.3,.078)).g;
     wood.y+=.013*curl-.056*knot*dist.y;
     float ring=texture2D(grain,wood).r;
     float strand=texture2D(grain,wood*vec2(1.6,3.9)+vec2(0.,.008*ring)).g;
     float cut=1.-smoothstep(.017,.159,ring);
     float heart=knot*(.63+.32*cos(37.*knot));
     pigment=.611+ring*.29+strand*.26+pores.g*.13+.097*cloud.b-cut*.17-heart*.51;
     relief=(strand+ring-cut-heart)*.15;
     wash=.49;`,
        chalk: `
     vec4 runs=texture2D(grain, proj*vec2(.058,.0019)+cloud.bg*.002);
     float damp=smoothstep(.36,.82,runs.y*.24+stain.g*.32+cloud.r*.26+pores.a*.18);
     float chips=smoothstep(.64,.88,pores.g*.3+cloud.y*.5+grit.g*.2);
     dye=mix(vec3(1.),vec3(.41,.32,.22),chips*.64+damp*.42);
     pigment=.86+pores.y*.13+grit.g*.08+cloud.z*.10;
     relief=(grit.r*.42+pores.a+chips*.97)*.19;
     wash=.29;`,
        iron: `
     float rust=smoothstep(.55,.78,cloud.r*.42+grit.g*.25+pores.g*.13+stain.x*.2);
     dye=mix(vec3(1.),vec3(1.45,.83,.51),rust);
     pigment=.69+.34*pores.x+grit.b*.24;
     relief=(pores.b+rust)*.15;
     wash=.5;`,
        wool: `
     float threads=texture2D(grain,proj*vec2(.66,.068)).g+texture2D(grain,proj.yx*vec2(.57,.071)).b;
     pigment=.81+threads*.16+cloud.b*.11;
     relief=threads*.18;
    `,
        slate: `
     float seam=texture2D(grain,proj*vec2(.006,.067)+grit.xy*.003).b;
     pigment=.58+.37*cloud.x+.36*seam+.17*pores.a;
     relief=(seam+grit.z*.3)*.25;
     wash=.72;`,
      }
      s.fragmentShader =
        'uniform sampler2D grain; uniform float raincoat; varying vec3 surf; varying vec2 board;\n' +
        s.fragmentShader
          .replace(
            '#include <color_fragment>',
            `
    #include <color_fragment>
    vec2 proj=vec2(surf.x+.69*surf.z,surf.y-.51*surf.z+.39*surf.x);
    vec4 stain=texture2D(grain,proj*.00147);
    vec4 cloud=texture2D(grain,proj*.0081+stain.xy*.002);
    vec4 grit=texture2D(grain,proj*.074);
    vec4 pores=texture2D(grain,proj*.418);
    float relief=0.,pigment=1.,wash=0.;
    vec3 dye=vec3(1.);
    ${skin[kind]}
    bool sheltered=surf.y>10.1 && surf.y<13.23 && ((abs(surf.x+6.)<7.03 && abs(surf.z-2.)<4.52)||(abs(surf.x-6.)<2.81&&abs(surf.z-11.)<2.26)||(abs(surf.x-11.)<3.02&&abs(surf.z)<3.26));
    sheltered=sheltered||(surf.y>18.95&&surf.y<40.81&&length(surf.xz-vec2(6.,-34.))<3.27);
    float rainExposure=sheltered?0.:raincoat*wash*mix(.64,1.,cloud.r);
    diffuseColor.rgb*=dye*pigment*(1.-.36*rainExposure);
   `,
          )
          .replace(
            '#include <roughnessmap_fragment>',
            '#include <roughnessmap_fragment>\nroughnessFactor = max(.16,roughnessFactor-rainExposure*.77);',
          )
          .replace(
            '#include <normal_fragment_maps>',
            `
    #include <normal_fragment_maps>
    vec3 localSlope=vec3(dFdx(relief),dFdy(relief),0.);
    normal=normalize(normal+localSlope*.72);
   `,
          )
    }
    return m
  }
  const tint = (hex: string, roughness = 0.62, metalness = 0) => {
    const key = hex + ':' + roughness + ':' + metalness
    if (!all.has(key)) all.set(key, mat(hex, roughness, metalness))
    return all.get(key)!
  }
  const pane = mat('#9fc4c8', 0.18, 0.55, {
    transparent: true,
    opacity: 0.16,
    depthWrite: false,
    side: T.DoubleSide,
  })
  pane.forceSinglePass = true
  const glow = mat('#ffe29a', 0.42, 0, { emissive: '#ffaa41', emissiveIntensity: 2.5 })
  const ao = shadowMap()
  const soot = new T.MeshBasicMaterial({ map: ao, transparent: true, opacity: 0.55, depthWrite: false })
  soot.forceSinglePass = true
  const result = {
    wet,
    tint,
    pane,
    // 在 rainGlass 為外窗加上雨珠前，保留室內玻璃的透明度和反光。
    indoorPane: pane.clone(),
    glow,
    soot,
    stone: coat('ashlar', '#ffffff', 0.94),
    laid: coat('ashlar', '#ffffff', 0.94),
    slate: coat('slate', '#ffffff', 0.83),
    wood: coat('oak', '#ffffff', 0.73),
    lime: coat('chalk', '#ffffff', 0.91),
    iron: coat('iron', '#ffffff', 0.52, 0.43),
    cloth: coat('wool', '#ffffff', 0.96),
    brass: tint('#c1944d', 0.32, 0.65),
    bronze: tint('#85522e', 0.44, 0.59),
    black: tint('#25282a', 0.44, 0.25),
    cream: tint('#e9ddbc'),
    dark: tint('#493427'),
    red: tint('#a73828'),
    blue: tint('#27596a'),
    sage: tint('#617454'),
    porcelain: tint('#eee7cf', 0.24),
    rubber: tint('#232326', 0.86),
  }
  ctx.onDispose(() => {
    grain.dispose()
    ao.dispose()
    for (const m of all.values()) m.dispose()
    for (const m of Object.values(result)) if (m instanceof T.Material) m.dispose()
  })
  return result
}
export type Craft = ReturnType<typeof materials>

/** 每片木板、每塊石材都可以有獨立色差與底部積垢，仍可共享一次繪製。 */
export function dye<TMesh extends T.Mesh>(m: TMesh, color: T.ColorRepresentation, edge = 0) {
  const g = m.geometry,
    p = g.attributes.position
  const c = new T.Color(color)
  const t = new Float32Array(p.count * 3)
  if (edge) g.computeBoundingBox()
  const min = g.boundingBox?.min.y ?? 0
  const h = Math.max(0.001, (g.boundingBox?.max.y ?? 0) - min)
  for (let i = 0; i < p.count; i++) {
    const k = edge ? 1 - edge * (1 - (p.getY(i) - min) / h) ** 2 : 1
    t[3 * i] = c.r * k
    t[3 * i + 1] = c.g * k
    t[3 * i + 2] = c.b * k
  }
  g.setAttribute('color', new T.BufferAttribute(t, 3))
  return m
}
export function panel(
  parent: T.Object3D,
  m: T.Material,
  color: T.ColorRepresentation,
  w: number,
  h: number,
  d: number,
  x: number,
  y: number,
  z: number,
  edge = 0,
) {
  const o = box(parent, m, w, h, d, x, y, z)
  const { uv, position: v } = o.geometry.attributes
  const a = (x * 17.14 + z * 1.91 + y * 23.257) % 39,
    b = (y * 9.28 + z * 4.7 + x * 3.54) % 21
  for (let i = 0; i < v.count; i++) {
    const X = v.getX(i),
      Y = v.getY(i),
      Z = v.getZ(i)
    if (h > w && h > d) uv.setXY(i, a + Y, b + X + Z * 0.7)
    else if (d > w) uv.setXY(i, a + Z, b + X + Y * 0.81)
    else uv.setXY(i, a + X, b + Y + 0.86 * Z)
  }
  return dye(o, color, edge)
}
export function round(
  p: T.Object3D,
  m: T.Material,
  w: number,
  h: number,
  d: number,
  x: number,
  y: number,
  z: number,
  r = 0.02,
) {
  return mesh(p, new RoundedBoxGeometry(w, h, d, 1, r), m, x, y, z)
}
export function ring(
  p: T.Object3D,
  m: T.Material,
  r: number,
  t: number,
  x: number,
  y: number,
  z: number,
  n = 20,
) {
  const o = mesh(p, new T.TorusGeometry(r, t, 6, n), m, x, y, z)
  o.rotation.x = Math.PI / 2
  return o
}
export function lathe(
  p: T.Object3D,
  m: T.Material,
  profile: number[][],
  x: number,
  y: number,
  z: number,
  n = 24,
) {
  const g = new T.LatheGeometry(
    profile.map(([r, h]) => new T.Vector2(r, h)),
    n,
  )
  return mesh(p, g, m, x, y, z)
}
export function contact(p: T.Object3D, m: Craft, w: number, d: number, x: number, y: number, z: number) {
  const o = mesh(p, new T.PlaneGeometry(w, d), m.soot, x, y + 0.003, z)
  o.rotation.x = -Math.PI / 2
  o.castShadow = o.receiveShadow = false
  return o
}
export function lettering(
  p: T.Object3D,
  lines: string[],
  size: [number, number],
  at: XYZ,
  back = '#e0cca1',
  fg = '#302519',
  angle = 0,
  style = 'Georgia,serif',
) {
  const [w, h] = size
  const px = w > 0.45 ? 448 : 256
  const height = Math.min(640, Math.max(61, Math.round((px * h) / w)))
  const map = paint(px, height, (c, width, height) => {
    const r = random(366 + lines.join('').length)
    c.fillStyle = back
    c.fillRect(0, 0, width, height)
    const inset = Math.min(height * 0.075, 15)
    c.strokeStyle = fg
    c.lineWidth = 2
    c.strokeRect(inset, inset, width - inset * 2, height - inset * 2)
    c.fillStyle = fg
    c.textBaseline = 'middle'
    c.textAlign = 'center'
    const lineH = height / (lines.length + 0.68)
    lines.forEach((line, i) => {
      c.font = (i === 0 ? 'bold ' : '') + lineH * (i === 0 ? 0.81 : 0.62) + 'px ' + style
      c.fillText(line, width / 2, height * 0.5 + (i + 0.5 - lines.length * 0.5) * lineH, width - 4 * inset)
    })
    for (let i = 0; i < 1100; i++) {
      c.fillStyle = r() > 0.5 ? '#1a121518' : '#fffde52d'
      c.fillRect(r() * width, r() * height, 1 + r() * 3, 0.5 + r() * 1.6)
    }
  })
  const m = mat('#ffffff', 0.72, 0, { map })
  const o = mesh(p, new T.PlaneGeometry(w, h), m, ...at)
  o.rotation.y = angle
  return o
}
export function coil(
  p: T.Object3D,
  m: T.Material,
  r: number,
  count: number,
  x: number,
  y: number,
  z: number,
) {
  for (let i = 0; i < count; i++) {
    const o = ring(p, m, r + 0.013 * sin(i), 0.013, x + sin(i) * 0.02, y + i * 0.021, z + 0.01 * cos(i * 3))
    o.scale.y = 0.77
    o.rotation.z = i * 0.12
  }
}
const { sin, cos } = Math
export { joinParts, tau }
