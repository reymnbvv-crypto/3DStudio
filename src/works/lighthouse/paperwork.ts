import { random } from '../../engine/art'
import { tau } from './island'

type Ink = CanvasRenderingContext2D
type Page = (c: Ink, w: number, h: number) => void
const pencil = '#285574'

/** 保留字行各自的傾斜和下筆深淺，摺痕與指印由紙張兩面共用。 */
function manuscript(c: Ink, start: number, lines: string[], color: string, spacing: number) {
  const r = random(start)
  c.save()
  c.font = 'italic 26px "Segoe Print", "Bradley Hand", Georgia, serif'
  c.fillStyle = color
  for (const [i, line] of lines.entries()) {
    c.save()
    c.translate(42 + r() * 9, start + i * spacing)
    c.rotate((r() - 0.5) * 0.026 - 0.007)
    c.scale(Math.min(1, 456 / Math.max(1, c.measureText(line).width)), 1)
    let x = 0
    for (const letter of line) {
      c.globalAlpha = 0.81 + r() * 0.19
      c.fillText(letter, x, r() * 1.6)
      x += c.measureText(letter).width
    }
    c.restore()
  }
  c.restore()
}

export const owenFront: Page = (c, w, h) => {
  c.strokeStyle = '#6646338a'
  c.lineWidth = 2
  c.strokeRect(26, 25, w - 52, h - 50)
  c.fillStyle = '#464235'
  c.font = 'bold 30px Georgia,serif'
  c.fillText('GREYCAPE SUPPLY RUN', 51, 91)
  c.font = '21px monospace'
  c.fillText('01 SEPT 98   /   SOUTH JETTY', 53, 138)
  const items = ['Canvas post bag', 'Cottage key', 'Dry rations & lamp oil']
  for (const [i, item] of items.entries()) {
    const y = 230 + 101 * i
    c.fillStyle = '#80674855'
    c.fillRect(51, y - 46, 439, 1.5)
    c.strokeRect(58, y - 19, 22, 22)
    c.fillStyle = '#393933'
    c.font = '25px monospace'
    c.fillText(item, 103, y)
    c.strokeStyle = '#38504d'
    c.lineWidth = 3
    c.beginPath()
    c.moveTo(56, y - 13 + i)
    c.lineTo(68, y - 1)
    c.lineTo(86 + i * 3, y - 34 + i * 3)
    c.stroke()
  }
  c.fillStyle = '#92392d'
  c.font = 'italic 25px Georgia,serif'
  c.fillText('(red enamel tag)', 109, 369)
  c.fillStyle = '#393933'
  c.fillText('(left by the quay)', 109, 471)
  c.translate(285, h - 120)
  c.rotate(-0.12)
  c.lineWidth = 3
  c.strokeStyle = c.fillStyle = '#964632b9'
  c.strokeRect(-70, -31, 251, 73)
  c.strokeRect(-64, -25, 239, 61)
  c.font = 'bold 25px Georgia,serif'
  c.fillText('DELIVERED', -26, 14)
}
export const owenBack: Page = (c) => {
  // 渡海時隨手以鉛筆記下掠過水面的鷗與兩道波紋。
  c.lineWidth = 2.2
  c.lineCap = 'round'
  c.strokeStyle = '#434b4ad0'
  const gull = new Path2D(
    'M315 77 Q328 66 335 67 Q356 54 376 67 Q405 30 485 37 Q425 42 394 73 L436 83 L392 80 Q372 86 355 79 Q308 49 258 60 Q299 42 356 72 M328 70 L330 70 M392 55 Q413 42 434 42 M350 77 Q325 61 305 59 M307 99 L382 98 M373 104 L429 102 M276 106 L313 105',
  )
  c.stroke(gull)
  c.translate(-1.7, 1.6)
  c.strokeStyle = '#434b4a55'
  c.stroke(gull)
  manuscript(
    c,
    146,
    [
      '1 Sept 98 — South Jetty',
      '',
      'Left your bag and the red-tag key on',
      'the crate. Tide’s turning, so I’ve pushed',
      'off before the swell gets up.',
      '',
      'Nora left the handover book on the',
      'study desk. Next supply run is tomorrow',
      'at nine, weather willing.',
      '',
      'P.S. There’s a tabby with one white paw',
      'hanging round the porch. Don’t mind her —',
      'she’s been here longer than any of us.',
      '                                             — Owen',
    ],
    '#343936',
    39,
  )
}
export const owenText = `灰岬島補給單　1998 年 9 月 1 日
✓ 帆布郵袋
✓ 小屋鑰匙（紅色搪瓷牌）
✓ 乾糧與燈油（放在碼頭邊）

〔背面有隻低飛的海鳥〕
9 月 1 日・南碼頭

行李袋跟紅牌鑰匙我留在木箱上了。潮水要轉了，趁湧浪起來前我先開船。

諾拉把交接簿放在書房桌上。天氣許可的話，明天早上九點再送補給過來。

附註　前廊附近常有隻白腳掌的虎斑貓晃來晃去，別在意——牠待在這座島上比我們誰都久。

—— 歐文`

