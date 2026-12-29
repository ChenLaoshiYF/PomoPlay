import { clamp, grad, disc, tau, mix } from './common.js'

const radius = 0.141
const ease = (t) => {
  const x = clamp(t)
  return x * x * (3 - 2 * x)
}
const room = (h) => 0.5 * h - 0.028
const fillRatio = (h) => (h - 0.139) / (h - 0.056)

// In a tilted rectangular section a horizontal level cuts a triangle, then
// a trapezoid, then the whole section minus a triangle. Invert these areas
// directly so the surface stays level while the glass moves.
export function level(fraction, width, height, angle) {
  const a = Math.abs(width * Math.sin(angle)),
    b = Math.abs(height * Math.cos(angle))
  const small = Math.min(a, b),
    big = Math.max(a, b),
    f = clamp(fraction),
    lo = Math.min(f, 1 - f)
  const d = 2 * lo * big < small ? Math.sqrt(2 * lo * small * big) : lo * big + 0.5 * small
  return (f > 0.5 ? 1 : -1) * (0.5 * (small + big) - d)
}
export function spill(fraction, width, height) {
  const v = clamp(fraction)
  return v === 0 ? Math.PI / 2 : Math.atan2(height, width * (v >= 0.5 ? 1 / (2 * (1 - v)) : 2 * v))
}
export function flowAt(t, len, count) {
  const interval = 0.258 + 0.077 * count
  const from = count * ease((t - 0.21) / interval)
  const arriving = count * ease((t - 0.302) / interval)
  return { left: len - from, arriving, air: from - arriving, end: 0.552 + interval }
}
export function attitude(when, h, left, sx, sy, dx, dy) {
  const side = dx >= 0 ? 1 : -1
  const angle = -side * when * spill((left * fillRatio(h)) / 4, radius * 2, room(h) * 2)
  const lipX = dx - side * 0.037,
    lipY = dy + h * 0.5 + 0.087
  const v = room(h),
    r = radius * side
  const x = lipX - r * Math.cos(angle) + v * Math.sin(angle),
    y = lipY - r * Math.sin(angle) - v * Math.cos(angle)
  return { x: mix(sx, x, when), y: mix(sy, y, when) + 0.026 * Math.sin(Math.PI * when), angle, lipX, lipY }
}
function tubeShape(c, r, b, t) {
  c.beginPath()
  c.moveTo(-r, t)
  c.lineTo(-r, b + r)
  c.arc(0, b + r, r, Math.PI, 2 * Math.PI)
  c.lineTo(r, t)
}
function oval(c, x, y, w, h, col) {
  c.beginPath()
  c.ellipse(x, y, w, h, 0, 0, tau)
  c.fillStyle = col
  c.fill()
}
const glassTone = ['#2942557e', '#ffffffb5', '#e4fdff31', '#ffffff0b', '#5b91ab29', '#e7fffeaf', '#364c609e']
export function bottle(c, q, palette, x, y, h, amount, angle, active, wave) {
  const r = radius,
    v = room(h)
  c.save()
  c.translate(x, y)
  c.rotate(angle)
  // The back face and the rear part of the lip are seen through the liquid.
  tubeShape(c, 0.16, -h * 0.5, v)
  c.fillStyle = grad(c, -0.16, 0, 0.16, 0, ...glassTone)
  c.fill()
  c.strokeStyle = active ? '#ebae4b' : '#45536462'
  c.lineWidth = active ? 0.015 : 0.006
  c.stroke()
  oval(c, 0, v, 0.184, 0.032, '#7894a4c2')
  oval(c, 0, v + 0.002, 0.174, 0.026, '#feffffdd')
  oval(c, 0, v, 0.143, 0.021, '#50657086')
  c.save()
  tubeShape(c, r, -v, v)
  c.clip()
  c.save()
  // Undo only the rotation inside the clip: gravity is fixed in world space.
  c.rotate(-angle)
  let bottom = -h
  const top = level((amount * fillRatio(h)) / 4, 2 * r, 2 * v, angle)
  for (let k = 0; k < amount - 1e-6; k++) {
    const high = Math.min(k + 1, amount)
    const z = level((high * fillRatio(h)) / 4, 2 * r, 2 * v, angle)
    const col = palette[q[k]]
    c.fillStyle = col
    c.fillRect(-h, bottom - 0.002, 2 * h, z - bottom + 0.0025)
    if (high === amount || q[k] !== q[k + 1]) {
      c.fillStyle = grad(c, 0, z, 0, z - 0.043, '#ffffff65', '#ffffff0a')
      c.fillRect(-h, Math.max(bottom, z - 0.043), 2 * h, Math.min(0.043, z - bottom))
    }
    bottom = z
  }
  if (amount > 0.001 && !angle) {
    // The top ellipse, reflected edge, and air entrained by the incoming jet.
    const rim = palette[q[Math.ceil(amount) - 1]]
    oval(c, 0, top, r, 0.021, rim)
    oval(c, 0, top + 0.002, r, 0.016, '#faffff4a')
    c.beginPath()
    c.ellipse(0, top + 0.004, r - 0.003, 0.018, 0, Math.PI, 2 * Math.PI)
    c.strokeStyle = '#ffffffe2'
    c.lineWidth = 0.0049
    c.stroke()
    if (wave > 0)
      for (let j = 0; j < 11; j++) {
        const a = wave * 10 + 1.77 * j,
          x = 0.084 * Math.sin(a * 0.73),
          s = 0.006 + 0.005 * (j % 3)
        const y = top - (0.046 + 0.036 * Math.cos(a) + 0.073 * (j % 4)) * wave
        c.strokeStyle = '#52788658'
        c.lineWidth = 0.004
        c.beginPath()
        c.arc(x, y, s, 0, tau)
        c.stroke()
        disc(c, x - 0.32 * s, y + 0.26 * s, 0.52 * s, '#edfbffda')
      }
  }
  c.restore()
  c.fillStyle = grad(
    c,
    -r,
    0,
    r,
    0,
    '#2019328c',
    '#ffffff13',
    '#ffffff05',
    '#47293f49',
    '#1d3f644e',
    '#faffffc1',
  )
  c.fillRect(-r, -v, r * 2, v * 2)
  c.restore()
  // Narrow longitudinal reflections; a warm contact caustic at the curved end.
  const base = -h * 0.5 + 0.158
  for (let i = 1; i <= 8; i++) {
    const z = level((i * fillRatio(h)) / 8, 2 * r, 2 * v, 0)
    c.fillStyle = '#31435362'
    c.fillRect(0.073, z - 0.004, i % 2 ? 0.027 : 0.053, 0.008)
    c.fillStyle = '#fffffed1'
    c.fillRect(0.073, z, i % 2 ? 0.027 : 0.053, 0.006)
  }
  oval(c, -0.104, 0.04, 0.014, h * 0.36, '#ffffff91')
  oval(c, -0.127, 0.056, 0.004, h * 0.389, '#ffffffd4')
  oval(c, 0.12, -0.015, 0.006, h * 0.3, '#ffffff94')
  c.beginPath()
  c.arc(0, base, 0.135, 3.51, 5.84)
  c.lineWidth = 0.012
  c.strokeStyle = '#ffffffbe'
  c.stroke()
  c.lineWidth = 0.007
  c.strokeStyle = '#64647782'
  tubeShape(c, 0.148, -h * 0.5 + 0.009, v)
  c.stroke()
  c.beginPath()
  c.ellipse(0, v, 0.171, 0.023, 0, Math.PI, 2 * Math.PI)
  c.lineWidth = 0.025
  c.strokeStyle = grad(c, -0.17, 0, 0.17, 0, ...glassTone)
  c.stroke()
  c.lineWidth = 0.006
  c.strokeStyle = '#ffffffef'
  c.stroke()
  c.restore()
}
export function pouring(c, p, h, x, y, units, air, col, move) {
  if (air < 0.00015) return
  const r = 0.031 * Math.sqrt(clamp(air * 0.74)),
    end = y + level((units * fillRatio(h)) / 4, 2 * radius, room(h) * 2, 0)
  c.beginPath()
  const landing = end - 0.013,
    drop = p.lipY + 0.004 - landing
  const head = clamp((move.t - 0.21) / 0.092),
    tail = clamp((move.t - move.end + 0.342) / 0.092)
  const xAt = (u) => mix(p.lipX, x, 1 - (1 - u) ** 4)
  for (let i = 0; i <= 12; i++) {
    const u = mix(tail, head, i / 12)
    c.lineTo(xAt(u), p.lipY + 0.004 - drop * u * u)
  }
  c.lineCap = 'round'
  c.lineWidth = 2 * r
  c.strokeStyle = col
  c.stroke()
  c.lineWidth = 0.51 * r
  c.strokeStyle = '#fbffff94'
  c.stroke()
  if (head === 1) oval(c, x, end, r * 1.57, r * 0.39, '#fbffffba')
}
export function showPour(c, dt, bottles, selected, h, layout, palette, move, e) {
  const o = move
  let p, air, remaining, arrived
  if (o) {
    o.t += dt
    const { left, arriving, air: inAir, end } = flowAt(o.t, o.list.length, o.count)
    const [x, y] = layout(o.to)
    remaining = left
    air = inAir
    arrived = bottles[o.to].length - o.count + arriving
    const t = ease(o.t / 0.21) * ease((end - o.t) / 0.25)
    p = attitude(t, h, left, ...layout(o.from), x, y)
    if (o.t >= 0.21 && !o.sounded) {
      o.sounded = true
      e.sound.play('water', x, 0.74 + 0.055 * o.count, 1.04 - 0.049 * o.count)
    }
    e.draw(0.06)
  }
  for (const [j, q] of bottles.entries()) {
    const [x, y] = layout(j),
      active = j === selected
    const low = y - h * 0.5 - 0.022
    c.save()
    if (o?.from === j) {
      c.translate(p.x - x, 0)
      c.globalAlpha = 1 - 0.874 * clamp((p.y - y) / 0.22)
    }
    oval(c, x + 0.006, low, 0.166, 0.029, '#49657824')
    oval(c, x, low, 0.095, 0.019, '#36566533')
    c.restore()
    if (o?.from === j) continue
    const dst = o?.to === j
    const wave = dst ? clamp((o.t - 0.29) * 10) * clamp((o.end - o.t) * 4.5) : 0
    bottle(c, q, palette, x, y + (active ? 0.086 : 0), h, dst ? arrived : q.length, 0, active, wave)
  }
  if (!o) return null
  pouring(c, p, h, ...layout(o.to), arrived, air, palette[o.list[o.list.length - 1]], o)
  bottle(c, o.list, palette, p.x, p.y, h, remaining, p.angle, false, 0)
  return o.t >= o.end ? null : o
}
