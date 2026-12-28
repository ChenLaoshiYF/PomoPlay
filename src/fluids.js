import { surface, clamp, mix, rand, seeded, tau, disc, grad, rounded } from './common.js'
function ellipse(c, x, y, rx, ry, a, fill) {
  c.beginPath()
  c.ellipse(x, y, rx, ry, a, 0, tau)
  c.fillStyle = fill
  c.fill()
}
function bowl(c, r, cl1, cl2) {
  c.save()
  c.scale(1, -1)
  c.shadowColor = '#38211f55'
  c.shadowBlur = 26
  c.shadowOffsetY = 13
  disc(c, 0, 0, r + 0.06, grad(c, -0.8, -0.7, 0.65, 0.85, cl1, cl2))
  c.shadowColor = 'transparent'
  disc(c, 0, 0, r + 0.04, grad(c, -0.7, -0.65, 0.73, 0.86, cl2, cl1))
  c.restore()
}
function koi(c, x, y, a, time, scale, k) {
  c.save()
  c.translate(x, y)
  c.rotate(a)
  c.scale(scale, scale)
  const col = ['#ed4e27', '#ff9c16', '#32485d', '#e5522e'][k % 4]
  const white = k % 3 === 1 ? '#ffd071' : '#fff9e9'
  const curve = (t) => 0.025 * Math.sin(t * 7 - time * 4) * t
  for (const d of [1, -1]) {
    ellipse(
      c,
      -0.305,
      d * 0.025 + curve(1),
      0.087,
      0.022,
      -0.62 * d + Math.sin(time * 4) * 0.28,
      white + 'ca',
    )
    ellipse(c, -0.03, d * 0.071, 0.055, 0.025, -0.53 * d, white + 'c5')
  }
  for (let j = 18; j >= 0; j--) {
    const t = j / 18,
      body = (1 - t ** 1.26) * 0.066 + 0.009
    ellipse(c, 0.065 - t * 0.35, curve(t), 0.034 + 0.032 * (1 - t), body, 0, white)
  }
  ellipse(c, -0.04, -0.01, 0.063, 0.048, -0.22, col)
  ellipse(c, -0.15, curve(0.6) + 0.004, 0.036, 0.032, 0.2, col)
  ellipse(c, 0.074, 0, 0.047, 0.056, 0.26, col)
  ellipse(c, -0.06, 0, 0.058, 0.007, 0.08, '#ffffff93')
  for (const d of [1, -1]) {
    disc(c, 0.089, d * 0.046, 0.009, '#231d24')
    disc(c, 0.091, d * 0.048, 0.003, 'white')
  }
  c.restore()
}
export function pond(e, variant) {
  const n = 352,
    ctx = surface(n),
    back = surface(n),
    out = surface(n),
    img = out.createImageData(n, n),
    buf = img.data
  const rng = seeded(663),
    s = e.sound
  let h = new Float32Array(n * n),
    prev = h.slice(),
    time = 0.1,
    acc = 0
  const hues = [
    ['#357b77', '#98cec1', '#365653'],
    ['#2776ad', '#8ee2f1', '#42708a'],
    ['#223353', '#596499', '#242f54'],
  ][variant]
  back.fillStyle = grad(back, 0, 0, n, n, ...hues)
  back.fillRect(0, 0, n, n)
  for (let j = 0; j < 215; j++) {
    const x = rng() * n,
      y = rng() * n,
      r = 4 + rng() ** 2 * 32
    const grd = back.createRadialGradient(x - r * 0.3, y - r * 0.3, 0.2, x, y, r)
    grd.addColorStop(0, '#ceedcc48')
    grd.addColorStop(0.78, '#32777925')
    grd.addColorStop(1, '#12172f12')
    ellipse(back, x, y, r, r * 0.72, rng() * 3, grd)
  }
  const fish = Array.from({ length: variant === 0 ? 4 : variant === 1 ? 0 : 3 }, (_, k) => ({
    angle: (k * tau) / 4,
    r: 0.35 + 0.134 * k,
    speed: (k % 2 ? -1 : 1) * (0.19 + 0.021 * k),
  }))
  function poke(x, y, f) {
    const xx = Math.round((x / 2.17 + 0.5) * n),
      yy = Math.round((0.5 - y / 2.17) * n)
    if (Math.hypot(x, y) > 1.095) return
    for (let b = -10; b <= 10; b++)
      for (let a = -10; a <= 10; a++) {
        if (xx + a <= 0 || yy + b <= 0 || xx + a >= n - 1 || yy + b >= n - 1) continue
        const k = xx + a + (yy + b) * n
        h[k] += Math.exp(-0.057 * (a * a + b * b)) * f
      }
  }
  function step() {
    for (let y = 1; y < n - 1; y++)
      for (let x = 1, j = y * n + 1; x < n - 1; x++, j++) {
        const lap = h[j + 1] + h[j - 1] + h[j - n] + h[j + n] - 4 * h[j]
        prev[j] = (h[j] + (h[j] - prev[j]) * 0.972 + lap * 0.465) * 0.999
        if ((x - n / 2) ** 2 + (y - n / 2) ** 2 > (n * 0.497) ** 2) prev[j] = 0
      }
    const t = prev
    prev = h
    h = t
  }
  function ripple(p) {
    if (Math.hypot(p.x, p.y) > 1.12) return
    poke(p.x, p.y, -2.45)
    s.play('water', p.x, 0.88, rand(0.8, 1.26))
  }
  poke(-0.18, 0.2, -3)
  for (let k = 0; k < 18; k++) step()
  return {
    span: 2.58,
    atmosphere: true,
    down: ripple,
    move(p) {
      const a = Math.hypot(p.x - p.px, p.y - p.py)
      if (a > 0.007) {
        poke(p.x, p.y, -Math.min(0.83, a * 8))
        s.play('flow', p.x, clamp(0.35 + a * 3, 0.32, 0.82), rand(0.88, 1.14))
      }
    },
    paint(c, dt) {
      e.draw(0.09)
      time += dt
      acc += dt
      if (variant === 2 && Math.random() < dt * 5.2) poke(rand(-0.93, 0.93), rand(-0.93, 0.93), -1.91)
      while (acc >= 1 / 100) {
        step()
        acc -= 1 / 100
      }
      ctx.drawImage(back.canvas, 0, 0)
      ctx.save()
      ctx.translate(n / 2, n / 2)
      ctx.scale(n / 2.17, n / 2.17)
      for (const [k, f] of fish.entries()) {
        f.angle += dt * f.speed
        const t = f.angle,
          r = f.r + Math.sin(time * 0.72 + k) * 0.057,
          x = r * Math.cos(t),
          y = r * Math.sin(t)
        koi(ctx, x, y, t + Math.sign(f.speed) * 1.55, time + k, 1.07 - k * 0.06, k)
      }
      for (let i = 0; i < 3; i++) {
        const a = 2.58 + i * 0.29
        ctx.beginPath()
        ctx.moveTo(0.88 * Math.cos(a), 0.88 * Math.sin(a))
        ctx.arc(0.88 * Math.cos(a), 0.88 * Math.sin(a), 0.153 - i * 0.018, a + 0.18, a + tau - 0.25)
        ctx.closePath()
        ctx.fillStyle = ['#639456', '#99b654', '#689748'][i]
        ctx.fill()
      }
      ctx.restore()
      const bg = ctx.getImageData(0, 0, n, n).data
      for (let y = 1; y < n - 1; y++)
        for (let x = 1, j = y * n + 1; x < n - 1; x++, j++) {
          const dx = h[j + 1] - h[j - 1],
            dy = h[j + n] - h[j - n]
          const offset = (clamp((x + dx * 16) | 0, 0, n - 1) + clamp((y + dy * 16) | 0, 0, n - 1) * n) * 4
          const effect = clamp((dx + dy) * 96, -54, 112) + Math.max(0, h[j] * 16)
          buf[4 * j] = bg[offset] + effect
          buf[4 * j + 1] = bg[offset + 1] + effect
          buf[4 * j + 2] = bg[offset + 2] + effect
          buf[4 * j + 3] = 255
        }
      out.putImageData(img, 0, 0)
      bowl(c, 1.09, '#fffdf2', '#788d82')
      c.save()
      c.scale(1, -1)
      c.beginPath()
      c.arc(0, 0, 1.079, 0, tau)
      c.clip()
      c.drawImage(out.canvas, -1.085, -1.085, 2.17, 2.17)
      const g = c.createRadialGradient(0, 0, 0.81, 0, 0, 1.09)
      g.addColorStop(0, '#22403d00')
      g.addColorStop(0.87, '#152c463b')
      g.addColorStop(1, '#12303e8c')
      disc(c, 0, 0, 1.1, g)
      c.strokeStyle = '#faffffab'
      c.lineWidth = 0.012
      c.beginPath()
      c.arc(0, 0, 1.052, 3.22, 4.31)
      c.stroke()
      c.restore()
    },
  }
}
// Semi-Lagrangian dye transport, vorticity confinement and pressure projection.
export function ink(e, v) {
  let W,
    H,
    n,
    ctx,
    img,
    u,
    w,
    u0,
    w0,
    r,
    g,
    b,
    r0,
    g0,
    b0,
    div,
    p,
    q,
    curl,
    life = 8,
    hue = 0
  const pal = [
    [
      [0.04, 0.85, 1],
      [0.62, 0.11, 1],
      [1, 0.13, 0.46],
      [0.11, 0.29, 1],
    ],
    [
      [1, 0.15, 0.04],
      [1, 0.44, 0.06],
      [0.74, 0.08, 0.15],
      [1, 0.72, 0.13],
    ],
    [
      [0.05, 0.95, 0.51],
      [0.03, 0.71, 1],
      [0.33, 1, 0.89],
      [0.49, 0.27, 1],
    ],
  ][v]
  function splat(x, y, dx, dy, color, f = 1) {
    const X = ((x / e.halfW) * 0.5 + 0.5) * W,
      Y = (0.5 - (y / e.halfH) * 0.5) * H
    const rad = Math.max(3, Math.min(W, H) * 0.039 * f)
    for (let j = Math.max(1, Math.floor(Y - 2.5 * rad)); j < Math.min(H - 1, Y + 2.5 * rad); j++)
      for (let i = Math.max(1, Math.floor(X - 2.5 * rad)); i < Math.min(W - 1, X + 2.5 * rad); i++) {
        const a = j * W + i,
          k = Math.exp(-((X - i) ** 2 + (Y - j) ** 2) / (rad * rad))
        u[a] += dx * k
        w[a] -= dy * k
        r[a] += k * color[0]
        g[a] += k * color[1]
        b[a] += k * color[2]
      }
    life = 7
  }
  function reset() {
    const z = 125 / Math.min(e.w, e.h)
    W = clamp(Math.round(e.w * z), 80, 300)
    H = clamp(Math.round(e.h * z), 80, 300)
    n = W * H
    ctx = surface(W, H)
    img = ctx.createImageData(W, H)
    ;[u, w, u0, w0, r, g, b, r0, g0, b0, div, p, q, curl] = Array.from(
      { length: 14 },
      () => new Float32Array(n),
    )
    for (let j = 0; j < 15; j++) {
      const a = (j * tau) / 15
      splat(
        0.59 * Math.cos(a),
        0.59 * Math.sin(a),
        -2 * Math.sin(a) - 0.46,
        2 * Math.cos(a),
        pal[j % 4],
        1.36,
      )
    }
  }
  function sample(a, j, s, t) {
    return mix(mix(a[j], a[j + 1], s), mix(a[j + W], a[j + W + 1], s), t)
  }
  function step(dt) {
    const d = Math.min(dt * 60, 1.55),
      fade = Math.exp(-dt * 0.44)
    for (let y = 1; y < H - 1; y++)
      for (let x = 1, j = y * W + 1; x < W - 1; x++, j++) {
        const X = clamp(x - d * u[j], 0.4, W - 1.4),
          Y = clamp(y - d * w[j], 0.4, H - 1.4),
          idx = (X | 0) + W * (Y | 0),
          s = X % 1,
          t = Y % 1
        u0[j] = sample(u, idx, s, t) * 0.988
        w0[j] = sample(w, idx, s, t) * 0.988
        r0[j] = sample(r, idx, s, t) * fade
        g0[j] = sample(g, idx, s, t) * fade
        b0[j] = sample(b, idx, s, t) * fade
      }
    ;[r, g, b, r0, g0, b0] = [r0, g0, b0, r, g, b]
    for (let j = W + 1; j < n - W - 1; j++) curl[j] = 0.5 * (w0[j + 1] - w0[j - 1] - u0[j + W] + u0[j - W])
    for (let y = 1; y < H - 1; y++)
      for (let x = 1, j = y * W + 1; x < W - 1; x++, j++) {
        const fx = Math.abs(curl[j + 1]) - Math.abs(curl[j - 1]),
          fy = Math.abs(curl[j + W]) - Math.abs(curl[j - W])
        const s = (0.26 * d * curl[j]) / (Math.sqrt(fx * fx + fy * fy) + 0.001)
        u0[j] += s * fy
        w0[j] -= s * fx
        div[j] = -0.5 * (u0[j + 1] - u0[j - 1] + w0[j + W] - w0[j - W])
        p[j] *= 0.65
      }
    for (let k = 0; k < 10; k++) {
      for (let j = W + 1; j < n - W - 1; j++)
        q[j] = 0.25 * (div[j] + p[j + 1] + p[j - 1] + p[j + W] + p[j - W])
      const tmp = p
      p = q
      q = tmp
    }
    for (let y = 1; y < H - 1; y++)
      for (let x = 1, j = y * W + 1; x < W - 1; x++, j++) {
        u[j] = clamp(u0[j] - 0.5 * (p[j + 1] - p[j - 1]), -6, 6)
        w[j] = clamp(w0[j] - 0.5 * (p[j + W] - p[j - W]), -6, 6)
      }
  }
  function paint(c, dt) {
    if (!ctx) reset()
    if (life > 0) {
      life -= dt
      e.draw(0.1)
      step(dt)
    }
    const a = img.data
    for (let j = 0; j < n; j++) {
      const f = 1 / (1 + 0.47 * (r[j] + g[j] + b[j]))
      a[4 * j] = 560 * r[j] * f
      a[4 * j + 1] = 520 * g[j] * f
      a[4 * j + 2] = 560 * b[j] * f
      a[4 * j + 3] = clamp((r[j] + g[j] + b[j]) * 590, 0, 255)
    }
    ctx.putImageData(img, 0, 0)
    c.scale(1, -1)
    c.globalCompositeOperation = 'lighter'
    c.drawImage(ctx.canvas, -e.halfW, -e.halfH, e.halfW * 2, e.halfH * 2)
  }
  return {
    atmosphere: true,
    resize: reset,
    down(t) {
      t.color = pal[hue++ % 4]
      splat(t.x, t.y, rand(-1, 1), rand(-1, 1), t.color, 1.34)
      e.sound.play('water', t.x, 0.64)
    },
    move(t) {
      splat(t.x, t.y, clamp(t.vx, -5, 5), clamp(t.vy, -5, 5), t.color || pal[0])
      e.sound.play('flow', t.x, 0.46, 1.09)
    },
    tick(dt) {
      if (life <= 0) {
        splat(rand(-0.45, 0.45), rand(-0.45, 0.45), rand(-2, 2), rand(-2, 2), pal[hue++ % 4], 1.8)
      }
    },
    paint,
    thumbnail() {
      for (let j = 0; j < 15; j++) step(0.017)
    },
  }
}
export function garden(e, i) {
  const n = 512,
    s = surface(n),
    img = s.createImageData(n, n),
    m = new Float32Array(n * n),
    f = m.slice(),
    rng = seeded()
  let dirty = true
  const stones = [
    [-0.525, 0.29, 0.206, 0.153, -0.45],
    [0.53, -0.44, 0.168, 0.116, 0.4],
    [0.24, -0.636, 0.131, 0.081, -0.27],
  ]
  const pal = [
    [235, 202, 152],
    [217, 218, 219],
    [185, 144, 114],
  ][i]
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const j = x + n * y
      f[j] = rng() - 0.5
      m[j] = 0.24 * Math.sin((x * 0.018 + Math.cos(y * 0.012) * 0.57) * 18)
    }
  function rake(a, b, x, y) {
    const d = Math.hypot(a - x, b - y),
      k = Math.max(1, Math.ceil(d * 160)),
      r = [0.134, 0.063, 0.209][i]
    for (let z = 0; z <= k; z++) {
      const t = z / k,
        xx = mix(a, x, t),
        yy = mix(b, y, t)
      if (stones.some(([u, v, rx, ry]) => Math.hypot((xx - u) / rx, (yy - v) / ry) < 0.81)) continue
      const X = (xx / 2.16 + 0.5) * n,
        Y = (0.5 - yy / 2.16) * n,
        R = (n * r) / 2.16
      for (let j = Math.max(1, Math.floor(Y - R)); j < Math.min(n - 1, Y + R); j++)
        for (let q = Math.max(1, Math.floor(X - R)); q < Math.min(n - 1, X + R); q++) {
          const h = Math.hypot(q - X, j - Y) / R
          if (h >= 1) continue
          const u = j * n + q,
            brush = i === 1 ? -1.33 + 1.65 * h * h : Math.cos(h * Math.PI * (i === 2 ? 10 : 6)) * 0.71
          const v = i === 1 ? brush : brush - 0.31
          m[u] = mix(m[u], v, Math.min(0.79, (1 - h) * 4))
        }
    }
    dirty = true
  }
  function paint(c) {
    if (dirty) {
      const a = img.data
      for (let j = n + 1; j < n * n - n - 1; j++) {
        const lum = (m[j - 1] - m[j + 1] + m[j - n] - m[j + n]) * 18 + f[j] * 40 + 5 * m[j]
        for (let k = 0; k < 3; k++) a[j * 4 + k] = pal[k] + lum
        a[j * 4 + 3] = 255
      }
      s.putImageData(img, 0, 0)
      dirty = false
    }
    c.save()
    c.shadowColor = '#7354345e'
    c.shadowBlur = 22
    c.shadowOffsetY = 11
    rounded(c, -1.143, -1.143, 2.286, 2.286, i === 1 ? 0.168 : 1.143)
    c.fillStyle = grad(c, -1, 0.84, 1, -1, '#d9a466', '#825234', '#b28563')
    c.fill()
    c.restore()
    c.save()
    c.scale(1, -1)
    rounded(c, -1.082, -1.082, 2.164, 2.164, i === 1 ? 0.111 : 1.082)
    c.clip()
    c.drawImage(s.canvas, -1.08, -1.08, 2.16, 2.16)
    c.restore()
    for (const [x, y, rx, ry, a] of stones) {
      c.save()
      c.shadowColor = '#1b1b1a8e'
      c.shadowBlur = 13
      c.shadowOffsetY = 8
      c.shadowOffsetX = 5
      const g = c.createRadialGradient(x - rx * 0.39, y + ry * 0.47, 0.01, x, y, rx)
      g.addColorStop(0, '#a29b8c')
      g.addColorStop(0.57, '#635f59')
      g.addColorStop(1, '#373533')
      ellipse(c, x, y, rx, ry, a, g)
      c.restore()
    }
  }
  let turn = 0
  function touch(p) {
    const cs = Math.cos(turn),
      sn = Math.sin(turn)
    const x = cs * p.x + sn * p.y,
      y = -sn * p.x + cs * p.y
    if (!p.trace || Math.hypot(p.trace[0] - x, p.trace[1] - y) > 0.002) {
      rake(...(p.trace || [x, y]), x, y)
      p.trace = [x, y]
      if (Math.hypot(x, y) < 1.13) e.sound.play('sand', p.x, 0.62, 0.974)
    }
  }
  for (let j = 0; j < 65; j++) {
    const a = j * 0.067
    rake(
      -0.525 + 0.37 * Math.cos(a),
      0.29 + 0.34 * Math.sin(a),
      -0.525 + 0.37 * Math.cos(a + 0.067),
      0.29 + 0.34 * Math.sin(a + 0.067),
    )
  }
  return {
    span: 2.72,
    paint(c) {
      c.rotate(turn)
      paint(c)
    },
    down: touch,
    move: touch,
    tick(dt) {
      if (i === 1 || !e.hands.size) return
      turn += dt * (i === 0 ? -1.82 : 1.31)
      for (const p of e.hands.values()) touch(p)
    },
    thumbnail() {
      for (let k = 0; k < 270; k++) {
        const a = k * 0.112,
          d = 0.061 + a * 0.028
        rake(d * Math.cos(a), d * Math.sin(a), d * Math.cos(a + 0.112), d * Math.sin(a + 0.112))
      }
    },
  }
}
