import * as T from 'three'
import { beam, box, cyl, group, mesh, random } from '../../engine/art'
import { joinParts, lettering, panel, type Craft } from './craft'
import { glasshouse, house, PI, shed } from './island'
import { doorAt, fixed, planks, runs, windowAt, type Hole } from './joinery'
import { portals } from './site'
import { gable, pitched } from './roofs'

function workshop(scene: T.Scene, m: Craft) {
  const { x, z, w, d } = shed,
    h = 2.724
  const g = group(scene, x, house, z),
    r = random(7919)
  g.name = '工具間・杉木搭接板與鋅皮頂'
  const fence = '#304e4a'
  const side = (x: number, z: number, angle: number, width: number, holes: Hole[]) => {
    const f = group(g, x, 0, z)
    f.rotation.y = angle
    runs(width, h, holes, (a, b, start, end) => {
      const x = (a + b) / 2,
        size = b - a
      panel(f, m.wood, '#785338', size, end - start, 0.103, x, (end + start) / 2, 0, 0.52)
      const rows = Math.ceil((end - start) / 0.176)
      const step = (end - start) / rows
      for (let i = 0; i < rows; i++) {
        const color = new T.Color('#576e66')
          .lerp(new T.Color('#765d43'), r() * 0.43)
          .multiplyScalar(0.8 + r() * 0.36)
        panel(
          f,
          m.wood,
          color,
          size - 0.003,
          step + 0.016,
          0.046,
          x,
          start + step * (i + 0.5),
          0.079,
          0.23,
        ).rotation.x = -0.082
        panel(
          f,
          m.wood,
          r() > 0.5 ? '#86684c' : '#927052',
          size,
          step - 0.003,
          0.037,
          x,
          start + step * (i + 0.5),
          -0.065,
          0.224,
        )
      }
      if (!start) panel(f, m.stone, '#686054', size, 0.38, 0.236, x, -0.011, 0, 0.42)
    })
    for (let i = -2; i <= 2; i++)
      if (!holes.some((o) => o.w / 2 > Math.abs((i * width) / 4 - o.x)))
        panel(f, m.wood, fence, 0.137, h, 0.195, (i * width) / 4, h / 2, -0.114, 0.4)
    for (const k of [-1, 1])
      panel(f, m.wood, '#989e81', 0.182, h, 0.152, (k * (width - 0.093)) / 2, h / 2, 0.073, 0.37)
    for (const o of holes) if (o.bottom) fixed(f, m, o, 0.246)
    return f
  }
  side(0, d / 2, 0, w, [doorAt(0, portals.shed.w), windowAt(1.704, 1.17, 1.03, 2.19)])
  side(0, -d / 2, PI, w, [windowAt(0, 1.88, 1.18, 2.195)])
  for (const k of [-1, 1]) {
    const f = side((w / 2) * k, 0, (k * PI) / 2, d, k > 0 ? [] : [windowAt(-0.147, 1.684, 1, 2.16)])
    gable(f, m, d, 1.023, h, '#48574d')
    for (let i = 0; i < 5; i++) {
      panel(f, m.wood, '#262c24', 0.797, 0.082, 0.036, 0, h + 0.063 + i * 0.102, 0.11)
      panel(f, m.wood, '#98a28a', 0.876, 0.059, 0.112, 0, h + 0.084 + i * 0.102, 0.163).rotation.x = -0.43
    }
  }
  pitched(g, m, w, d, h, 1.035, false)
  planks(g, m, w, d, 333)
  for (let i = -2; i <= 2; i++) {
    panel(g, m.wood, '#634632', 0.102, 0.134, d, i * 1.154, h - 0.087, 0, 0.36)
    for (const k of [-1, 1])
      panel(
        g,
        m.wood,
        '#674f37',
        0.119,
        0.927,
        0.091,
        i * 1.154,
        h - 0.41,
        k * (d / 2 - 0.337),
        0.16,
      ).rotation.x = -k * 0.785
  }
  lettering(g, ['WORKSHOP'], [0.751, 0.166], [-1.533, 1.916, d / 2 + 0.126], '#d3cca8', '#324e43')
  joinParts(g)
}

