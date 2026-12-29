import { clamp } from './common.js'

export const stringLength = 1.197,
  suspension = 0.715,
  tilt = 0.198
const h = 1 / 480,
  gravity = 11.2
// Equal lengths and centre pitch 2r: at first contact both angles are
// equal, so their tangents coincide. Resolve impulses in that direction.
// Angular damping and restitution model different bob materials.
export class Pendulum {
  constructor(type) {
    const n = [5, 6, 4][type]
    this.radius = 0.858 / n
    this.balls = Array.from({ length: n }, (_, i) => ({
      x: (i - (n - 1) * 0.5) * 2 * this.radius,
      a: 0,
      w: 0,
      lock: null,
    }))
    this.restitution = [0.994, 0.867, 0.962][type]
    this.drag = Math.exp(-[0.045, 0.16, 0.078][type] * h)
    this.pending = 0
    this.hit = 0
    this.soundX = 0
  }
  hold(p) {
    let nearest = Infinity,
      index = -1
    for (const [k, b] of this.balls.entries()) {
      const dx = p.x - b.x - stringLength * Math.sin(b.a)
      const dy = p.y - (suspension - stringLength * Math.cos(b.a)) * Math.cos(tilt)
      const d = dx * dx + dy * dy
      if (d < nearest) {
        nearest = d
        index = k
      }
    }
    if (nearest > (this.radius + 0.108) ** 2) return
    const side = index < this.balls.length / 2 ? -1 : 1
    const group = side < 0 ? this.balls.slice(0, index + 1) : this.balls.slice(index)
    if (group.some((b) => b.lock)) return
    const start = this.balls[index]
    p.string = { side, group, index, angle: start.a, ox: p.x, oy: p.y, moved: false }
    for (const b of group) {
      b.lock = p
      b.w = 0
    }
    this.move(p)
  }
  move(p) {
    const hold = p.string
    if (!hold) return
    const { side, group, angle, ox, oy } = hold
    const dx = p.x - ox,
      dy = (p.y - oy) / Math.cos(tilt)
    if (Math.hypot(dx, dy) > 0.036) hold.moved = true
    const a = Math.atan2(
      stringLength * Math.sin(angle) + dx,
      Math.max(0.1, stringLength * Math.cos(angle) - dy),
    )
    const t = side * clamp(side * a, 0, 0.795)
    for (const b of group) {
      b.a = t
      b.w = 0
    }
  }
  release(p, cancel) {
    const contact = p.string
    if (!contact) return
    for (const b of contact.group) {
      b.lock = null
      if (!cancel && !contact.moved && Math.abs(b.a) < 0.06) b.a = contact.side * 0.651
    }
    p.string = null
  }
  advance(dt) {
    const balls = this.balls
    this.pending += Math.min(0.1, dt)
    this.hit = 0
    while (this.pending + 1e-9 >= h) {
      this.pending -= h
      for (const b of balls)
        if (!b.lock) {
          b.w = (b.w - gravity * Math.sin(b.a) * h) * this.drag
          b.a += b.w * h
        }
      // Repeated contact sweeps propagate through touching balls in a
      // single substep. Only the strongest impact excites the sound.
      for (let pass = 0; pass < balls.length; pass++) {
        let changed = false
        for (let j = 0; j < balls.length - 1; j++) {
          const a = balls[j],
            b = balls[j + 1],
            depth = a.a - b.a
          if (depth <= 1e-8 || (a.lock && b.lock)) continue
          const invA = a.lock ? 0 : 1,
            invB = b.lock ? 0 : 1
          const mass = 1 / (invA + invB)
          a.a -= depth * mass * invA
          b.a += depth * mass * invB
          changed = true
          const speed = a.w - b.w
          if (speed <= 0) continue
          const impulse = speed * (1 + this.restitution) * mass
          a.w -= impulse * invA
          b.w += impulse * invB
          if (speed > this.hit) {
            this.soundX = (a.x + b.x) * 0.5 + stringLength * Math.sin(a.a)
            this.hit = speed
          }
        }
        if (!changed) break
      }
    }
  }
}
