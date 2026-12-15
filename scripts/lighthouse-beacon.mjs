import { Vector3 } from 'three'
import { beamUniforms, updateBeams } from '../src/engine/beams.ts'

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
  toggle.run()
  check(19, 16 * speed)
  check(20, 17 * speed)
  art.restore(initial)
}
