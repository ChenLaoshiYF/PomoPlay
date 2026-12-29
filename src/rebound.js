import { clamp, disc, grad, rounded, seeded, surface, tau } from './common.js'
import { brass } from './vessel.js'

// A moulded rubber ball: its parting line moves with the body, the reflection
// stays in the room. The first compression mode is a damped oscillator.
export function ring(b, speed) {
  b.strainSpeed = Math.min(12, (b.strainSpeed || 0) + Math.min(9, speed * 2.2))
}
export function relax(b, dt) {
  const z = b.strain || 0,
    v = b.strainSpeed || 0
  b.strainSpeed = v - (1960 * z + 27 * v) * dt
  b.strain = clamp(z + dt * b.strainSpeed, -0.078, 0.19)
  b.angle = (b.angle || 0) + dt * (b.spin || 0)
  b.spin = (b.spin || 0) * Math.exp(-dt * 0.65)
}
function line(c, x, y, u, v, width, col) {
  c.beginPath()
  c.moveTo(x, y)
  c.lineTo(u, v)
  c.strokeStyle = col
  c.lineCap = 'round'
  c.lineWidth = width
  c.stroke()
}
function oval(c, x, y, rx, ry, col) {
  c.beginPath()
  c.ellipse(x, y, rx, ry, 0, 0, tau)
  c.fillStyle = col
  c.fill()
}
let fibre
function rubberGrain() {
  if (!fibre) {
    const t = surface(144),
      r = seeded(811),
      p = t.createImageData(144, 144)
    for (let k = 0; k < p.data.length; k += 4) {
      const g = r()
      p.data[k] = p.data[k + 1] = p.data[k + 2] = g < 0.5 ? 4 : 255
      p.data[k + 3] = Math.abs(g - 0.5) * 49
    }
    t.putImageData(p, 0, 0)
    fibre = t.canvas
  }
  return fibre
}
export function floorShadow(c, x, y, r, dist = 0) {
  const d = Math.max(0, dist)
  if (d > 1.85) return
  c.save()
  c.translate(x + Math.min(0.09, d * 0.13), y)
  c.scale(r * 1.31 + d * 0.12, r * 0.24 + d * 0.035)
  const g = c.createRadialGradient(0, 0, 0, 0, 0, 1)
  g.addColorStop(0, '#190a04cf')
  g.addColorStop(0.55, '#200d0750')
  g.addColorStop(1, '#29110b00')
  c.globalAlpha *= 0.95 / (1 + 4.3 * d)
  disc(c, 0, 0, 1, g)
  c.restore()
}
export function drawBall(c, b) {
  const z = b.float ? 0 : b.strain || 0,
    f = b.float
  c.save()
  c.translate(b.x, b.y - b.r * z)
  c.scale(b.r / Math.sqrt(1 - z), b.r * (1 - z) * (f ? 1.125 : 1))
  if (f) {
    c.beginPath()
    c.moveTo(-0.27, -0.94)
    c.quadraticCurveTo(0, -1.06, -0.098, -1.2)
    c.lineTo(0.115, -1.2)
    c.quadraticCurveTo(0, -1.06, 0.27, -0.94)
    c.fillStyle = b.col
    c.fill()
    line(c, -0.06, -1.08, 0.068, -1.08, 0.045, '#4b170988')
  }
  disc(c, 0, 0, 1, b.col)
  c.clip()
  const g = c.createRadialGradient(-0.389, 0.49, 0.018, 0, 0, 1.04)
  g.addColorStop(0, '#fffce2a8')
  g.addColorStop(0.28, '#fff3d94e')
  g.addColorStop(0.55, '#fff0e000')
  g.addColorStop(0.82, '#3e0d114f')
  g.addColorStop(0.936, '#130b218a')
  g.addColorStop(1, '#c8e5ed38')
  disc(c, 0, 0, 1.04, g)
  if (!f) {
    c.save()
    c.rotate(b.angle || 0)
    for (const d of [0, -0.018]) {
      c.beginPath()
      c.moveTo(-1, 0.19 + d)
      c.bezierCurveTo(-0.51, -0.54 + d, 0.61, -0.48 + d, 1, 0.23 + d)
      c.lineWidth = 0.021
      c.strokeStyle = d ? '#fff9ca4a' : '#46140542'
      c.stroke()
    }
    c.drawImage(rubberGrain(), -1.5, -1.5, 3, 3)
    c.restore()
  }
  c.fillStyle = grad(c, 0, -1, 0, -0.53, '#ffe0a966', '#f9d08700')
  c.fillRect(-1, -1, 2, 0.49)
  c.save()
  c.translate(-0.405, 0.53)
  c.rotate(0.46)
  c.globalAlpha *= f ? 0.83 : 0.64
  for (const x of [-0.118, 0.085]) {
    c.beginPath()
    c.moveTo(x - 0.066, -0.121)
    c.quadraticCurveTo(x - 0.105, 0.01, x - 0.08, 0.16)
    c.lineTo(x + 0.091, 0.149)
    c.lineTo(x + 0.069, -0.124)
    c.closePath()
    c.fillStyle = grad(c, x, -0.13, x, 0.17, '#ffffff64', '#ffffff')
    c.fill()
  }
  c.restore()
  c.beginPath()
  c.arc(-0.008, 0.032, 0.876, -0.43, 0.27)
  c.strokeStyle = '#e2fbff55'
  c.lineWidth = 0.046
  c.stroke()
  c.restore()
}
function bar(c, x, y, w, h, r, ...colors) {
  rounded(c, x - w * 0.5, y - h * 0.5, w, h, r)
  c.fillStyle = grad(c, 0, y - h * 0.5, 0, y + h * 0.5, ...colors)
  c.fill()
}
function screw(c, x, y, r) {
  disc(c, x, y, r, grad(c, x, y + r, x, y - r, '#585562', '#fff8e9', '#4b413e', '#988777'))
  disc(c, x, y, r * 0.61, grad(c, x, y + r * 0.75, x, y - r * 0.75, '#e8e8e7', '#403c3c'))
  line(c, x - r * 0.33, y - r * 0.2, x + r * 0.33, y + r * 0.2, r * 0.19, '#211e23')
}
function support(c, x) {
  floorShadow(c, x, -1.008, 0.253)
  bar(c, x, -0.96, 0.29, 0.093, 0.04, '#161719', '#443f39', '#151820', '#555051')
  bar(c, x, -0.902, 0.179, 0.05, 0.012, '#4d5662', '#d9e1e1', '#272b30')
  rounded(c, x - 0.043, -0.9, 0.086, 0.422, 0.022)
  c.fillStyle = grad(
    c,
    x - 0.043,
    0,
    x + 0.043,
    0,
    '#322e33',
    '#a8b2b9',
    '#fdfcf9',
    '#948684',
    '#4d5155',
    '#d3d7d7',
    '#353239',
  )
  c.fill()
}

