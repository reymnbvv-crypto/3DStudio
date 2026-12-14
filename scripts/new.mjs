import { existsSync, mkdirSync, writeFileSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { parseArgs } from 'node:util'
import { importGLB } from './glb.mjs'
import { validId, checkManifest } from './check.mjs'

const { values, positionals } = parseArgs({ allowPositionals: true, options: { glb: { type: 'string' } } })
const [id, category = 'object', title = id] = positionals
if (
  positionals.length > 3 ||
  values.glb === '' ||
  !id ||
  !validId.test(id) ||
  !['object', 'scene', 'world'].includes(category)
)
  throw Error('用法：npm run work:new -- <id> [object|scene|world] [作品名] [--glb 檔案.glb]')
const dir = join('src/works', id)
if (existsSync(dir)) throw Error('同名作品已存在')
const model = values.glb ? importGLB(values.glb) : undefined
const walk = category === 'world'
const record = {
  id,
  title,
  subtitle: { object: '3D 物件', scene: '空間場景', world: '探索世界' }[category],
  category,
  description: walk ? '踏上石地，靠近展台，試著讓作品停下來。' : '環繞主體，從不同方向欣賞光線與材質。',
  tags: model ? ['GLB', ...(model.animations ? ['動畫'] : [])] : [],
  techniques: model ? ['GLB'] : [],
  related: [],
  history: [],
  order: 100,
  created: new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Taipei' }),
  version: '1.0.0',
  modes: ['orbit', 'fly', 'photo', ...(walk ? ['walk'] : [])],
}
checkManifest(record, id)
mkdirSync(dir, { recursive: true })
writeFileSync(join(dir, 'manifest.json'), JSON.stringify(record, null, 2) + '\n', { flag: 'wx' })
if (model) {
  writeFileSync(join(dir, 'model.glb'), model.bytes, { flag: 'wx' })
  console.log('已讀取 ' + model.meshes + ' 個網格、' + model.animations + ' 段動畫。')
}
const scale = category === 'object' ? 1 : 3
writeFileSync(
  join(dir, 'scene.ts'),
  model
    ? `import { modelExhibit } from '../../engine/modelExhibit'
import model from './model.glb?studio'

export default modelExhibit(model, {
  kind: '${category}',
})
`
    : walk
      ? readFileSync(new URL('./templates/world.ts.txt', import.meta.url), 'utf8')
      : `import * as T from 'three'
import {mat,mesh,cyl,studioLighting,sunlight} from '../../engine/art'
import type {Build} from '../../engine/artwork'

const build: Build = ctx => {
  const {scene} = ctx
  const scale = ${scale}
  scene.background = new T.Color('#142632')
  studioLighting(ctx)
  sunlight(scene,[4,8,5],'#ffeec7',2.5,7)
  const model = mesh(scene,new T.TorusKnotGeometry(.78,.23,160,24),mat('#77dfcd',.25,.7))
  model.position.y = 1.4
  cyl(scene,mat('#244655'),1.5,.25,0,.125,0,64)
  cyl(scene,mat('#183142'),scale*8,.2,0,-.1,0,64)
  return {
    views:[{name:'正面',eye:[1.3,2.5,4.4],at:[0,1.3,0],fov:44}],
    hero:{name:'橫幅',eye:[1.3,2.5,4.4],at:[-1.76,1.3,0],fov:38},
    speed:scale, tick:({time})=>{model.rotation.y=.25*time}
  }
}
export default build
`,
  { flag: 'wx' },
)
console.log('已新增 ' + dir + '，製作完成後執行 npm run covers -- ' + id + ' 和 npm run check')
