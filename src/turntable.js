import { surface, clamp, seeded, grad, rounded, mix } from './common.js'
import { pebble, ellipseShade } from './rake.js'

const stones = [
  [-0.525, 0.29, 0.206, 0.153, -0.45],
  [0.53, -0.44, 0.168, 0.116, 0.4],
  [0.24, -0.636, 0.131, 0.081, -0.27],
]
const radius = 1.079
// Local coordinates are fixed to the tray. Only loose sand can be carried
// to the banks of the furrow. A smooth, finite contact patch follows the
// trajectory tangent, so a fast sweep doesn't leave a row of round stamps.
export class SandTray {
  constructor(style, n = 458) {
    this.style = style
    this.n = n
    this.unit = n / (2 * radius)
    this.heights = new Float32Array(n * n)
    this.free = new Uint8Array(n * n)
    this.grain = new Float32Array(n * n)
    this.angle = 0
    this.speed = 0
    this.version = 0
    const rng = seeded(83)
    const rocks = stones.map(([x, y, w, h, a]) => [x, y, w, h, Math.cos(a), Math.sin(a)])
    for (let y = 0; y < n; y++)
      for (let x = 0; x < n; x++) {
        const k = y * n + x,
          u = (x + 0.5 - n * 0.5) / this.unit,
          v = (n * 0.5 - y - 0.5) / this.unit
        let free = style === 1 || u * u + v * v < radius * radius
        for (const [cx, cy, w, h, c, s] of rocks) {
          const dx = u - cx,
            dy = v - cy
          if (((dx * c + dy * s) / w) ** 2 + ((dy * c - dx * s) / h) ** 2 < 0.79) free = false
        }
        this.free[k] = free ? 1 : 0
        const span = Math.hypot(u + 0.51, (v - 0.28) * 1.083)
        const t = clamp((0.79 - span) * 4.6)
        const wind = Math.cos(77 * (u + 0.117 * Math.sin(v * 3.7 + u * 0.28)))
        const detail = rng() - 0.5
        this.heights[k] = mix(wind * 0.134, Math.sin(85 * span) * 0.48, t) + detail * 0.071
        this.grain[k] = (rng() + rng() + rng() - 1.5) * 24 + detail * 12
      }
    const capacity = Math.ceil(n * n * 0.075) + 64
    this.indices = new Uint32Array(capacity)
    this.weight = new Float32Array(capacity)
    this.profile = new Float32Array(capacity)
  }
  step(dt, active) {
    const goal = active ? [-1.82, 0, 1.31][this.style] : 0
    const rate = active ? 11.2 : 5.4
    const dv = (this.speed - goal) * (1 - Math.exp(-dt * rate))
    this.angle += dt * goal + dv / rate
    this.speed -= dv
    if (!active && Math.abs(this.speed) < 0.002) this.speed = 0
  }
  stroke(a, b, x, y, pressure = 0.5, wide = 1) {
    const dx = x - a,
      dy = y - b
    const length = Math.hypot(dx, dy)
    const along = length > 1e-6 ? dx / length : 1,
      up = length > 1e-6 ? dy / length : 0
    const force = clamp(0.64 + pressure * 0.73, 0.68, 1.42)
    const width = clamp(wide, 0.74, 1.42)
    const r = [0.102, 0.075, 0.145][this.style] * width
    const pieces = Math.max(1, Math.ceil(length / 0.014))
    for (let j = 1; j <= pieces; j++)
      this.stamp(a + (dx * j) / pieces, b + (dy * j) / pieces, along, up, r, force, length < 1e-6)
  }
  stamp(x, y, c, s, r, force, dot) {
    const { n, unit, heights, indices, weight, profile, free } = this
    const stationary = this.style === 1
    const reach = stationary && dot ? r : 0.039
    const X = x * unit + n * 0.5 - 0.5,
      Y = n * 0.5 - 0.5 - y * unit
    const wx = unit * (Math.abs(s) * r + Math.abs(c) * reach)
    const wy = unit * (Math.abs(c) * r + Math.abs(s) * reach)
    const x0 = Math.max(1, Math.floor(X - wx)),
      x1 = Math.min(n - 2, Math.ceil(X + wx))
    const y0 = Math.max(1, Math.floor(Y - wy)),
      y1 = Math.min(n - 2, Math.ceil(Y + wy))
    let delta = 0,
      total = 0,
      count = 0
    for (let b = y0; b <= y1; b++)
      for (let a = x0; a <= x1; a++) {
        const i = b * n + a
        if (!free[i]) continue
        const u = (a - X) / unit,
          v = (Y - b) / unit
        const axis = (u * c + v * s) / reach,
          across = (v * c - u * s) / r
        const d = across * across + axis * axis
        if (d >= 1) continue
        const t = stationary && dot ? Math.sqrt(d) : Math.abs(across)
        const w = 0.8 * clamp((1 - d) * 2.2)
        const h = stationary
          ? -1.57 * Math.exp(-5.8 * t * t) + 0.83 * Math.exp(-30 * (t - 0.77) ** 2)
          : -0.79 * Math.cos(Math.PI * t * (this.style === 0 ? 3 : 5))
        const diff = h * force - heights[i]
        indices[count] = i
        weight[count] = w
        profile[count++] = diff
        delta += diff * w
        total += w
      }
    if (!count) return
    // Redistribute within the remaining free footprint even at a rim or
    // beside a stone. No sand is created by retracing the same stroke.
    const mean = delta / total
    for (let i = 0; i < count; i++) heights[indices[i]] += weight[i] * (profile[i] - mean)
    this.version++
  }
}

