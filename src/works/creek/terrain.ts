import * as T from 'three'
import { distances, partition, tiledGround } from '../../engine/regions'
import { sin, cos, random, instances } from '../../engine/art'
import { noiseTexture } from '../../engine/surfaces'

import type { Coating } from '../../nature/coating'
import { ease, bend, width, height, dwelling, path } from './land'
import { circle, type Collider } from '../../explore/world'
export function terrain(scene: T.Object3D, lod: ReturnType<typeof distances>, coat: Coating) {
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
  tiledGround(
    scene,
    g,
    coat.surface(new T.MeshLambertMaterial({ map, vertexColors: true })),
    lod,
    [0, 46, 94, 142, 188],
  )
  const boulders: Collider[] = []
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
  const stone = coat.surface(new T.MeshLambertMaterial({ vertexColors: true }))
  const field = instances(scene, rock, stone, 735, (i, obj, c) => {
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
    if (
      obj.scale.y > 0.36 &&
      path(x, z) > 1.28 &&
      dwelling(x, z) > 0.32 &&
      (Math.abs(z - 2.8) > 1.4 || Math.abs(x) > 4.6)
    )
      boulders.push(circle(x, z, r * 0.8, obj.position.y - r, obj.position.y + obj.scale.y))
    obj.rotation.set(0.2 * rng(), rng() * 6.28, 0.22 * rng())
    c.setRGB(0.33, 0.37, 0.39).multiplyScalar(0.51 + rng() * 1.3)
  })
  field.name = '溪石'
  const rough = new T.IcosahedronGeometry(1, 0)
  const vertices = rough.attributes.position
  const shades = new T.Float32BufferAttribute(new Float32Array(vertices.count * 3), 3)
  const tint = new T.Color()
  for (let i = 0; i < vertices.count; i++) {
    const y = vertices.getY(i)
    tint
      .set('#d3cbc3')
      .lerp(new T.Color('#a4b369'), ease(y, 0.43, 0.97))
      .multiplyScalar(0.48 + 0.47 * y)
    shades.setXYZ(i, tint.r, tint.g, tint.b)
  }
  rough.setAttribute('color', shades)
  rough.computeVertexNormals()
  for (const cell of partition(field, 12)) lod.add(cell, rough, 16)
  return boulders
}
