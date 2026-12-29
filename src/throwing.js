import { clamp, damp, mix, tau } from './common.js'

// Integrate the successive frusta of the outer surface minus the cavity.
// Volume here is for the straight-sided body, excluding the rolled lip and
// the foot. Work in units of pi * height to keep the solver well scaled.
export function wetVolume(outer, inner) {
  let v = 0
  for (let j = 1; j < outer.length; j++) {
    const r = outer[j - 1],
      s = outer[j],
      a = inner[j - 1],
      b = inner[j]
    v += r * r + r * s + s * s - a * a - a * b - b * b
  }
  return v / (3 * (outer.length - 1))
}
export class ThrownClay {
  constructor(variant = 0, count = 84) {
    this.mode = variant
    this.N = count
    this.rad = new Float64Array(count + 1)
    this.inside = new Float64Array(count + 1)
    this.next = new Float64Array(count + 1)
    this.groove = new Float32Array(count + 1)
    this.spin = 0.73
    this.angle = 0
    this.contacts = new Map()
    this.acc = 0
    for (let j = 0; j <= count; j++) {
      const t = j / count
      const bowl = 0.42 + 0.265 * Math.sin(t * Math.PI * 1.64) + 0.18 * t ** 3 + 0.022 * Math.cos(t * 13)
      const jar = 0.433 + 0.223 * Math.sin(t * 3.76) + 0.116 * t * t + 0.032 * Math.cos(t * 15)
      const neck =
        0.375 +
        0.292 * Math.exp(-(((t - 0.385) / 0.294) ** 2)) -
        0.104 * Math.exp(-(((t - 0.778) / 0.167) ** 2)) +
        0.023 * Math.sin(t * 17)
      this.rad[j] = [bowl, jar, neck][variant]
      this.inside[j] = this.rad[j] - 0.058
    }
    this.mass = wetVolume(this.rad, this.inside)
  }
  touch(p) {
    const y = clamp((p.y + 0.763) / 1.588)
    this.contacts.set(p, { y, when: 0 })
  }
  release(p) {
    this.contacts.delete(p)
  }
  conserve() {
    const r = this.rad,
      hole = this.inside
    // If the whole wall has been squeezed too far to enclose the cavity,
    // spread the displaced material instead of pinching through the axis.
    hole.fill(0.063)
    const capacity = wetVolume(r, hole)
    if (capacity < this.mass + 0.0001) {
      const scale = Math.sqrt((this.mass + 0.0041) / (capacity + 0.063 ** 2))
      for (let j = 0; j <= this.N; j++) r[j] *= scale
    }
    let lo = 0.01,
      hi = 1
    for (let n = 0; n < 22; n++) {
      const width = (lo + hi) * 0.5
      for (let j = 0; j <= this.N; j++) {
        // Stretched sections thin. Compressed clay thickens, especially
        // near the foot where the lower wall carries the wet body.
        const weight = 1 + 0.33 * (0.5 - r[j]) + 0.21 * Math.exp(-j * 0.144)
        hole[j] = Math.max(0.063, r[j] - weight * width)
      }
      if (wetVolume(r, hole) < this.mass) lo = width
      else hi = width
    }
  }
  step(dt, gentle = false) {
    const N = this.N,
      r = this.rad,
      to = this.next,
      groove = this.groove
    this.spin = damp(this.spin, (gentle ? 0.22 : 0.86) / (1 + 0.59 * this.contacts.size), 6, dt)
    this.angle = (this.angle + this.spin * dt) % tau
    if (!this.contacts.size) {
      this.acc = 0
      return false
    }
    this.acc += dt
    let changed = false
    while (this.acc + 1e-9 >= 1 / 120) {
      this.acc -= 1 / 120
      changed = true
      to.set(r)
      for (const [p, hand] of this.contacts) {
        hand.when += 1 / 120
        const target = clamp(Math.abs(p.x), 0.188, 0.891)
        const level = clamp((p.y + 0.763) / 1.588)
        const dy = clamp(level - hand.y, -0.04, 0.04)
        hand.y += dy
        const strength = p.pen
          ? 0.27 + 0.73 * clamp(p.pressure)
          : 0.38 + 0.54 * (1 - Math.exp(-hand.when * 7))
        const radius = (0.066 + 0.033 * strength) * clamp(p.contactWidth || 1, 0.65, 1.48)
        for (let k = 0; k <= N; k++) {
          const h = k / N - hand.y
          if (Math.abs(h) > radius * 3.9) continue
          const d = h / radius,
            press = Math.exp(-d * d * 0.82)
          const out = Math.exp(-((Math.abs(d) - 1.84) ** 2) * 1.58)
          const dr = clamp(target - r[k], -0.32, 0.32)
          const lift = dy * (r[Math.max(0, k - 1)] - r[Math.min(k + 1, N)]) * N * 0.156 * press
          const edge = k < 5 ? 0.26 + 0.148 * k : 1
          to[k] += edge * (strength * dr * (press - 0.155 * out) * 0.041 + lift)
          groove[k] = mix(groove[k], strength * press, 0.17 * press)
        }
      }
      for (let j = 0; j <= N; j++) {
        const mean = (to[Math.max(j - 1, 0)] + to[Math.min(N, j + 1)]) * 0.5
        r[j] = clamp(mix(to[j], mean, 0.341), 0.182, j < 5 ? 0.73 : 0.911)
      }
    }
    if (changed) this.conserve()
    return changed
  }
}
