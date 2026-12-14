import * as T from 'three'
import type { Context } from '../../engine/artwork'
import { finishes } from '../../engine/materials'
import { triplanar } from '../../engine/projection'

const samples = [finishes.steel, finishes.verdigris, finishes.enamel]
/** 保留原始 GLB 中的黃銅嵌線，只換朱紅的外層。 */
export function coatEcho(ctx: Context, sculpture: T.Object3D) {
  const shells: { mesh: T.Mesh; original: T.Material }[] = []
  sculpture.traverse((node) => {
    if (node instanceof T.Mesh && node.material.name === 'Vermilion')
      shells.push({ mesh: node, original: node.material })
  })
  const cache = new Map<number, T.MeshStandardMaterial>()
  ctx.onDispose(() => {
    for (const { mesh, original } of shells) mesh.material = original
    for (const m of cache.values()) {
      m.map?.dispose()
      m.normalMap?.dispose()
      m.dispose()
    }
  })
  return (kind: number) => {
    let choice = cache.get(kind)
    if (kind && !choice) {
      choice = triplanar(samples[kind - 1](), kind === 1 ? 1.4 : 0.61)
      choice.name = ['', '拉絲鋼', '銅綠', '孔雀藍琺瑯'][kind]
      choice.side = T.DoubleSide
      if (kind === 2) choice.normalScale.setScalar(0.39)
      if (kind === 3) choice.color.set('#127384')
      cache.set(kind, choice)
    }
    for (const { mesh, original } of shells) mesh.material = choice ?? original
  }
}
