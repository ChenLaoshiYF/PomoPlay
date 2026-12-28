import { clamp } from './common.js'
// World-space displacements on a compact hexahedral cage. The mesh is embedded
// with quadratic B-splines. A local determinant constraint redistributes volume.
export const materials = {
  mochi: {
    k: 148,
    damp: 22,
    shear: 0.063,
    bulk: 0.51,
    depth: 0.68,
    radius: 0.4,
    drag: 0.88,
    memory: 0.09,
    recover: 3.6,
  },
  jelly: {
    k: 213,
    damp: 7.6,
    shear: 0.072,
    bulk: 0.71,
    depth: 0.61,
    radius: 0.36,
    drag: 0.95,
    memory: 0,
    recover: 6,
  },
  foam: {
    k: 95,
    damp: 22,
    shear: 0.029,
    bulk: 0.11,
    depth: 0.74,
    radius: 0.34,
    drag: 0.63,
    memory: 0.78,
    recover: 0.91,
  },
  slime: {
    k: 115,
    damp: 23,
    shear: 0.035,
    bulk: 0.58,
    depth: 0.61,
    radius: 0.42,
    drag: 1.2,
    memory: 0.68,
    recover: 0.5,
  },
  rubber: {
    k: 296,
    damp: 15,
    shear: 0.108,
    bulk: 0.78,
    depth: 0.53,
    radius: 0.39,
    drag: 0.77,
    memory: 0,
    recover: 5,
  },
  clay: {
    k: 131,
    damp: 24,
    shear: 0.019,
    bulk: 0.34,
    depth: 0.58,
    radius: 0.32,
    drag: 0.96,
    memory: 0.95,
    recover: 0.145,
  },
}
const X = 13,
  Y = 12,
  Z = 10,
  step = 0.222,
  N = X * Y * Z * 3,
  Ys = X * 3,
  Zs = Ys * Y