// The mesh is drawn in strips between the SAME nodes used by contact.
// All front stitches / back rails therefore follow propagation of a pulse.
export function bed(c, nodes, balls) {
  for (const x of [-1.04, 1.04]) support(c, x)
  const y = (n, t) => n.y + (t - 0.52) * 0.192 * (1 - 0.74 * n.x * n.x)
  function path(t, offset = 0) {
    c.beginPath()
    for (const n of nodes) c.lineTo(n.x, y(n, t) + offset)
  }
  function trim(t, offset, width, col) {
    path(t, offset)
    c.strokeStyle = col
    c.lineWidth = width
    c.lineJoin = 'round'
    c.stroke()
  }
  trim(1, 0, 0.045, '#293139')
  trim(1, 0.01, 0.012, '#9ba9b0')
  path(1)
  for (let i = nodes.length - 1; i >= 0; i--) c.lineTo(nodes[i].x, y(nodes[i], 0))
  c.closePath()
  c.fillStyle = '#304a51'
  c.fill()
  c.save()
  c.clip()
  for (let j = 0; j < 9; j++) trim(j / 8, 0, 0.006, j % 2 ? '#15323d' : '#b0e2de58')
  for (let i = 1; i < nodes.length; i++) {
    const a = nodes[i - 1],
      b = nodes[i]
    for (let k = 0; k < 3; k++) {
      const t = (k + 0.5) / 3,
        x = a.x + (b.x - a.x) * t,
        hi = y(a, 1) * (1 - t) + y(b, 1) * t,
        lo = y(a, 0) * (1 - t) + y(b, 0) * t
      line(c, x - 0.017, lo, x + 0.017, hi, 0.006, '#152027a8')
      line(c, x + 0.015, lo, x - 0.015, hi, 0.003, '#aad1c57a')
    }
  }
  for (const b of balls) {
    const n = nodes[Math.round((b.x / 2.08 + 0.5) * (nodes.length - 1))]
    floorShadow(c, b.x, n.y, b.r, b.y - b.r - n.y)
  }
  c.restore()
  trim(0, -0.03, 0.057, '#142836')
  trim(0, -0.011, 0.045, '#256d72')
  trim(0, 0, 0.016, '#86d2bc')
  c.setLineDash([0.029, 0.018])
  trim(0, -0.021, 0.005, '#9ed1c6')
  c.setLineDash([])
  for (const x of [-1.04, 1.04]) {
    bar(c, x, -0.513, 0.18, 0.138, 0.043, '#5e1f10', '#ce502b', '#ff9249', '#fec780')
    screw(c, x, -0.511, 0.046)
  }
  for (const b of balls) drawBall(c, b)
}

