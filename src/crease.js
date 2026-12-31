import { Matrix4, PerspectiveCamera } from 'three'

// Off-axis projection on two planar screens. The cameras share one world-space
// eye. Only their screen bases and clipped rectangles differ. axis=y means
// tabletop (+ side is above the hinge), axis=x means book (+ side is right).
const panels = [new PerspectiveCamera(), new PerspectiveCamera()]
const rotation = new Matrix4()
const clamp = (v, min, max) => Math.min(max, Math.max(min, v))
export function creaseCamera(side, w, h, fold) {
  const camera = panels[side > 0 ? 0 : 1],
    book = fold.axis === 'x'
  const a = (side * (180 - clamp(fold.angle, 42, 180)) * Math.PI) / 360
  const c = Math.cos(a),
    s = Math.sin(a)
  const x = fold.x,
    y = fold.y,
    z = fold.z ?? 10,
    lift = fold.lift ?? 1.38
  const across = book ? x : y
  const distance = (z + lift) * c - across * s
  const shift = across * c + (z + lift) * s
  const k = 0.1 / Math.max(0.08, distance)
  const ox = book ? shift : x,
    oy = book ? y : shift
  const left = book ? (side > 0 ? 0 : -w) : -w / 2
  const bottom = book ? -h / 2 : side > 0 ? 0 : -h
  camera.position.set(x, y, z)
  camera.projectionMatrix.makePerspective(
    (left - ox) * k,
    (left + w - ox) * k,
    (bottom + h - oy) * k,
    (bottom - oy) * k,
    0.1,
    72,
  )
  camera.projectionMatrix.multiply(book ? rotation.makeRotationY(a) : rotation.makeRotationX(-a))
  camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
  camera.updateMatrixWorld()
  return camera
}

export function creaseScale(w, h, fold) {
  const book = fold.axis === 'x'
  const c = Math.cos(((180 - fold.angle) * Math.PI) / 360)
  const span = book ? w : h,
    other = book ? h : w
  const fit = fold.size ?? 1
  return Math.min(other * 0.326, span * 0.357 * c) * fit
}

// Some Android WebViews report the new drawingBufferHeight before the
// full surface has been allocated in immersive mode. A single top pixel
// detects the clipped allocation, even if gl.getError() returns NO_ERROR.
// Only probe after a size/context change. Never read the viewer or the clock.
function checkBuffer(e, w, h) {
  const r = e.renderer,
    gl = r.getContext()
  if (gl.isContextLost()) return
  const top = new Uint8Array(4)
  const alpha = r.getClearAlpha()
  try {
    r.setClearAlpha(1)
    r.clear(true, true, false)
    gl.readPixels(w >> 1, h - 1, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, top)
    if (top[3] !== 255) {
      r.setSize(Math.max(1, w >> 1), Math.max(1, h >> 1), false)
      r.clear(true, true, false)
      gl.flush()
      r.setSize(w, h, false)
    }
  } finally {
    r.setClearAlpha(alpha)
  }
}

// Coordinates here use the graphics convention of a bottom-left origin.
// An odd extra pixel belongs to the positive panel on both renderers.
export function creasePanels(w, h, unit, fold) {
  const book = fold.axis === 'x',
    seam = Math.floor((book ? w : h) / 2)
  return [1, -1].map((side) => {
    const begin = side > 0 ? seam : 0,
      x = book ? begin : 0,
      y = book ? 0 : begin
    const width = book ? (side > 0 ? w - seam : seam) : w
    const height = book ? h : side > 0 ? h - seam : seam
    return { side, x, y, width, height, camera: creaseCamera(side, width / unit, height / unit, fold) }
  })
}

export function drawCrease(e) {
  const r = e.renderer,
    w = e.gpu.width,
    h = e.gpu.height
  const unit = e.dpr * e.u
  const auto = r.autoClear
  r.autoClear = false
  r.setScissorTest(false)
  if (e.checkFoldBuffer && window.SoftideTouch) {
    checkBuffer(e, w, h)
    e.checkFoldBuffer = false
  }
  r.setViewport(0, 0, w, h)
  r.clear(true, true, true)
  try {
    for (const panel of creasePanels(w, h, unit, e.fold)) {
      r.setViewport(panel.x, panel.y, panel.width, panel.height)
      r.render(e.scene, panel.camera)
    }
  } finally {
    r.autoClear = auto
    r.setViewport(0, 0, w, h)
  }
}

// Map a contact on either panel back along its optical ray to the model's
// median plane. Drags across the seam therefore remain continuous.
export function creaseContact(x, y, fold) {
  const book = fold.axis === 'x',
    d = book ? x : y
  const a = ((180 - fold.angle) * Math.PI) / 360
  const pos = d * Math.cos(a),
    z = Math.abs(d) * Math.sin(a) - (fold.lift ?? 1.38)
  const vz = fold.z ?? 10,
    k = vz / Math.max(0.1, vz - z)
  return { x: fold.x + ((book ? pos : x) - fold.x) * k, y: fold.y + ((book ? y : pos) - fold.y) * k }
}
