import * as T from 'three'
import { cottage, shed, within } from './island.ts'
import { portals } from './site.ts'
import type { XYZ } from '../../engine/artwork'

type Opening = { box: T.Box3; planes: T.Plane[]; corners: T.Vector3[]; center: T.Vector3 }
function aperture([x, y, z]: XYZ, w: number, h: number, lateral = false): Opening {
  const center = new T.Vector3(x, y, z)
  const corners = [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ].map(
    ([k, l]) =>
      new T.Vector3(x + (lateral ? 0 : w * 0.5 * k), y + l * h * 0.5, z + (lateral ? w * 0.5 * k : 0)),
  )
  return {
    box: new T.Box3().setFromPoints(corners),
    planes: corners.map(() => new T.Plane()),
    center,
    corners,
  }
}

const houseOpenings = (rooms: ReturnType<typeof backRoom>[]) => [
  aperture([-13, 11.81, 3.66], 2.611, 1.982, true),
  aperture([-13, 11.864, -0.752], 1.985, 1.972, true),
  aperture([-10.62, 11.879, 6.5], 2.576, 1.996),
  aperture([-2.249, 11.879, 6.5], 2.833, 1.997),
  aperture([-6, 11.366, 6.5], 1.656, 2.733),
  aperture([-11.814, 11.895, -2.5], 1.882, 2.13),
  ...rooms.map(({ window }) => window),
  aperture([1, 11.876, 5.288], 1.734, 1.991, true),
]
const workshopOpenings = () => [
  aperture([6, 11.898, 8.75], 2.137, 1.416),
  aperture([6, 11.35, 13.25], 1.612, 2.776),
  aperture([7.704, 11.848, 13.25], 1.496, 1.459),
  aperture([3.2, 11.765, 10.853], 1.996, 1.417, true),
]

type BackRoom = 'study' | 'bedroom' | 'bath'
export type Interior = BackRoom | 'hall'
/** 後排每間只有一扇對外窗，另有一扇門通向起居室。擴大開口留出窗框和門檻的餘量。 */
function backRoom(id: BackRoom, left: number, right: number, windowX: number, width: number) {
  const window = aperture([windowX, 11.895, -2.5], width, 2.13)
  const { x, y, z, w } = portals[id]
  const door = aperture([x, y + 1.17, z], w + 0.25, 2.65)
  return { id, left, right, door, window, openings: [door, window] }
}

/** 低畫質的室內視線只穿過門、窗。從眼睛經過窗框四邊建立四個面，
 * 目標包圍盒整個落在任一面背後時才能剔除。保留天空、船、動態光源及透窗視野。 */
export function sight() {
  const list: { node: T.Mesh; bounds: T.Box3 }[] = []
  const rooms = [
    backRoom('study', -10.67, -8, -9.342, 1.61),
    backRoom('bedroom', -8, -2, -5.63, 2.319),
    backRoom('bath', -2, 1, -0.632, 1.454),
  ]
  const home = houseOpenings(rooms),
    shop = workshopOpenings()
  const interior: { node: T.Object3D; room: Interior }[] = []
  const exteriorOnly: T.Object3D[] = []
  const outside = (node: T.Object3D) => exteriorOnly.push(node)
  const inside = (node: T.Object3D, room: Interior) => interior.push({ node, room })
  const frustum = new T.Frustum()
  const matrix = new T.Matrix4()
  const center = new T.Vector3()
  const workshop = new T.Box3(new T.Vector3(2.776, 9.611, 8.309), new T.Vector3(9.219, 14.493, 13.678))
  let active = false
  function register(root: T.Object3D, margin = 0.19) {
    root.updateWorldMatrix(true, true)
    root.traverse((o) => {
      if (!(o instanceof T.Mesh)) return
      const shape = o instanceof T.InstancedMesh ? o : o.geometry
      if (!shape.boundingBox) shape.computeBoundingBox()
      const bounds = shape.boundingBox!.clone().applyMatrix4(o.matrixWorld).expandByScalar(margin)
      list.push({ node: o, bounds })
    })
  }
  const release = () => {
    if (active) {
      for (const { node } of list) node.visible = true
      for (const node of exteriorOnly) node.visible = true
    }
    active = false
  }
  function update(c: T.PerspectiveCamera, low: boolean) {
    const eye = c.position,
      { x, y, z } = eye
    const openings =
      !low || y < 10.225 || y > 13.08
        ? null
        : within(cottage, x, z, -0.2)
          ? home
          : within(shed, x, z, -0.2)
            ? shop
            : null
    if (!openings) {
      release()
      return
    }
    active = true
    c.updateMatrixWorld()
    frustum.setFromProjectionMatrix(matrix.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse))
    const inHome = openings === home
    const here = inHome && z < 0.86 ? rooms.find((r) => x > r.left + 0.08 && x < r.right - 0.08) : undefined
    const visible = (here?.openings ?? openings).filter(({ box }) => frustum.intersectsBox(box))
    // 室內各組的距離判斷已在本幀重做，這裡只再排除被隔牆完全遮住的部分。
    if (inHome) {
      for (const { node, room } of interior) {
        if (here) {
          if (room !== here.id && !(room === 'hall' && visible.includes(here.door))) node.visible = false
        } else if (z > 1.14 && room !== 'hall') {
          const door = rooms.find((r) => r.id === room)!.door
          if (!frustum.intersectsBox(door.box)) node.visible = false
        }
      }
    }
    for (const node of exteriorOnly) node.visible = !inHome
    for (const { corners, planes, center } of visible)
      for (let k = 0; k < 4; k++) {
        const plane = planes[k].setFromCoplanarPoints(eye, corners[k], corners[(k + 1) % 4])
        if (plane.distanceToPoint(center) < 0) plane.negate()
      }
    for (const { node, bounds } of list) {
      if (openings === shop && bounds.intersectsBox(workshop)) {
        node.visible = true
        continue
      }
      bounds.getCenter(center)
      node.visible =
        frustum.intersectsBox(bounds) &&
        visible.some(({ planes }) =>
          planes.every((plane) => bounds.intersectsPlane(plane) || plane.distanceToPoint(center) >= 0),
        )
    }
  }
  return { register, update, release, outside, inside }
}
