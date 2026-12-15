import * as T from 'three'
import { ball, beam, box, cyl, group, mesh, paint } from '../../engine/art'
import type { XYZ } from '../../engine/artwork'
import { lettering, panel, ring, joinParts, type Craft } from './craft'
import { house, ground, PI, smooth, tau } from './island'
import { benches } from './layout'
import { salt, seascape } from './print'
import { reading } from './reading'
import { hill, quay } from './island'
import { station, storey } from './site'
import { noraPage, timetable, noraText, owenFront, owenBack, owenText } from './paperwork'
import type { Interactions } from './interact'
import type { Sections } from './sections'

type Paint = (c: CanvasRenderingContext2D, w: number, h: number) => void
/** 書信正反面各有纖維、摺線和淡淡的指印，翻面時留一條紙邊。 */
function slip(p: T.Group, m: Craft, at: XYZ, w: number, h: number, front: Paint, back: Paint) {
  const paper = group(p, ...at)
  box(paper, m.tint('#c7b896'), w, h, 0.0019, 0, 0, 0)
  for (const k of [-1, 1]) {
    const map = paint(544, Math.round((544 * h) / w), (c, b, d) => {
      const ground = c.createLinearGradient(0, 0, b, d)
      ground.addColorStop(0, '#ead6ad')
      ground.addColorStop(0.429, '#fff6da')
      ground.addColorStop(0.697, '#f5edce')
      ground.addColorStop(1, '#decba3')
      c.fillStyle = ground
      c.fillRect(0, 0, b, d)
      const draw = k === 1 ? front : back
      draw(c, b, d)
      c.fillStyle = '#6f482826'
      c.fillRect(0, d * 0.493, b, 1.621)
      c.fillStyle = '#ffffff65'
      c.fillRect(0, d * 0.493 + 2, b, 1.95)
      c.strokeStyle = '#82442a12'
      c.lineWidth = 6
      c.beginPath()
      c.arc(b * 0.84, d * 0.593, 106, 0, tau)
      c.stroke()
      salt(c, b, d, 810 + 5 * k)
    })
    mesh(
      paper,
      new T.PlaneGeometry(w, h),
      new T.MeshBasicMaterial({ map, toneMapped: false }),
      0,
      0,
      0.0011 * k,
    ).rotation.y = k === 1 ? 0 : PI
  }
  return paper
}
const supplies: Paint = (c, w, h) => {
  c.save()
  c.translate(w - 113, 24)
  c.scale(0.207, 0.278)
  seascape(c, 385, 305, 815)
  c.restore()
  c.strokeStyle = '#8a4230ac'
  c.lineWidth = 3
  c.beginPath()
  c.arc(412, 103, 58, 0, tau)
  c.stroke()
  c.beginPath()
  c.arc(412, 103, 50, 0, tau)
  c.stroke()
  c.fillStyle = '#713323e5'
  c.font = '16px Georgia,serif'
  c.fillText('31 AUG 98', 371, 106)
  c.font = 'bold 29px Georgia,serif'
  c.fillStyle = '#274951'
  c.fillText('GREYCAPE', 41, 66)
  c.font = '18px Georgia,serif'
  c.fillText('COASTAL    STORES', 42, 93)
  c.font = 'italic 28px Georgia,serif'
  c.rotate(-0.018)
  c.fillStyle = '#243648'
  c.fillText('Keeper’s Cottage', 81, h * 0.646)
  c.fillText('South landing,  Greycape', 98, h * 0.799)
}
const reverse: Paint = (c, w, h) => {
  c.fillStyle = '#344a4b'
  c.font = 'bold 24px Georgia,serif'
  c.fillText('Parcel   /   06', 43, 53)
  c.strokeStyle = '#7c8d7e'
  c.lineWidth = 2
  for (let i = 0; i < 4; i++) {
    c.beginPath()
    c.moveTo(39, 114 + 57 * i)
    c.lineTo(w - 46, 114 + 57 * i)
    c.stroke()
  }
  c.font = 'italic 24px Georgia,serif'
  c.rotate(0.012)
  ;[
    'Oats, two tins of plum jam.',
    'Coffee wrapped in brown paper.',
    'Please leave the empty jars',
    'on the south jetty.',
  ].forEach((line, i) => c.fillText(line, 53 + (i % 2) * 13, 101 + 57 * i))
  c.font = '17px Georgia,serif'
  c.fillText('MORNING ROUND   •   09.00', 266, h - 32)
}

