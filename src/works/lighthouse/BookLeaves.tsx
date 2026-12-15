import { useState, useRef, useLayoutEffect } from 'react'
import { Check, Mail, Minus, Plus } from 'lucide-react'
import type { Explorer } from '../../explore/explorer'
import { basins, cottage, dock, glasshouse, grotto, shed, tower } from './island'
import { dateText, timeText } from './life'
import { flood, tideName } from './forecast'
import { eveningPasses, islandChart, tideTable } from './chart'

/** 紙件的文字取自可翻閱的原件，避免兩份謄本日後不一致。 */
export function Letters({ tour }: { tour: Explorer }) {
  const files = (tour.world.encounters ?? []).filter(
    (e) => e.item?.transcript && tour.found.has('read.' + e.id),
  )
  const [selected, choose] = useState(files[0]?.id)
  const item = files.find((e) => e.id === selected)?.item
  return (
    <>
      <section>
        <h3>信件與剪貼</h3>
        <p>讀過的紙件，都夾在這一頁。</p>
        {files.map((e) => (
          <button
            key={e.id}
            className="book-letter"
            aria-pressed={e.id === selected}
            onClick={() => choose(e.id)}
          >
            <Mail size={18} />
            {e.item!.title}
          </button>
        ))}
      </section>
      <section className="book-transcript">
        {item ? (
          <>
            <h3>{item.title}</h3>
            <small>{item.description}</small>
            <p>{item.transcript}</p>
          </>
        ) : (
          <p className="book-empty">還沒有收錄信件。</p>
        )}
      </section>
    </>
  )
}

const level = (t: number) => 39 - flood(t) * 56
export function TideBook({ now }: { now: number }) {
  const [tomorrow, change] = useState(false)
  const { start, tides } = tideTable(now + (tomorrow ? 1440 : 0))
  const left = (t: number) => (t - start) / 4
  const curve = Array.from({ length: 121 }, (_, i) => i * 3 + ' ' + level(start + i * 12).toFixed(1)).join(
    ' ',
  )
  return (
    <>
      <section>
        <div className="book-row">
          <h3>西灣潮汐表</h3>
          <div className="book-switch">
            <button aria-pressed={!tomorrow} onClick={() => change(false)}>
              今天
            </button>
            <button aria-pressed={tomorrow} onClick={() => change(true)}>
              明天
            </button>
          </div>
        </div>
        <p>
          {dateText(start)}　{!tomorrow && '此刻' + tideName(now)}
        </p>
        <svg viewBox="-7 -3 374 105" className="book-tides" aria-label="一日潮位曲線" role="img">
          <path d={'M0 78 L' + curve + ' L360 78Z'} fill="#63969040" />
          {[0, 6, 12, 18, 24].map((h) => (
            <g key={h} transform={'translate(' + h * 15 + ' 0)'}>
              <path d="M0 0V78" stroke="#48514e59" strokeWidth=".8" strokeDasharray="2 2" />
              <text y="96" fontSize="12" textAnchor="middle" fill="#354948">
                {String(h).padStart(2, '0')}
              </text>
            </g>
          ))}
          <polyline points={curve} fill="none" stroke="#2f6a76" strokeWidth="2" />
          {tides.map(({ at }) => (
            <circle key={at} cx={left(at)} cy={level(at)} r="3.1" fill="#205565" />
          ))}
          {!tomorrow && <circle cx={left(now)} cy={level(now)} r="5" fill="#9a3d2b" stroke="#f6eccf" />}
        </svg>
        <dl>
          {tides.map(({ at, name }) => (
            <div key={at}>
              <dt>{name}</dt>
              <dd>{timeText(at)}</dd>
            </div>
          ))}
        </dl>
        <p>水漲時，沿著白色反光鈕往高處走。</p>
      </section>
      <section>
        <h3>西航道渡輪</h3>
        <p>秋季班表　·　午後至夜間</p>
        <dl>
          {eveningPasses.map((at, i) => (
            <div key={at}>
              <dt>{['午後班次', '傍晚班次', '末班船'][i]}</dt>
              <dd>{timeText(at)}</dd>
            </div>
          ))}
        </dl>
        <p>船從南往北駛過西灣。起霧時，汽笛會比船影早到。</p>
        <h4>南碼頭補給</h4>
        <p>每天早上 09:00 靠岸，碰上風暴順延。</p>
      </section>
    </>
  )
}