function block(c, x, y, w, h) {
  const b = y - h,
    f = x + w / 2,
    l = x - w / 2
  floorShadow(c, x, b - 0.042, w * 0.51)
  bar(c, x, b + 0.016, w - 0.077, 0.071, 0.024, '#221419', '#764733', '#3a241e')
  bar(c, x, y - h * 0.5, w, h, 0.029, '#55301a', '#945529', '#b87844', '#d39757', '#844624')
  c.save()
  c.clip()
  const rng = seeded(63)
  for (let k = 0; k < 68; k++) {
    const s = y - rng() * h,
      base = l + rng() * w * 0.92
    c.beginPath()
    c.moveTo(base, s)
    c.bezierCurveTo(base + 0.12, s - 0.012, base + 0.19, s + 0.011, base + 0.57 * rng(), s - 0.004)
    c.lineWidth = 0.001 + rng() * 0.005
    c.strokeStyle = k % 3 ? '#42190530' : '#ffe2b347'
    c.stroke()
  }
  c.restore()
  line(c, l + 0.02, b + 0.022, f - 0.02, b + 0.022, 0.009, '#351a187e')
  line(c, l + 0.03, b + 0.013, f - 0.03, b + 0.013, 0.004, '#ffe3ba85')
  bar(c, x, y - 0.007, w, 0.057, 0.022, '#6a3b1f', '#b96c35', '#edb571', '#ffddae')
  if (w > 0.72) {
    for (const x of [l + 0.074, f - 0.074]) screw(c, x, b + 0.092, 0.033)
    brass(c, x, b + 0.087, w * 0.306, 0.065)
    for (let j = -3; j <= 3; j++) {
      const xx = x + 0.045 * j
      line(c, xx, b + 0.078, xx, b + (j % 2 ? 0.095 : 0.105), 0.005, '#482e1fad')
    }
  }
}
function fork(c, x, y, xx, yy, r) {
  const distance = Math.hypot(xx - x, yy - y)
  c.save()
  c.translate(x, y)
  c.rotate(Math.atan2(y - yy, xx - x) * -1 - Math.PI / 2)
  rounded(c, -r, -r, r * 2, distance + 2 * r, r)
  c.fillStyle = grad(
    c,
    -r,
    0,
    r,
    0,
    '#4e271b',
    '#ce883e',
    '#f4b567',
    '#b47436',
    '#884516',
    '#643019',
    '#301712',
  )
  c.fill()
  c.clip()
  const rng = seeded(5296)
  for (let i = 0; i < 22; i++) {
    const j = (rng() * 2 - 1) * r
    line(c, j, -r, j + rng() * 0.018 - 0.009, distance + r, rng() * 0.005, '#4d1c0c4a')
  }
  c.restore()
}
export function catapult(c, ax, ay, shot, balls, kick) {
  block(c, 0.622, -0.797, 1.236, 0.187)
  block(c, ax, -0.895, 0.465, 0.09)
  for (const a of [...balls, shot])
    if (!a.float && a.x > 0 && a.x < 1.234) floorShadow(c, a.x, -0.781, a.r, a.y - a.r + 0.78)
  for (const a of balls) {
    if (a.float) {
      c.beginPath()
      c.moveTo(a.x, a.y - 0.14)
      c.bezierCurveTo(a.x - 0.04, a.y - 0.204, a.x + 0.032, a.y - 0.24, a.x - 0.033, a.y - 0.323)
      c.strokeStyle = '#675452bd'
      c.lineWidth = 0.007
      c.stroke()
    }
    drawBall(c, a)
  }
  const join = ay - 0.302
  fork(c, ax, -0.852, ax, join, 0.069)
  for (let i = 0; i < 13; i++)
    bar(c, ax, -0.832 + 0.016 * i, 0.151, 0.021, 0.009, '#331811', '#764227', '#a06239', '#4d291c')
  brass(c, ax, -0.865, 0.212, 0.052)
  brass(c, ax, -0.607, 0.168, 0.04)
  const x = shot.flying ? ax + kick : shot.x,
    y = shot.flying ? ay - kick * 0.23 : shot.y
  for (const side of [1, -1]) {
    const bx = ax + side * 0.123,
      by = ay + side * 0.094
    fork(c, ax, join, bx, by, 0.052)
    const dx = x - bx,
      dy = y - by,
      len = Math.hypot(dx, dy)
    const r = 0.019 + 0.036 / (1 + len * 1.82)
    line(c, bx, by, x, y, r, '#502215')
    line(c, bx, by + 0.003, x, y + 0.003, r * 0.74, '#a45422')
    line(c, bx, by + 0.009, x, y + 0.009, r * 0.19, '#ffdc8c')
    if (side > 0) drawBall(c, shot)
    brass(c, bx, by, 0.124, 0.079, 0.018)
    screw(c, bx, by, 0.027)
  }
}