export function garden(e, style) {
  const n = e.prefs.quality === 1 ? 328 : e.prefs.quality === 2 ? 584 : 462
  const tray = new SandTray(style, n)
  const { grain, heights: m } = tray
  const map = surface(n),
    pixels = map.createImageData(n, n)
  const stoneImages = stones.map(
    (_, j) =>
      pebble(
        13 + j,
        [
          [1, 3, 0],
          [4, 1, 0],
          [0, 2, 5],
        ][style][j],
      ).img,
  )
  const palette = [
    [229, 201, 155],
    [218, 218, 212],
    [196, 152, 112],
  ][style]
  let painted = -1,
    angle = 0
  function shade() {
    if (painted === tray.version && Math.abs(angle - tray.angle) < 0.029) return
    painted = tray.version
    angle = tray.angle
    const a = pixels.data,
      lx = Math.cos(angle + 0.87) * n * 0.077,
      ly = Math.sin(angle + 0.87) * n * 0.077
    for (let k = n + 1; k < n * n - n - 1; k++) {
      const slope = (m[k - 1] - m[k + 1]) * lx + (m[k - n] - m[k + n]) * ly
      const v = clamp(slope, -58, 53) + grain[k] + m[k] * 12
      a[k * 4] = palette[0] + v
      a[k * 4 + 1] = palette[1] + v * 0.97
      a[k * 4 + 2] = palette[2] + v * 0.89
      a[k * 4 + 3] = 255
    }
    map.putImageData(pixels, 0, 0)
  }
  const square = style === 1
  function rim(c, r, offset, fill) {
    rounded(c, -r, offset - r, r * 2, r * 2, square ? r * 0.13 : r)
    c.fillStyle = fill
    c.fill()
  }
  function paint(c) {
    shade()
    c.scale(1, -1)
    ellipseShade(c, 0.036, 0.109, 1.49, 1.41, 0.55)
    const wood = grad(c, -1, -0.87, 0.996, 0.98, '#633112', '#c7864e', '#815232', '#c6894f', '#663b25')
    rim(c, 1.171, 0.045, '#633719')
    rim(c, 1.173, 0.031, wood)
    rim(c, 1.173, 0, '#82421e')
    rim(c, 1.166, 0, grad(c, -1, -0.83, 0.8, 1, '#ffe1a6', '#c4844e', '#cd8a4e', '#f1bf8d'))
    rim(c, 1.145, 0, wood)
    rim(c, 1.132, 0, grad(c, -0.84, -0.8, 1, 0.82, '#e7ad6f', '#b57543', '#db975a'))
    rim(c, 1.097, 0, '#f4c07c')
    rim(c, 1.087, 0, grad(c, -0.63, -0.7, 1, 0.94, '#502e18', '#ab7038'))
    c.save()
    rim(c, 1.071, 0.005, '#765334')
    c.clip()
    c.save()
    c.rotate(-tray.angle)
    c.drawImage(map.canvas, -radius, -radius, 2 * radius, 2 * radius)
    c.restore()
    c.save()
    c.strokeStyle = '#5c371a61'
    c.shadowColor = '#4a280de6'
    c.shadowOffsetX = 3
    c.shadowOffsetY = 5
    c.shadowBlur = 12
    c.lineWidth = 0.022
    c.stroke()
    c.restore()
    const co = Math.cos(tray.angle),
      si = Math.sin(tray.angle)
    stones.forEach(([u, v, w, h, a], j) => {
      const x = u * co - v * si,
        y = -u * si - v * co
      ellipseShade(c, x + 0.016, y + 0.027, 1.47 * w, 1.43 * h, 0.79)
      ellipseShade(c, x + 0.013, y + 0.017, 1.19 * w, 1.19 * h, 0.63)
      c.save()
      c.translate(x, y)
      c.rotate(-tray.angle - a)
      c.drawImage(stoneImages[j], -w, -h, 2 * w, 2 * h)
      c.restore()
    })
    c.restore()
  }
  function touch(p, angle = tray.angle, px = p.x, py = p.y) {
    const cs = Math.cos(angle),
      sn = Math.sin(angle)
    const x = cs * px + sn * py,
      y = -sn * px + cs * py
    const [u, v] = p.trace || [x, y]
    const d = Math.hypot(x - u, y - v)
    if (p.trace && d < 0.002) return
    const before = tray.version
    tray.stroke(u, v, x, y, p.pressure, p.contactWidth)
    p.trace = [x, y]
    if (tray.version > before)
      e.sound.play('sand', p.x, clamp(0.29 + 3.6 * d, 0.28, 0.77), 0.82 + clamp(d * 3, 0, 0.31))
  }
  // A drag and a turning tray move simultaneously. Combine coalesced
  // samples with the intervening angles instead of scratching two nearly
  // orthogonal segments on every frame.
  function flush(p, from) {
    const path = p.trayPath
    if (path?.length) {
      for (let k = 0; k < path.length; k += 2) {
        const at = mix(from, tray.angle, (k + 2) / path.length)
        touch(p, at, path[k], path[k + 1])
      }
      path.length = 0
    }
    touch(p)
  }
  return {
    span: 2.72,
    paint,
    down: touch,
    move(p) {
      if (style === 1) return touch(p)
      const path = p.trayPath ?? (p.trayPath = [])
      path.push(p.x, p.y)
    },
    up(p, cancel) {
      if (!cancel) flush(p, tray.angle)
    },
    tick(dt) {
      const from = tray.angle
      tray.step(dt, !!e.hands.size)
      if (!tray.speed) return
      for (const p of e.hands.values()) flush(p, from)
      e.draw(0.066)
    },
    thumbnail() {
      for (let k = 0; k < 310; k++) {
        const a = k * 0.081,
          b = a + 0.081,
          d = 0.085 + a * 0.032
        tray.stroke(d * Math.cos(a), d * Math.sin(a), (d + 0.0026) * Math.cos(b), (d + 0.0026) * Math.sin(b))
      }
    },
    tray,
  }
}
