import { clamp } from './common.js'

// The cuts span the depth of the loaf. Model their motion in the vertical
// cutting plane using rounded rigid slices. The contact samples are fixed to
// their centres and transfer both torque and sliding impulses.
export const span = 1.97,
  slices = 16,
  width = span / slices,
  height = 0.89,
  boardY = -0.424
const nodes = 10,
  rad = width * 0.474,
  invI = 12 / (height * height + width * width)
const contactRadius = rad * 2
export function slab(x, impulse = 0.24) {
  return {
    x,
    y: boardY + height * 0.5 + 0.001,
    angle: 0,
    vx: impulse,
    vy: 0.052,
    w: -0.77,
    px: new Float64Array(nodes),
    py: new Float64Array(nodes),
    done: false,
  }
}
function points(a) {
  const s = Math.sin(a.angle),
    c = Math.cos(a.angle)
  for (let k = 0; k < nodes; k++) {
    const t = (k / (nodes - 1) - 0.5) * (height - contactRadius)
    a.px[k] = a.x - s * t
    a.py[k] = a.y + c * t
  }
}
// Normal points from B towards A. Split positional drift from momentum so
// resting contacts don't bounce, even when a new slice falls onto the pile.
function resolve(a, b, x, y, nx, ny, depth, mu) {
  const ax = x - a.x,
    ay = y - a.y,
    bx = b ? x - b.x : 0,
    by = b ? y - b.y : 0
  const ra = ax * ny - ay * nx,
    rb = bx * ny - by * nx
  const m = (b ? 2 : 1) + invI * (ra * ra + rb * rb)
  const correction = (0.286 * Math.max(0, depth - 0.00038)) / m
  a.x += nx * correction
  a.y += ny * correction
  a.angle += ra * invI * correction
  if (b) {
    b.x -= nx * correction
    b.y -= ny * correction
    b.angle -= rb * invI * correction
  }
  const dx = a.vx - ay * a.w - (b ? b.vx - by * b.w : 0),
    dy = a.vy + ax * a.w - (b ? b.vy + bx * b.w : 0)
  const vn = dx * nx + dy * ny
  if (vn >= 0) return 0
  const impulse = (-vn * (vn < -0.42 ? 1.068 : 1)) / m
  const ta = ax * nx + ay * ny,
    tb = bx * nx + by * ny
  const jt = clamp(
    (dx * ny - dy * nx) / ((b ? 2 : 1) + invI * (ta * ta + tb * tb)),
    -mu * impulse,
    mu * impulse,
  )
  const ix = nx * impulse - ny * jt,
    iy = ny * impulse + nx * jt
  a.vx += ix
  a.vy += iy
  a.w += invI * (ax * iy - ay * ix)
  if (b) {
    b.vx -= ix
    b.vy -= iy
    b.w -= invI * (bx * iy - by * ix)
  }
  return -vn
}
export function settle(pieces, wall, dt) {
  let peak = 0,
    energy = 0
  const steps = Math.min(14, Math.max(1, Math.ceil(dt * 128))),
    h = dt / steps
  for (let step = 0; step < steps; step++) {
    for (const a of pieces) {
      if (a.done) continue
      if (a.vx * a.vx + a.vy * a.vy + 0.075 * a.w * a.w < 0.042) {
        const drag = Math.exp(-13 * h)
        a.vx *= drag
        a.vy *= drag
        a.w *= drag
      }
      a.vy -= 7.93 * h
      a.vx *= Math.exp(-0.176 * h)
      a.w *= Math.exp(-0.743 * h)
      a.x += a.vx * h
      a.y += a.vy * h
      a.angle += a.w * h
      if (a.y < -2.1 || a.x > 3.26) a.done = true
    }
    for (let repeat = 0; repeat < 7; repeat++) {
      for (let i = 0; i < pieces.length; i++) {
        const a = pieces[i]
        if (a.done) continue
        points(a)
        for (let k = 0; k < nodes; k++) {
          const x = a.px[k],
            y = a.py[k]
          if (y < boardY + rad && y > boardY - 0.136 && x >= -1.297 && x <= 1.297)
            peak = Math.max(peak, resolve(a, null, x, boardY, 0, 1, boardY + rad - y, 0.63))
          if (x < wall + rad && y < boardY + height && y > boardY - 0.05)
            resolve(a, null, wall, y, 1, 0, wall + rad - x, 0.348)
        }
        for (let j = 0; j < i; j++) {
          const b = pieces[j]
          if (b.done || (a.x - b.x) ** 2 + (a.y - b.y) ** 2 > height * height) continue
          for (let k = 0; k < nodes; k++) {
            const x = a.px[k],
              y = a.py[k]
            for (let l = 0; l < nodes; l++) {
              const dx = x - b.px[l]
              if (Math.abs(dx) >= contactRadius) continue
              const dy = y - b.py[l]
              const d2 = dx * dx + dy * dy
              if (d2 >= contactRadius * contactRadius || d2 < 1e-12) continue
              const d = Math.sqrt(d2)
              const speed = resolve(
                a,
                b,
                x - dx * 0.5,
                y - dy * 0.5,
                dx / d,
                dy / d,
                contactRadius - d,
                0.535,
              )
              peak = Math.max(peak, speed)
            }
          }
        }
      }
    }
  }
  for (const a of pieces) if (!a.done) energy += a.vx * a.vx + a.vy * a.vy + 0.075 * a.w * a.w
  return { peak, energy }
}
