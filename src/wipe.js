import { clamp, grad, disc, seeded, rounded, surface, tau } from './common.js'

// A reusable contact print. Roller nap is directional. Sponge pores and
// trapped detergent are fixed to the sponge so a held tool does not flicker.
function sponge() {
  const c = surface(174, 144),
    rng = seeded(7722)
  c.translate(87, 72)
  for (let j = 0; j <= 3; j++) {
    rounded(c, -72, -51 - j * 4.1, 144, 107, 26)
    c.fillStyle = j ? grad(c, 0, -46, 0, 44, '#feca4f', '#c68a27', '#965316') : '#125d54'
    c.fill()
  }
  rounded(c, -72, -64, 144, 99, 27)
  c.fillStyle = grad(c, 0, -65, 0, 40, '#fff29f', '#fbd043', '#f5b32e')
  c.fill()
  c.lineWidth = 2
  c.strokeStyle = '#fdf2a5b0'
  c.stroke()
  c.clip()
  for (let j = 0; j < 1210; j++) {
    const x = rng() * 144 - 72,
      y = rng() * 100 - 64,
      r = 0.36 + rng() ** 5 * 4.35
    disc(c, x, y + 0.52, r + 0.36, '#fffab565')
    disc(c, x, y, r, rng() < 0.58 ? '#8e3b0d4e' : '#c0770c57')
    if (r > 2) disc(c, x - 0.29 * r, y - 0.31 * r, r * 0.62, '#86421553')
  }
  return c.canvas
}
function nap() {
  const c = surface(210, 240),
    r = seeded(88)
  for (let i = 0; i < 12830; i++) {
    const x = r() * 210,
      y = r() * 240
    c.fillStyle = r() < 0.53 ? '#0f203957' : '#ffffe85a'
    c.fillRect(x, y, r() * 1.74 + 0.52, r() * 2.87 + 0.41)
  }
  return c.canvas
}
function roller(c, spin, texture, shade) {
  c.lineJoin = 'round'
  for (const [w, col, offset] of [
    [13, '#453f39', 3],
    [10, '#9599a7', 1],
    [5, '#faffff', 0],
    [1.6, '#46424d', -1.5],
  ]) {
    c.beginPath()
    c.moveTo(84, offset)
    c.lineTo(123 + offset, offset)
    c.lineTo(123 + offset, 68)
    c.lineTo(offset, 107)
    c.lineTo(offset, 197)
    c.strokeStyle = col
    c.lineWidth = w
    c.stroke()
  }
  rounded(c, -21, 136, 42, 113, 15)
  c.fillStyle = grad(c, -21, 0, 21, 0, '#511c0f', '#d36b34', '#f3a050', '#a64820', '#581d12')
  c.fill()
  for (const y of [142, 153, 216, 226, 236]) {
    c.fillStyle = '#5025198f'
    c.fillRect(-19, y, 38, 2.7)
    c.fillStyle = '#ffd3a059'
    c.fillRect(-19, y - 1, 38, 1.6)
  }
  rounded(c, -19, 126, 38, 19, 4)
  c.fillStyle = grad(c, -20, 0, 20, 0, '#4d4541', '#fafffa', '#969fa2', '#28231b')
  c.fill()
  disc(c, 0, 231, 7, '#311d13')
  rounded(c, -104, -37, 211, 75, 17)
  c.fillStyle = grad(c, 0, -37, 0, 38, '#7d8791', '#ffffee', '#424953', '#171713')
  c.fill()
  rounded(c, -100, -43, 200, 86, 14)
  c.fillStyle = shade
  c.fill()
  c.save()
  c.clip()
  c.fillStyle = grad(c, 0, -44, 0, 44, '#162d4557', '#fff9f677', '#c6e8ec17', '#0e0a1746', '#150707bd')
  c.fill()
  const y = ((spin % 240) + 240) % 240
  c.drawImage(texture, -105, -43 + y - 240)
  c.drawImage(texture, -105, -43 + y)
  c.restore()
}
function foam() {
  const c = surface(72)
  const z = c.createRadialGradient(40, 40, 9, 36, 36, 32)
  z.addColorStop(0, '#eafaff17')
  z.addColorStop(0.73, '#adced681')
  z.addColorStop(0.91, '#fffdf1d1')
  z.addColorStop(1, '#616f8f8c')
  disc(c, 36, 36, 32, z)
  disc(c, 25, 18, 6, '#fffef4de')
  disc(c, 35, 14, 2, 'white')
  c.beginPath()
  c.arc(34, 34, 24, 0.56, 1.25)
  c.lineWidth = 3
  c.strokeStyle = '#fffefaad'
  c.stroke()
  return c.canvas
}
export function implementsFor(e, type, i) {
  const paint = type === 'roller',
    fog = type === 'fog',
    rng = seeded(528),
    taps = new Map(),
    image = fog ? null : paint ? nap() : sponge(),
    bubbles = [],
    bubble = fog || paint ? null : foam()
  const marks = []
  function touch(p, x, y) {
    let t = taps.get(p)
    if (!t) {
      t = { x, y, spin: 0, angle: 0, w: 0, age: 0 }
      taps.set(p, t)
    }
    const dx = x - t.x,
      dy = y - t.y,
      d = Math.hypot(dx, dy)
    t.spin += dy
    t.angle += (clamp(dx * 0.0034, -0.26, 0.26) - t.angle) * 0.37
    t.x = x
    t.y = y
    t.w = clamp(0.5 + (p.pressure || 0.5) * 0.32 + d * 0.003, 0.55, 1)
    if (d > 1.3) {
      if (marks.length >= 90) marks.shift()
      marks.push({ x, y, dx, dy, age: 0, ux: -dy / d, uy: dx / d })
    }
    if (!fog && !paint) {
      const n = clamp(Math.ceil(d * 0.3), 1, 14)
      for (let j = 0; j < n && bubbles.length < 172; j++) {
        const theta = rng() * tau,
          dist = 31 + rng() * 46
        bubbles.push({
          x: x + Math.cos(theta) * dist,
          y: y + Math.sin(theta) * dist * 0.829,
          r: 3 + 15 * rng() ** 2,
          vx: clamp(dx, -9, 9) * 1.4 + rng() * 9 - 4,
          vy: rng() * 22 + 7,
          age: 0,
          life: 0.31 + rng() * 0.68,
        })
      }
    }
  }
  function draw(c, dt) {
    c.save()
    for (let j = marks.length - 1; j >= 0; j--) {
      const m = marks[j]
      m.age += dt
      const wet = clamp(1 - m.age / (paint ? 0.92 : fog ? 0.51 : 0.69))
      if (!wet) {
        marks.splice(j, 1)
        continue
      }
      c.globalAlpha = wet * 0.53
      c.lineCap = 'round'
      c.beginPath()
      for (const offset of paint ? [-89, -79, -54, 37, 74, 97] : fog ? [-48, -42, 35, 47] : [-67, 64]) {
        const sx = paint ? offset : offset * m.ux,
          sy = paint ? 0 : offset * m.uy
        c.moveTo(m.x + sx - m.dx, m.y + sy - m.dy)
        c.lineTo(m.x + sx, m.y + sy)
      }
      c.strokeStyle = paint ? '#ffffeb84' : fog ? '#e7f6ffad' : '#edf7f7b0'
      c.lineWidth = paint ? 1 : fog ? 1.8 : 3.2
      c.stroke()
      if (fog && j % 5 === 0) {
        const sign = j % 2 ? 1 : -1
        const x = m.x + sign * 46 * m.ux,
          y = m.y + sign * 46 * m.uy + 56 * m.age ** 2
        disc(c, x, y, 4.8, '#729ca7ae')
        disc(c, x - 1, y - 2, 2.1, '#f2fffe')
      }
    }
    for (let j = bubbles.length - 1; j >= 0; j--) {
      const b = bubbles[j]
      b.age += dt
      if (b.age > b.life) {
        bubbles.splice(j, 1)
        continue
      }
      b.x += dt * b.vx
      b.y -= dt * b.vy
      c.globalAlpha = clamp(8 * (b.life - b.age))
      c.drawImage(bubble, b.x - b.r, b.y - b.r, b.r * 2, b.r * 2)
    }
    for (const [p, t] of taps) {
      if (t.up) {
        t.age += dt
        if (t.age > 0.14 || e.prefs.gentle) {
          taps.delete(p)
          continue
        }
      }
      if (fog) continue
      c.save()
      const press = t.w * (1 - t.age / 0.14)
      c.globalAlpha = 1 - (t.age / 0.14) ** 2
      c.translate(t.x, t.y)
      c.rotate(paint ? t.angle * 0.21 : t.angle)
      c.scale(1 + 0.062 * press, 1 - 0.074 * press)
      c.shadowColor = '#21171780'
      c.shadowOffsetY = 4 - t.w + 16 * t.age
      c.shadowBlur = 12 - 5 * press
      if (paint) roller(c, t.spin, image, ['#76b3d7', '#ed9672', '#375293'][i])
      else c.drawImage(image, -87, -72)
      c.restore()
    }
    if (bubbles.length || marks.length || taps.size) e.draw(0.105)
    c.restore()
  }
  return {
    touch,
    draw,
    release(p, cancel) {
      if (cancel) taps.delete(p)
      else if (taps.has(p)) taps.get(p).up = true
    },
    active: () => taps.size,
  }
}

