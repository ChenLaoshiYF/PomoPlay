import { T, mesh, V } from '../graphics.js'
import { clamp, tau } from '../common.js'
// Continuous strands thinner than a voxel are reconstructed from the actual
// stretched particle bonds. The end caps live inside the bulk isosurface.
const sides = 12,
  rings = 21,
  cap = 72
const offsets = Array.from({ length: sides }, (_, j) => [
  Math.cos((tau * j) / sides),
  Math.sin((tau * j) / sides),
])
const origin = V(),
  delta = V(),
  center = V(),
  tangent = V(),
  aux = V(),
  side = V(),
  back = V(),
  normal = V()
export class DrawnGel {
  constructor(parent, b, look, c) {
    this.b = b
    const g = (this.geo = new T.BufferGeometry()),
      index = []
    for (let i = 0; i < cap; i++)
      for (let j = 0; j < rings - 1; j++)
        for (let k = 0; k < sides; k++) {
          const m = (i * rings + j) * sides,
            a = m + k,
            z = m + ((k + 1) % sides)
          index.push(a, z, a + sides, z, z + sides, a + sides)
        }
    g.setIndex(index)
    const buffer = (this.buffer = new T.InterleavedBuffer(
      new Float32Array(sides * rings * cap * 9),
      9,
    ).setUsage(T.DynamicDrawUsage))
    for (const [k, j] of [
      ['position', 0],
      ['normal', 3],
      ['pigment', 6],
    ])
      g.setAttribute(k, new T.InterleavedBufferAttribute(buffer, 3, j))
    this.mesh = mesh(parent, g, look.shader(0, c, 'body'))
    this.mesh.layers.enable(1)
    this.mesh.visible = false
    this.mesh.frustumCulled = false
    this.mids = new Float32Array(cap * 3)
    this.links = new Uint16Array(cap)
    this.groups = Array.from({ length: 5 }, () => ({ a: V(), b: V(), c: V(), d: V(), n: 0, l: 0, u: 0 }))
    this.lastSplit = 0
  }
  update(st) {
    const b = this.b,
      tack = b.cfg[16],
      f = b.fibres,
      p = b.p,
      m = this.mids
    const a = this.buffer.array
    let at = 0,
      count = 0
    if (tack > 0.027 && b.metrics[9] > 0.184) {
      const n = b.metrics[8]
      const links = this.links
      for (let i = 0; i < n; i++) {
        const w = 4 * i
        if (f[w + 2] < 0.187) continue
        let j = count
        for (; j > 0 && f[links[j - 1] + 2] < f[w + 2]; j--) if (j < cap) links[j] = links[j - 1]
        if (j < cap) {
          links[j] = w
          count = Math.min(cap, count + 1)
        }
      }
      let used = 0
      const groups = this.groups
      for (const q of groups) {
        q.n = 0
        q.a.setScalar(0)
        q.b.setScalar(0)
        q.l = 0
        q.u = 0
      }
      for (let j = 0; j < count; j++) {
        const w = links[j],
          left = f[w] * 20,
          right = f[w + 1] * 20
        origin.fromArray(p, left)
        delta.fromArray(p, right).sub(origin)
        const length = delta.length()
        if (length < 0.158 || length > 2.4) continue
        const mixX = origin.x + delta.x * 0.5,
          mixY = origin.y + delta.y * 0.5,
          mixZ = origin.z + delta.z * 0.5
        if (length > 0.225) {
          const reverse = delta.z < -0.074 || (Math.abs(delta.z) <= 0.074 && delta.x < 0)
          for (const q of groups) {
            if (
              q.n > 0 &&
              ((mixX - q.c.x) ** 2 + (mixY - q.c.y) ** 2 + (mixZ - q.c.z) ** 2 > 0.184 ||
                Math.abs(q.d.dot(delta)) < 0.787 * length)
            )
              continue
            if (q.n === 0) {
              q.c.set(mixX, mixY, mixZ)
              q.d.copy(delta).normalize()
            }
            q.a.add(origin)
            q.b.add(origin)
            if (reverse) q.a.add(delta)
            else q.b.add(delta)
            q.l += length
            q.u += f[w + 3]
            q.n++
            q.left = left
            q.right = right
            break
          }
        }
        let tooNear = false
        for (let q = used * 3 - 3; q >= 0; q -= 3) {
          if ((mixX - m[q]) ** 2 + (mixY - m[q + 1]) ** 2 + (mixZ - m[q + 2]) ** 2 < 0.0087) {
            tooNear = true
            break
          }
        }
        if (tooNear || used >= cap - 5) continue
        m[used * 3] = mixX
        m[used * 3 + 1] = mixY
        m[used * 3 + 2] = mixZ
        used++
        const seed = p[left + 18]
        const stretch = length / b.dia,
          thin = clamp(1 - length / f[w + 3], 0.15, 1)
        const radius =
          (0.026 + 0.026 * seed) * Math.sqrt(1 / stretch) * Math.sqrt(thin) * (0.58 + 0.48 * tack)
        const sag = Math.min(0.176, length * length * (0.055 + 0.116 * seed) * st.c.gravity)
        aux.set(0, 0, 1)
        if (Math.abs(delta.z) > 0.87 * length) aux.set(0, 1, 0)
        side.crossVectors(delta, aux).normalize()
        for (let l = 0; l < rings; l++) {
          const u = l / (rings - 1),
            h = 4 * u * (1 - u)
          center.copy(origin).addScaledVector(delta, u)
          center.z = Math.max(0.019, center.z - sag * h)
          tangent.copy(delta)
          tangent.z -= (4 - 8 * u) * sag
          tangent.normalize()
          back.crossVectors(tangent, side).normalize()
          const bead = 0.32 * Math.exp(-((u - 0.39 - 0.24 * seed) ** 2) * 112)
          const r =
            (l === 0 || l === rings - 1 ? 0 : 1) * (radius * (0.775 + bead * 0.84) + (1 - h) ** 3 * 0.045)
          const slope = clamp((0.516 * (1 - h) ** 2 * (1 - 2 * u)) / length, -1.6, 1.6)
          for (const [x, y] of offsets) {
            normal.copy(side).multiplyScalar(x).addScaledVector(back, y)
            a[at++] = center.x + r * normal.x
            a[at++] = center.y + r * normal.y
            a[at++] = center.z + r * normal.z
            normal.addScaledVector(tangent, slope).normalize()
            a[at++] = normal.x
            a[at++] = normal.y
            a[at++] = normal.z
            for (let k = 9; k < 12; k++) a[at++] = p[left + k] * (1 - u) + p[right + k] * u
          }
        }
      }
      // Nearby aligned strands wet one another. Reconstruct the shared film
      // with a narrowing, slightly flattened cross section. It peels apart
      // when fewer than four tensile chains still span the gap.
      for (const q of groups) {
        if (q.n < 4) continue
        origin.copy(q.a).multiplyScalar(1 / q.n)
        delta
          .copy(q.b)
          .multiplyScalar(1 / q.n)
          .sub(origin)
        const length = delta.length()
        if (length < 0.193) continue
        aux.set(0, 0, 1)
        if (Math.abs(delta.z) > 0.89 * length) aux.set(0, 1, 0)
        side.crossVectors(delta, aux).normalize()
        const sag = Math.min(0.147, length * length * 0.079 * st.c.gravity)
        const neck = Math.sqrt(clamp(q.n / 27) * clamp(1.37 - length / (q.u / q.n)))
        const radius = (0.147 + 0.061 * tack) * Math.sqrt(0.193 / length) * neck
        for (let l = 0; l < rings; l++) {
          const u = l / (rings - 1),
            h = 4 * u * (1 - u)
          center.copy(origin).addScaledVector(delta, u)
          center.z = Math.max(0.02, center.z - sag * h)
          center.addScaledVector(side, h * 0.018 * Math.sin(4.18 * u + length))
          tangent.copy(delta)
          tangent.z -= (4 - 8 * u) * sag
          tangent.normalize()
          back.crossVectors(tangent, side).normalize()
          const r =
            (l === 0 || l === rings - 1 ? 0 : 1) *
            (radius * (0.814 + 0.138 * Math.cos(u * 9.56 + length * 1.91)) + (1 - h) ** 2 * 0.115 * neck)
          const slope = clamp((1.21 * (1 - h) * (1 - 2 * u)) / length, -1.1, 1.1)
          const width = 1 + 0.623 * h,
            twist = 1.41 * u
          for (const [x, y] of offsets) {
            const nx = x * Math.cos(twist) - y * Math.sin(twist),
              ny = y * Math.cos(twist) + x * Math.sin(twist)
            const offset = r * (1 + 0.082 * Math.cos(6.45 * nx + 5.7 * u))
            normal
              .copy(side)
              .multiplyScalar(nx * width)
              .addScaledVector(back, ny / width)
            a[at++] = center.x + offset * normal.x
            a[at++] = center.y + offset * normal.y
            a[at++] = center.z + offset * normal.z
            normal
              .copy(side)
              .multiplyScalar(nx / width)
              .addScaledVector(back, ny * width)
              .addScaledVector(tangent, slope)
              .normalize()
            a[at++] = normal.x
            a[at++] = normal.y
            a[at++] = normal.z
            for (let k = 9; k < 12; k++) a[at++] = p[q.left + k] * (1 - u) + p[q.right + k] * u
          }
        }
        used++
      }
      count = used
    }
    if (count) {
      this.buffer.clearUpdateRanges?.()
      this.buffer.addUpdateRange?.(0, at)
      this.buffer.needsUpdate = true
      this.geo.setDrawRange(0, count * (rings - 1) * sides * 6)
    }
    this.visible = count
    this.mesh.visible = !!count
    if (count > 2 && b.metrics[9] > 0.31 && st.t > (this.nextPitch || 0) && st.e.hands.size) {
      this.nextPitch = st.t + (0.31 - 0.121 * tack)
      st.sound.play('string', m[0] || 0, 0.34 + 0.37 * tack, 0.77 + 0.32 * clamp(b.metrics[9] / 1.33))
    }
    if (b.metrics[10] > this.lastSplit && st.t > (this.nextPop || 0)) {
      this.nextPop = st.t + 0.093
      st.sound.play('tiny', m[0] || 0, 0.32 + 0.33 * tack, 1.24 - 0.52 * tack)
    }
    if (!st.longest || b.metrics[9] > st.longest) st.longest = b.metrics[9]
    this.lastSplit = b.metrics[10]
  }
}
