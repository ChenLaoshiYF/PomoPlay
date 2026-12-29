import { T, V } from '../graphics.js'
import { clamp } from '../common.js'

// Incidence, restitution and sliding friction depend on the broken material.
// [normal restitution, sliding friction, angular drag, energy of release]
const properties = {
  egg: [0.266, 0.46, 3.4, 1.08],
  sugar: [0.33, 0.38, 2.62, 1.19],
  ice: [0.225, 0.23, 2.41, 1.1],
  wax: [0.067, 0.84, 5.9, 0.64],
  chocolate: [0.144, 0.69, 4.2, 0.84],
  biscuit: [0.157, 0.73, 4.6, 0.85],
  foam: [0.278, 0.96, 5.8, 0.51],
}
const rot = new T.Quaternion(),
  align = new T.Quaternion(),
  offset = V(),
  normal = V(),
  up = V(0, 0, 1),
  axis = V()
export function prepare(s) {
  s.fracture = properties[s.c.crust] || properties.egg
  s.waves = []
  for (const q of s.cells) {
    // Both surfaces of the chip are included, even for a mould made by
    // dipping an already distorted body. No axis-aligned "thickness box".
    const hull = []
    for (const id of new Set(q.tri)) {
      for (const group of [s.info.points, s.info.inner]) {
        const p = group[id]
        hull.push(p.x - q.center.x, p.y - q.center.y, p.z - q.center.z)
      }
    }
    q.hull = new Float32Array(hull)
    q.radius = clamp(Math.sqrt(q.area / Math.PI) * 0.78, 0.021, 0.242)
    q.mass = clamp(q.area / 0.052, 0.203, 4.7)
  }
}
export function clearance(q) {
  // Local z components of the rotated basis. Support is exact at every
  // vertex and therefore on the whole triangulated piece.
  const { x, y, z, w } = q.quat
  const a = 2 * (x * z - y * w),
    b = 2 * (y * z + x * w),
    c = 1 - 2 * (x * x + y * y)
  const h = q.hull
  let zMin = 0
  for (let k = 0; k < h.length; k += 3) zMin = Math.min(zMin, h[k] * a + h[k + 1] * b + h[k + 2] * c)
  return -zMin
}
export function releaseImpulse(s, q, hit, kind) {
  const energy = s.fracture[3] * (kind === 'hammer' ? 1.45 : kind === 'peel' ? 0.28 : 0.91)
  const strength =
    (energy * (0.74 + 0.33 * s.c.brittle) * (0.82 + Math.random() * 0.38)) / Math.pow(q.mass, 0.22)
  const edge = offset.copy(q.pos).sub(hit)
  edge.z = 0
  if (edge.lengthSq() < 1e-6) edge.set(q.tilt.x, q.tilt.y, 0)
  edge.normalize()
  q.restHeight = 0
  q.vel
    .copy(q.n)
    .multiplyScalar(0.66)
    .addScaledVector(edge, 0.91 + 0.24 * Math.random())
  q.vel.x += 0.31 * Math.random() - 0.155
  q.vel.y += 0.31 * Math.random() - 0.155
  q.vel.z = 0.37 + 0.64 * Math.random() + 0.214 * q.n.z
  q.vel.multiplyScalar(strength)
  q.omega.set(-edge.y, edge.x, Math.random() - 0.5).multiplyScalar((3.47 + 4.52 * Math.random()) * strength)
}
// A short-range response between separating pieces. Correct their centres
// proportionally to inverse mass. Resting chips only wake on an impact.
export function collide(s) {
  const cells = s.cells
  for (let i = 0; i < cells.length; i++) {
    const a = cells[i]
    if (a.state !== 1 || a.age < 0.055) continue
    for (let j = 0; j < cells.length; j++) {
      const b = cells[j]
      if (b.state !== 2 && (b.state !== 1 || j >= i || b.age < 0.055)) continue
      const dx = a.pos.x - b.pos.x,
        dy = a.pos.y - b.pos.y,
        dz = Math.abs(a.pos.z - b.pos.z)
      const r = a.radius + b.radius
      if (dz > 0.028 + s.info.depth * 1.38 || Math.abs(dx) >= r || Math.abs(dy) >= r) continue
      const d2 = dx * dx + dy * dy
      if (d2 >= r * r || d2 < 1e-10) continue
      const d = Math.sqrt(d2),
        nx = dx / d,
        ny = dy / d
      const closing = nx * (b.vel.x - a.vel.x) + ny * (b.vel.y - a.vel.y)
      if (b.state === 2 && closing > 0.29) {
        b.state = 1
        b.age = 0.6
      }
      const share = b.state === 2 ? 1 : b.mass / (a.mass + b.mass)
      const gap = Math.min(0.035, (r - d) * 0.63)
      a.pos.x += nx * gap * share
      a.pos.y += ny * gap * share
      b.pos.x -= nx * gap * (1 - share)
      b.pos.y -= ny * gap * (1 - share)
      if (closing > 0) {
        const impulse = (1 + s.fracture[0]) * closing
        a.vel.x += impulse * nx * share
        a.vel.y += impulse * ny * share
        b.vel.x -= impulse * nx * (1 - share)
        b.vel.y -= impulse * ny * (1 - share)
        const twist = (ny * (a.vel.x - b.vel.x) - nx * (a.vel.y - b.vel.y)) * 0.42
        a.omega.z += twist * share
        b.omega.z -= twist * (1 - share)
      }
      a.change = b.change = true
    }
  }
}
export function advance(s, q, dt) {
  const [bounce, friction, spin] = s.fracture
  const gravity = 9.36 * clamp(s.c.gravity, 0.27, 1.74)
  const num = Math.max(1, Math.min(6, Math.ceil(dt * 100))),
    step = dt / num
  for (let iter = 0; iter < num; iter++) {
    q.age += step
    q.vel.z -= gravity * step
    q.pos.addScaledVector(q.vel, step)
    const angular = q.omega.length()
    if (angular > 0.008)
      q.quat.premultiply(rot.setFromAxisAngle(axis.copy(q.omega).normalize(), angular * step)).normalize()
    q.omega.multiplyScalar(Math.exp(-0.34 * step))
    const softLimit = 1.81 - q.radius * 0.64
    for (const d of ['x', 'y']) {
      const p = q.pos[d]
      const sign = Math.sign(p)
      if (Math.abs(p) > softLimit && sign * q.vel[d] > 0)
        q.vel[d] *= Math.exp(-step * (12 + 87 * (Math.abs(p) - softLimit)))
      q.pos[d] = clamp(p, -1.97, 1.97)
    }
    let floor = 0
    if (s.c.orbRadius) {
      const len = offset.copy(q.pos).sub(s.info.center).length()
      const limit = s.c.orbRadius + 0.009
      if (len < limit) {
        offset.normalize()
        q.pos.addScaledVector(offset, limit - len)
        const normalSpeed = offset.dot(q.vel)
        if (normalSpeed < 0) q.vel.addScaledVector(offset, -normalSpeed * 1.24)
      }
    }
    if (s.batch && q.age > 0.132 && q.vel.z < 0 && q.pos.z > 0.139) {
      const i = s.batch.pick(q.pos.x, q.pos.y)
      if (i >= 0) {
        const height = s.batch.p[20 * i + 2] + 0.038
        if (q.pos.z >= height - 0.094) floor = height
      }
    }
    if (q.pos.z < floor + q.bounds + s.info.depth + 0.02 && q.pos.z < floor + clearance(q)) {
      const speed = Math.max(0, -q.vel.z)
      const onGel = floor > 0.06
      if (speed > 1.24 && !onGel) {
        const amount = clamp((speed - 1.1) * 0.081 * Math.sqrt(q.mass), 0.06, 0.359)
        s.e.sound.play(
          s.c.crust === 'biscuit'
            ? 'grit'
            : s.c.crust === 'foam'
              ? 'foam'
              : s.c.crust === 'wax'
                ? 'tiny'
                : 'clack',
          q.pos.x,
          amount,
          (0.992 + 0.42 * s.fracture[3]) / Math.pow(q.mass, 0.182),
        )
      }
      if (q.vel.z < 0) q.vel.z = speed > 0.24 ? speed * (onGel ? 0.04 : bounce) : 0
      const vt = Math.hypot(q.vel.x, q.vel.y)
      const drag = Math.max(0, 1 - (friction * (speed + gravity * step)) / (vt + 1e-5)) * (onGel ? 0.76 : 1)
      q.vel.x *= drag
      q.vel.y *= drag
      q.omega.multiplyScalar(Math.exp(-spin * (step + 0.056 * Math.min(2, speed))))
      // Let either face land upward. Retain the twist acquired in flight.
      normal.copy(q.n).applyQuaternion(q.quat).normalize()
      up.z = normal.z < 0 ? -1 : 1
      align.setFromUnitVectors(normal, up).multiply(q.quat)
      q.quat.slerp(align, 1 - Math.exp(-step * (onGel ? 11 : 23)))
      q.pos.z = floor + clearance(q)
      if (
        (!onGel || q.age > 0.93) &&
        q.vel.lengthSq() < 0.005 &&
        q.omega.lengthSq() < 0.092 &&
        Math.abs(normal.z) > 0.986
      ) {
        q.state = 2
        q.vel.setScalar(0)
        q.omega.setScalar(0)
        q.pos.z = floor + clearance(q)
        q.restHeight = floor
        break
      }
    }
  }
  q.change = true
}
