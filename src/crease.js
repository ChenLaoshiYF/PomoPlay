import { Matrix4, PerspectiveCamera } from 'three'

// Units are model radii. Both panels meet along X at z=-lift. Each half
// uses exactly the same eye and the same ray along the entire crease.
const panels = [new PerspectiveCamera(), new PerspectiveCamera()]
const rotation = new Matrix4()
export function creaseCamera(side, w, h, fold) {
  const cam = panels[side > 0 ? 0 : 1]
  const t = (side * (180 - fold.angle) * Math.PI) / 360
  const sin = Math.sin(t),
    cos = Math.cos(t)
  const x = fold.x,
    y = fold.y,
    z = 10,
    lift = 1.38
  const sy = y * cos + (z + lift) * sin,
    distance = (z + lift) * cos - y * sin
  const k = 0.1 / distance
  cam.position.set(x, y, z)
  // Put the screen basis into projection so that lighting normals in view
  // space agree on both sides. Only the frustum changes between draws.
  cam.projectionMatrix.makePerspective(
    (-w / 2 - x) * k,
    (w / 2 - x) * k,
    ((side > 0 ? h : 0) - sy) * k,
    ((side > 0 ? 0 : -h) - sy) * k,
    0.1,
    60,
  )
  cam.projectionMatrix.multiply(rotation.makeRotationX(-t))
  cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert()
  cam.updateMatrixWorld()
  return cam
}
export function drawCrease(e) {
  const r = e.renderer
  const w = e.gpu.width,
    h = e.gpu.height,
    seam = Math.floor(h / 2)
  r.setScissorTest(true)
  try {
    for (const side of [1, -1]) {
      const y = side > 0 ? seam : 0,
        height = side > 0 ? h - seam : seam
      r.setViewport(0, y, w, height)
      r.setScissor(0, y, w, height)
      r.render(e.scene, creaseCamera(side, e.w / e.u, height / (e.dpr * e.u), e.fold))
    }
  } finally {
    r.setScissorTest(false)
    r.setViewport(0, 0, w, h)
  }
}
