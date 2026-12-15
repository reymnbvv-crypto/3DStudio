import type { Build, Action } from '../../engine/artwork'
import { studioHDR } from '../../engine/softbox'
import { outdoors } from '../../nature/outdoors'
import { lunarSurface } from '../../nature/lunar'
import { session } from './session'
import { socks, portrait } from './socks'
import { keeper } from './keeper'
import { sections } from './sections'
import { doorsFor } from './doors'
import { buildHome } from './cottage'
import { annex } from './annex'
import { workshop } from './workshop'
import { nursery, kitchenGarden } from './nursery'
import { whiteTower } from './tower'
import { landings } from './landings'
import { beacon } from './beacon'
import { lights } from './lighting'
import { kitchen } from './kitchen'
import { parlour } from './parlour'
import { rooms } from './rooms'
import { fabrics } from './linen'
import { homestead } from './yard'
import { hour, photoState, restoreView } from './life'
import { flood, forecast } from './forecast'
import { answering, pending, replyGlow } from './crossing'
import { rainGlass } from './rain'
import { breeze } from './breeze'
import { interactions } from './interact'
import { coffee } from './coffee'
import { enamelKettle } from './kettle'
import { latches } from './latch'
import { letters } from './letters'
import { errands } from './chores'
import { attachBook } from './Notebook'
import { Watch } from './Watch'
import { soundSources } from './sound'
import { site } from './site'
import { views, banner } from './views'
import { materials } from './craft'
import { wallDistances } from './masonry'
import { land } from './land'
import { heath } from './heath'
import { scrub } from './scrub'
import { boundaries, paths } from './crofts'
import { sea } from './sea'
import { shore } from './shore'
import { jetty, ferry } from './harbour'
import { cottage, glasshouse, shed } from './island'

