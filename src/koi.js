import { clamp, grad, disc, seeded, tau } from './common.js'
function oval(c, x, y, a, b, r, col) {
  c.fillStyle = col
  c.beginPath()
  c.ellipse(x, y, a, b, r, 0, tau)
  c.fill()
}
function pebble(c, x, y, r, rng, k) {
  const tint = [
    ['#d4cdb4', '#746e54', '#364a42'],
    ['#a4baae', '#587164', '#283c39'],
    ['#e1d09e', '#8f8464', '#504940'],
    ['#958f7c', '#585046', '#2d3034'],
  ][k]
  c.save()
  c.translate(x, y)
  c.rotate((rng() - 0.5) * 2.2)
  c.scale(r, r * (0.54 + 0.29 * rng()))
  const shape = new Path2D()
  shape.moveTo(-0.98, 0.106)
  shape.bezierCurveTo(-1.07, -0.68, -0.49, -0.904, -0.13, -0.982)
  shape.bezierCurveTo(0.496, -1.04, 1.033, -0.43, 1, 0.229)
  shape.bezierCurveTo(0.97, 0.763, 0.327, 1.001, -0.214, 0.896)
  shape.bezierCurveTo(-0.67, 0.803, -0.94, 0.527, -0.98, 0.106)
  c.save()
  c.translate(0.18, 0.33)
  c.fillStyle = '#041b24ab'
  c.fill(shape)
  c.restore()
  const g = c.createRadialGradient(-0.32, -0.6, 0.07, 0, 0, 1)
  g.addColorStop(0, tint[0])
  g.addColorStop(0.76, tint[1])
  g.addColorStop(1, tint[2])
  c.fillStyle = g
  c.fill(shape)
  c.clip(shape)
  for (let i = 0; i < 19; i++)
    disc(
      c,
      (rng() - 0.5) * 1.91,
      (rng() - 0.5) * 1.98,
      0.018 + 0.071 * rng(),
      i % 3 === 1 ? '#29222a36' : '#ffffff2b',
    )
  if (rng() > 0.72) {
    c.strokeStyle = '#e4ddc444'
    c.lineWidth = 0.052
    c.beginPath()
    c.moveTo(-0.24, -1.11)
    c.quadraticCurveTo(-0.39, -0.42, 0.346, 1.12)
    c.stroke()
  }
  c.restore()
}
export function gravel(c, n, variant) {
  const rng = seeded(63311 + variant)
  c.fillStyle = '#16343a'
  c.fillRect(0, 0, n, n)
  for (let k = 0; k < 1142; k++) {
    const r = n * (0.005 + rng() ** 3 * 0.045)
    pebble(c, rng() * n, rng() * n, r, rng, Math.floor(4 * rng()))
  }
  const depth = [
    ['#13575aa6', '#4babb578', '#05556094'],
    ['#0c6087af', '#53bad2a6', '#164f719b'],
    ['#081b3dee', '#184c77c4', '#172648e2'],
  ][variant]
  c.fillStyle = grad(c, n * 0.12, 0, n * 0.77, n, ...depth)
  c.fillRect(0, 0, n, n)
  const d = c.getImageData(0, 0, n, n)
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const k = (j * n + i) * 4
      const a = i * 0.033 + 1.39 * Math.cos(j * 0.076),
        b = j * 0.051 + 0.51 * Math.sin(a * 3.6)
      const focus =
        0.67 * Math.sin(a + b) + 0.39 * Math.sin(a * 1.81 - b * 1.7) + 0.17 * Math.cos(a * 0.35 + b * 3.21)
      const gain = 1.024 + 0.072 * focus + 0.24 * Math.exp(-13 * (focus - 0.57) ** 2) + 0.056 * (rng() - 0.5)
      d.data[k] *= gain
      d.data[k + 1] *= gain
      d.data[k + 2] *= gain
    }
  c.putImageData(d, 0, 0)
}
export function lily(c, x, y, r, k) {
  c.save()
  c.translate(x, y)
  c.rotate(0.491 * k + 0.11)
  c.scale(r, r)
  const g = c.createRadialGradient(-0.312, -0.42, 0.107, 0, 0, 1)
  g.addColorStop(0, k % 2 ? '#adb956' : '#94b54e')
  g.addColorStop(0.78, k % 2 ? '#778f34' : '#4d832e')
  g.addColorStop(1, '#3c6a2d')
  const leaf = new Path2D()
  leaf.moveTo(0.091, -0.054)
  for (let j = 0; j < 103; j++) {
    const a = 0.211 + (j * (tau - 0.423)) / 102,
      l = 1 + 0.025 * Math.cos(12 * a + 0.711 * k) + 0.02 * Math.cos(5 * a)
    leaf.lineTo(l * Math.cos(a), l * Math.sin(a))
  }
  leaf.closePath()
  c.save()
  c.translate(0.142, 0.2)
  c.fillStyle = '#04383272'
  c.fill(leaf)
  c.restore()
  c.fillStyle = g
  c.fill(leaf)
  c.clip(leaf)
  for (let j = 0; j < 18; j++) {
    const a = (tau * j) / 18
    c.beginPath()
    c.moveTo(0.093, -0.051)
    c.quadraticCurveTo(0.61 * Math.cos(a + 0.15), 0.61 * Math.sin(a + 0.15), Math.cos(a), Math.sin(a))
    c.lineWidth = 0.009
    c.strokeStyle = '#f4ea8a6b'
    c.stroke()
  }
  for (const [a, b, u] of [
    [0.5, -0.42, 0.093],
    [0.65, -0.31, 0.038],
    [-0.7, 0.143, 0.066],
  ]) {
    disc(c, a + 0.026, b + 0.022, u, '#3042238e')
    disc(c, a, b, u, '#bbeb846e')
    disc(c, a - 0.38 * u, b - 0.32 * u, 0.34 * u, '#fffffde6')
  }
  c.restore()
}
export function shoal(count) {
  return Array.from({ length: count }, (_, k) => {
    const t = ((k + 0.28) * tau) / count
    return {
      x: 0.55 * Math.cos(t),
      y: 0.55 * Math.sin(t),
      a: t + 1.51,
      phase: 1.19 * k,
      flee: 0,
      pace: 0.15 + 0.027 * k,
      depth: 0.52 + 0.219 * Math.sin(t),
    }
  })
}
export function swim(fish, k, time, dt, disturbance) {
  const f = fish[k]
  let vx = Math.cos(f.a),
    vy = Math.sin(f.a)
  const nx = f.x + vx * 0.226,
    ny = f.y + vy * 0.226,
    r = Math.hypot(nx, ny)
  let turn = 0.36 * Math.sin(f.phase * 0.71 + time)
  if (r > 0.617) {
    const cross = vy * nx - vx * ny
    const weight = clamp((r - 0.617) * 4.7)
    turn += Math.sign(cross || 1) * weight * (1.8 + 0.911 * f.flee)
  }
  for (const g of fish) {
    if (f === g) continue
    const x = nx - g.x,
      y = ny - g.y,
      d = Math.hypot(x, y)
    if (d < 0.335) turn += clamp((vx * y - vy * x) * 27, -1.18, 1.18) * (1 - d / 0.351)
  }
  for (const ripple of disturbance) {
    const dx = f.x - ripple.x,
      dy = f.y - ripple.y,
      r = Math.hypot(dx, dy)
    if (r < 0.53 && ripple.age < 0.39) {
      f.flee = Math.max(f.flee, clamp(1.17 - r * 1.94))
      turn += Math.sign(vx * dy - vy * dx || 1) * 1.8 * f.flee
    }
  }
  f.a += clamp(turn, -2.84, 2.84) * dt
  f.flee *= Math.exp(-1.77 * dt)
  const speed = f.pace * (1 + 0.217 * Math.sin(f.phase * 0.56) + f.flee * 2.14)
  f.phase += dt * (4.15 + f.flee * 4.6 + 0.52 * Math.cos(time * 1.13 + k))
  f.depth = 0.58 + 0.32 * Math.sin(0.737 * time + k)
  f.x += Math.cos(f.a) * speed * dt
  f.y += Math.sin(f.a) * speed * dt
  const dist = Math.hypot(f.x, f.y)
  if (dist > 0.823) {
    f.x *= 0.823 / dist
    f.y *= 0.823 / dist
  }
}
function fin(c, x, y, side, length, spread, beat, col) {
  c.save()
  c.translate(x, y)
  c.scale(-length, spread * side)
  c.rotate(beat)
  const p = new Path2D()
  p.moveTo(0, 0)
  p.bezierCurveTo(0.12, 0.36, 0.51, 0.87, 1, 0.842)
  p.quadraticCurveTo(0.71, 0.519, 0.83, 0.285)
  p.quadraticCurveTo(0.638, 0.202, 0.371, 0.017)
  p.closePath()
  c.fillStyle = col
  c.fill(p)
  c.clip(p)
  c.lineWidth = 0.015
  c.strokeStyle = '#fff6dca6'
  for (let m = 0; m < 6; m++) {
    c.beginPath()
    c.moveTo(0.021, 0.025)
    c.quadraticCurveTo(0.47, 0.042 + 0.087 * m, 1, 0.241 + 0.127 * m)
    c.stroke()
  }
  c.restore()
}
export function koi(c, f, k) {
  c.save()
  c.translate(f.x, f.y)
  c.rotate(f.a)
  const size = 1.23 - k * 0.085 - 0.14 * f.depth
  c.scale(size, size)
  const col = ['#e94417', '#ee981a', '#2a383c', '#d64415'][k % 4]
  const gold = k === 1
  const white = gold ? '#faad2b' : '#f7edd8'
  const line = (t) => (0.027 + 0.027 * f.flee) * Math.sin(7 * t - f.phase) * t * t
  const girth = (t) => 0.075 * Math.sqrt(Math.max(0, 1 - (t - 0.31) ** 2 / 0.47)) * (1 - 0.603 * t)
  const body = new Path2D()
  body.moveTo(0.154, 0)
  body.bezierCurveTo(0.154, -0.048, 0.105, -0.071, 0.067, -0.069)
  for (let i = 0; i <= 23; i++) {
    const t = i / 23
    body.lineTo(0.067 - 0.341 * t, line(t) - girth(t))
  }
  for (let i = 23; i >= 0; i--) {
    const t = i / 23
    body.lineTo(0.067 - 0.341 * t, line(t) + girth(t))
  }
  body.bezierCurveTo(0.105, 0.069, 0.154, 0.041, 0.154, 0)
  body.closePath()
  c.save()
  c.translate(-0.047, 0.057)
  c.fillStyle = '#08273582'
  c.fill(body)
  c.restore()
  c.globalAlpha = 0.98 - 0.088 * f.depth
  for (const d of [-1, 1]) {
    fin(c, -0.249, line(0.947), d, 0.138, 0.087, 0.247 * Math.sin(f.phase) * d, white + 'be')
    fin(c, 0.04, d * 0.049, d, 0.115, 0.064, 0.22 * Math.sin(f.phase * 0.756) + 0.05, white + 'c1')
    fin(c, -0.094, line(0.53) + d * 0.03, d, 0.058, 0.037, 0.12 * Math.sin(f.phase), white + 'a8')
  }
  const g = grad(
    c,
    0,
    -0.071,
    0,
    0.071,
    gold ? '#87401f' : '#918575',
    white,
    gold ? '#fff1ad' : '#fffef8',
    white,
    gold ? '#793722' : '#ab9f8d',
  )
  c.fillStyle = g
  c.fill(body)
  c.save()
  c.clip(body)
  for (const [t, x, y, w] of [
    [0.11, 0.113, 0.002, 0.039],
    [0.23, 0.024, 0.021, 0.035],
    [0.29, -0.018, -0.022, 0.061],
    [0.52, -0.1, 0.019, 0.041],
    [0.72, -0.157, -0.011, 0.033],
    [0.87, -0.216, 0, 0.019],
  ]) {
    const oy = y * (k % 2 ? -1 : 1) + line(t)
    if ((k === 0 && t === 0.23) || (k === 3 && t === 0.11)) continue
    const paint = (k === 2 && t < 0.22) || (k === 3 && t > 0.64) ? '#ed5020' : col
    for (let j = 0; j < 5; j++)
      oval(
        c,
        x + 0.316 * w * Math.cos(j * 2.4),
        oy + 0.49 * w * Math.sin(j * 2.4),
        w * 0.729,
        w * (0.571 + 0.126 * j),
        k + t + j * 0.57,
        paint,
      )
  }
  c.lineWidth = 0.002
  for (let i = 0; i < 14; i++)
    for (let j = -3; j <= 3; j++) {
      const x = 0.036 - 0.018 * i - 0.007 * Math.abs(j % 2),
        y = 0.016 * j + line(i / 15)
      c.strokeStyle = j > 0 ? '#49392552' : '#fff3d744'
      c.beginPath()
      c.arc(x, y, 0.011, 2.27, 4.09)
      c.stroke()
    }
  c.fillStyle = grad(c, 0, -0.071, 0, 0.071, '#07374366', '#ffffff10', '#faf9d41a', '#251f1766')
  c.fill(body)
  c.lineWidth = 0.008
  c.strokeStyle = '#fffcedbd'
  c.beginPath()
  c.moveTo(0.035, -0.013)
  c.quadraticCurveTo(-0.03, -0.018, -0.137, line(0.63) - 0.006)
  c.stroke()
  c.restore()
  for (const side of [-1, 1]) {
    disc(c, 0.101, side * 0.053, 0.012, '#f5d28a')
    disc(c, 0.104, side * 0.053, 0.0089, '#040e13')
    disc(c, 0.107, side * 0.05, 0.0039, '#f4fffa')
    c.strokeStyle = '#a7795077'
    c.lineWidth = 0.003
    c.beginPath()
    c.moveTo(0.135, side * 0.034)
    c.quadraticCurveTo(0.165, side * 0.047, 0.167, side * 0.056)
    c.stroke()
  }
  c.restore()
}