const chart: Paint = (c, w, h) => {
  c.font = 'bold 33px Georgia,serif'
  c.fillStyle = '#2f4b4c'
  c.fillText('Wind   &   Sea', 36, 64)
  c.font = '19px Georgia,serif'
  c.fillText('WEST COVE     •     SEPTEMBER  1998', 35, 105)
  c.strokeStyle = '#829392'
  for (let i = 0; i < 14; i++) {
    c.beginPath()
    c.moveTo(37, 172 + i * 40)
    c.lineTo(w - 35, 172 + i * 40)
    c.stroke()
  }
  c.font = 'italic 28px Georgia,serif'
  for (const [j, text] of [
    'At low water, the little pools',
    'hold a sky of their own.',
    '',
    'On the flood, follow the white',
    'studs up to the house wall.',
    '',
    'Blackberries by the salt path,',
    'wrens by the beets.',
  ].entries()) {
    c.fillText(text, 44, 164 + 40 * j)
  }
  c.lineWidth = 3
  c.strokeStyle = '#386274'
  c.beginPath()
  for (let j = 0; j <= 440; j++) c.lineTo(47 + j, 591 + 68 * Math.sin(j * 0.019))
  c.stroke()
  c.fillStyle = '#ad4a31'
  c.fillText('LW', 100, 690)
  c.fillText('HW', 274, 507)
  c.font = '18px Georgia,serif'
  c.fillText('Greycape     /     Field Book', w - 239, h - 26)
}
function pencilBox(parent: T.Group, m: Craft) {
  const drawer = group(parent, -9.312, house + 0.659, -1.548)
  drawer.name = '書桌・木抽屜與鉛筆盒'
  panel(drawer, m.wood, '#845236', 0.504, 0.151, 0.081, 0, 0, 0, 0.391)
  ball(drawer, m.brass, 0.022, 0, -0.001, 0.063, 12)
  cyl(drawer, m.bronze, 0.027, 0.018, 0.129, 0, 0.045, 15).rotation.x = PI / 2
  cyl(drawer, m.black, 0.006, 0.022, 0.129, 0.008, 0.05, 10).rotation.x = PI / 2
  box(drawer, m.black, 0.007, 0.018, 0.011, 0.129, -0.004, 0.055)
  panel(drawer, m.wood, '#ab7756', 0.466, 0.021, 0.46, 0, -0.056, -0.269, 0.173)
  for (const k of [-1, 1]) panel(drawer, m.wood, '#ab7756', 0.022, 0.12, 0.455, 0.227 * k, 0, -0.271)
  box(drawer, m.tint('#454a47'), 0.409, 0.02, 0.334, 0, -0.039, -0.211)
  for (let j = 0; j < 3; j++) {
    const patch = group(drawer, -0.047, -0.022 + j * 0.006, -0.177)
    patch.rotation.y = 0.154 * j - 0.148
    box(patch, m.cream, 0.183, 0.006, 0.115, 0, 0, 0)
    lettering(
      patch,
      ['GREYCAPE', 'COASTAL STORES'],
      [0.145, 0.066],
      [0, 0.0032, -0.018],
      '#ecdfc1',
      '#434e4b',
    ).rotation.x = -PI / 2
  }
  for (let i = 0; i < 4; i++) {
    const x = 0.105 + i * 0.022
    beam(
      drawer,
      i === 2 ? m.sage : m.tint('#c89637'),
      0.008,
      [x, -0.022, -0.09],
      [x + i * 0.003, -0.022, -0.223],
      0.008,
      6,
    )
    beam(drawer, m.cream, 0.008, [x, -0.022, -0.09], [x, -0.022, -0.073], 0.002, 6)
    beam(drawer, m.dark, 0.002, [x, -0.022, -0.074], [x, -0.022, -0.069], 0.0005, 6)
  }
  for (let j = 0; j < 4; j++)
    ring(drawer, m.bronze, 0.017, 0.002, -0.151 - j * 0.01, -0.013 + j * 0.003, -0.153 + j * 0.018, 13)
  return joinParts(drawer)
}
export function letters(parts: Sections, m: Craft, { sim, hand, use, read }: Interactions) {
  const l = sim.life
  const p = parts.near('前廊與書房・書信', [-7, house + 1, 3], 22)
  const held = reading(p, m)
  const jetty = parts.near('南碼頭・歐文的交代', [-1, quay + 0.5, 68], 22)
  const crate: XYZ = [-1.155, quay + 0.474, 67.978]
  const note = slip(jetty, m, crate, 0.239, 0.341, owenFront, owenBack)
  note.rotation.set(-PI / 2, -0.23, 0, 'YXZ')
  note.name = '歐文的補給單與字條'
  read(
    { id: 'owen', label: '翻看歐文的補給單', at: crate, width: 0.154, reach: 2.42, zones: ['南碼頭'] },
    {
      arrange: held(0.239, 0.341),
      object: note,
      title: note.name,
      description: '牛皮紙補給單摺成對半，背面用鉛筆隨手畫了一隻低飛的海鳥。',
      transcript: owenText,
    },
  )
  const angle = station.angle + PI
  const copyAt: XYZ = new T.Vector3(-0.115, 0.943, 0.051)
    .applyAxisAngle(new T.Vector3(0, 1, 0), angle)
    .add(new T.Vector3(station.x, hill + 3 * storey, station.z))
    .toArray()
  const tower = parts.near('白塔・交接簿副本', copyAt, 12)
  for (const copy of [false, true]) {
    const pos: XYZ = copy ? copyAt : [-9.482, house + 0.875, -1.793]
    const width = copy ? 0.178 : 0.231
    const page = slip(copy ? tower : p, m, pos, width, width * 1.448, noraPage(copy), timetable)
    page.name = copy ? '值班層・灰岬交接簿副本' : '灰岬交接簿・首頁與渡輪班表'
    page.rotation.set(-PI / 2, copy ? angle - 0.069 : 0.047, 0, 'YXZ')
    read(
      {
        id: copy ? 'watchCopy' : 'handover',
        at: pos,
        width: 0.19,
        label: copy ? '翻看值班層交接簿副本' : '翻看諾拉的交接簿',
        zones: copy ? ['值班層', '螺旋梯'] : ['書房'],
      },
      {
        arrange: held(width, width * 1.448),
        object: page,
        title: page.name,
        description: '淡藍色的鉛筆字跡。翻到背面，是一張折角泛黃的渡輪時刻表。',
        transcript: (copy ? '〔值班層副本・給先上塔的新守塔人〕\n' : '') + noraText,
      },
    )
  }
  const at: XYZ = [-4.84, house + 1.309, 6.936]
  const mail = slip(p, m, at, 0.244, 0.146, supplies, reverse)
  mail.rotation.set(-1.173, 0, -0.102)
  mail.name = '灰岬雜貨行的明信片'
  read(
    { id: 'post', label: '抽出補給明信片', at, zones: ['前廊', '守塔人小院'] },
    {
      arrange: held(0.244, 0.146),
      object: mail,
      title: mail.name,
      description: '郵戳是八月最後一天。右上角的小白塔，刷的還是舊漆。',
      transcript:
        '致灰岬南碼頭，守塔人小屋\n\n第六號包裹\n燕麥、兩罐李子果醬。咖啡用牛皮紙包好了。麻煩把空罐留在南碼頭。\n\n早班補給　09:00',
    },
  )
  const bookAt: XYZ = [-12.089, house + 0.833, 3.125]
  const sheet = slip(p, m, bookAt, 0.186, 0.267, chart, (c, w, h) => seascape(c, w, h, 470))
  sheet.rotation.set(-PI / 2, -1.24, 0, 'YXZ')
  sheet.name = '西灣・潮間帶筆記'
  read(
    { id: 'tides', label: '翻看潮間帶筆記', at: bookAt },
    {
      arrange: held(0.186, 0.267),
      object: sheet,
      title: sheet.name,
      description: '半張夾在潮汐表裡的紙，背面畫著三角帆。',
      transcript:
        '一九九八年九月，西灣\n\n水退了，小水窪裡各留一片天。\n漲潮時，沿著白色反光鈕往上走，就能回到屋牆邊。\n\n石徑旁有黑莓，甜菜地裡有鷦鷯。',
    },
  )
  const drawer = pencilBox(p, m)
  let slide = Number(l.drawer)
  const pos = (): XYZ => [-9.312, house + 0.659, drawer.position.z + 0.063]
  use(
    {
      id: 'drawer',
      at: pos,
      width: 0.209,
      reach: 2.09,
      zones: ['書房'],
      guard: () =>
        l.drawer || l.key
          ? undefined
          : l.d1_key_taken
            ? '抽屜鎖著。值班鑰匙掛在紅門內側。'
            : '抽屜鎖著。紅牌鑰匙留在南碼頭的木箱上。',
      label: () => (l.drawer ? '推回抽屜' : l.key ? '開鎖，拉出抽屜' : '試開書桌抽屜'),
    },
    () => {
      l.drawer = !l.drawer
      hand.use(pos)
      sim.record('drawer', l.drawer)
    },
  )
  const log: XYZ = [-9.16, house + 0.83, -1.813]
  use({ id: 'log', at: log, width: 0.198, label: '寫值班日記' }, () => {
    hand.use(log, 'write')
    sim.open('log')
  })
  const guard = () => (l.burner ? '先等咖啡煮好，或關掉爐子。' : undefined)
  use(
    {
      id: 'bed',
      at: [-4.036, house + 0.628, -0.84],
      width: 0.712,
      reach: 2.61,
      guard,
      zones: ['臥室'],
      label: '上床休息',
    },
    () => sim.open('bed'),
  )
  use(
    {
      id: 'wait',
      at: [-11.764, house + 0.791, 4.133],
      width: 0.383,
      reach: 2.451,
      guard,
      label: '坐在西窗邊等候',
    },
    () => sim.open('watch'),
  )
  for (const [i, [x, z]] of benches.entries()) {
    use(
      {
        id: 'bench.' + i,
        at: [x, ground(x, z) + 0.546, z],
        width: 0.681,
        reach: 2.48,
        guard,
        label: '在長椅上等候',
      },
      () => sim.open('watch'),
    )
  }
  function update() {
    drawer.position.z = -1.548 + 0.327 * smooth(0, 1, slide)
  }
  return {
    reset() {
      slide = Number(l.drawer)
      update()
    },
    tick(dt: number) {
      const d = Number(l.drawer) - slide
      slide += Math.sign(d) * Math.min(Math.abs(d), dt * 1.88)
      update()
    },
  }
}