const build: Build = async (ctx) => {
  const { scene, report } = ctx
  const sim = session(),
    { life: l, game } = sim
  const m = materials(ctx)
  const climate = outdoors(ctx, {
    target: [0, 12, -9],
    span: 56,
    azimuth: 1.4,
    fog: 0.00295,
    defaults: { hour: 18.03, wind: 35, mist: 18, scatter: 0 },
    shelters: [
      ...[cottage, glasshouse, shed].map((r) => ({
        min: [r.x - r.w * 0.5, 10, r.z - r.d * 0.5] as [number, number, number],
        max: [r.x + r.w * 0.5, 13.45, r.z + r.d * 0.5] as [number, number, number],
      })),
      { min: [2.71, 19, -37.29], max: [9.29, 40.9, -30.71] },
      { min: [-8.2, 10, 6.5], max: [-3.8, 12.93, 8.69] },
      { min: [-42.22, -0.6, -4.78], max: [-38.46, 3.19, 1.32] },
    ],
  })
  climate.sky.material.uniforms.lunar.value = lunarSurface()
  climate.sky.material.uniforms.detailed.value = true
  const drizzle = rainGlass(m, climate)
  studioHDR(ctx)
  report(0.16, '讓潮水漫過西岸')
  const parts = sections(scene)
  const first = scene.children.length
  const coast = land(ctx)
  const grass = heath(scene, climate, coast.lod, coast.shade)
  scrub(scene, m, climate, coast)
  boundaries(scene, m, coast.shade)
  paths(scene, m, coast.shade)
  for (const stationary of scene.children.slice(first)) parts.exterior(stationary)
  const waves = sea(scene, climate)
  parts.exterior(waves.mesh, 1.45)
  ctx.onDispose(waves.dispose)
  const boat = jetty(scene, m)
  const ship = ferry(scene, m)
  const flock = breeze(scene)
  let tide = 0
  const place = site(l, () => tide)
  const { world } = place
  game.Shell = Watch
  world.game = game
  world.sounds = soundSources(l)
  world.encounters = []
  const cat = socks(parts, m, sim)
  const body = keeper(scene, m, sim)
  const catView = portrait(l)
  sim.left = () => {
    body.hide()
    Object.assign(catView, portrait(l))
  }
  const actions: Action[] = []
  const shoreStart = scene.children.length
  shore(scene, parts, m, coast, climate)
  for (const stationary of scene.children.slice(shoreStart)) parts.exterior(stationary)
  const doors = doorsFor(scene, m, sim, place, actions, body, parts)
  const home = buildHome(scene, m, sim, place, actions, body, parts)
  const yardStart = scene.children.length
  annex(scene, m)
  workshop(parts, m)
  const soil = nursery(parts, m)
  kitchenGarden(parts, m, soil, coast.shade)
  for (const stationary of scene.children.slice(yardStart)) parts.exterior(stationary)
  const vane = whiteTower(scene, m, parts)
  landings(parts, m)
  const lamp = beacon(scene, m, sim, place, actions, body, parts)
  const fabric = fabrics()
  const laundry = homestead(scene, parts, m, fabric, coast.shade)
  kitchen(parts, m, fabric)
  rooms(parts, m, fabric)
  const hearth = parlour(scene, m, fabric, parts, l)
  const chores = interactions(sim, place, actions, body)
  const drinks = coffee(scene, parts, m, chores)
  const kettle = enamelKettle(parts, m, chores)
  const keys = latches(parts, m, chores)
  const post = letters(parts, m, chores)
  const tasks = errands(parts, m, chores, soil)
  attachBook(sim, drinks, tasks)
  let resetLights = true
  sim.restored = () => {
    resetLights = true
    Object.assign(catView, portrait(l))
    doors.match()
    home.match()
    drinks.reset()
    keys.reset()
    kettle.reset()
    post.reset()
    tasks.reset()
    tide = flood(sim.player ? l.minutes : climate.state.hour * 60)
  }
  sim.restored()
  wallDistances(scene, m, coast.lod)
  const shade = lights(scene, m, climate, l)
  report(0.83, '點亮廚房窗燈')
  return {
    world,
    actions,
    views: [...views, catView],
    hero: banner,
    cover: views[0],
    near: 0.043,
    far: 720,
    speed: 13,
    maxDistance: 205,
    parameters: climate.parameters,
    state: (freeze) => ({ ...(freeze ? photoState(l) : l), ...climate.state }),
    restore(s) {
      restoreView(l, s)
      climate.restore(s)
      sim.restored()
    },
    pinSections: parts.pin,
    detail(level) {
      parts.detail(level)
      grass.detail(level)
      coast.lod.detail(level)
      climate.detail(level)
      waves.detail(level === 'low')
    },
    tick(frame) {
      const dt = sim.tick(frame.dt)
      parts.update(frame.camera)
      doors.tick(dt)
      home.tick(dt)
      // 標題畫面只讓海浪、遠景和燈光運行。島上的船期、天候與玩家存檔維持原狀。
      const title = sim.player?.holdSaves
      const front = sim.player && !title ? forecast(l) : undefined
      if (title)
        Object.assign(climate.state, { hour: 18.28, sky: 0, mist: 14, wind: 36, cycle: false, scatter: 0 })
      if (front)
        Object.assign(climate.state, {
          hour: hour(l),
          sky: front.sky,
          mist: front.mist,
          wind: front.wind,
          cycle: false,
          scatter: 0,
        })
      const time = sim.player && !title ? l.elapsed : frame.time
      cat(frame.camera, time, dt)
      drinks.tick(frame.camera, time, dt, tasks.can, tasks.angle)
      tasks.tick(dt, time)
      keys.tick(dt)
      kettle.tick(dt)
      post.tick(dt)
      const w = climate.state
      vane.rotation.y = 0.45 + 0.19 * Math.sin(time * 0.45) * w.wind * 0.01
      climate.update({ dt, time }, front)
      coast.horizon.copy(climate.fog.color)
      flock(time, climate.day, climate.wind.value, l.fire)
      laundry(time, climate.wind.value, l, frame.camera)
      lamp(time, climate.day, frame.camera)
      shade(time, frame.camera, dt, resetLights || !sim.player)
      resetLights = false
      hearth(time, w.hour)
      const minutes = sim.player && !title ? l.minutes : Math.floor(l.minutes / 1440) * 1440 + w.hour * 60
      if (sim.player) place.trackCoast(sim.player.player.feet)
      tide = flood(minutes)
      coast.tide.value = tide
      coast.lod.update(frame.camera)
      grass.tick(frame.camera)
      parts.cull(frame.camera)
      const rain = front?.rain ?? Number(w.sky === 3)
      drizzle.value = rain
      coast.cloud.value.set(
        front?.drift ?? time * climate.wind.value,
        climate.sky.material.uniforms.cover.value,
      )
      coast.weather.value = m.wet.value = front?.wet ?? rain
      waves.update(tide, rain)
      boat(time, tide)
      const target = ship.update(time, tide, climate.day, minutes, replyGlow(l))
      if (sim.player && dt > 0) {
        const waiting = pending(l)
        const visible = (waiting || answering(l)) && home.throughWest(frame.camera, target)
        const clear =
          visible && (!waiting || home.throughWest(frame.camera, ship.ahead(target, time, minutes, 2.7)))
        sim.observe(dt, clear)
      }
      scene.environmentIntensity = 0.078 + climate.day * 0.22
    },
  }
}
export default build