function conservatory(scene: T.Scene, m: Craft) {
  const { x, z, w, d } = glasshouse,
    eave = 2.703,
    peak = 3.892
  const g = group(scene, x, house, z)
  g.name = '玻璃溫室・地磚、暖床與通風窗'
  panel(g, m.stone, '#443e34', w, 0.263, d, 0, -0.165, 0, 0.31)
  const rand = random(699)
  for (let i = 0; i < 10; i++)
    for (let j = 0; j < 10; j++) {
      const c = new T.Color('#8e5e44')
        .lerp(new T.Color('#77533d'), rand())
        .multiplyScalar(1 - (j === 0 || i === 0 || j === 9 || i === 9 ? 0.23 : rand() * 0.12))
      panel(
        g,
        m.stone,
        c,
        w / 10 - 0.011,
        0.046,
        d / 10 - 0.011,
        ((i - 4.5) * w) / 10,
        -0.022,
        ((j - 4.5) * d) / 10,
      )
    }
  const edge = '#4b685b',
    bars = '#73937b'
  const post = (f: T.Group, w: number, h: number, x: number, y: number, z: number) =>
    panel(f, m.iron, edge, w, h, 0.143, x, y, z, 0.23)
  function wall(x: number, z: number, a: number, width: number, door = false) {
    const f = group(g, x, 0, z)
    f.rotation.y = a
    const holes = door ? [doorAt(0, portals.glasshouse.w)] : []
    runs(width, eave, holes, (left, right, b, t) => {
      const w = right - left,
        x = (left + right) / 2
      const sill = b > 0 ? b + 0.043 : 0.523
      if (!b) {
        panel(f, m.stone, '#967664', w, 0.73, 0.207, x, 0.146, 0, 0.38)
        for (let j = 0; j < 4; j++)
          for (let i = 0; i < Math.ceil(w / 0.347); i++) {
            const l = w / Math.ceil(w / 0.347)
            panel(
              f,
              m.stone,
              new T.Color('#925236').multiplyScalar(0.82 + rand() * 0.31),
              l - 0.009,
              0.122,
              0.064,
              left + l * (i + 0.5),
              0.044 + j * 0.131,
              0.079,
              0.24,
            )
          }
      }
      const n = Math.max(1, Math.round(w / 0.729))
      post(f, w, 0.117, x, sill, 0)
      post(f, w, 0.127, x, t, 0)
      if (!b) post(f, w, 0.055, x, 2.057, 0)
      for (let i = 0; i <= n; i++) {
        panel(f, m.iron, bars, 0.049, t - sill, 0.069, left + (w * i) / n, (sill + t) / 2, 0, 0.25)
        if (i > 0 && !b) {
          cyl(f, m.bronze, 0.02, 0.019, left + ((i - 0.5) * w) / n, 2.066, 0.077, 6).rotation.x = PI / 2
        }
      }
      const pane = mesh(f, new T.PlaneGeometry(w, t - sill), m.pane, x, (sill + t) / 2, 0)
      pane.castShadow = false
    })
    for (const k of [-1, 1]) post(f, 0.132, eave, (k * width) / 2, eave / 2, 0)
    return f
  }
  for (const k of [-1, 1]) {
    wall((k * w) / 2, 0, (PI / 2) * k, d)
    const f = wall(0, (k * d) / 2, k > 0 ? 0 : PI, w, k > 0)
    const h = peak - eave
    gablePane(f, m, w, h, eave)
    for (let i = -3; i <= 3; i++) {
      const height = (1 - Math.abs(i) / 4) * h
      post(f, 0.053, height, (i * w) / 8, eave + height / 2, 0)
    }
    const slope = group(g, (k * w) / 4, eave + h / 2, 0)
    slope.rotation.z = -k * Math.atan2(h, w / 2)
    const l = Math.hypot(h, w / 2)
    for (let i = 0; i <= 9; i++) {
      const z = d * (i / 9 - 0.5)
      panel(slope, m.iron, bars, l + 0.132, 0.082, 0.061, 0, 0.023, z, 0.29)
      if (i === 0 || i === 9) box(slope, m.cream, l + 0.162, 0.11, 0.08, 0, 0.016, z)
    }
    for (const j of [-1, 1]) panel(slope, m.iron, bars, 0.05, 0.066, d, (j * l) / 6, 0, 0, 0.12)
    const pane = mesh(slope, new T.PlaneGeometry(l, d), m.pane)
    pane.rotation.x = -PI / 2
    pane.castShadow = false
  }
  panel(g, m.iron, edge, 0.154, 0.189, d + 0.312, 0, peak, 0, 0.2)
  for (const k of [-1, 1]) {
    for (const i of [-1, 1])
      beam(
        g,
        m.cream,
        0.032,
        [(i * w) / 2, eave - 1.031, (k * d) / 2],
        [i * (w / 2 - 1.005), eave, (k * d) / 2],
        0.032,
        6,
      )
    for (const z of [-1.44, 0.46, 1.9])
      beam(g, m.black, 0.021, [0, peak, z], [(k * w) / 2, eave, z], 0.021, 6)
  }
  for (const z of [-1.44, 0.46, 1.9]) beam(g, m.black, 0.021, [-w / 2, eave, z], [w / 2, eave, z], 0.021, 6)
  lettering(g, ['GLASSHOUSE'], [0.693, 0.163], [0, 2.572, d / 2 + 0.085], '#264d40', '#ede1a7')
  joinParts(g)
}
function gablePane(f: T.Group, m: Craft, w: number, h: number, eave: number) {
  const shape = new T.Shape()
  shape.moveTo(-w / 2, 0)
  shape.lineTo(w / 2, 0)
  shape.lineTo(0, h)
  shape.closePath()
  mesh(f, new T.ShapeGeometry(shape), m.pane, 0, eave, 0).castShadow = false
}

export function annex(scene: T.Scene, m: Craft) {
  workshop(scene, m)
  conservatory(scene, m)
}
