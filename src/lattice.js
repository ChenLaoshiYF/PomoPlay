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
  // A square XZ section makes quarter turns exact lattice permutations.
  // There is no interpolation or loss of material memory on repeated turns.
  Z = X,
  step = 0.222,
  N = X * Y * Z * 3,
  Ys = X * 3,
  Zs = Ys * Y
const offsets = [0, 3, Ys, Ys + 3, Zs, Zs + 3, Zs + Ys, Zs + Ys + 3]
// Overlapping finger pads share the same patch of material. Fading this
// interaction out at one pad diameter leaves distinct prints on a pinch.
function loadShare(p, touches) {
  if (touches.length < 2) return 1
  let overlap = 0
  for (const q of touches) {
    if (p === q) continue
    const x = (p.pressX ?? p.x) - (q.pressX ?? q.x)
    const y = (p.pressY ?? p.y) - (q.pressY ?? q.y)
    const z = p.z - q.z
    const reach = 0.252 * ((p.wide || 1) + (q.wide || 1))
    const f = 1 - (x * x + y * y + z * z) / (reach * reach)
    if (f > 0) overlap += f * f * (q.f / Math.max(0.08, p.f, q.f))
  }
  return 1 / (1 + 0.89 * overlap)
}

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
    this.dents = []
    this.floor = null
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
  quarterTurn(dir) {
    if (dir !== 1 && dir !== -1) throw new RangeError('Expected a signed quarter turn')
    const tmp = this.old
    for (const field of [this.d, this.v, this.hist, this.goal]) {
      let i = 0
      for (let z = 0; z < Z; z++) {
        const nextX = dir > 0 ? z : X - 1 - z
        for (let y = 0; y < Y; y++) {
          for (let x = 0; x < X; x++, i += 3) {
            const nextZ = dir > 0 ? Z - 1 - x : x
            const j = nextZ * Zs + y * Ys + nextX * 3
            tmp[j] = dir * field[i + 2]
            tmp[j + 1] = field[i + 1]
            tmp[j + 2] = -dir * field[i]
          }
        }
      }
      field.set(tmp)
    }
    // Contact positions and local normals turn with the old impressions.
    for (const c of this.dents) {
      const x = c.x,
        nx = c.nx
      c.x = dir * c.z
      c.z = -dir * x
      c.nx = dir * c.nz
      c.nz = -dir * nx
    }
  }
  copyMotion(from) {
    if (this.mat !== from.mat) throw new TypeError('Materials differ')
    for (const key of ['d', 'v', 'hist', 'goal']) this[key].set(from[key])
    this.t = from.t
    this.energy = from.energy
    // A screen transition releases touches, never carries a pointer capture.
    this.dents = from.dents.map((c) => ({
      ...c,
      hand: null,
      active: false,
      residue: c.hand ? c.depth * this.mat.memory : c.residue,
      age: c.hand ? 0 : c.age,
    }))
  }
  bind(points, reusable) {
    const weights = reusable?.weights ?? new Float32Array(points.length * 9),
      index = reusable?.index ?? new Uint16Array(weights.length)
    const ax = reusable?.ax ?? Array(3),
      ay = reusable?.ay ?? Array(3),
      az = reusable?.az ?? Array(3)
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
    return reusable ?? { weights, index, points: Float32Array.from(points), ax, ay, az }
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
      // Resolve contact smaller than one cage cell in material space. The
      // broad, shallower lobe returns displaced gel to the fingertip rim.
      let print = 0,
        sidePrint = 0,
        total = 0
      for (const t of this.dents) {
        const dx = points[i] - t.x,
          v = points[i + 1] - t.y,
          dz = points[i + 2] - t.z,
          u = t.nz * dx - t.nx * dz,
          w = t.nx * dx + t.nz * dz
        const d2 = (u * u) / t.aspect + v * v * t.aspect
        if (d2 > t.limit) continue
        const q = d2 * t.inv
        const broad = Math.exp(-q * 0.39),
          center = Math.exp(-q * 1.88)
        const outward = t.depth * broad * (0.45 + 0.62 * this.mat.bulk)
        const fold = (1 - center) * broad * t.depth
        const friction = t.fx * u + t.fy * v
        // Transmit pressure into the pad over a finite depth. Normalize
        // across a whole column, including old impressions without a hand.
        const dip = t.depth * (0.207 * broad - center) + fold * friction * 0.61
        total += Math.abs(dip)
        const h = Math.max(0, 1 - Math.abs(w) / 0.78)
        const weight = h * h * (3 - 2 * h)
        print += t.nz * dip * weight
        sidePrint += t.nx * dip * weight
        const lateral = (u * outward + t.fx * center * t.depth * 0.084) * weight
        x += t.nz * lateral
        z -= t.nx * lateral
        y += (v * outward + t.fy * center * t.depth * 0.084) * weight
      }
      // The steepest smoothstep gradient is 1.5 / 0.78. Even a very
      // thin part retains a positive depth gradient after compression.
      const scale = total > 0.197 ? 0.197 / total : 1
      z += print * scale
      x += sidePrint * scale
      if (this.floor != null) {
        const height = points[i + 1] + y + 0.235 * (points[i + 2] + z)
        const penetration = this.floor - height
        if (penetration > 0) {
          // A no-penetration floor and friction that rises with load.
          const stick = clamp(penetration * 4.7) * 0.61
          x *= 1 - stick
          y += penetration
        }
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
      const wide = p.wide || 1,
        aspect = p.aspect || 1
      const share = (p.share = loadShare(p, touches))
      const radius = m.radius * wide * (0.83 + 0.17 * Math.sqrt(Math.max(0.02, p.f))),
        depth = m.depth * clamp(p.f, 0.02, 1.15) * this.softness * share,
        inv = 1 / (radius * radius)
      const pull = m.drag * this.softness * (1 + 0.13 * m.memory)
      const tx = clamp(p.dx * pull, -1.17, 1.17),
        ty = clamp(p.dy * pull, -1.03, 1.03)
      const len = Math.hypot(tx, ty)
      const knead = 1 - 0.58 * clamp((len - 0.048) * 1.5)
      const contactDepth = depth * knead
      const side = m.bulk * contactDepth,
        radial = (p.radial || 0) * depth
      for (let i = 0; i < N; i += 3) {
        const x = R[i] - (p.pressX ?? p.x),
          y = R[i + 1] - (p.pressY ?? p.y),
          z = R[i + 2] - p.z
        const r2 = ((x * x) / aspect + y * y * aspect + z * z * 0.74) * inv
        const core = Math.exp(-r2 * 0.86),
          tissue = Math.exp(-r2 * 0.258)
        const tug = share * (0.408 * core + 0.765 * tissue) * clamp(1 + z * 0.234, 0.43, 1.11),
          expand = side * tissue * (0.99 + 0.29 * core)
        g[i] += tx * tug + x * expand + radial * R[i] * tissue
        g[i + 1] += ty * tug + y * expand + radial * R[i + 1] * tissue
        g[i + 2] +=
          -contactDepth * (0.995 * core + 0.12 * tissue) +
          side * tissue * (1 - core) * 0.43 +
          len * 0.217 * tug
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
    // A B-spline's axial slope is a convex combination of neighbouring
    // differences. Limit only crushed columns, preserving their mean depth.
    for (let i = 2; i < Zs; i += 3) {
      let shift = 0
      for (let j = i + Zs; j < N; j += Zs) {
        const lo = d[j - Zs] - 0.52 * step
        if (d[j] >= lo) continue
        shift += lo - d[j]
        d[j] = lo
      }
      if (shift > 0) {
        for (let j = i; j < N; j += Zs) d[j] -= shift / Z
      }
    }
    for (let i = 0; i < N; i++) {
      v[i] = clamp((d[i] - old[i]) / dt, -9, 9)
      en = Math.max(en, Math.abs(d[i]), Math.abs(v[i]) * 0.04, Math.abs(hist[i]))
    }
    this.energy = en
  }
  fingertips(dt, touches) {
    const m = this.mat
    for (const c of this.dents) c.active = false
    for (const p of touches) {
      let c = this.dents.find((c) => c.hand === p)
      if (!c) {
        // Retap a recovering dimple rather than stacking a second spring.
        c = this.dents.find(
          (a) =>
            !a.active &&
            a.nz === 1 &&
            !touches.includes(a.hand) &&
            (a.x - p.x) ** 2 + (a.y - p.y) ** 2 + (a.z - p.z) ** 2 < 0.011,
        )
        if (c) {
          c.hand = p
          c.x = p.x
          c.y = p.y
          c.z = p.z
          c.age = 0
        }
      }
      if (!c) {
        c = {
          hand: p,
          active: true,
          nx: 0,
          nz: 1,
          x: p.x,
          y: p.y,
          z: p.z,
          depth: 0,
          velocity: 0,
          age: 0,
          fx: 0,
          fy: 0,
        }
        if (this.dents.length >= 10) {
          const oldest = this.dents.findIndex((a) => !a.hand)
          if (oldest >= 0) this.dents.splice(oldest, 1)
        }
        this.dents.push(c)
      }
      c.active = true
      const drag = Math.hypot(p.dx, p.dy)
      const radius = clamp(
        0.202 * (p.wide || 1) * (0.77 + 0.4 * Math.sqrt(p.f)) * (m.radius / 0.39),
        0.125,
        0.345,
      )
      c.aspect = p.aspect || 1
      c.inv = 1 / (radius * radius)
      c.limit = radius * radius * 13
      c.fx = clamp(p.dx * 1.72, -1, 1)
      c.fy = clamp(p.dy * 1.72, -1, 1)
      c.target =
        p.share * clamp(0.276 * m.depth * p.f * this.softness * (1 - 0.76 * clamp(drag * 1.41)), 0, 0.228)
    }
    for (const c of this.dents) {
      if (!c.active && c.hand) {
        c.hand = null
        c.age = 0
        c.residue = c.depth * m.memory
      }
      const time = Math.min(0.05, dt) * this.speed
      c.age += time
      const aim = c.active ? c.target : c.residue * Math.exp(-c.age * m.recover * 1.92)
      const k = c.active ? 1870 : m.k * 2.1
      const damping = c.active ? 58 : 1.55 * m.damp
      const n = Math.max(1, Math.ceil(time * 130))
      const h = time / n
      for (let j = 0; j < n; j++) {
        c.velocity = (c.velocity + h * k * (aim - c.depth)) / (1 + damping * h)
        c.depth = clamp(c.depth + h * c.velocity, -0.084, 0.261)
      }
    }
    this.dents = this.dents.filter(
      (c) => c.active || Math.abs(c.depth) + Math.abs(c.velocity) * 0.05 > 0.0007,
    )
  }
  // The full cage still pulls on the original material. Under the finger
  // the indenter should slide across it once the tangential load is high
  // enough. Invert the smooth displacement field, with bounded slip near
  // an edge. Leave the dent in material coordinates when the hand lifts.
  projectContact(c) {
    const p = c.hand
    if (!p || p.covered || p.screenX == null) return
    const lim = clamp(0.049 + 0.84 * Math.hypot(p.dx, p.dy), 0.06, 0.515)
    let u = c.x,
      v = c.y
    for (let n = 0; n < 2; n++) {
      const scratch = this.probe ?? (this.probe = this.bind([0, 0, 0]))
      const point = scratch.points
      point[0] = u
      point[1] = v
      point[2] = p.z
      const { index, weights } = this.bind(point, scratch)
      let x = c.fx * c.depth * 0.084,
        y = c.fy * c.depth * 0.084
      for (let j = 0; j < 27; j++) {
        x += weights[j] * this.d[index[j]]
        y += weights[j] * this.d[index[j] + 1]
      }
      const dx = p.screenX - x - p.x,
        dy = p.screenY - y - p.y
      const f = lim / Math.max(lim, Math.hypot(dx, dy))
      u += 0.77 * (p.x + f * dx - u)
      v += 0.77 * (p.y + f * dy - v)
    }
    c.x = u
    c.y = v
    p.pressX = p.x + 0.69 * (u - p.x)
    p.pressY = p.y + 0.69 * (v - p.y)
  }
  update(dt, touches) {
    this.target(touches)
    this.fingertips(dt, touches)
    this.t += Math.min(dt, 0.05)
    while (this.t >= 1 / 120) {
      this.step(touches.length > 0)
      this.t -= 1 / 120
    }
    for (const c of this.dents) if (c.active) this.projectContact(c)
  }
}
