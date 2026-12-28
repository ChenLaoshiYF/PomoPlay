import { V, T } from '../graphics.js'
import { clamp, seeded } from '../common.js'
// Preserve the actual silhouette, cut faces, baked-in dents and holes of the
// material at the time of dipping. These immutable buffers are shared across
// the undo chain. Later edits to the bulk do not alter the saved shell mould.
export function freezeSkin(st, coat) {
  const b = st.batch,
    top = st.shell?.outer,
    lay = top && !st.shell.broken ? top.info : null
  let vertices, index
  if (lay) {
    vertices = new Float32Array(lay.points.length * 6)
    for (let i = 0; i < lay.points.length; i++) {
      lay.points[i].toArray(vertices, 6 * i)
      lay.normals[i].toArray(vertices, 6 * i + 3)
    }
    const n = lay.cells.reduce((n, q) => n + q.tri.length, 0)
    index = new Uint32Array(n)
    let k = 0
    for (const q of lay.cells) {
      index.set(q.tri, k)
      k += q.tri.length
    }
  } else {
    if (b.changed) st.body.update()
    if (b.nv < 40 || b.ni < 120) throw Error('这团泥太碎了，先收团再裹壳')
    vertices = new Float32Array(b.nv * 6)
    for (let i = 0; i < b.nv; i++) for (let j = 0; j < 6; j++) vertices[i * 6 + j] = b.vertices[i * 12 + j]
    index = b.index.slice(0, b.ni)
  }
  const n = b.n
  const anchors = new Float32Array(3 * n)
  for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) anchors[i * 3 + j] = b.p[i * 20 + j]
  return { vertices, index, anchors }
}
export function assignNearest(seeds, x, y, z) {
  let best = 1e8,
    sel = 0
  for (let j = 0; j < seeds.length; j++) {
    const a = seeds[j],
      d = (x - a.x) ** 2 + (y - a.y) ** 2 + (z - a.z) ** 2
    if (d < best) {
      sel = j
      best = d
    }
  }
  return sel
}
export function deposit(c, skin, count, depth) {
  const rng = seeded(c.seed),
    points = [],
    inner = [],
    normals = [],
    center = V()
  const v = skin.vertices,
    n = v.length / 6
  for (let i = 0; i < n; i++) {
    const p = V().fromArray(v, i * 6),
      normal = V()
        .fromArray(v, i * 6 + 3)
        .normalize()
    if (normal.lengthSq() < 0.5) normal.set(0, 0, 1)
    const thick =
      depth * (1 + 0.154 * Math.sin(3.71 * p.y + Math.cos(p.x * 3) + p.z) * Math.sin(4.64 * p.x)) + 0.003
    const a = p.clone().addScaledVector(normal, thick)
    a.z = Math.max(0.009, a.z)
    const h = p.clone().addScaledVector(normal, -0.004)
    h.z = Math.max(0.011, h.z)
    points.push(a)
    normals.push(normal)
    inner.push(h)
    center.add(a)
  }
  center.multiplyScalar(1 / n)
  // Farthest-point seeds keep small detached pieces represented. Bound the
  // centres to the frozen surface instead of projecting to a spherical mould.
  let next = Math.floor(rng() * n)
  const seeds = [],
    best = new Float32Array(n).fill(1e7)
  for (let j = 0; j < Math.min(n, count); j++) {
    const q = points[next].clone()
    q.x += (rng() - 0.5) * 0.05
    q.y += (rng() - 0.5) * 0.05
    q.z += (rng() - 0.5) * 0.04
    seeds.push(q)
    let score = -1
    for (let k = 0; k < n; k++) {
      const d = points[k].distanceToSquared(q)
      if (d < best[k]) best[k] = d
      if (best[k] > score) {
        score = best[k]
        next = k
      }
    }
    if (score < 0.005) break
  }
  const cells = seeds.map((a, id) => ({
    id,
    n: V(),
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
  }))
  const seams = [],
    edges = new Map(),
    idx = skin.index,
    u = V(),
    w = V(),
    at = V(),
    du = V()
  for (let k = 0; k < idx.length; k += 3) {
    const a = idx[k],
      b = idx[k + 1],
      d = idx[k + 2]
    const r = points[a],
      s = points[b],
      t = points[d]
    if (!r || !s || !t) continue
    const size = Math.max(1e-10, du.crossVectors(u.subVectors(s, r), w.subVectors(t, r)).length())
    at.copy(r)
      .add(s)
      .add(t)
      .multiplyScalar(1 / 3)
    const j = assignNearest(
      seeds,
      at.x + (rng() - 0.5) * 0.013,
      at.y + (rng() - 0.5) * 0.013,
      at.z + (rng() - 0.5) * 0.013,
    )
    const owner = cells[j]
    owner.tri.push(a, b, d)
    owner.center.addScaledVector(at, size)
    owner.sum += size
    owner.n
      .addScaledVector(normals[a], size)
      .addScaledVector(normals[b], size)
      .addScaledVector(normals[d], size)
    for (const [a1, a2] of [
      [a, b],
      [b, d],
      [d, a],
    ]) {
      const key = Math.min(a1, a2) * n + Math.max(a1, a2),
        other = edges.get(key)
      if (other === undefined) edges.set(key, j)
      else if (other !== j) {
        const adjacent = cells[other]
        owner.border.push(a1, a2)
        adjacent.border.push(a2, a1)
        owner.neighbors.add(other)
        adjacent.neighbors.add(j)
        seams.push({ a: j, b: other, i: a1, j: a2 })
      }
    }
  }
  const north = V(0, 0, 1),
    diagonal = V(0.23, 0.36, 0.76)
  for (const q of cells) {
    if (q.sum > 0) q.center.multiplyScalar(1 / q.sum)
    else q.center.copy(seeds[q.id])
    q.pos.copy(q.center)
    if (q.n.lengthSq() < 1e-12) q.n.set(0, 0, 1)
    else q.n.normalize()
    q.area = q.sum * 0.5
    q.tilt = V().crossVectors(q.n, diagonal).normalize()
    for (const id of q.tri) q.bounds = Math.max(q.bounds, q.center.distanceTo(points[id]))
    q.target.setFromUnitVectors(q.n, north)
  }
  return { center, points, inner, normals, cells, seams, depth, seeds, dip: true }
}
