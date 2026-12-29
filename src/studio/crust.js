import { deposit, assignNearest } from './deposit.js'
import { T, V, mesh } from '../graphics.js'
import { prepare, advance, releaseImpulse, collide } from './shards.js'
import { clamp, rand, seeded, damp } from '../common.js'
import { shellPosition, centerZ, form } from './material.js'
const thickness = {
  egg: 0.026,
  wax: 0.054,
  sugar: 0.034,
  chocolate: 0.075,
  ice: 0.047,
  biscuit: 0.097,
  foam: 0.073,
}
const count = { egg: 124, wax: 92, sugar: 149, chocolate: 85, ice: 173, biscuit: 112, foam: 79 }
const axisZ = V(0, 0, 1),
  temp = V(),
  temp2 = V()
const nearest = (seeds, x, y, z) => {
  let best = -999,
    sel = 0
  for (let i = 0; i < seeds.length; i++) {
    const s = seeds[i],
      score = x * s.x + y * s.y + z * s.z
    if (score > best) {
      best = score
      sel = i
    }
  }
  return sel
}
// A closed mesh is cut only along shared edges. Triangle adjacency is
// reused to propagate stress into neighbouring Voronoi fragments.
export function fractureMap(c, res = 23) {
  const rng = seeded(c.seed || 34282),
    seeds = [],
    cells = [],
    zc = c.orbRadius ? c.orbRadius + 0.003 : centerZ(c)
  const n = Math.round(count[c.crust] * (0.69 + 0.54 * c.brittle))
  const depth = thickness[c.crust] * (0.36 + 1.27 * c.thickness)
  const points = [],
    normals = [],
    inner = [],
    seams = [],
    corners = new Map(),
    edges = new Map()
  for (let j = 0; j < n; j++) {
    const a = j * 2.399963,
      z = 1 - (2 * (j + 0.5)) / n,
      r = Math.sqrt(1 - z * z)
    const u = V(
      r * Math.cos(a) + (rng() - 0.5) * 0.137,
      r * Math.sin(a) + (rng() - 0.5) * 0.137,
      z + (rng() - 0.5) * 0.148,
    ).normalize()
    seeds.push(u)
    cells.push({
      id: j,
      n: u.clone(),
      center: V(),
      sum: 0,
      border: [],
      tri: [],
      neighbors: new Set(),
      area: 0,
      limit: 0.72 + rng() * 0.52,
      wear: 0,
      push: 0,
      rip: 0,
      state: 0,
      age: 0,
      pos: V(),
      vel: V(),
      omega: V(),
      quat: new T.Quaternion(),
      target: new T.Quaternion(),
      bounds: 0,
      change: false,
    })
  }
  const geo = new T.IcosahedronGeometry(1, res),
    at = geo.attributes.position
  const zero = V(0, 0, zc)
  function corner(i) {
    const a = temp.fromBufferAttribute(at, i)
    const key =
      (Math.round(a.x * 1e4) + 1e4) * 4.5e8 +
      (Math.round(a.y * 1e4) + 1e4) * 21000 +
      (Math.round(a.z * 1e4) + 1e4)
    if (corners.has(key)) return corners.get(key)
    const id = points.length
    const k = 0.0132 * (22 / (res + 1))
    a.add(V((rng() - 0.5) * k, (rng() - 0.5) * k, (rng() - 0.5) * k)).normalize()
    const tiny = { biscuit: 0.006, foam: 0.004, chocolate: 0.0023, ice: 0.003 }[c.crust] || 0.00078
    const r = (rng() - 0.5) * tiny
    const q = c.orbRadius
      ? a
          .clone()
          .multiplyScalar(c.orbRadius + r)
          .add(zero)
      : V(...shellPosition(c, a.x, a.y, a.z, r))
    points.push(q)
    normals.push(V())
    inner.push(q.clone().addScaledVector(a, -depth))
    corners.set(key, id)
    return id
  }
  for (let k = 0; k < at.count; k += 3) {
    const a = corner(k),
      b = corner(k + 1),
      d = corner(k + 2)
    const u = points[a],
      v = points[b],
      w = points[d]
    const p = V()
      .copy(u)
      .add(v)
      .add(w)
      .multiplyScalar(1 / 3)
    const axis = p.clone().sub(zero).normalize()
    const jitter = 0.016
    const own = nearest(
      seeds,
      axis.x + jitter * (rng() - 0.5),
      axis.y + jitter * (rng() - 0.5),
      axis.z + jitter * (rng() - 0.5),
    )
    const q = cells[own],
      face = V().crossVectors(temp.subVectors(v, u), temp2.subVectors(w, u))
    const size = face.length()
    for (const id of [a, b, d]) normals[id].add(face)
    q.tri.push(a, b, d)
    q.center.addScaledVector(p, size)
    q.sum += size
    for (const [i, j] of [
      [a, b],
      [b, d],
      [d, a],
    ]) {
      const key = Math.min(i, j) * 1e5 + Math.max(i, j)
      const other = edges.get(key)
      if (other === undefined) edges.set(key, own)
      else if (other !== own) {
        const b = cells[other]
        q.border.push(i, j)
        b.border.push(j, i)
        q.neighbors.add(other)
        b.neighbors.add(own)
        seams.push({ a: own, b: other, i, j })
      }
    }
  }
  geo.dispose()
  // Relax staircase artefacts along shared seams, keeping junctions fixed.
  // Project back onto the mould; a shard and its neighbour use exactly
  // the same point and inward thickness, so an intact coating stays closed.
  const links = new Map()
  for (const { i, j } of seams) {
    if (!links.has(i)) links.set(i, [])
    if (!links.has(j)) links.set(j, [])
    links.get(i).push(j)
    links.get(j).push(i)
  }
  for (let pass = 0; pass < 2; pass++) {
    const moved = []
    for (const [i, list] of links) {
      if (list.length !== 2) continue
      const at = points[i],
        a = points[list[0]],
        b = points[list[1]]
      const blend = 0.291 + 0.139 * rng()
      const d = temp.copy(a).lerp(b, 0.5).sub(at).multiplyScalar(blend)
      d.clampLength(0, 0.0097)
      const u = at.clone().add(d).sub(zero).normalize()
      const pt = c.orbRadius
        ? u.clone().multiplyScalar(c.orbRadius).add(zero)
        : V(...shellPosition(c, u.x, u.y, u.z))
      moved.push([i, pt, u])
    }
    for (const [i, pt, u] of moved) {
      points[i].copy(pt)
      inner[i].copy(pt).addScaledVector(u, -depth)
    }
  }
  for (const n of normals) n.normalize()
  for (const q of cells) {
    q.center.multiplyScalar(1 / Math.max(1e-8, q.sum))
    q.pos.copy(q.center)
    q.area = q.sum * 0.5
    q.tilt = V()
      .crossVectors(q.n, V(0.23, 0.36, 0.76))
      .normalize()
    for (const id of q.tri) q.bounds = Math.max(q.bounds, q.center.distanceTo(points[id]))
    q.target.setFromUnitVectors(q.n, axisZ)
  }
  return { center: zero, points, inner, normals, cells, seams, depth, seeds }
}
function buildMesh(parent, info, top, wall) {
  const { points, inner, normals, cells } = info
  let total = cells.reduce((n, q) => n + q.tri.length * 2 + q.border.length * 3, 0),
    k = 0
  const pos = new Float32Array(total * 3),
    norm = new Float32Array(total * 3),
    surface = new Float32Array(total * 3)
  const add = (q, p, n) => {
    surface[k] = p.x
    pos[k] = p.x - q.center.x
    norm[k++] = n.x
    surface[k] = p.y
    pos[k] = p.y - q.center.y
    norm[k++] = n.y
    surface[k] = p.z - info.center.z
    pos[k] = p.z - q.center.z
    norm[k++] = n.z
  }
  const geom = new T.BufferGeometry()
  for (const q of cells) {
    q.start = k
    for (const j of q.tri) add(q, points[j], normals[j])
    q.end = k
  }
  const split = k / 3
  for (const q of cells) {
    q.start2 = k
    for (let i = 0; i < q.tri.length; i += 3) {
      for (let j = 2; j >= 0; j--) {
        const a = q.tri[i + j]
        add(q, inner[a], temp.copy(normals[a]).negate())
      }
    }
    for (let j = 0; j < q.border.length; j += 2) {
      const a = q.border[j],
        b = q.border[j + 1]
      const v = V()
        .crossVectors(temp.subVectors(inner[a], points[a]), temp2.subVectors(points[b], points[a]))
        .normalize()
      const capA = points[a].clone().lerp(inner[a], 0.048),
        capB = points[b].clone().lerp(inner[b], 0.048)
      add(q, capA, v)
      add(q, inner[a], v)
      add(q, capB, v)
      add(q, inner[a], v)
      add(q, inner[b], v)
      add(q, capB, v)
    }
    q.end2 = k
  }
  const vert = new T.BufferAttribute(pos.slice(), 3).setUsage(T.DynamicDrawUsage)
  const vn = new T.BufferAttribute(norm.slice(), 3).setUsage(T.DynamicDrawUsage)
  geom.setAttribute('position', vert)
  geom.setAttribute('normal', vn)
  geom.setAttribute('localPoint', new T.BufferAttribute(surface, 3))
  geom.addGroup(0, split, 0)
  geom.addGroup(split, total - split, 1)
  geom.boundingSphere = new T.Sphere(V(0, 0, 1), 4)
  const o = new T.Mesh(geom, [top, wall])
  parent.add(o)
  o.frustumCulled = false
  const matrix = new T.Matrix4(),
    translation = V(),
    unit = V(1, 1, 1)
  function update(q) {
    if (q.state === 4) {
      for (const [a, b] of [
        [q.start, q.end],
        [q.start2, q.end2],
      ])
        vert.array.fill(0, a, b)
      return
    }
    const shrink = (1 - q.rip * 0.033) * (q.cover ?? 1)
    const M = matrix.compose(q.pos, q.quat, unit).elements,
      dst = vert.array,
      nn = vn.array
    const m0 = M[0],
      m1 = M[1],
      m2 = M[2],
      m4 = M[4],
      m5 = M[5],
      m6 = M[6],
      m8 = M[8],
      m9 = M[9],
      m10 = M[10]
    for (const [a, b] of [
      [q.start, q.end],
      [q.start2, q.end2],
    ])
      for (let j = a; j < b; j += 3) {
        const x = pos[j],
          y = pos[j + 1],
          z = pos[j + 2],
          nx = norm[j],
          ny = norm[j + 1],
          nz = norm[j + 2]
        dst[j] = (x * m0 + y * m4 + z * m8) * shrink + M[12]
        dst[j + 1] = (x * m1 + y * m5 + z * m9) * shrink + M[13]
        dst[j + 2] = (x * m2 + y * m6 + z * m10) * shrink + M[14]
        nn[j] = nx * m0 + ny * m4 + nz * m8
        nn[j + 1] = nx * m1 + ny * m5 + nz * m9
        nn[j + 2] = nx * m2 + ny * m6 + nz * m10
      }
  }
  for (const q of cells) update(q)
  return {
    o,
    flush() {
      let any = false
      for (const q of cells)
        if (q.change) {
          update(q)
          any = true
          q.change = false
        }
      if (any) {
        vert.needsUpdate = true
        vn.needsUpdate = true
      }
    },
  }
}
function cracks(parent, info, c) {
  const geom = new T.BufferGeometry()
  const at = new T.BufferAttribute(new Float32Array(info.seams.length * 18), 3).setUsage(T.DynamicDrawUsage)
  geom.setAttribute('position', at)
  geom.setDrawRange(0, 0)
  const m = new T.MeshBasicMaterial({
    color: c.crust === 'chocolate' ? '#210f0a' : c.crust === 'ice' ? '#eeffff' : '#563629',
    side: T.DoubleSide,
    transparent: true,
    depthWrite: false,
    opacity: 0.87,
  })
  const o = mesh(parent, geom, m)
  o.frustumCulled = false
  o.renderOrder = 5
  o.visible = false
  return {
    o,
    refresh() {
      let k = 0
      const a = V(),
        b = V(),
        w = V()
      for (const s of info.seams) {
        const q = info.cells[s.a],
          r = info.cells[s.b]
        if (q.state || r.state) continue
        const strain = Math.max(q.wear / q.limit, r.wear / r.limit)
        if (strain < 0.255) continue
        const owner = q.wear < r.wear ? q : r
        function point(v, id) {
          return v
            .copy(info.points[id])
            .sub(owner.center)
            .applyQuaternion(owner.quat)
            .add(owner.pos)
            .addScaledVector(info.normals[id], 0.0023)
        }
        point(a, s.i)
        point(b, s.j)
        w.crossVectors(temp.subVectors(a, b), q.n)
          .normalize()
          .multiplyScalar(0.001 + 0.0057 * clamp((strain - 0.25) * 1.43))
        for (const [v, t] of [
          [a, 1],
          [a, -1],
          [b, 1],
          [b, 1],
          [a, -1],
          [b, -1],
        ])
          at.setXYZ(k++, v.x + t * w.x, v.y + t * w.y, v.z + t * w.z)
      }
      geom.setDrawRange(0, k)
      o.visible = k > 0
      if (k) at.needsUpdate = true
    },
  }
}
export class Shell {
  constructor(e, parent, look, c, batch, layer = null) {
    this.e = e
    this.batch = batch
    this.c = c
    this.layer = layer
    this.look = look
    this.info = layer?.skin
      ? deposit(
          c,
          layer.skin,
          Math.round(count[c.crust] * (0.69 + 0.54 * c.brittle)),
          thickness[c.crust] * (0.36 + 1.27 * c.thickness),
        )
      : fractureMap(c, e.prefs.quality === 1 ? 16 : 22)
    this.geometry = buildMesh(
      parent,
      this.info,
      layer?.outside ?? look.shader(1, c, 'top'),
      layer?.inside ?? look.shader(2, c, 'wall'),
    )
    this.lines = cracks(parent, this.info, c)
    this.geometry.o.sheet = this
    for (const desc of look?.all || []) if (this.geometry.o.material.includes(desc.m)) desc.coat = c
    this.cells = this.info.cells
    prepare(this)
    const length = layer?.skin ? layer.skin.anchors.length / 3 : batch?.n || 0
    this.assignment = new Uint16Array(length)
    this.lock = new Float32Array(length)
    this.exposed = new Uint8Array(batch?.max || 0)
    for (let i = 0; i < length; i++) {
      const k = i * 20,
        p = batch.p
      if (layer?.skin) {
        const a = layer.skin.anchors
        this.assignment[i] = assignNearest(this.info.seeds, a[3 * i], a[3 * i + 1], a[3 * i + 2])
        const t = this.cells[this.assignment[i]]
        const d = Math.hypot(a[3 * i] - t.center.x, a[3 * i + 1] - t.center.y, a[3 * i + 2] - t.center.z)
        this.lock[i] = clamp(1.22 - d * 1.54, 0.113, 1)
      } else {
        this.assignment[i] = nearest(this.info.seeds, p[k + 6], p[k + 7], p[k + 8] - this.info.center.z)
        this.lock[i] = clamp((p[k + 13] - 0.37) * 1.9, 0.12, 1)
      }
    }
    this.broken = 0
    this.burst = 0
    this.openings = []
    this.dirty = false
    this.last = -1
    this.breakArea = 0
  }
  get percent() {
    return this.broken / this.cells.length
  }
  dispose() {
    const look = this.look
    const items = [this.geometry.o, this.lines.o]
    for (const o of items) {
      for (const m of [].concat(o.material)) {
        if (look) look.all = look.all.filter((q) => q.m !== m)
        m.dispose()
      }
      o.geometry.dispose()
      o.removeFromParent()
      o.sheet = null
    }
  }
  find(x, range = 0.44) {
    let a = null,
      r = range
    for (const q of this.cells)
      if (q.state !== 4) {
        const d = q.pos.distanceTo(x)
        if (d < r) {
          a = q
          r = d
        }
      }
    return a
  }
  snap(q, hit, kind) {
    if (!q || q.state) return
    this.pan = hit.x
    this.broken++
    this.burst++
    this.dirty = true
    q.state = 1
    q.age = 0
    q.rip = 1
    q.change = true
    releaseImpulse(this, q, hit, kind)
    this.breakArea = (this.breakArea || 0) + q.area
    if (
      !this.covering &&
      this.c.core > 0.02 &&
      q.n.z > -0.35 &&
      this.openings.length < 4 &&
      this.openings.every((p) => p.at.distanceTo(q.center) > 0.37)
    ) {
      const dir = q.n.clone()
      dir.z = Math.max(0.14, dir.z * 0.75)
      dir.y -= 0.216
      dir.normalize()
      this.openings.push({ at: q.center.clone().addScaledVector(dir, 0.079), dir, life: 0.638 })
    }
    for (const j of q.neighbors) {
      const n = this.cells[j]
      if (!n.state) {
        // A stress wave takes time to cross each chip. Secondary splits
        // follow weak seams and attenuate rather than failing all at once.
        const length = q.center.distanceTo(n.center)
        const along = temp
          .copy(q.center)
          .sub(hit)
          .normalize()
          .dot(temp2.copy(n.center).sub(q.center).normalize())
        const spike =
          ((0.034 + 0.088 * Math.max(0, along)) * (0.61 + 1.03 * this.c.brittle)) / Math.sqrt(n.mass)
        this.waves.push({
          from: q,
          to: n,
          delay: 0.009 + length * (0.116 - 0.056 * this.c.brittle),
          load: spike,
          kind,
        })
      }
    }
  }
  strike(at, r, f, kind = 'poke', owner) {
    const k = (0.58 + this.c.brittle * 0.96) / (this.c.thickness * 0.72 + 0.642)
    let impacts = 0
    for (const q of this.cells) {
      const d2 = q.pos.distanceToSquared(at)
      if (d2 > (r * 1.58) ** 2) continue
      const w = Math.exp((-1.83 * d2) / (r * r))
      if (q.state === 0) {
        q.wear += w * f * k
        q.push = Math.max(q.push, Math.min(0.039, f * w * 0.164))
        if (q.wear > q.limit) this.snap(q, at, kind)
        else if (q.wear > q.limit * 0.25) impacts++
        this.dirty = true
      } else if (q.state !== 4 && q.age > 0.27 && kind !== 'peel' && d2 < r * r * 0.47) {
        q.wear += f * 1.59
        if (q.wear > q.limit + 1.19 || kind === 'hammer') {
          q.state = 4
          q.change = true
          this.crumb?.(q.pos, q)
          this.burst++
        } else if (owner) {
          q.state = 1
          q.age = 0.15
          q.vel.x += clamp(owner.vx || 0, -3, 3) * 0.41
          q.vel.y += clamp(owner.vy || 0, -3, 3) * 0.41
        }
      }
    }
    if (impacts && f > 0.09)
      this.e.sound.play(
        { biscuit: 'biscuit', wax: 'wax', ice: 'sugar', foam: 'foam' }[this.c.crust] || 'tiny',
        at.x,
        0.422,
        1.19 - this.c.thickness * 0.16,
      )
  }
  release() {
    const p = this.batch.p,
      freed = clamp((this.percent - 0.07) * 2.26)
    for (let i = 0; i < this.lock.length; i++) {
      const q = this.cells[this.assignment[i]],
        k = i * 20
      let strength = 1
      if (!q.state) {
        for (const n of q.neighbors) if (this.cells[n].state) strength -= 0.181
        strength = clamp(strength - 0.29 * Math.min(q.wear, 1))
      }
      const seal = q.state ? 0 : strength * this.lock[i] * (1 - freed * 0.93)
      p[k + 14] = Math.max(p[k + 14], seal)
      if (q.state || seal < this.lock[i] * 0.5) p[k + 15] = Math.max(p[k + 15], 0.87)
    }
    this.batch.changed = true
  }
  // Once a bead of filling reaches the outer surface it can run down an intact
  // fragment. Remove the shell reaction locally when that fragment is peeled.
  runoff(dt) {
    if (this.info.dip || !this.broken || !this.c.core || this.percent > 0.76) return
    const p = this.batch.p
    const zc = this.info.center.z
    for (let i = 0; i < this.batch.n; i++) {
      const k = i * 20
      if (p[k + 12] < 0.46 || p[k + 14] > 0.18) continue
      const x = p[k],
        y = p[k + 1],
        z = p[k + 2] - zc
      const r = Math.hypot(x, y, z)
      if (r < 0.23) continue
      const a = x / r,
        b = y / r,
        h = z / r
      const radius = form(this.c.shape, a, b, h)
      const d = r - radius
      if (!this.exposed[i] && d > -0.01) {
        this.exposed[i] = 1
        p[k + 15] = 1
        p[k + 3] += a * 0.551
        p[k + 4] += b * 0.55 - 0.661
      }
      if (!this.exposed[i]) continue
      const wake = clamp((p[k + 2] - 0.08) * 3)
      p[k + 3] += a * dt * 1.37 * wake
      p[k + 4] += (b * 1.68 - 1.12) * dt * wake
      p[k + 5] -= dt * (4.68 + this.c.gravity * 1.3) * wake
      if (d < 0.026 && d > -0.16) {
        const plate = this.cells[nearest(this.info.seeds, a, b, h)]
        if (plate.state) continue
        const corr = Math.min(0.047, 0.026 - d)
        p[k] += a * corr
        p[k + 1] += b * corr
        p[k + 2] += h * corr
        const vn = a * p[k + 3] + b * p[k + 4] + h * p[k + 5]
        if (vn < 0) {
          p[k + 3] -= a * vn
          p[k + 4] -= b * vn
          p[k + 5] -= h * vn
        }
      }
    }
  }
  force(openSlot, dt) {
    for (const h of this.openings) h.life -= dt
    this.openings = this.openings.filter((q) => q.life > 0)
    let i = openSlot
    for (const h of this.openings) {
      if (i >= 6) break
      const a = h.at.toArray(),
        n = h.dir.toArray()
      this.batch.hit(
        i++,
        8,
        1.31,
        (Math.min(1, h.life * 4.6) *
          (0.85 + 0.218 * h.life) *
          (1.19 - 0.34 * this.c.visc) *
          (1 - 0.67 * clamp(this.percent * 1.77))) /
          Math.sqrt(this.openings.length),
        false,
        a,
        a,
        a,
        n,
      )
    }
    return i
  }
  tick(dt) {
    let moving = false
    for (let j = this.waves.length - 1; j >= 0; j--) {
      const wave = this.waves[j]
      wave.delay -= dt
      if (wave.delay > 0) {
        moving = true
        continue
      }
      this.waves.splice(j, 1)
      const n = wave.to
      if (n.state) continue
      n.wear += wave.load
      n.push = Math.min(0.041, n.push + 0.117 * wave.load)
      this.dirty = true
      if (n.wear >= n.limit) this.snap(n, wave.from.center, wave.kind)
    }
    for (const q of this.cells) {
      if (q.state === 0) {
        if (!this.dirty && q.push < 0.00015) continue
        const targetRip = clamp((q.wear / q.limit - 0.31) * 1.28)
        if (q.push < 0.00015 && Math.abs(targetRip - q.rip) < 0.00013) continue
        q.push = damp(q.push, 0, 16, dt)
        q.rip = targetRip
        q.quat.setFromAxisAngle(q.tilt, q.rip * 0.135)
        q.pos.copy(q.center).addScaledVector(q.n, 0.032 * q.rip - q.push)
        q.change = true
        if (q.push > 0.00015) moving = true
      } else if (q.state === 1) {
        moving = true
        advance(this, q, dt)
      } else if (q.state === 2 && q.restHeight > 0.06) {
        const i = this.batch.pick(q.pos.x, q.pos.y)
        const f = i < 0 ? 0 : this.batch.p[20 * i + 2] + 0.038
        if (Math.abs(f - q.restHeight) > 0.041) {
          q.state = 1
          q.age = 0.48
          q.restHeight = 0
          moving = true
        }
      } else if (q.state === 3) {
        moving = true
        q.age += dt
        q.change = true
      }
    }
    if (moving) collide(this)
    if (this.dirty) {
      this.lines.refresh()
      this.dirty = false
    }
    if (this.burst) {
      const rate = {
        egg: 1.18,
        wax: 0.96,
        sugar: 1.24,
        chocolate: 0.75,
        ice: 1.32,
        biscuit: 0.86,
        foam: 0.68,
      }[this.c.crust]
      const sound = {
        egg: 'rupture',
        wax: 'wax',
        sugar: 'sugar',
        chocolate: 'cacao',
        ice: 'ice',
        biscuit: 'biscuit',
        foam: 'foam',
      }[this.c.crust]
      const mass = (this.breakArea || 0.041 * this.burst) / this.burst
      const full = clamp(0.503 + 0.152 * Math.sqrt(this.burst) + 0.29 * Math.sqrt(mass), 0.39, 0.97)
      this.breakArea = 0
      this.e.sound.play(
        sound,
        this.pan || 0,
        full,
        ((rate - 1) * 0.56 + 1) *
          (1.103 - 0.22 * this.c.thickness) *
          Math.pow(0.054 / clamp(mass, 0.018, 0.15), 0.127),
      )
      if (this.burst > 2 || this.c.crust === 'egg')
        this.e.sound.play('grit', this.pan || 0, 0.243 + 0.062 * Math.min(3, this.burst), rate * 0.92)
      if (this.burst > 7 && this.c.crust === 'chocolate')
        this.e.sound.play('biscuit', this.pan || 0, 0.38, 0.73)
      if (this.openings.length && this.c.core > 0.19) this.e.sound.play('ooze', this.pan || 0, 0.46, 0.96)
      this.e.sound.buzz(this.burst > 4 ? 3 : 2, 'crack')
      this.burst = 0
    }
    this.geometry.flush()
    return moving
  }
}