export const noraPage =
  (copy: boolean): Page =>
  (c, w, h) => {
    c.fillStyle = '#50909e48'
    for (let y = 114; y < h - 46; y += 39) c.fillRect(29, y, w - 55, 1.4)
    c.fillStyle = '#b06b5555'
    c.fillRect(37, 89, 1.6, h - 120)
    c.font = 'bold 23px Georgia,serif'
    c.fillStyle = '#36574c'
    c.fillText(copy ? 'WATCH LOG     /     DUTY COPY' : 'GREYCAPE     /     LOG   98', 42, 57)
    manuscript(
      c,
      106,
      [
        'Greycape Handover  •  Sept 1998',
        '',
        'Welcome to the cottage, Ellis.',
        'Everything’s where it ought to be,',
        'more or less. Light the lantern before',
        'dusk — the clockwork still hums a',
        'touch loud on the third landing.',
        '',
        'One small thing that isn’t in the',
        'Board’s manual: When the late ferry',
        'passes the west window at 22:00,',
        'switch the kitchen light off and on',
        'again — twice.',
        '',
        'If the kettle’s still on the sill, move it',
        'over a bit. You’ll see better.',
        '                                            — Nora',
      ],
      pencil,
      39,
    )
  }
export const timetable: Page = (c, w, h) => {
  c.fillStyle = '#265357'
  c.fillRect(31, 40, w - 62, 121)
  c.fillStyle = '#fff7e3'
  c.font = 'bold 29px Georgia,serif'
  c.fillText('WEST CHANNEL FERRY', 68, 95)
  c.font = '20px Georgia,serif'
  c.fillText('A U T U M N     C R O S S I N G S', 86, 131)
  for (const [i, time] of ['16:40', '19:20', '22:00'].entries()) {
    const y = 248 + i * 106
    c.fillStyle = '#6b847c'
    c.fillRect(34, y + 31, w - 68, 1.6)
    c.fillStyle = '#1f3e40'
    c.font = 'bold 32px Georgia,serif'
    c.fillText(time, 62, y)
    c.font = '24px Georgia,serif'
    c.fillText(['Afternoon Crossing', 'Evening Crossing', 'Last Crossing'][i], 198, y)
  }
  c.font = '22px Georgia,serif'
  c.fillText('Dining room closes as we pass Greycape.', 43, 543, w - 86)
  c.strokeStyle = pencil
  for (let i = 0; i < 2; i++) {
    c.lineWidth = 3 - i
    c.beginPath()
    c.ellipse(101 + i * 3, 449, 68 + i * 4, 34 + i, -0.13 + i * 0.08, -0.31, tau - 0.05)
    c.stroke()
  }
  manuscript(c, 641, ['Wait a moment after the second blink.'], pencil, 39)
  c.fillStyle = '#ccba90'
  c.beginPath()
  c.moveTo(w, h - 64)
  c.lineTo(w - 61, h)
  c.lineTo(w - 67, h - 61)
  c.fill()
}
export const noraText = `灰岬交接簿・1998 年 9 月

歡迎來到小屋，艾利斯。東西大致都擺在原本的地方。
天黑前別忘了上塔點燈——三樓的傳動聲還是有點響。

還有一件燈塔局手冊上沒寫的小事。
22:00 末班渡輪經過西窗時，把廚房的燈熄了再開，做兩次。
水壺要是還擱在窗台上，就挪開些。那樣看得清楚一點。

—— 諾拉

〔背面・西航道渡輪秋季班表〕
16:40　午後班次
19:20　傍晚班次
（藍鉛筆圈起）22:00　末班船
行經灰岬時餐廳打烊

〔頁邊藍鉛筆小字〕
閃完兩次後，稍微等一下。`
