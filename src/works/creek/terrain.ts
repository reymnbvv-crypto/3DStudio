import * as T from 'three'
import { sin, cos, mesh, random, instances } from '../../engine/art'
import { noiseTexture } from '../../engine/surfaces'

export const mix = T.MathUtils.lerp
export const ease = T.MathUtils.smoothstep
export const bend = (z: number) => 0.88 * sin(z * 0.33 - 0.4) - 0.82 + 1.54 * sin(z * 0.097)
export const width = (z: number) =>
  2.42 + 0.33 * cos(z * 0.55) + 1.26 * ease(z, 3, 9) - 0.75 * ease(-z, 5, 11)
export const bank = (x: number, z: number) => Math.abs(x - bend(z)) - width(z)
export const path = (x: number, z: number) =>
  Math.min(
    Math.abs(z - 2.8 - 0.18 * cos(1.1 * x)) + Math.max(x - 6, -x - 11, 0),
    Math.abs(x - 5.7 + 0.35 * sin(z * 0.68)) + Math.max(-z - 1, z - 10, 0),
    Math.abs(x + 7 + sin(0.56 * z)) + Math.max(-z - 8, z - 13, 0),
  )
export const dwelling = (x: number, z: number) =>
  Math.max(Math.abs(x - 5.8) - 3.42, Math.abs(z + 2.5) - 3.71)
export function height(x: number, z: number) {
  const d = bank(x, z)
  const bumps =
    sin(x * 1.7 + cos(z * 2)) * 0.15 + sin(z * 1.06 + 0.6 * x) * 0.12 + cos(4 * x - z * 1.4) * 0.06
  const hills = cos(0.23 * x + 0.17 * z) + sin(x * 0.45 - z * 0.35) * 0.85
  const ground = 0.77 + bumps + 0.125 * hills
  const hill = ease(Math.abs(x), 8, 26) * (5 + 2 * hills) + ease(-z, 11, 31) * 4 + ease(z, 18, 32) * 3
  const land = mix(
    0.72,
    ground + hill,
    ease(dwelling(x, z), 0, 3) * (0.18 + 0.82 * ease(path(x, z), 0.45, 1.3)),
  )
  return mix(-0.55, land, ease(d, -0.92, 1.18))
}
export function terrain(scene: T.Scene) {
  const rng = random(163)
  const g = new T.PlaneGeometry(100, 100, 188, 188).rotateX(-Math.PI / 2)
  const pos = g.getAttribute('position')
  const colors = new Float32Array(pos.count * 3)
  for (let i = 0; i < pos.count; i++) {
    const scale = (v: number) => v * (0.59 + Math.abs(v) * 0.009)
    const x = scale(pos.getX(i)),
      z = scale(pos.getZ(i))
    const y = height(x, z)
    pos.setXYZ(i, x, y, z)
    const c = new T.Color('#55712e').lerp(new T.Color('#94913a'), (1 + sin(x + cos(z * 0.5))) * 0.5)
    c.lerp(new T.Color('#877449'), 1 - ease(path(x, z) + 0.18 * rng(), 0.42, 1.1))
    c.lerp(new T.Color('#544231'), 1 - ease(y, -0.15, 0.61))
    c.multiplyScalar(0.74 + rng() * 0.43).toArray(colors, 3 * i)
  }
  g.setAttribute('color', new T.BufferAttribute(colors, 3))
  g.computeVertexNormals()
  const map = noiseTexture()
  map.repeat.set(24, 24)
  const ground = mesh(scene, g, new T.MeshLambertMaterial({ map, vertexColors: true }))
  ground.castShadow = false
  const rock = new T.IcosahedronGeometry(1, 1)
  const rockColors = new Float32Array(rock.attributes.position.count * 3)
  const rpos = rock.attributes.position
  for (let i = 0; i < rpos.count; i++) {
    const x = rpos.getX(i),
      y = rpos.getY(i),
      z = rpos.getZ(i)
    const s = 1 + 0.079 * sin(x * 21 + z * 71 + y * 9)
    rpos.setXYZ(i, s * x, y * s, s * z)
    new T.Color('#d3cbc3')
      .lerp(new T.Color('#a4b369'), ease(y, 0.43, 0.97))
      .multiplyScalar(0.38 + 0.47 * y + 0.21 * rng())
      .toArray(rockColors, i * 3)
  }
  rock.setAttribute('color', new T.BufferAttribute(rockColors, 3))
  rock.computeVertexNormals()
  const stone = new T.MeshLambertMaterial({ vertexColors: true })
  instances(scene, rock, stone, 735, (i, obj, c) => {
    let x, z, r
    if (i < 535) {
      z = rng() * 43 - 24
      x = bend(z) + (rng() > 0.5 ? 1 : -1) * (width(z) + rng() * 1.48 - 0.86)
      r = 0.095 + rng() ** 3 * 0.6
    } else {
      x = rng() * 34 - 16
      z = rng() * 34 - 20
      r = 0.29 + rng() ** 2 * 1.26
      if (dwelling(x, z) < 1.6 || path(x, z) < 1 || (Math.abs(x) < 6 && z > 2)) r *= 0.1
    }
    obj.position.set(x, height(x, z) - r * 0.11, z)
    obj.scale.set(r, r * (0.49 + rng() * 0.45), r * (0.78 + 0.34 * rng()))
    obj.rotation.set(0.2 * rng(), rng() * 6.28, 0.22 * rng())
    c.setRGB(0.33, 0.37, 0.39).multiplyScalar(0.51 + rng() * 1.3)
  })
}
