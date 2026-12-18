import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

const geometries = {
  fruit: new T.SphereGeometry(1, 16, 11),
  leaf: new T.SphereGeometry(1, 11, 7),
  petal: new T.SphereGeometry(1, 8, 5),
  bud: new T.IcosahedronGeometry(1, 0),
  stone: new T.DodecahedronGeometry(1, 0),
  timber: new RoundedBoxGeometry(1, 1, 1, 1, 0.115),
  box: new T.BoxGeometry(),
  post: new T.CylinderGeometry(1, 1, 1, 14),
  stem: new T.CylinderGeometry(0.78, 1, 1, 7),
  pine: new T.ConeGeometry(1, 1, 12),
  ring: new T.TorusGeometry(0.84, 0.16, 6, 16),
}
type Form = keyof typeof geometries

// Share geometry and draw repeated scenery in batches, even across colors.
export class Shapes {
  private sets = new Map<Form, { matrices: T.Matrix4[]; colors: T.Color[] }>()
  private cursor = new T.Object3D()
  add(
    type: Form,
    color: string,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    rx = 0,
    ry = 0,
    rz = 0,
  ) {
    const c = this.cursor
    c.position.set(x, y, z)
    c.rotation.set(rx, ry, rz, 'YXZ')
    c.scale.set(w, h, d)
    c.updateMatrix()
    let group = this.sets.get(type)
    if (!group) {
      group = { matrices: [], colors: [] }
      this.sets.set(type, group)
    }
    group.matrices.push(c.matrix.clone())
    group.colors.push(new T.Color(color))
  }
  beam(color: string, x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, r: number) {
    const dx = x1 - x0,
      dy = y1 - y0,
      dz = z1 - z0
    const length = Math.hypot(dx, dy, dz)
    this.add(
      'stem',
      color,
      (x0 + x1) / 2,
      (y0 + y1) / 2,
      (z0 + z1) / 2,
      r,
      length,
      r,
      Math.acos(dy / length),
      Math.atan2(dx, dz),
    )
  }
  build(shadows = true) {
    const root = new T.Group()
    const material = new T.MeshLambertMaterial()
    for (const [type, { matrices, colors }] of this.sets) {
      const mesh = new T.InstancedMesh(geometries[type], material, matrices.length)
      matrices.forEach((m, i) => {
        mesh.setMatrixAt(i, m)
        mesh.setColorAt(i, colors[i])
      })
      mesh.castShadow = shadows
      mesh.receiveShadow = true
      root.add(mesh)
    }
    return root
  }
}

// Three culls an instanced mesh as one object. These groups span the whole
// garden, so limit the large batches to the fixed-angle camera's footprint.
// Keep nearby offscreen leaves for camera motion, and all trees for shadow bakes.
export function cullScenery(groups: T.Object3D[]) {
  const margin = 0.55
  const eye = new T.Vector3(Infinity, 0, 0)
  const clip = new T.Frustum()
  const projection = new T.Matrix4()
  const batches: ((full: boolean) => void)[] = []
  for (const group of groups) {
    group.updateMatrixWorld()
    group.traverse((mesh) => {
      if (!(mesh instanceof T.InstancedMesh) || mesh.count < 200) return
      mesh.computeBoundingSphere()
      const pieces = Array.from({ length: mesh.count }, (_, i) => {
        const matrix = new T.Matrix4()
        const color = new T.Color()
        mesh.getMatrixAt(i, matrix)
        mesh.getColorAt(i, color)
        const bound = mesh.geometry
          .boundingSphere!.clone()
          .applyMatrix4(matrix)
          .applyMatrix4(mesh.matrixWorld)
        bound.radius += margin
        return { matrix, color, bound }
      })
      batches.push((full) => {
        mesh.count = 0
        for (const piece of pieces) {
          if (!full && !clip.intersectsSphere(piece.bound)) continue
          mesh.setColorAt(mesh.count, piece.color)
          mesh.setMatrixAt(mesh.count++, piece.matrix)
        }
        mesh.instanceMatrix.needsUpdate = true
        mesh.instanceColor!.needsUpdate = true
      })
    })
  }
  let width = 0,
    height = 0
  return (camera: T.OrthographicCamera, full: boolean) => {
    const growth = Math.max(0, camera.right - width, camera.top - height)
    if (!full && eye.distanceTo(camera.position) + growth < margin) return
    clip.setFromProjectionMatrix(
      projection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse),
    )
    for (const fit of batches) fit(full)
    width = camera.right
    height = camera.top
    if (full) eye.x = Infinity
    else eye.copy(camera.position)
  }
}
