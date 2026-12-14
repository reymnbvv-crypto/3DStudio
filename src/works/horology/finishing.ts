import * as T from 'three'
import type { makeWatch } from '../../models/watch/watch'
import type { SceneState, Parameter } from '../../engine/artwork'

export function finishing(
  watch: ReturnType<typeof makeWatch>,
  stand: T.MeshStandardMaterial,
  chain: T.MeshStandardMaterial,
) {
  const { gold, light, bronze, inlays } = watch.materials
  const finish = { value: 0 }
  // 保留原錶盤的放射髮絲、金字與刻線，重用同一份大圖。
  for (const m of inlays) {
    m.onBeforeCompile = (program) => {
      program.uniforms.enamel = finish
      program.fragmentShader =
        'uniform int enamel;\n' +
        program.fragmentShader.replace(
          '#include <map_fragment>',
          `
        #include <map_fragment>
        if (enamel!=0) {
          vec3 c=diffuseColor.rgb;
          float dark=smoothstep(.0,.024,c.b-c.r);
          vec3 porcelain=enamel==1?vec3(c.r*.38,c.b*.68,c.g*.74):vec3(c.b*.78,c.r*.62,c.g*.76);
          vec3 numerals=enamel==1?mix(c,vec3(dot(c,vec3(.42,.46,.12))),.73):c*vec3(1.,.87,.95);
          diffuseColor.rgb=mix(numerals,porcelain,dark);
        }
      `,
        )
    }
  }
  function change(n: number) {
    finish.value = n
    const [a, b, c, base, links] = [
      ['#efb365', '#ffda83', '#a15823', '#d9a463', '#db9651'],
      ['#c1cedd', '#e6f2ff', '#717b91', '#95a7b7', '#a4b3ca'],
      ['#eb9073', '#ffceaf', '#a75848', '#d39177', '#ed9a79'],
    ][n]
    for (const [m, color] of [
      [gold, a],
      [light, b],
      [bronze, c],
      [stand, base],
      [chain, links],
    ] as const)
      m.color.set(color)
  }
  const controls: Parameter[] = [
    {
      kind: 'choice',
      photo: true,
      label: '錶殼與面盤',
      choices: ['靛藍黃銅', '松綠銀鋼', '緋紅玫瑰金'],
      get: () => finish.value,
      set: change,
    },
  ]
  return {
    controls,
    save: () => ({ finish: finish.value }),
    restore: (s: SceneState) => change(s.finish === 1 || s.finish === 2 ? s.finish : 0),
  }
}
