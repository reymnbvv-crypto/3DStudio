const el = (id) => document.getElementById(id)
const { works, main, compare } = JSON.parse(el('report').textContent)
const write = (id, value) => {
  el(id).textContent = value
}
const add = (parent, tag, value = '') => {
  const child = document.createElement(tag)
  child.textContent = value
  parent.append(child)
  return child
}
const fmt = (n) => n.toLocaleString('en-US')
const mib = (n) => (n / 1048576).toFixed(2) + ' MiB'
const pad = (n) => String(n).padStart(2, '0')
const title = (s) => (s.name === 'hero' ? '大廳橫幅' : s.name === 'cover' ? '作品封面' : s.view.name)
const reveal = (menu, node) => {
  const offset = node.getBoundingClientRect().left - menu.getBoundingClientRect().left
  if (offset < 0 || offset + node.clientWidth > menu.clientWidth)
    menu.scrollLeft += offset + (node.offsetWidth - menu.clientWidth) / 2
}
let work,
  shot,
  selected,
  mode = compare ? 'both' : 'right'

function showStats() {
  const table = el('frame')
  table.replaceChildren()
  const list = el('resources')
  list.replaceChildren()
  const row = (parent, label, key, format = fmt) => {
    const tr = add(parent, 'tr')
    add(tr, 'th', label).scope = 'row'
    const one = parent === list ? work.resources : shot
    const two = parent === list ? work.alternate : shot.other
    if (compare) add(tr, 'td', two ? format(two[key]) : '—')
    add(tr, 'td', format(one[key]))
  }
  row(table, '繪製次數', 'calls')
  row(table, '三角形', 'triangles')
  const timed = shot.frameMs !== undefined || shot.other?.frameMs !== undefined
  if (timed) row(table, '暖機單幀', 'frameMs', (n) => (n === undefined ? '—' : fmt(n) + ' ms'))
  el('timing').hidden = !timed
  add(add(list, 'tr'), 'th', '整體資源').colSpan = compare ? 3 : 2
  row(list, '網格', 'meshes')
  row(list, '實例', 'instances')
  row(list, '材質', 'materials')
  row(list, '紋理', 'textures')
  row(list, '幾何緩衝', 'geometryBytes', mib)
  row(list, '紋理估算', 'mapBytes', mib)
  const heavy = el('meshes')
  heavy.replaceChildren()
  for (const mesh of work.resources.largest) {
    const item = add(heavy, 'li')
    add(item, 'span', mesh.name)
    add(item, 'span', fmt(mesh.triangles))
  }
}
const split = () => {
  const n = Number(el('divider').value)
  el('labelA').hidden = n === 0
  el('labelB').hidden = n === 100
  el('stage').style.setProperty('--divider', n + '%')
  el('divider').setAttribute('aria-valuetext', compare + ' ' + n + '%，' + main + ' ' + (100 - n) + '%')
}
function display() {
  const other = shot.other
  const current = other ? mode : 'right'
  el('split').hidden = current !== 'both'
  el('mode').hidden = !other
  el('mismatch').hidden = !compare || !!other
  for (const id of ['left', 'both', 'right']) el(id).setAttribute('aria-pressed', String(current === id))
  el('primary').src = current === 'left' ? other.image : shot.image
  el('primary').alt = work.title + ' ' + title(shot) + ' ' + (current === 'left' ? compare : main)
  if (other) {
    el('secondary').src = other.image
    el('secondary').alt = work.title + ' ' + title(shot) + ' ' + compare
    split()
  }
}
function pick(index) {
  const n = work.shots.length
  selected = (index + n) % n
  shot = work.shots[selected]
  write('name', title(shot))
  write('index', pad(selected + 1) + ' / ' + pad(n))
  write('imageInfo', shot.width + ' × ' + shot.height)
  const strip = el('film')
  for (const [i, b] of [...strip.children].entries()) b.setAttribute('aria-pressed', String(i === selected))
  reveal(strip, strip.children[selected])
  const pose = el('pose')
  pose.replaceChildren()
  const field = (label, value) => {
    add(pose, 'dt', label)
    add(pose, 'dd', value)
  }
  const coords = ([x, y, z]) => [x, y, z].map((v) => Number(v.toFixed(4))).join(' , ')
  field('相機', coords(shot.view.eye))
  field('目標', coords(shot.view.at))
  field('視角', (shot.view.fov ?? 50) + '°')
  if (shot.view.roll) field('傾斜', ((shot.view.roll * 180) / Math.PI).toFixed(2) + '°')
  write('feedback', '')
  el('code').hidden = true
  el('code').value = JSON.stringify(shot.view)
  display()
  showStats()
}
function choose(w) {
  work = w
  const nav = el('works')
  for (const [i, b] of [...nav.children].entries()) b.setAttribute('aria-pressed', String(w === works[i]))
  reveal(nav, nav.children[works.indexOf(w)])
  write('work', w.title)
  write('version', 'v' + w.version)
  const strip = el('film')
  strip.replaceChildren()
  for (const [i, s] of w.shots.entries()) {
    const b = add(strip, 'button')
    b.title = title(s)
    const image = add(b, 'img')
    image.alt = ''
    image.src = s.image
    add(b, 'span', title(s))
    b.onclick = () => pick(i)
  }
  pick(0)
}
for (const w of works) {
  const b = add(el('works'), 'button', w.title)
  b.onclick = () => choose(w)
}
write('total', works.length + ' 件作品 · ' + works.reduce((n, w) => n + w.shots.length, 0) + ' 個畫面')
el('headingA').hidden = !compare
write('labelA', compare)
write('labelB', main)
write('largest', main + '的主要網格與面數')
write('left', compare)
write('headingA', compare)
write('right', main)
write('headingB', main)
for (const id of ['left', 'both', 'right'])
  el(id).onclick = () => {
    mode = id
    display()
  }
el('divider').oninput = split
el('next').onclick = () => pick(selected + 1)
el('prev').onclick = () => pick(selected - 1)
window.addEventListener('keydown', (e) => {
  if (e.target.matches('input,textarea') || e.altKey || e.ctrlKey || e.metaKey) return
  if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
    e.preventDefault()
    pick(selected + (e.key === 'ArrowRight' ? 1 : -1))
    if (el('film').contains(e.target)) el('film').children[selected].focus({ preventScroll: true })
  }
})
el('copy').onclick = async () => {
  const code = el('code')
  const source = shot
  try {
    await navigator.clipboard.writeText(code.value)
    if (source !== shot) return
    write('feedback', '已複製 ' + title(shot) + ' 的鏡位')
    code.hidden = true
  } catch {
    if (source !== shot) return
    write('feedback', '請複製下方已選取的鏡位')
    code.hidden = false
    code.select()
  }
}
choose(works[0])
