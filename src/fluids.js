import { surface, clamp, mix, rand, seeded, tau, disc, grad } from './common.js'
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
import { koi, lily, gravel, shoal, swim } from './koi.js'
export function pond(e, variant) {
  const n = e.prefs.quality === 1 || innerWidth < 600 ? 326 : e.prefs.quality === 2 ? 520 : 420,
    ctx = Object.assign(document.createElement('canvas'), { width: n, height: n }).getContext('2d', {
      willReadFrequently: true,
    }),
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
  const fish = shoal(variant === 0 ? 4 : variant === 1 ? 0 : 3)
  const disturbance = []
  gravel(back, n, variant)
  const sky = surface(n)
  let capture = null,
    reflection
  function refresh() {
    const photo = e.sceneImage?.naturalWidth ? e.sceneImage : null
    if (capture === photo && reflection) return
    capture = photo
    sky.fillStyle = grad(sky, 0, 0, n, n, '#c0dfe2', '#eff3e4', '#36575a')
    sky.fillRect(0, 0, n, n)
    if (photo) {
      sky.save()
      sky.translate(0, n)
      sky.scale(1, -1)
      sky.drawImage(
        photo,
        0,
        0,
        photo.naturalWidth,
        photo.naturalHeight * (e.backdrop?.edge || 0.76),
        0,
        0,
        n,
        n,
      )
      sky.restore()
    }
    sky.save()
    sky.translate(n * 0.259, n * 0.333)
    sky.rotate(-0.394)
    sky.fillStyle = '#f4ffffbc'
    for (let m = -1; m <= 1; m++)
      for (let h = -1; h <= 0; h++) sky.fillRect(n * m * 0.071, n * h * 0.091, n * 0.066, n * 0.086)
    sky.restore()
    reflection = sky.getImageData(0, 0, n, n).data
  }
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
    disturbance.push({ x: p.x, y: -p.y, age: 0 })
    poke(p.x, p.y, -2.69 * (p.contactWidth || 1))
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
        const count = Math.ceil(Math.min(9, a / 0.042))
        for (let j = 1; j <= count; j++)
          poke(mix(p.px, p.x, j / count), mix(p.py, p.y, j / count), -Math.min(0.61, (a * 10.41) / count))
        if (!disturbance.length || disturbance[disturbance.length - 1].age > 0.077)
          disturbance.push({ x: p.x, y: -p.y, age: 0 })
        s.play('flow', p.x, clamp(0.35 + a * 3, 0.32, 0.82), rand(0.88, 1.14))
      }
    },
    paint(c, dt) {
      e.draw(0.09)
      time += dt
      acc += (dt * n) / 352
      if (variant === 2 && Math.random() < dt * 5.2) poke(rand(-0.93, 0.93), rand(-0.93, 0.93), -1.91)
      while (acc >= 1 / 100) {
        step()
        acc -= 1 / 100
      }
      ctx.drawImage(back.canvas, 0, 0)
      ctx.save()
      ctx.translate(n / 2, n / 2)
      ctx.scale(n / 2.17, n / 2.17)
      for (let j = disturbance.length - 1; j >= 0; j--) {
        disturbance[j].age += dt
        if (disturbance[j].age > 1) disturbance.splice(j, 1)
      }
      for (const [k, f] of fish.entries()) {
        swim(fish, k, time, dt, disturbance)
        if (Math.sin(f.phase * 2) > 0.921) {
          const strength = (0.016 + 0.064 * f.flee) * dt * 60
          poke(f.x - 0.223 * Math.cos(f.a), -f.y + 0.223 * Math.sin(f.a), strength)
        }
        koi(ctx, f, k)
      }
      if (variant !== 1)
        for (let m = 0; m < 4; m++) {
          const a = 2.49 + m * 0.309,
            dist = 0.88 + 0.046 * Math.sin(0.417 * time + m)
          lily(ctx, dist * Math.cos(a), dist * Math.sin(a), 0.16 - 0.023 * m, m)
        }
      ctx.restore()
      refresh()
      const bg = ctx.getImageData(0, 0, n, n).data
      const gain = variant === 2 ? 0.124 : 0.203
      for (let y = 1; y < n - 1; y++)
        for (let x = 1, j = y * n + 1; x < n - 1; x++, j++) {
          if ((x - n * 0.5) ** 2 + (y - n * 0.5) ** 2 > n * n * 0.251) continue
          const dx = h[j + 1] - h[j - 1],
            dy = h[j + n] - h[j - n]
          // Refraction, reflected sky and the narrow highlight of the sun
          // are all evaluated from the same travelling wave normal.
          const offset =
            (clamp((x + dx * 23 + 0.5) | 0, 0, n - 1) + clamp((y + dy * 23 + 0.5) | 0, 0, n - 1) * n) * 4
          const ref =
            (clamp((x - dx * 91 + 0.5) | 0, 0, n - 1) + clamp((y - dy * 91 + 0.5) | 0, 0, n - 1) * n) * 4
          const bend = 4 * h[j] - h[j + 1] - h[j - 1] - h[j + n] - h[j - n]
          const focus = clamp(1 + 1.27 * bend, 0.671, 1.439)
          const absorb = clamp(gain + (dx * dx + dy * dy) * 0.57, 0.09, 0.693)
          const spec = 1 / (1 + 166 * ((dx + 0.157) ** 2 + (dy + 0.113) ** 2))
          const glint = spec * spec * 171 + clamp((dx + dy) * 82, -31, 68)
          const under = focus * (1 - absorb)
          buf[4 * j] = bg[offset] * under + reflection[ref] * absorb + glint
          buf[4 * j + 1] = bg[offset + 1] * under + reflection[ref + 1] * absorb + glint
          buf[4 * j + 2] = bg[offset + 2] * under + reflection[ref + 2] * absorb + glint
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
