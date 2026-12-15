import type { GameEvent } from '../../explore/world.ts'
import { portals } from './site.ts'
import { spots } from './routine.ts'
import type { Door } from './life.ts'

const places: Record<string, string> = {
  post: '補給明信片',
  tides: '潮間帶筆記',
  owen: '歐文留下的補給單',
  handover: '諾拉的交接簿',
  watchCopy: '值班層的交接簿副本',
}
const switches: Record<string, [string, string]> = {
  lamp: ['點亮廚房燈', '關掉廚房燈'],
  window: ['推開西窗', '關上西窗'],
  beacon: ['點亮塔燈', '關掉塔燈'],
  fire: ['生起爐火', '熄了爐火'],
  radio: ['打開收音機', '關掉收音機'],
  drawer: ['拉開抽屜', '推回抽屜'],
  stove: ['開始沖咖啡', '關火，停止沖煮'],
}
const garden: Record<string, string> = {
  tomatoes: '番茄',
  herbs: '香草',
  cabbage: '甘藍',
  leeks: '青蔥',
  beets: '甜菜',
  carrots: '紅蘿蔔',
}
export function describe({ id, value, actor }: GameEvent) {
  const [subject, verb, extra] = id.split('.')
  if (extra !== undefined) return
  if (subject === 'door') {
    if (!Object.hasOwn(portals, verb)) return
    const door = portals[verb as Door]
    if (actor === 'latch') return door.name + '碰到人，停下來了'
    return (value ? '打開' : '關上') + door.name
  }
  if (subject === 'read' && Object.hasOwn(places, verb)) return '讀過' + places[verb]
  if (subject === 'water' && Object.hasOwn(garden, verb)) return '給' + garden[verb] + '澆水'
  if (Object.hasOwn(switches, id)) return switches[id][value ? 0 : 1]
  if (subject === 'cup' || subject === 'jug') {
    if (!['take', 'place', 'return'].includes(verb)) return
    const thing = subject === 'cup' ? '瓷杯' : '奶壺'
    return verb === 'take'
      ? '拿起' + thing
      : '把' + thing + (verb === 'return' ? '放回' : '放在') + (spots[Number(value)]?.name ?? '桌上')
  }
  switch (id) {
    case 'dockKey':
      return '收好紅牌鑰匙。搪瓷邊緣掉了一小塊漆。'
    case 'unlocked':
      return '門鎖開了。屋裡有木頭與淡淡的海鹽味。'
    case 'socks':
      return '一隻白腳掌的虎斑貓看了我一眼，退到矮牆邊去了。'
    case 'platform':
      return value ? '山坡上，廚房那扇窗亮著。' : '山坡上的小屋還沒點燈。'
    case 'kettle':
      return value ? '把紅水壺放回爐上了。窗沿留著一圈淡淡的壺底印。' : '紅水壺又擱在窗台上了。'
    case 'bulletin':
      return value ? '岸上氣象站開始晚間播報。' : '起居室的收音機亮起報時燈，似乎有晚間廣播。'
    case 'replay':
      return '重聽露絲的晚間播報。'
    case 'sent':
      return '廚房的燈閃了兩下，屋裡安靜下來……'
    case 'reply':
      return '遠方渡輪的一扇窗，輕輕回了兩下光。'
    case 'entry':
      return '記下一則日記'
    case 'key':
      return value ? '取下值班鑰匙' : '掛回值班鑰匙'
    case 'laundry':
      return value ? '把布巾晾回曬衣繩' : '收下布巾'
    case 'brew':
      return '咖啡煮好了'
    case 'drink':
      return '喝完一杯咖啡'
    case 'supply':
      return '收下碼頭的雜貨包裹'
    case 'pail':
      return value ? '提起澆花壺' : '收好澆花壺'
    case 'sleep':
      return '一覺醒來'
    case 'wait':
      return '坐了一會兒'
  }
}
