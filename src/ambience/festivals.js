import { seeded, clamp } from '../common.js'

// A quiet, reusable sheet of light behind the timer. It shares the weather
// canvas, visibility observer and frame budget. No DOM particles or timers.
const roll = seeded(9741),
  pi = Math.PI,
  turn = pi * 2
const seeds = Array.from({ length: 64 }, () => [roll(), roll(), roll(), roll()])
const leaves = {
  maple:
    'M0 16L-1 8 -12 9 -9 5 -17 1 -12 0 -14-6 -6-3 -5-8 -2-5 0-16 3-6 7-9 6-2 14-6 12 1 17 2 9 5 11 10 1 8 1 16Z',
  dumpling: 'M-16 8Q-13-7 16-10Q9 7-16 8Z',
  sakura: 'M-1 9Q-15-6 -3-10L0-6 3-10Q16-6 -1 9Z',
  pumpkin:
    'M-20 -5Q-12-8 -3-3L-2-8 0-5 3-8 3-3Q10-8 20-5Q16-4 15 1Q10-1 9 4Q5 1 0 8Q-4 1-9 4Q-10-1-15 0Q-16-4-20-5Z',
}
const shapes = {}
function disk(c, x, y, r, color) {
  c.beginPath()
  c.arc(x, y, r, 0, turn)
  c.fillStyle = color
  c.fill()
}
function halo(c, x, y, r, ink) {
  const glow = c.createRadialGradient(x, y, 0, x, y, r)
  glow.addColorStop(0, ink + '84')
  glow.addColorStop(0.46, ink + '33')
  glow.addColorStop(1, ink + '00')
  c.fillStyle = glow
  c.fillRect(x - r, y - r, 2 * r, 2 * r)
}
function fireworks(c, w, h, t, z) {
  // Exponential air drag, a slow gravity arc, and a short trailing ember.
  for (let i = 0; i < 3; i++) {
    const at = t * 0.142 + i * 0.34 + 0.12
    const phase = at % 1,
      seed = seeds[(Math.floor(at) * 3 + i) % seeds.length]
    if (phase > 0.395) continue
    const x = w * ((i + Math.floor(at)) % 2 ? 0.14 + seed[0] * 0.13 : 0.72 + seed[0] * 0.15)
    const y = h * (0.21 + seed[1] * 0.23),
      r = Math.min(w * 0.165, h * 0.26) * (0.81 + 0.26 * seed[2])
    const hue = ['#ffda88', '#fcb298', '#abdcff'][i]
    const travel = phase / 0.395
    c.save()
    c.globalCompositeOperation = 'lighter'
    if (travel < 0.11) {
      c.globalAlpha = travel * 5
      halo(c, x, y + h * (0.11 - travel) * 4, 7 * z, hue)
    } else {
      const s = (travel - 0.11) / 0.89
      c.globalAlpha = (1 - s) ** 1.35 * 0.76
      halo(c, x, y, r * (0.12 + s * 0.72), hue)
      for (let j = 0; j < 44; j++) {
        const a = j * 2.4 + i,
          rr = r * (0.53 + seeds[j][0] * 0.58)
        const xx = (u) => x + Math.sin(a) * rr * (1 - Math.exp(-u * 4.5))
        const yy = (u) => y + Math.cos(a) * rr * (1 - Math.exp(-u * 4)) + h * u * u * 0.164
        c.lineWidth = z * (1.35 - seeds[j][2] * 0.7)
        c.strokeStyle = j % 3 ? hue : '#fff5da'
        c.beginPath()
        c.moveTo(xx(s), yy(s))
        const was = Math.max(s - 0.064, 0)
        c.lineTo(xx(was), yy(was))
        c.stroke()
        disk(c, xx(s), yy(s), z * (1 + seeds[j][1]), '#ffedcc')
      }
    }
    c.restore()
  }
}
function lanterns(c, w, h, t, z, festive) {
  for (let k = 0; k < 8; k++) {
    const [a, b, d, f] = seeds[k],
      q = t * (0.021 + 0.019 * f)
    const x = w * ((k % 2 ? 0.72 : 0.036) + a * 0.24) + Math.sin(d * turn + t * 0.6) * 14 * z
    const y = festive ? h * (0.2 + b * 0.49) + 6 * z * Math.sin(q * 14 + k) : h * (1.2 - ((q + b) % 1) * 1.36)
    c.save()
    c.translate(x, y)
    c.scale(z * (0.54 + d * 0.52), z * (0.54 + d * 0.52))
    c.globalAlpha = 0.56 + f * 0.37
    c.rotate(Math.sin(q * 13 + k) * 0.124)
    if (festive) {
      c.strokeStyle = '#a8522c'
      c.beginPath()
      c.moveTo(0, -h)
      c.lineTo(0, -14)
      c.stroke()
    }
    halo(c, 0, 0, 54, '#ffbb53')
    const silk = c.createLinearGradient(-12, 0, 12, 0)
    silk.addColorStop(0, festive ? '#8d1418' : '#cf4524')
    silk.addColorStop(0.5, festive ? '#fe782a' : '#ffe49b')
    silk.addColorStop(1, festive ? '#a61518' : '#da4d18')
    c.beginPath()
    c.ellipse(0, 0, festive ? 13 : 10, 15, 0, 0, turn)
    c.fillStyle = silk
    c.fill()
    c.strokeStyle = '#ffd77e96'
    c.beginPath()
    c.ellipse(0, 0, 7, 15, 0, 0, turn)
    c.stroke()
    c.fillStyle = '#ffce6f'
    c.fillRect(-6, -16, 12, 3)
    c.fillRect(-6, 13, 12, 3)
    c.translate(0, 16)
    c.rotate(Math.sin(q * 15 + k) * 0.18)
    c.fillRect(-1, 0, 2, 10)
    c.fillStyle = '#c02c17'
    c.fillRect(-2, 4, 4, 10)
    c.restore()
  }
}
function moon(c, w, h, t, z) {
  const x = w * 0.785,
    y = h * 0.38,
    r = Math.min(h * 0.114, w * 0.072)
  halo(c, x, y, r * 2.55, '#ffdd9d')
  const g = c.createRadialGradient(x + 0.28 * r, y - r * 0.44, 0, x, y, r)
  g.addColorStop(0, '#fffde6')
  g.addColorStop(0.88, '#ffe5a3')
  g.addColorStop(1, '#fdd48c')
  disk(c, x, y, r, g)
  c.save()
  c.translate(x, y)
  c.scale(r, r)
  for (let k = 0; k < 8; k++) {
    const [a, b, d] = seeds[k]
    disk(c, 0.65 * Math.sin(a * turn), 0.72 * (b * 2 - 1), 0.04 + d * 0.116, '#dfaa6128')
  }
  // A rabbit ears-and-tail silhouette in the grain of the moon.
  c.globalAlpha = 0.48
  disk(c, -0.15, 0.3, 0.36, '#cb9855')
  disk(c, -0.49, 0.4, 0.12, '#d8ad72')
  disk(c, 0.07, -0.095, 0.26, '#cb9855')
  for (const a of [-0.45, -0.19]) {
    c.beginPath()
    c.ellipse(0.05 + a * 0.48, -0.47, 0.091, 0.32, a, 0, turn)
    c.fill()
  }
  disk(c, 0.176, -0.13, 0.028, '#573d33')
  c.restore()
  for (let j = 0; j < 6; j++) {
    const [a, b] = seeds[j],
      u = (((a + t * 0.007) % 1) - 0.5) * w * 0.43
    c.fillStyle = '#ffe6a73d'
    c.beginPath()
    c.ellipse(x + u, y + r * (0.46 + b * 0.76), z * 30 * a + 8, z * 1.6, 0, 0, turn)
    c.fill()
  }
}
function comets(c, w, h, t, z) {
  for (let k = 0; k < 2; k++) {
    const step = (t / 7 + 0.09 + k * 0.036) % 1
    if (step > 0.33) continue
    const s = step / 0.33
    const x = w * (1.07 - s + k * 0.12),
      y = h * (s * 0.7 + 0.042) + 17 * z * k
    const to = x + w * 0.19,
      end = y - h * 0.15
    const g = c.createLinearGradient(x, y, to, end)
    g.addColorStop(0, k ? '#ffd5f1' : '#dafaff')
    g.addColorStop(1, '#e6deff00')
    c.save()
    c.globalAlpha = Math.sin(pi * s) * 0.82
    c.strokeStyle = g
    c.lineWidth = z * 2
    c.beginPath()
    c.moveTo(x, y)
    c.lineTo(to, end)
    c.stroke()
    disk(c, x, y, 2.4 * z, '#fffbe9')
    halo(c, x, y, 12 * z, '#ffdeff')
    c.restore()
  }
}
function flurry(c, w, h, t, z, motif) {
  const bat = motif === 'pumpkin',
    snow = motif === 'snow'
  if (!snow) shapes[motif] ??= new Path2D(leaves[motif])
  for (let j = 0; j < (bat ? 5 : snow ? 26 : 16); j++) {
    const [a, b, d, f] = seeds[j],
      r = t * (0.53 + 0.81 * f) + b * turn
    const x = w * (((a + t * (bat ? 0.078 : d * 0.019)) % 1) * 1.16 - 0.08) + Math.sin(r) * z * 12
    const y = bat
      ? h * (0.19 + b * 0.45) + z * Math.cos(r) * 19
      : h * (((b + t * (0.037 + d * 0.032)) % 1) * 1.24 - 0.12)
    const k = z * (0.25 + d * 0.39)
    c.save()
    c.translate(x, y)
    c.globalAlpha = 0.42 + 0.48 * a
    if (snow) {
      c.scale(k, k)
      c.rotate(r * 0.49)
      c.strokeStyle = '#fffbef'
      c.lineWidth = 1.55
      c.beginPath()
      for (let i = 0; i < 6; i++) {
        c.moveTo(0, 0)
        c.lineTo(0, -12)
        c.moveTo(-4, -9)
        c.lineTo(0, -5)
        c.lineTo(4, -9)
        c.rotate(pi / 3)
      }
      c.stroke()
    } else {
      c.rotate(bat ? 0.15 * Math.sin(r) : 0.8 * Math.sin(r) + f * turn)
      c.scale(k, k * (bat ? 0.73 + 0.48 * Math.sin(t * 6 + j) : 0.63 + 0.36 * Math.sin(r * 1.3)))
      c.fillStyle = bat
        ? '#2b1932'
        : motif === 'sakura'
          ? j % 2
            ? '#ff9ab5'
            : '#fff4fb'
          : motif === 'maple'
            ? j % 2
              ? '#ef5c19'
              : '#ae2308'
            : j % 2
              ? '#b9cd65'
              : '#54802c'
      c.fill(shapes[motif])
      if (!bat) {
        c.lineWidth = 0.95
        c.strokeStyle = '#fff2c489'
        c.stroke(shapes[motif])
      }
    }
    c.restore()
  }
}
export function festival(c, motif, w, h, t) {
  if (!motif || w < 3 || h < 3) return
  const z = clamp(Math.min(w, h) / 350, 0.68, 1.58)
  if (motif === 'firework') fireworks(c, w, h, t, z)
  else if (motif === 'moon') moon(c, w, h, t, z)
  else if (motif === 'love') comets(c, w, h, t, z)
  else if (motif === 'fortune' || motif === 'lantern') lanterns(c, w, h, t, z, motif === 'fortune')
  else if (leaves[motif] || motif === 'snow') flurry(c, w, h, t, z, motif)
}
