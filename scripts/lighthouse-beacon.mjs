import { Vector3 } from 'three'
import { beamUniforms, updateBeams } from '../src/engine/beams.ts'

// 以固定銅軸作基準。握把即使中心正確，兩端仍可能隨開關方向歪斜。
function checkLever(scene, art, on) {
  const axle = scene.getObjectByName('塔燈主開關・轉軸')
  const lever = scene.getObjectByName('塔燈主開關・拉桿')
  const grip = scene.getObjectByName('塔燈主開關・握把')
  const pivot = axle.getWorldPosition(new Vector3())
  const center = grip.getWorldPosition(new Vector3())
  // beam 使用圓柱的局部 Y 軸連接兩端。
  const axis = axle.localToWorld(new Vector3(0, 1, 0)).sub(pivot)
  const bar = grip.localToWorld(new Vector3(0, 1, 0)).sub(center)
  if (lever.getWorldPosition(new Vector3()).distanceTo(pivot) > 1e-6) throw Error('拉桿偏離轉軸')
  if (axis.distanceTo(bar) > 1e-6 || Math.abs(axis.dot(center.clone().sub(pivot))) > 1e-6)
    throw Error('握把與轉軸不平行或未置中')
  if (on ? center.y <= pivot.y : center.y >= pivot.y) throw Error('握把位置與開關狀態不符')
  const { at } = art.world.encounters.find((e) => e.id === 'beacon')
  if (center.distanceTo(new Vector3(...(typeof at === 'function' ? at() : at))) > 1e-6)
    throw Error('塔燈互動點偏離握把')
}

// 從後製實際收到的矩陣反推散射體兩端。只檢查中心點會漏掉反向旋轉的光束。
export function checkBeacon({ scene, camera, art }) {
  const initial = art.state()
  const toggle = art.actions.find((a) => a.id === 'beacon')
  const lamp = scene.getObjectByName('燈器・旋轉菲涅耳稜鏡').getObjectByProperty('isPointLight', true)
  const origin = lamp.getWorldPosition(new Vector3())
  const u = beamUniforms()
  const speed = 0.436
  function check(time, angle) {
    art.tick({ camera, time, dt: 0 })
    updateBeams(u, scene, camera, true)
    if (u.beamCount.value !== (angle === undefined ? 0 : 2)) throw Error('開關與光束數量不符')
    if (angle === undefined) return
    const axis = new Vector3(Math.sin(angle), 0, Math.cos(angle))
    for (const [i, k] of [-1, 1].entries()) {
      const world = u.cameraToBeam.value[i].clone().invert().premultiply(camera.matrixWorld)
      const start = new Vector3(0, 0, -1).applyMatrix4(world)
      const end = new Vector3(0, 0, 1).applyMatrix4(world)
      if (!(start.distanceTo(origin) < 1e-6)) throw Error('光束起點偏離燈芯，方位 ' + angle)
      if (!(end.distanceTo(origin.clone().addScaledVector(axis, 103 * k)) < 1e-6))
        throw Error('光束方向與透鏡不符，方位 ' + angle)
    }
  }
  art.restore({ ...initial, beacon: true, rotor: 0, beaconAt: 0 })
  for (let i = 0; i <= 16; i++) {
    const angle = (i * Math.PI) / 8
    check(angle / speed, angle)
  }
  // 關燈三秒再開，須從原角度續轉。觀賞模式使用畫面時間，生活時鐘此時暫停。
  check(16, 16 * speed)
  toggle.run()
  check(19)
  checkLever(scene, art, false)
  toggle.run()
  check(19, 16 * speed)
  checkLever(scene, art, true)
  check(20, 17 * speed)
  art.restore(initial)
}
