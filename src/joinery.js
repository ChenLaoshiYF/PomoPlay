import { clamp, grad, disc, seeded, rounded, surface, tau } from './common.js'
import { palette } from './puzzle.js'
let oak
function wood(c, x, y, w, h, fade = 0.64) {
  if (!oak) {
    const t = surface(768, 640),
      rng = seeded(801)
    for (let j = 0; j < 1800; j++) {
      const l = rng() * 960 - 220,
        k = l + 58 + rng() * 610,
        b = rng() * 640
      const warp = (u) =>
        b +
        7 * Math.sin(0.009 * u + Math.cos(b * 0.048)) * Math.sin(0.036 * b) +
        19 * Math.exp(-(((u - 480) / 196) ** 2)) * Math.cos(b * 0.021)
      t.beginPath()
      for (let q = l; q < k; q += 14) t.lineTo(q, warp(q) + rng() * 1.21)
      t.strokeStyle = rng() < 0.64 ? '#4118052b' : '#fff4bf57'
      t.lineWidth = 0.34 + 1.63 * rng()
      t.stroke()
    }
    oak = t.canvas
  }
  c.save()
  c.clip()
  c.globalAlpha *= fade
  c.drawImage(oak, x, y, w, h)
  c.restore()
}
function shade(c, x, y, w, h, k) {
  c.save()
  c.translate(x, y)
  c.scale(w, h)
  c.globalAlpha *= k
  const z = c.createRadialGradient(0, 0, 0, 0, 0, 1)
  z.addColorStop(0, '#100901')
  z.addColorStop(0.49, '#2a150ea0')
  z.addColorStop(1, '#23110300')
  disc(c, 0, 0, 1, z)
  c.restore()
}
function edge(c, w, col) {
  c.lineWidth = w
  c.strokeStyle = col
  c.stroke()
}
function centred(c, x, y, w, h, r, paint) {
  rounded(c, x - w * 0.5, y - h * 0.5, w, h, r)
  c.fillStyle = paint
  c.fill()
}
// Cache only the static base. The moving controls and their shadows
// remain independent of the texture's resolution.
export function trayBase(e, build) {
  let tile, density
  return (c) => {
    const next = Math.max(360, Math.min(e.prefs?.quality === 1 ? 696 : 1248, Math.round(2.64 * e.u * e.dpr)))
    if (density !== next) {
      density = next
      const f = surface(density)
      f.translate(density * 0.5, density * 0.5)
      f.scale(density / 2.64, density / 2.64)
      build(f)
      tile = f.canvas
    }
    c.drawImage(tile, -1.32, -1.32, 2.64, 2.64)
  }
}
export function board(c, kind) {
  shade(c, 0.063, -1.092, 1.52, 0.223, 0.41)
  centred(
    c,
    0,
    -0.049,
    2.344,
    2.34,
    0.115,
    grad(c, -1, -1.12, 1, -1.12, '#381c14', '#714225', '#6c4028', '#301714'),
  )
  centred(
    c,
    0,
    0,
    2.34,
    2.34,
    0.11,
    grad(c, -1, 1.17, 0.85, -1.17, '#edbc7a', '#c28a4a', '#cc9156', '#a86837'),
  )
  wood(c, -1.17, -1.17, 2.34, 2.34)
  edge(c, 0.018, grad(c, 0, 1.17, 0, -1.17, '#fff0be', '#e1b377', '#854522'))
  rounded(c, -1.142, -1.142, 2.284, 2.284, 0.084)
  edge(c, 0.006, '#623214b9')
  if (kind === 'rope') {
    well(c, 0, 0, 2.208, 2.208, 0.086, '#28574e')
    c.save()
    const rng = seeded(728)
    for (let i = 0; i < 1500; i++) {
      c.fillStyle = rng() > 0.54 ? '#a2d6b51c' : '#0c191629'
      c.fillRect(rng() * 2.137 - 1.068, rng() * 2.137 - 1.068, 0.002 + rng() * 0.014, 0.009)
    }
    c.restore()
  }
  if (kind === 'maze') {
    well(c, 0, 0, 2.166, 2.166, 0.035, '#e3b876')
    rounded(c, -1.084, -1.084, 2.168, 2.168, 0.032)
    wood(c, -1.1, -1.1, 2.2, 2.2, 0.48)
  }
}
export function well(c, x, y, w, h, r, col) {
  centred(c, x, y - 0.009, w, h, r, '#ffebbd')
  centred(c, x, y, w, h, r, '#542c1d')
  centred(c, x, y - 0.017, w - 0.028, h - 0.055, r * 0.91, col)
  c.fillStyle = grad(
    c,
    x - w / 2,
    y + h / 2,
    x + w * 0.33,
    y - h * 0.5,
    '#2a130fd6',
    '#30151460',
    '#66341628',
    '#f8d69919',
    '#ffe5c838',
  )
  c.fill()
  edge(c, 0.015, '#29191051')
  c.save()
  c.clip()
  c.fillStyle = grad(c, x, y + h * 0.5, x, y + h * 0.5 - 0.122, '#210d09ae', '#15080800')
  c.fillRect(x - w / 2, y + h / 2 - 0.12, w, 0.121)
  c.fillStyle = grad(c, x - w * 0.5, 0, x - w * 0.5 + 0.069, 0, '#3419136d', '#29130800')
  c.fillRect(x - w / 2, y - h / 2, 0.071, h)
  c.restore()
}
export function bead(c, x, y, r, col, lift = 0, hole = true) {
  c.save()
  c.translate(x, y)
  c.scale(r, r)
  shade(
    c,
    0.18 + 0.32 * lift,
    -0.26 - 0.36 * lift,
    1.26 + lift * 0.66,
    1.04 + 0.64 * lift,
    0.89 - 0.39 * lift,
  )
  disc(c, 0, -0.09, 1, '#47200f')
  disc(c, 0, 0, 1, col)
  const g = c.createRadialGradient(-0.437, 0.48, 0.025, 0, 0, 1)
  g.addColorStop(0, '#fff7dace')
  g.addColorStop(0.34, '#fff6e443')
  g.addColorStop(0.62, '#f0be7c09')
  g.addColorStop(0.93, '#2d111388')
  g.addColorStop(1, '#ffebb768')
  disc(c, 0, 0, 1, g)
  edge(c, 0.022, '#4a27173e')
  c.beginPath()
  c.arc(0.12, -0.18, 0.908, 1.98, 2.381)
  edge(c, 0.072, '#fff4d9d5')
  c.beginPath()
  c.arc(-0.042, 0.062, 0.834, -1.11, -0.54)
  edge(c, 0.041, '#ffe4b86f')
  if (hole) {
    disc(c, 0, 0.048, 0.312, grad(c, 0, 0.34, 0, -0.25, '#682c1880', '#fff3c5ef'))
    disc(c, 0, 0.051, 0.257, grad(c, 0, 0.31, 0, -0.18, '#1b0f0b', '#361711', '#9b6246'))
    disc(c, 0, 0.004, 0.187, '#24120d')
  } else disc(c, -0.36, 0.44, 0.08, '#fffef8')
  c.restore()
}
export function plank(c, x, y, w, col, base = false) {
  if (w < 0.008) return
  c.save()
  c.translate(x, y)
  if (base) shade(c, 0.053, -0.113, w * 0.66, 0.18, 0.61)
  const r = Math.min(0.034, w * 0.24)
  centred(c, 0, -0.017, w, 0.165, r, '#452719')
  centred(c, 0, 0, w, 0.182, r, col)
  c.fillStyle = grad(c, 0, 0.092, 0, -0.092, '#ffebbcbd', '#ffebba1f', '#50241110', '#7c320f22', '#150806ac')
  c.fill()
  wood(c, -w / 2, -0.47 + 0.23 * Math.sin(23 * y), w, 1.17, 0.432)
  c.fillStyle = grad(c, -w * 0.5, 0, -w * 0.5 + 0.052, 0, '#a7653151', '#ffffff00')
  c.fill()
  edge(c, 0.006, '#2e131160')
  if (w > 0.105) {
    centred(c, 0, 0.067, w - 0.054, 0.009, 0.004, '#ffefd59b')
    centred(c, 0, -0.068, w - 0.024, 0.013, 0.004, '#47220d39')
  }
  c.restore()
}
// The maze uses a downward pointing Y axis inside its grid.
export function wallFinish(c, path) {
  c.lineCap = 'round'
  c.lineJoin = 'round'
  for (const [dx, dy, w, col] of [
    [0.067, 0.102, 0.236, '#36190029'],
    [0.025, 0.067, 0.156, '#30120165'],
    [0, 0.049, 0.124, '#57321b'],
    [0, 0, 0.116, '#844323'],
    [-0.007, -0.008, 0.083, '#bb6e36'],
    [-0.006, -0.031, 0.018, '#f5b877'],
  ]) {
    c.save()
    c.translate(dx, dy)
    c.strokeStyle = col
    c.lineWidth = w
    c.stroke(path)
    c.restore()
  }
}
export function target(c, q) {
  disc(c, q, q + 0.025, 0.354, '#ffda94')
  disc(c, q, q, 0.348, grad(c, q, q - 0.35, q, q + 0.35, '#100c08', '#3d260d', '#b78a55'))
  disc(c, q, q + 0.044, 0.269, '#368567')
  disc(c, q, q + 0.044, 0.178, '#192b20')
  c.beginPath()
  c.arc(q, q + 0.033, 0.242, 0, tau)
  edge(c, 0.034, '#a0f6be')
}
export function rope(c, a, b, tension) {
  const x = b.x - a.x,
    y = b.y - a.y,
    d = Math.hypot(x, y)
  if (!d) return
  c.save()
  c.translate(a.x, a.y)
  c.rotate(Math.atan2(y, x))
  const w = 0.04 - 0.009 * clamp((d - 0.5) / 1.32)
  c.lineCap = 'round'
  for (const [h, r, col] of [
    [-0.034, 0.056, '#040b0a5e'],
    [-0.017, 0.05, '#0b0c0e92'],
    [0, w + 0.007, '#281f15'],
    [0, w, a.crossed ? '#f77247' : '#60e6b2'],
    [0.008, w * 0.36, a.crossed ? '#ffbd7d' : '#b0fed2'],
  ]) {
    c.beginPath()
    c.moveTo(0, h)
    c.quadraticCurveTo(d * 0.5, h + tension * 2, d, h)
    edge(c, r, col)
  }
  c.beginPath()
  const n = Math.ceil(d / 0.026)
  for (let j = 0; j < n; j++) {
    const t = j / n,
      q = t * d,
      p = 4 * t * (1 - t) * tension
    c.moveTo(q - 0.009, p - 0.014)
    c.lineTo(q + 0.01, p + 0.014)
  }
  edge(c, 0.006, '#341b1161')
  c.restore()
}
export function pin(c, p) {
  const r = 0.094 + 0.016 * (p.lift || 0)
  const a = p.x,
    b = p.y
  shade(c, a + 0.031, b - 0.037, r * 1.68, r * 1.64, 0.8)
  disc(c, a, b - 0.024, r * 1.04, '#21130b')
  disc(
    c,
    a,
    b,
    r * 1.07,
    grad(c, a - r, b + r, a + r, b - r, '#fce697', '#b56a33', '#fff5b8', '#c4802f', '#51230e'),
  )
  disc(c, a, b, r * 0.82, '#663712')
  bead(c, a, b + 0.007, r * 0.723, p.lift > 0.3 ? '#84f1d2' : '#38b995', 0, false)
}
export function sortingTray(c, n, w, x) {
  board(c, 'tray')
  for (let j = 0; j < n; j++) {
    const q = x(j)
    well(c, q, 0.563, w - 0.052, 0.987, 0.079, palette[j])
    c.save()
    for (let k = 0; k < 3; k++) {
      disc(c, q, 0.265 + 0.293 * k, 0.109, '#40211456')
      edge(c, 0.007, '#fff3c638')
    }
    c.restore()
  }
  well(c, 0, -0.557, 2.131, 1.021, 0.083, '#e5be8b')
  rounded(c, -1.048, -1.043, 2.096, 0.921, 0.071)
  wood(c, -1.048, -1.043, 2.096, 0.921, 0.35)
}