// 引線末端是紙面排版，起點跟著建築與地形資料。紙圖只記足跡，不標角色位置。
const labels = [
  { name: '白塔', site: tower, x: 24, z: -46, id: 'top' },
  { name: '守塔人小屋', site: cottage, x: -12, z: -17, id: 'hearth' },
  { name: '西岸潮池', site: basins[1], x: -54, z: 20, id: 'pool' },
  { name: '海蝕洞', site: { x: grotto.x, z: grotto.lip }, x: -54, z: -13, id: 'seaCave' },
  { name: '溫室', site: glasshouse, x: 32, z: -12 },
  { name: '工具間', site: shed, x: 29, z: 23 },
  { name: '南碼頭', site: { x: 0, z: dock.end - 4 }, x: 22, z: 66, id: 'quay' },
]
function Chart({ found }: { found: Set<string> }) {
  const { shore, relief, roads, passage } = islandChart()
  return (
    <svg className="book-chart" viewBox="-104 -78 188 164" role="img" aria-label="灰岬島北向地圖">
      <defs>
        <pattern id="cape-waves" width="12" height="8" patternUnits="userSpaceOnUse">
          <path d="M1 3q2-1 4 0t4 0M5 5q1-.5 2 0" stroke="#3e717f43" fill="none" strokeWidth=".28" />
        </pattern>
        <pattern id="cape-grid" width="20" height="20" patternUnits="userSpaceOnUse">
          <path d="M0 20V0H20" fill="none" stroke="#2c45455a" strokeWidth=".38" />
        </pattern>
      </defs>
      <rect x="-104" y="-78" width="188" height="164" fill="#8cb1aa69" />
      <rect x="-104" y="-78" width="188" height="164" fill="url(#cape-waves)" />
      <g strokeLinejoin="round" fill="none" fillRule="evenodd">
        <path d={shore} stroke="#5e9ea876" strokeWidth="7" />
        <path d={shore} stroke="#f6f2db" strokeWidth="2.2" />
        <path d={shore} stroke="#3f5952" strokeWidth=".65" fill="#f0dfb4" />
        <path d={relief} stroke="#986a3680" strokeWidth=".28" />
        <path d={roads} fill="#95664a" />
        <rect x="-104" y="-78" width="188" height="164" fill="url(#cape-grid)" />
        <polyline points={passage} stroke="#335862" strokeWidth=".7" strokeDasharray="2 1.5" />
        <path d="M-96 -60l3-6 1.5 6" stroke="#335862" strokeWidth=".8" />
        <g fill="#784233" stroke="#f9e9be" strokeWidth=".55">
          {[cottage, shed, glasshouse].map((b) => (
            <rect key={b.x} x={b.x - b.w / 2} y={b.z - b.d / 2} width={b.w} height={b.d} />
          ))}
          <circle cx={tower.x} cy={tower.z} r={tower.r} />
          <path d={'M0 ' + dock.start + 'V' + dock.end} stroke="#615043" strokeWidth={dock.width} />
          <path d={'M-5 ' + (dock.end - 3) + 'h10'} stroke="#615043" strokeWidth="6" />
        </g>
        {basins.map((b) => (
          <ellipse key={b.x} cx={b.x} cy={b.z} rx={b.w} ry={b.d} fill="#476f78" />
        ))}
      </g>
      <g
        transform="translate(60 -53)"
        stroke="#314d4d"
        strokeWidth=".5"
        strokeLinejoin="round"
        fill="none"
        aria-label="指北針"
      >
        <circle r="10" />
        <circle r="8" />
        <circle r="9" strokeWidth="1" strokeDasharray=".32 1.25" />
        {/* 每個箭尖分成左右兩面，再繞中心旋轉，避免整條南北軸只在一側著色。 */}
        {[0, 90, 180, 270].map((angle) => (
          <g key={angle} transform={'rotate(' + angle + ')'}>
            <path d="M0 0L-2.6-2.6 0-14Z" fill="#a24430" />
            <path d="M0 0L2.6-2.6 0-14Z" fill="#fff2d3" />
          </g>
        ))}
        <circle r="1.25" fill="#f4dda1" />
        <text x="0" y="-16" stroke="none" fill="#243b3b" textAnchor="middle" fontSize="6">
          N
        </text>
      </g>
      <g fill="#2a5259" fontSize="5.6">
        <text transform="translate(-84 27) rotate(-90)" letterSpacing="1.5">
          西航道
        </text>
        <text x="-85" y="71" fontStyle="italic">
          20 m
        </text>
        <path d="M-85 73v3h20v-3M-75 73v3" fill="none" stroke="#2a5259" strokeWidth=".7" />
      </g>
      {labels.map(({ name, site, x, z, id }) => {
        const seen = id && found.has(id)
        const close = id === 'pool' || id === 'seaCave'
        if (id === 'seaCave' && !seen) return null
        return (
          <g key={name}>
            <path d={'M' + site.x + ' ' + site.z + 'L' + x + ' ' + z} stroke="#334339" strokeWidth=".46" />
            <circle cx={site.x} cy={site.z} r="1.3" fill="#283d36" stroke="#f9f0d9" strokeWidth=".45" />
            {seen && (
              <ellipse
                cx={site.x}
                cy={site.z}
                rx={close ? 3 : 6.5}
                ry={close ? 2.4 : 5}
                fill="none"
                stroke="#ab382b"
                strokeWidth=".8"
                transform={'rotate(-14 ' + site.x + ' ' + site.z + ')'}
              />
            )}
            <text
              x={x + (x < 0 ? -1 : 1)}
              y={z + 2.1}
              textAnchor={x < 0 ? 'end' : 'start'}
              fill="#243e39"
              stroke="#f7ebce"
              strokeWidth="1.35"
              paintOrder="stroke"
              fontWeight="bold"
              fontSize="6.5"
            >
              {name}
            </text>
          </g>
        )
      })}
    </svg>
  )
}

