import { T, mesh } from './graphics.js'
import { tau, clamp } from './common.js'

export function siliconeRow(holder, y, r, n, step, material) {
  // Through-holes leave room behind a snapped dome. The thin bevel and
  // common row keep the pressed ball attached when the board is turned.
  const w = 1.015,
    h = step * 0.46,
    b = h * 0.34
  const rect = new T.Shape()
  rect.moveTo(-w + b, -h)
  rect.lineTo(w - b, -h)
  rect.quadraticCurveTo(w, -h, w, -h + b)
  rect.lineTo(w, h - b)
  rect.quadraticCurveTo(w, h, w - b, h)
  rect.lineTo(-w + b, h)
  rect.quadraticCurveTo(-w, h, -w, h - b)
  rect.lineTo(-w, -h + b)
  rect.quadraticCurveTo(-w, -h, -w + b, -h)
  for (let j = 0; j < n; j++) {
    const hole = new T.Path()
    hole.absarc(step * (j - (n - 1) * 0.5), 0, r * 0.991, 0, tau, true)
    rect.holes.push(hole)
  }
  const geo = new T.ExtrudeGeometry(rect, {
    depth: 0.043,
    bevelSegments: 3,
    bevelSize: step * 0.04,
    bevelThickness: 0.013,
    curveSegments: 17,
    steps: 1,
  })
  return mesh(holder, geo, material, 0, y, -0.057)
}
function ramp(x) {
  x = clamp(x)
  return x * x * (3 - 2 * x)
}
export class Membrane {
  constructor(radius, flimsy, seed, low = false) {
    const n = (this.n = low ? 22 : flimsy ? 32 : 40),
      m = (this.m = low ? 9 : flimsy ? 13 : 17)
    const idx = [],
      rv = (this.radius = radius),
      geo = (this.g = new T.BufferGeometry())
    this.film = flimsy
    this.coords = []
    this.fraction = -1
    const vertices = (this.xyz = new T.BufferAttribute(new Float32Array((m * n + 1) * 3), 3).setUsage(
      T.DynamicDrawUsage,
    ))
    const bend = (this.dent = new T.BufferAttribute(new Float32Array(m * n + 1), 1).setUsage(
      T.DynamicDrawUsage,
    ))
    geo.setAttribute('position', vertices)
    geo.setAttribute('pinch', bend)
    // Constant-radius rings carry a travelling snap-through front. Fold
    // directions are fixed per pocket, so cracks don't shimmer over time.
    for (let row = 1; row <= m; row++) {
      const u = row / m
      for (let j = 0; j < n; j++) {
        const a = (j * tau) / n
        const id = (row - 1) * n + 1 + j,
          next = (row - 1) * n + 1 + ((j + 1) % n)
        if (row === 1) idx.push(0, id, next)
        else idx.push(id - n, id, next, next, next - n, id - n)
        const h =
          Math.sin(a * 7 + seed + 2.5 * u) +
          0.42 * Math.sin(13 * a - seed - u * 7) +
          0.23 * Math.sin(a * 3 - seed + 0.7 * u)
        const slash = Math.exp(-Math.pow((Math.sin(a + seed) + 0.36 * u) * 6, 2))
        const flutes = Math.sin(u * Math.PI) * (0.044 * h + 0.124 * slash + 0.023 * Math.sin(a * 4 + u * 19))
        const rough = Math.sin(a * 11 + u * 4 + seed * 0.14) + 0.28 * Math.sin(a * 7 - 13 * u + seed)
        const height = Math.pow(Math.max(0, 1 - u * u), flimsy ? 0.634 : 0.711)
        this.coords.push({ x: rv * u * Math.cos(a), y: rv * u * Math.sin(a), u, flutes, rough, height })
      }
    }
    geo.setIndex(idx)
    this.update(0)
    geo.setAttribute('rest', vertices.clone())
  }
  update(fraction) {
    const v = clamp(fraction, 0, 1.116)
    if (Math.abs(v - this.fraction) < 0.0001) return
    this.fraction = v
    const xyz = this.xyz,
      d = this.dent,
      r = this.radius
    const film = this.film,
      t = ramp(v * 1.25)
    const end = film ? -0.169 : -0.57
    const start = film ? 0.593 : 0.673
    const mid = start + (end - start) * ramp(v * 1.56) + 0.077 * (v - 1) * t
    xyz.setXYZ(0, 0, 0, r * mid)
    d.setX(0, film ? 0.139 * t : 0.48 * t)
    for (let k = 0; k < this.coords.length; k++) {
      const { x, y, u, flutes, rough, height } = this.coords[k]
      const v0 = v * (1.46 - u * 0.43)
      const snap = ramp(v0 + 0.11 * v * (1 - u))
      const fold = 4 * snap * (1 - snap) * u * (1 - u)
      let z = start * height + (end * height - start * height) * snap - 0.019 * u
      if (film) {
        z += 0.008 * rough * height * (1 - snap) + snap * flutes
        z += snap * (0.147 * height - 0.047 * Math.sin(Math.PI * u))
      } else {
        z += 0.136 * fold + 0.042 * (v - 1) * snap * height
      }
      const radial = 1 - 0.178 * fold + (film ? 0.037 * flutes * snap : 0)
      xyz.setXYZ(k + 1, x * radial, y * radial, z * r)
      d.setX(k + 1, (film ? 0.126 : 0.488) * snap * height)
    }
    xyz.needsUpdate = d.needsUpdate = true
    this.g.computeVertexNormals()
  }
}
