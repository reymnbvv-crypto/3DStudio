import * as T from 'three'
import { cos, mesh, paint, random, sin, tau, vec } from '../../engine/art'
import { glow, glowTexture } from '../../engine/surfaces'
import { ease } from './land'

const direction = vec(-0.27, 0.168, -1).normalize()
export function horizon(scene: T.Scene, layer: T.Group) {
  const fog = new T.FogExp2('#849699', 0.024)
  const sky = mesh(
    layer,
    new T.SphereGeometry(176, 48, 24),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      uniforms: { sun: { value: direction } },
      vertexShader: `
     varying vec3 vPos;
     void main(){
       vPos=position;
       gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
     }`,
      fragmentShader: `
     varying vec3 vPos;
     uniform vec3 sun;
     void main(){
       vec3 d=normalize(vPos-cameraPosition);
       float t=smoothstep(-.1,.48,d.y);
       float a=max(dot(d,sun),0.);
       vec3 col=mix(vec3(1.25,.63,.29),vec3(.076,.233,.45),t);
       col+=vec3(.55,.28,.12)*pow(a,12.);
       col+=vec3(2.8,1.13,.37)*pow(a,95.);
       col+=vec3(6.,3.,1.37)*pow(a,750.);
       col+=vec3(24.,22.,11.)*smoothstep(.99984,.9999,a);
       gl_FragColor=vec4(col,1.);
       #include <tonemapping_fragment>
       #include <colorspace_fragment>
     }`,
    }),
  )
  sky.castShadow = sky.receiveShadow = false
  sky.renderOrder = -99
  const mountains: T.MeshLambertMaterial[] = []
  const rng = random(15436)
  for (let i = 0; i < 3; i++) {
    const radius = 50 + i * 22
    const geo = new T.PlaneGeometry(1, 1, 320, 14)
    const pos = geo.getAttribute('position')
    const colors = new Float32Array(pos.count * 3)
    for (let j = 0; j < pos.count; j++) {
      const a = tau * pos.getX(j)
      const v = pos.getY(j) + 0.5
      const h =
        0.1 +
        0.065 * sin(a * 5.7 + i * 3) +
        0.045 * cos(a * 13 + i) +
        0.027 * sin(a * 31 - i * 0.43) +
        0.02 * rng()
      const ridge = Math.min(1, Math.abs(a + 0.28) * 2.3)
      const peak = (h + 0.055 * i + 0.063) * radius * (0.28 + 0.87 * ridge)
      const y = -2 + (peak + 2) * v
      const r = radius + (v - 1) * 23 + 2.2 * sin(a * 24 + i * 2) + 1.55 * rng()
      pos.setXYZ(j, sin(a) * r, y, -cos(a) * r)
      const base = new T.Color(['#40574e', '#8c8e89', '#b19a96'][i])
      base.lerp(new T.Color('#ffdfa9'), 0.54 * ease(v, 0.78, 1))
      base.multiplyScalar(0.7 + rng() * 0.42).toArray(colors, j * 3)
    }
    geo.computeVertexNormals()
    geo.setAttribute('color', new T.BufferAttribute(colors, 3))
    const m = mesh(
      scene,
      geo,
      new T.MeshLambertMaterial({
        side: T.DoubleSide,
        vertexColors: true,
        flatShading: true,
        fog: false,
        emissive: ['#302935', '#473643', '#846255'][i],
      }),
    )
    m.castShadow = m.receiveShadow = false
    mountains.push(m.material)
  }
  const sprite = glowTexture()
  glow(layer, sprite, '#ffc874', -10, 8, -31, 34, 0.64)
  glow(layer, sprite, '#fff4a3', -6, 6.8, -12, 16, 0.87)
  const halo = paint(256, 256, (c) => {
    const g = c.createRadialGradient(128, 128, 0, 128, 128, 128)
    g.addColorStop(0, '#fff8bd')
    g.addColorStop(0.21, '#fff3b3')
    g.addColorStop(0.236, '#ffad5399')
    g.addColorStop(0.45, '#ffb04843')
    g.addColorStop(1, '#ffae4900')
    c.fillStyle = g
    c.fillRect(0, 0, 256, 256)
  })
  glow(layer, halo, '#ffd789', -6.25, 7.51, -15, 6.4, 1)
  glow(layer, sprite, '#ffa339', -6.16, 7.4, -14, 25, 0.7)
  const shafts = paint(512, 512, (c, w, h) => {
    const r = random(433)
    for (let i = 0; i < 48; i++) {
      const x = r() * w,
        spread = 8 + r() ** 2 * 57
      const g = c.createLinearGradient(x - spread, 0, x + spread, 0)
      const value = (0.02 + r() * 0.28) * Math.sin((x / w) * Math.PI)
      g.addColorStop(0, '#ffc57d00')
      g.addColorStop(0.44, 'rgba(255,195,108,' + value + ')')
      g.addColorStop(1, '#ffc57d00')
      c.fillStyle = g
      c.fillRect(x - spread, 0, spread * 2, h)
    }
    c.globalCompositeOperation = 'destination-in'
    const alpha = c.createLinearGradient(0, 0, 0, h)
    alpha.addColorStop(0, '#fff0')
    alpha.addColorStop(0.34, '#fff')
    alpha.addColorStop(1, '#fff0')
    c.fillStyle = alpha
    c.fillRect(0, 0, w, h)
  })
  const rays = mesh(
    layer,
    new T.PlaneGeometry(8, 15),
    new T.MeshBasicMaterial({
      map: shafts,
      transparent: true,
      opacity: 0.44,
      blending: T.AdditiveBlending,
      depthWrite: false,
      fog: false,
      side: T.DoubleSide,
    }),
    -2,
    4.8,
    -5,
  )
  rays.rotation.z = 0.624
  rays.castShadow = rays.receiveShadow = false
  const dots = new T.BufferGeometry()
  const positions = []
  for (let i = 0; i < 210; i++) positions.push(rng() * 16 - 8, 0.25 + rng() ** 1.66 * 5, rng() * 25 - 11)
  dots.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  const dust = new T.Points(
    dots,
    new T.PointsMaterial({
      size: 0.085,
      map: sprite,
      color: '#ffd776',
      transparent: true,
      opacity: 0.85,
      blending: T.AdditiveBlending,
      depthWrite: false,
    }),
  )
  layer.add(dust)
  return {
    fog,
    mountains,
    animate(t: number) {
      dust.position.set(0.3 * sin(t * 0.57), 0.2 * cos(t * 0.72), 0.4 * sin(t * 0.34))
    },
  }
}
