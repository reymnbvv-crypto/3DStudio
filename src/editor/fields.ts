import * as T from 'three'
import type { Collider, Encounter, Pose, World } from '../explore/world'
import type { XYZ } from '../engine/artwork'

export type Selection =
  | { type: 'object'; node: T.Object3D; path: string; name: string }
  | { type: 'collider'; volume: Collider; path: string; name: string }
  | { type: 'encounter'; target: Encounter; path: string; name: string }
  | { type: 'pose'; pose: Pose; path: string; name: string }
export type InputValue = number | string | boolean
export interface Field {
  key: string
  label: string
  section: string
  read: () => InputValue
  set: (v: InputValue) => void
  undo?: () => void
  min?: number
  max?: number
  step?: number
  radians?: boolean
}
const axes = ['x', 'y', 'z'] as const
export function named(node: T.Object3D) {
  return (
    node.name ||
    (node instanceof T.Mesh && node.geometry.type !== 'BufferGeometry' ? node.geometry.type : node.type) +
      ' #' +
      node.id
  )
}
export function sceneNode(node: T.Object3D): Selection {
  const name = named(node)
  const path: number[] = []
  for (let at = node; at.parent; at = at.parent) path.unshift(at.parent.children.indexOf(at))
  return {
    type: 'object',
    node,
    path: 'scene' + path.map((index) => '.children[' + index + ']').join(''),
    name,
  }
}
export function worldEntries(w: World) {
  const list: Selection[] = [
    { type: 'pose', pose: w.start, path: 'world.start', name: '步行起點' },
    ...(w.places ?? []).map(({ name, pose }, i) => ({
      type: 'pose' as const,
      name,
      pose,
      path: 'world.places[' + i + '].pose',
    })),
    ...(w.encounters ?? []).map((target, i) => ({
      type: 'encounter' as const,
      name: typeof target.label === 'string' ? target.label : target.label(),
      target,
      path: 'world.encounters[' + i + ']',
    })),
    ...w.colliders.map((volume, i) => ({
      type: 'collider' as const,
      volume,
      path: 'world.colliders[' + i + ']',
      name:
        (volume.kind === 'box' ? '方形 ' : '圓形 ') +
        (i + 1) +
        ' · ' +
        volume.x.toFixed(1) +
        ' , ' +
        volume.z.toFixed(1),
    })),
  ]
  return list
}
export const targetPoint = (t: Encounter): XYZ => (typeof t.at === 'function' ? t.at() : t.at)
const rad = { radians: true, step: 1 }
const positive = { min: 0.0001 }
export function fields(s: Selection) {
  const result: Field[] = []
  const num = <O extends object>(
    o: O,
    k: keyof O,
    label: string,
    section: string,
    params: Pick<Field, 'min' | 'max' | 'radians' | 'step'> = {},
    key = String(k),
  ) => {
    const original = o[k]
    result.push({
      key,
      label,
      section,
      ...params,
      read: () => Number(o[k] ?? 0),
      set: (n) => {
        o[k] = n as O[keyof O]
      },
      undo: () => {
        o[k] = original
      },
    })
  }
  const colour = (c: T.Color, label: string, section: string, key: string) => {
    const init = c.clone()
    result.push({
      key,
      label,
      section,
      read: () => '#' + c.getHexString(),
      set: (v) => c.set(String(v)),
      undo: () => c.copy(init),
    })
  }
  if (s.type === 'object') {
    const o = s.node
    for (const [k, label] of [
      ['position', '位置'],
      ['rotation', '旋轉 °'],
      ['scale', '縮放'],
    ] as const) {
      for (const axis of axes)
        num(o[k], axis, axis.toUpperCase(), label, k === 'rotation' ? rad : {}, k + '.' + axis)
    }
    result.push({
      key: 'visible',
      label: '顯示物件',
      section: '物件',
      read: () => o.visible,
      set: (v) => {
        o.visible = !!v
      },
    })
    if (o instanceof T.Light) {
      colour(o.color, '顏色', '光源', 'color')
      num(o, 'intensity', '強度', '光源', { min: 0, step: 0.1 })
      if (o instanceof T.HemisphereLight) colour(o.groundColor, '地面色', '光源', 'groundColor')
      if (o instanceof T.PointLight || o instanceof T.SpotLight) {
        num(o, 'distance', '距離', '光源', { min: 0, step: 0.1 })
        num(o, 'decay', '衰減', '光源', { min: 0, step: 0.1 })
      }
      if (o instanceof T.SpotLight) {
        num(o, 'angle', '光錐 °', '光源', { min: 0.001, max: Math.PI / 2, ...rad })
        num(o, 'penumbra', '柔邊', '光源', { min: 0, max: 1 })
      }
    }
    if (o instanceof T.Mesh) {
      result.push({
        key: 'castShadow',
        label: '投射陰影',
        section: '物件',
        read: () => o.castShadow,
        set: (v) => {
          o.castShadow = !!v
        },
      })
      const materials: T.Material[] = Array.isArray(o.material) ? o.material : [o.material]
      materials.forEach((m, i) => {
        const section = '材質 ' + (i + 1) + (m.name ? ' · ' + m.name : '')
        const prefix = Array.isArray(o.material) ? 'material[' + i + '].' : 'material.'
        if ('color' in m && m.color instanceof T.Color) colour(m.color, '表面色', section, prefix + 'color')
        if (m instanceof T.MeshStandardMaterial) {
          const pct = { min: 0, max: 1 }
          num(m, 'roughness', '粗糙度', section, pct, prefix + 'roughness')
          num(m, 'metalness', '金屬度', section, pct, prefix + 'metalness')
          colour(m.emissive, '自發光', section, prefix + 'emissive')
          num(
            m,
            'emissiveIntensity',
            '發光強度',
            section,
            { min: 0, step: 0.1 },
            prefix + 'emissiveIntensity',
          )
        }
        if (m.transparent) num(m, 'opacity', '不透明度', section, { min: 0, max: 1 }, prefix + 'opacity')
      })
    }
  } else if (s.type === 'collider') {
    const v = s.volume
    num(v, 'x', 'X', '中心')
    num(v, 'z', 'Z', '中心')
    num(v, 'bottom', '底部', '高度')
    num(v, 'top', '頂部', '高度')
    if (v.kind === 'box') {
      num(v, 'halfX', '半寬 X', '尺寸', positive)
      num(v, 'halfZ', '半深 Z', '尺寸', positive)
      num(v, 'rotation', '旋轉 °', '尺寸', rad)
    } else num(v, 'radius', '半徑', '尺寸', positive)
  } else if (s.type === 'pose') {
    const p = s.pose
    for (const axis of axes) num(p, axis, axis.toUpperCase(), '腳底位置')
    num(p, 'yaw', '朝向 °', '視線', rad)
    num(p, 'pitch', '俯仰 °', '視線', { min: -1.5, max: 1.5, ...rad })
  } else {
    const t = s.target
    for (const [i, axis] of axes.entries()) {
      const before = t.at
      result.push({
        key: 'at[' + i + ']',
        section: '互動中心',
        label: axis.toUpperCase(),
        read: () => targetPoint(t)[i],
        set: (n) => {
          const at: XYZ = [...targetPoint(t)]
          at[i] = Number(n)
          t.at = at
        },
        undo: () => {
          t.at = before
        },
      })
    }
    num(t, 'width', '拾取半徑', '範圍', positive)
    num(t, 'reach', '可達距離', '範圍', positive)
  }
  return result
}
export const roundValue = (_: string, v: unknown) => (typeof v === 'number' ? Number(v.toFixed(6)) : v)
export function describe(s: Selection) {
  const values = Object.fromEntries(fields(s).map((f) => [f.key, f.read()]))
  return { path: s.path, name: s.name, type: s.type, values }
}