export function IslandMap({ tour }: { tour: Explorer }) {
  const [large, enlarge] = useState(false)
  const map = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const paper = map.current!
    paper.scrollLeft = (paper.scrollWidth - paper.clientWidth) / 2
  }, [large])
  const visited = (tour.world.discoveries ?? []).filter((d) => d.zone && tour.found.has(d.id))
  return (
    <>
      <section className={large ? 'book-enlarged' : ''}>
        <div className="book-row">
          <h3>灰岬島</h3>
          <button aria-pressed={large} onClick={() => enlarge(!large)}>
            {large ? <Minus size={16} /> : <Plus size={16} />}
            {large ? '縮小地圖' : '放大地圖'}
          </button>
        </div>
        <div className="book-map" ref={map} tabIndex={large ? 0 : undefined}>
          <Chart found={tour.found} />
        </div>
        <p>紅圈記下已造訪的地方，虛線是渡輪航道。</p>
      </section>
      {!large && (
        <section>
          <h3>沿途足跡</h3>
          {visited.length === 0 && <p>走過的地方，會留在這裡。</p>}
          {visited.map((d) => (
            <div key={d.id}>
              <h4>
                <Check size={16} />
                {d.title}
              </h4>
              <p>{d.description}</p>
            </div>
          ))}
        </section>
      )}
    </>
  )
}
