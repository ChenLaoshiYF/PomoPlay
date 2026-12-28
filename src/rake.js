import { clamp, seeded, grad, disc, tau, surface, rounded } from './common.js'

const shale = [
  ['#b9b9ab', '#7e837d', '#363a3c', '#151e23'],
  ['#9b9994', '#5b646a', '#303238', '#111315'],
  ['#e5d3ad', '#bd9f83', '#725444', '#402d2a'],
  ['#d4d0c1', '#aaa697', '#786b60', '#443c3a'],
  ['#a9c2b1', '#6c8f83', '#345955', '#1d3535'],
  ['#dec0a7', '#ab7a5f', '#67392d', '#45211b'],
]
export function pebble(randomSeed, tint = 1, flat = 0) {
  const rng = seeded(randomSeed)
  const ctx = surface(400, 260),
    vertices = []
  const tilt = (rng() - 0.5) * 0.17,
    phase = rng() * tau
  const palette = shale[tint % shale.length]
  ctx.save()
  ctx.translate(200, 130)
  ctx.scale(190, 120)
  ctx.beginPath()
  for (let j = 0; j < 38; j++) {
    const a = (tau * j) / 38,
      s = Math.sin(a),
      c = Math.cos(a)
    const x = Math.sign(c) * Math.abs(c) ** (0.8 - flat * 0.28)
    const y = Math.sign(s) * Math.abs(s) ** (0.8 - flat * 0.19)
    const v = 0.947 + 0.041 * Math.cos(3 * a + phase) + 0.019 * Math.sin(a * 7 + phase)
    const u = x * v,
      w = y * v + tilt * x + 0.02 * x * y
    vertices.push({ x: u, y: w })
    ctx.lineTo(u, w)
  }
  ctx.closePath()
  ctx.clip()
  const light = ctx.createRadialGradient(-0.31, -0.53, 0.12, -0.1, -0.36, 1.34)
  palette.forEach((v, j) => light.addColorStop([0, 0.37, 0.794, 1][j], v))
  ctx.fillStyle = light
  ctx.fillRect(-1, -1, 2, 2)
  for (let band = 0; band < 8; band++) {
    const x = rng() * 1.84 - 0.92,
      k = rng()
    ctx.beginPath()
    ctx.moveTo(x, -1)
    ctx.bezierCurveTo(x - 0.32, -0.23, x - 0.06, 0.26, x - 0.68, 0.98)
    ctx.lineWidth = rng() * 0.136 + 0.003
    ctx.strokeStyle = k > 0.5 ? '#ede7df0c' : '#2823220d'
    ctx.stroke()
  }
  if (randomSeed % 3 === 1) {
    for (let j = 0; j < 3; j++) {
      ctx.beginPath()
      for (let n = 0; n < 40; n++) {
        const x = n * 0.055 - 1.12
        ctx.lineTo(x, 0.14 + j * 0.071 + 0.22 * Math.sin(x * 2.94 + phase) + 0.024 * rng())
      }
      ctx.strokeStyle = j === 1 ? '#fff7df9d' : '#fff6da32'
      ctx.lineWidth = j === 1 ? 0.046 : 0.014
      ctx.stroke()
    }
  }
  for (let n = 0; n < 9000; n++)
    disc(
      ctx,
      2 * rng() - 1,
      2 * rng() - 1,
      0.001 + 0.009 * rng() ** 4,
      rng() < 0.54 ? '#f4e8d63d' : '#130f132e',
    )
  ctx.restore()
  return { vertices, img: ctx.canvas }
}
export function ellipseShade(c, x, y, w, h, alpha = 0.71) {
  c.save()
  c.translate(x, y)
  c.scale(w, h)
  const shadow = c.createRadialGradient(0, 0, 0.13, 0, 0, 1)
  shadow.addColorStop(0, 'rgba(32,18,10,' + alpha + ')')
  shadow.addColorStop(0.62, 'rgba(49,27,14,' + alpha * 0.46 + ')')
  shadow.addColorStop(1, '#1a100600')
  disc(c, 0, 0, 1, shadow)
  c.restore()
}
export function rake(e, style) {
  const n = e.prefs.quality === 1 ? 418 : 584,
    rng = seeded(818)
  const map = surface(n),
    height = new Float32Array(n * n),
    grain = new Float32Array(n * n),
    tex = map.createImageData(n, n)
  const size = 2.32,
    unit = n / size,
    step = style === 0 ? 0.048 : 0.086,
    blade = style === 2 ? 0.206 : step * (style === 0 ? 2.62 : 1.61)
  const stones = [
    [-0.51, 0.32, 0.296, 0.236, 1],
    [0.51, -0.42, 0.224, 0.196, 3],
    [0.76, -0.2, 0.111, 0.133, 0],
  ].map(([x, y, w, h, j], k) => ({ x, y, w, h, rock: pebble(52 + k, j) }))
  let dirty = [1, 1, n - 2, n - 2],
    touched = 0
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const k = y * n + x
      grain[k] = rng() * 21 + rng() * 15 + rng() * 12 - 24
      const a = (x - n * 0.5) / unit,
        b = (n * 0.5 - y) / unit
      const d = Math.min(Math.hypot(a + 0.495, b - 0.31), Math.hypot(a - 0.549, b + 0.391) + 0.16)
      const q = clamp((0.87 - d) / 0.255)
      height[k] =
        0.59 * (Math.sin(99 * d) * q + Math.cos(102 * (a + Math.sin(b * 3) * 0.073)) * (1 - q)) + 0.18 * rng()
    }
  function paint() {
    if (!dirty) return
    const [x1, y1, x2, y2] = dirty
    const data = tex.data
    for (let y = y1; y <= y2; y++)
      for (let x = x1; x <= x2; x++) {
        const k = y * n + x,
          j = k * 4
        const light = clamp(
          (height[k - 1] - height[k + 1]) * 0.53 + (height[k - n] - height[k + n]) * 0.7,
          -1,
          1,
        )
        const lift = height[k] * 9 + grain[k] + light * 42
        const v = Math.min(1, Math.min(x, y, n - x, n - y) / 12) * 0.24 + 0.76
        data[j] = (223 + lift) * v
        data[j + 1] = (207 + lift * 0.96) * v
        data[j + 2] = (174 + lift * 0.94) * v
        data[j + 3] = 255
      }
    map.putImageData(tex, 0, 0, x1, y1, x2 - x1 + 1, y2 - y1 + 1)
    dirty = null
  }
  function brush(x, y, vx, vy, r = blade, erase = false) {
    const cx = x * unit + n * 0.5,
      cy = n * 0.5 - y * unit,
      ru = r * unit
    const x1 = Math.max(2, Math.floor(cx - ru)),
      x2 = Math.min(n - 3, Math.ceil(cx + ru))
    const y1 = Math.max(2, Math.floor(cy - ru)),
      y2 = Math.min(n - 3, Math.ceil(cy + ru))
    if (x1 > x2 || y1 > y2) return
    if (!dirty) dirty = [n, n, 0, 0]
    dirty[0] = Math.min(x1 - 1, dirty[0])
    dirty[1] = Math.min(y1 - 1, dirty[1])
    dirty[2] = Math.max(x2 + 1, dirty[2])
    dirty[3] = Math.max(y2 + 1, dirty[3])
    for (let j = y1; j <= y2; j++)
      for (let k = x1; k <= x2; k++) {
        const u = (k - cx) / ru,
          v = (j - cy) / ru
        const q = u * u + v * v
        if (q > 1) continue
        const offset = (u * vy + v * vx) * r
        const lift = erase
          ? q > 0.69
            ? 0.72
            : -0.39
          : style === 2
            ? 0.041
            : -Math.cos((tau * offset) / step) * 0.897
        const weight = clamp(5.4 * (1 - q))
        const index = j * n + k
        height[index] += (lift - height[index]) * weight
      }
    touched++
  }
  function stepHand(p, down = false) {
    if (down) {
      p.rock = stones.find((q) => !q.picked && Math.hypot((p.x - q.x) / q.w, (p.y - q.y) / q.h) < 1)
      if (p.rock) {
        p.rock.picked = true
        p.off = [p.rock.x - p.x, p.rock.y - p.y]
        e.sound.play('knock', p.x, 0.37, 0.58)
        e.sound.buzz(1)
      }
      p.brush = [p.x, p.y]
      p.angle = 0
    }
    const rock = p.rock,
      prev = p.brush
    const dx = p.x - prev[0],
      dy = p.y - prev[1],
      d = Math.hypot(dx, dy)
    if (d < 0.003 && !down) return
    if (d > 0.001) p.angle = Math.atan2(dy, dx)
    if (rock) {
      rock.x = clamp(p.x + p.off[0], -1.125 + rock.w, 1.125 - rock.w)
      rock.y = clamp(p.y + p.off[1], -1.125 + rock.h, 1.125 - rock.h)
      for (const q of stones) {
        if (q === rock) continue
        const rx = q.w + rock.w,
          ry = q.h + rock.h
        const X = (rock.x - q.x) / rx,
          Y = (rock.y - q.y) / ry
        const dist = Math.hypot(X, Y)
        if (dist < 0.94) {
          rock.x = q.x + (X * rx * 0.94) / (dist || 1)
          rock.y = q.y + (Y * ry * 0.94) / (dist || 1)
          e.sound.play('knock', rock.x, 0.3, 0.63)
        }
      }
      brush(rock.x, rock.y, 1, 0, Math.max(rock.w, rock.h), true)
    } else {
      const count = clamp(Math.ceil(d / 0.019), 1, 120)
      const vx = Math.cos(p.angle),
        vy = Math.sin(p.angle)
      for (let j = 1; j <= count; j++) brush(prev[0] + (dx * j) / count, prev[1] + (dy * j) / count, vx, vy)
    }
    p.brush = [p.x, p.y]
    if (Math.abs(p.x) < 1.25 && Math.abs(p.y) < 1.25)
      e.sound.play('sand', p.x, clamp(0.24 + 2.3 * d, 0.22, 0.86), rock ? 0.66 : style === 1 ? 0.84 : 1.18)
  }
  return {
    span: 3.05,
    down: (p) => stepHand(p, true),
    move: (p) => stepHand(p),
    up(p, cancel) {
      if (p.rock) {
        p.rock.picked = false
        if (!cancel) e.sound.play('knock', p.rock.x, 0.56, 0.67)
      }
    },
    get marks() {
      return touched
    },
    paint(c) {
      paint()
      c.scale(1, -1)
      ellipseShade(c, 0.04, 0.119, 1.68, 1.53, 0.59)
      const frame = grad(c, -1.25, -1.26, 1.3, 1.26, '#e7ab6b', '#9f6736', '#d59459', '#7a4825')
      for (const [r, d, fill] of [
        [1.27, 0.04, '#63371e'],
        [1.27, 0, frame],
        [1.22, 0, '#efba7b'],
        [1.204, 0, '#754326'],
        [1.175, 0.008, '#7e532e'],
      ]) {
        c.fillStyle = fill
        rounded(c, -r, -r + d, r * 2, r * 2, 0.119)
        c.fill()
      }
      c.save()
      rounded(c, -1.155, -1.155, 2.31, 2.31, 0.093)
      c.clip()
      c.drawImage(map.canvas, -1.16, -1.16, 2.32, 2.32)
      for (const rock of stones) {
        const { x, y, w, h } = rock
        ellipseShade(c, x + 0.044, -y + 0.058, w * 1.34, h * 1.26, rock.picked ? 0.49 : 0.85)
        const s = rock.picked ? 1.1 : 1
        c.drawImage(rock.rock.img, x - w * s, -y - h * s, 2 * w * s, 2 * h * s)
      }
      c.restore()
      for (const p of e.hands.values()) {
        if (p.rock || style === 2) continue
        c.save()
        c.translate(p.x, -p.y)
        c.rotate(-p.angle)
        c.fillStyle = '#6d3d24'
        for (let j = style - 2; j <= 2 - style; j++) {
          c.fillRect(-0.024, j * step - 0.011, 0.084, 0.022)
        }
        const handle = grad(c, -0.07, 0, 0, 0, '#85431b', '#ffd797', '#b06831')
        c.fillStyle = handle
        rounded(c, -0.076, -blade, 0.073, 2 * blade, 0.019)
        c.fill()
        c.fillStyle = grad(c, 0, -0.028, 0, 0.028, '#a24e18', '#ffdb99', '#9d5225')
        rounded(c, -0.446, -0.027, 0.387, 0.054, 0.023)
        c.fill()
        c.restore()
      }
    },
  }
}