// Reuse bundled landscape pixels above the horizon. Loading is allowed to
// finish during an active swipe without refilling any clear part of the mask.
export function windowView(e, i, a, b) {
  const resource = e.landscapes?.find((v) => v.id === ['field', 'glow', 'camp'][i])
  if (!resource) return
  const picture = new Image()
  picture.onload = () => {
    const h = Math.floor(resource.edge * picture.naturalHeight) - 2
    const x = clamp((picture.naturalWidth - h) * resource.x * 0.01, 0, picture.naturalWidth - h)
    a.drawImage(picture, x, 0, h, h, 0, 0, 800, 800)
    if (i === 2) {
      const halo = a.createRadialGradient(534, 109, 15, 534, 109, 116)
      halo.addColorStop(0, '#fffae29d')
      halo.addColorStop(1, '#fffff000')
      disc(a, 534, 109, 117, halo)
      disc(a, 534, 109, 19, '#fffbed')
    }
    b.save()
    b.globalCompositeOperation = 'source-atop'
    b.filter = 'blur(21px)'
    b.drawImage(a.canvas, -72, -72, 944, 944)
    b.filter = 'none'
    b.fillStyle = '#eff8ffc4'
    b.fillRect(0, 0, 800, 800)
    const rng = seeded(22)
    for (let j = 0; j < 14400; j++) {
      const x = rng() * 800,
        y = rng() * 800,
        r = rng() ** 9 * 8 + 0.72
      if (r < 2.2) {
        b.fillStyle = j % 2 ? '#ffffff6d' : '#4f739c30'
        b.fillRect(x, y, r, r)
      } else {
        disc(b, x, y, r, grad(b, x, y - r, x, y + r, '#55708b8c', '#c8d8ed15', '#fffefa'))
        disc(b, x - r * 0.28, y - r * 0.4, r * 0.18, '#fff')
      }
    }
    b.restore()
    e.draw(0.13)
  }
  picture.src = resource.src
}