const offsets = [0, 3, Ys, Ys + 3, Zs, Zs + 3, Zs + Ys, Zs + Ys + 3]
export class Lattice {
  constructor(mat = 'mochi') {
    this.mat = materials[mat]
    this.rest = new Float32Array(N)
    this.d = new Float32Array(N)
    this.v = new Float32Array(N)
    this.hist = new Float32Array(N)
    this.old = new Float32Array(N)
    this.goal = new Float32Array(N)
    this.softness = 1
    this.speed = 1
    this.energy = 0
    this.t = 0
    let i = 0,
      cell = [],
      edges = []
    for (let z = 0; z < Z; z++)
      for (let y = 0; y < Y; y++)
        for (let x = 0; x < X; x++) {
          this.rest[i] = (x - (X - 1) / 2) * step
          this.rest[i + 1] = (y - (Y - 1) / 2) * step
          this.rest[i + 2] = (z - (Z - 1) / 2) * step
          if (x < X - 1 && y < Y - 1 && z < Z - 1) cell.push(i)
          if (x < X - 1) edges.push(i, i + 3)
          if (y < Y - 1) edges.push(i, i + Ys)
          if (z < Z - 1) edges.push(i, i + Zs)
          i += 3
        }
    this.cells = new Uint16Array(cell)
    this.edges = new Uint16Array(edges)
  }
  bind(points) {
    const weights = new Float32Array(points.length * 9),
      index = new Uint16Array(weights.length)
    const ax = Array(3),
      ay = Array(3),
      az = Array(3)
    const coeff = (v, size, a) => {
      const u = clamp(v / step + (size - 1) * 0.5, 0.5001, size - 1.5001),
        i = Math.round(u),
        t = u - i
      a[0] = 0.5 * (0.5 - t) ** 2
      a[1] = 0.75 - t * t
      a[2] = 0.5 * (0.5 + t) ** 2
      return i - 1
    }
    let j = 0
    for (let i = 0; i < points.length; i += 3) {
      const x = coeff(points[i], X, ax),
        y = coeff(points[i + 1], Y, ay),
        z = coeff(points[i + 2], Z, az)
      for (let c = 0; c < 3; c++)
        for (let b = 0; b < 3; b++)
          for (let a = 0; a < 3; a++) {
            weights[j] = ax[a] * ay[b] * az[c]
            index[j++] = (x + a) * 3 + (y + b) * Ys + (z + c) * Zs
          }
    }
    return { weights, index, points: Float32Array.from(points) }
  }
  deform(binding, out, crease) {
    const { weights, index, points } = binding,
      d = this.d
    let j = 0
    for (let i = 0; i < points.length; i += 3) {
      let x = 0,
        y = 0,
        z = 0
      for (let k = 0; k < 27; k++) {
        const id = index[j],
          w = weights[j++]
        x += w * d[id]
        y += w * d[id + 1]
        z += w * d[id + 2]
      }
      out[i] = points[i] + x
      out[i + 1] = points[i + 1] + y
      out[i + 2] = points[i + 2] + z
      if (crease) crease[i / 3] = clamp(-z * 1.45)
    }
  }
  target(touches) {
    const g = this.goal,
      R = this.rest,
      m = this.mat
    g.fill(0)
    for (const p of touches) {
      const wide = p.wide || 1
      const radius = m.radius * wide,
        depth = m.depth * clamp(p.f, 0.02, 1.15) * this.softness,
        inv = 1 / (radius * radius)
      const pull = m.drag * this.softness
      const tx = clamp(p.dx * pull, -1.17, 1.17),
        ty = clamp(p.dy * pull, -1.03, 1.03)
      const len = Math.hypot(tx, ty)
      const side = m.bulk * depth,
        radial = (p.radial || 0) * depth
      for (let i = 0; i < N; i += 3) {
        const x = R[i] - p.x,
          y = R[i + 1] - p.y,
          z = R[i + 2] - p.z
        const r2 = (x * x + y * y + z * z * 0.74) * inv
        const core = Math.exp(-r2 * 0.86),
          tissue = Math.exp(-r2 * 0.258)
        const tug = core * 0.39 + tissue * 0.61,
          expand = side * tissue * (0.74 + 0.24 * core)
        g[i] += tx * tug + x * expand + radial * R[i] * tissue
        g[i + 1] += ty * tug + y * expand + radial * R[i + 1] * tissue
        g[i + 2] +=
          -depth * (0.92 * core + 0.12 * tissue) + side * tissue * (1 - core) * 0.34 + len * 0.19 * tug
      }
    }
  }
  // Column vectors of the deformation gradient averaged at the cell centre.
  // The cofactor is the gradient of det(F) with respect to F.
  volume(strength) {
    const d = this.d,
      C = this.cells,
      q = 0.25 / step
    for (let id = 0; id < C.length; id++) {
      const i = C[id],
        j = i + 3,
        k = i + Ys,
        l = k + 3,
        a = i + Zs,
        b = a + 3,
        c = a + Ys,
        e = c + 3
      const xx = 1 + q * (d[j] + d[l] + d[b] + d[e] - d[i] - d[k] - d[a] - d[c])
      const xy = q * (d[j + 1] + d[l + 1] + d[b + 1] + d[e + 1] - d[i + 1] - d[k + 1] - d[a + 1] - d[c + 1])
      const xz = q * (d[j + 2] + d[l + 2] + d[b + 2] + d[e + 2] - d[i + 2] - d[k + 2] - d[a + 2] - d[c + 2])
      const yx = q * (d[k] + d[l] + d[c] + d[e] - d[i] - d[j] - d[a] - d[b])
      const yy =
        1 + q * (d[k + 1] + d[l + 1] + d[c + 1] + d[e + 1] - d[i + 1] - d[j + 1] - d[a + 1] - d[b + 1])
      const yz = q * (d[k + 2] + d[l + 2] + d[c + 2] + d[e + 2] - d[i + 2] - d[j + 2] - d[a + 2] - d[b + 2])
      const zx = q * (d[a] + d[b] + d[c] + d[e] - d[i] - d[j] - d[k] - d[l])
      const zy = q * (d[a + 1] + d[b + 1] + d[c + 1] + d[e + 1] - d[i + 1] - d[j + 1] - d[k + 1] - d[l + 1])
      const zz =
        1 + q * (d[a + 2] + d[b + 2] + d[c + 2] + d[e + 2] - d[i + 2] - d[j + 2] - d[k + 2] - d[l + 2])
      const ux = yy * zz - yz * zy,
        uy = yz * zx - yx * zz,
        uz = yx * zy - yy * zx
      const det = xx * ux + xy * uy + xz * uz
      if (Math.abs(det - 1) < 0.00025) continue
      const vx = zy * xz - zz * xy,
        vy = zz * xx - zx * xz,
        vz = zx * xy - zy * xx
      const wx = xy * yz - xz * yy,
        wy = xz * yx - xx * yz,
        wz = xx * yy - xy * yx
      const sum = ux * ux + uy * uy + uz * uz + vx * vx + vy * vy + vz * vz + wx * wx + wy * wy + wz * wz
      const f = clamp((1 - det) / (2 * q * sum + 0.01), -0.031, 0.031) * (det < 0.6 ? 0.89 : strength)
      for (let w = 0; w < 8; w++) {
        const h = i + offsets[w],
          s = w & 1 ? f : -f,
          t = w & 2 ? f : -f,
          u = w & 4 ? f : -f
        d[h] += s * ux + t * vx + u * wx
        d[h + 1] += s * uy + t * vy + u * wy
        d[h + 2] += s * uz + t * vz + u * wz
      }
    }
  }
  step(active, dt = 1 / 120) {
    const { d, old, v, goal, hist, edges, mat: m } = this
    old.set(d)
    const decay = Math.exp(-dt * m.damp * this.speed),
      spring = m.k * this.speed * this.speed
    const memory = 1 - Math.exp(-dt * m.recover * this.speed)
    let en = 0
    for (let i = 0; i < N; i++) {
      const target = clamp(goal[i], -0.97, 0.97),
        u = d[i]
      const h =
        active && Math.abs(target) > 0.012 ? hist[i] * 0.872 + u * m.memory * 0.128 : hist[i] * (1 - memory)
      hist[i] = h
      const accel = (h - u) * spring + (target - u) * Math.min(Math.abs(target) * 13, 1) * 1350
      d[i] = u + clamp((v[i] + accel * dt) * decay, -8, 8) * dt
    }
    for (let k = 0; k < edges.length; k += 2) {
      const i = edges[k],
        j = edges[k + 1]
      const x = d[i] - d[j],
        y = d[i + 1] - d[j + 1],
        z = d[i + 2] - d[j + 2]
      const f = m.shear * 0.26 + clamp((x * x + y * y + z * z - 0.014) * 5, 0, 0.34)
      d[i] -= x * f
      d[j] += x * f
      d[i + 1] -= y * f
      d[j + 1] += y * f
      d[i + 2] -= z * f
      d[j + 2] += z * f
    }
    this.volume(m.bulk * 0.46)
    for (let i = 0; i < N; i++) {
      v[i] = clamp((d[i] - old[i]) / dt, -9, 9)
      en = Math.max(en, Math.abs(d[i]), Math.abs(v[i]) * 0.04, Math.abs(hist[i]))
    }
    this.energy = en
  }
  update(dt, touches) {
    this.target(touches)
    this.t += Math.min(dt, 0.05)
    while (this.t >= 1 / 120) {
      this.step(touches.length > 0)
      this.t -= 1 / 120
    }
  }
}
