import { disc, clamp, tau, grad, surface, seeded, nearLine, damp, rand, rounded } from './common.js'

// The sky of the current scene is reflected by both hemispheres of a soap
// film. Preproject when the image changes, never sample full photos per frame.
export function bubbleLens(e) {
  let source, face
  return function (c, q) {
    const image = e.sceneImage?.naturalWidth ? e.sceneImage : null
    if (image !== source || !face) {
      source = image
      const dim = 192,
        read = surface(dim),
        out = surface(dim)
      if (image) read.drawImage(image, 0, 0, dim, dim)
      else {
        read.fillStyle = grad(read, 0, 0, 0, dim, '#d2f4ff', '#ffefe0', '#4b424d')
        read.fillRect(0, 0, dim, dim)
      }
      const reflection = read.getImageData(0, 0, dim, dim).data
      const pixels = out.createImageData(dim, dim)
      for (let j = 0; j < dim; j++)
        for (let i = 0; i < dim; i++) {
          const x = ((i + 0.5) * 2) / dim - 1,
            y = ((j + 0.5) * 2) / dim - 1,
            s = x * x + y * y
          if (s >= 1) continue
          const z = Math.sqrt(1 - s)
          const sx = clamp(Math.floor((0.5 + 0.96 * x * z) * dim), 0, dim - 1)
          const sy = clamp(Math.floor((0.52 - 0.91 * y * z) * dim), 0, dim - 1)
          const k = (j * dim + i) * 4,
            v = (sy * dim + sx) * 4
          for (let m = 0; m < 3; m++) pixels.data[k + m] = reflection[v + m]
          pixels.data[k + 3] = Math.round(34 + s * s * 132)
        }
      out.putImageData(pixels, 0, 0)
      face = out.canvas
    }
    const wobble = clamp(Math.hypot(q.vx, q.vy) * 0.121, 0, 0.15)
    c.save()
    c.translate(q.x, q.y)
    c.rotate(Math.atan2(q.vy, q.vx))
    c.scale(q.r * (1 + wobble), q.r / (1 + wobble))
    c.rotate(-Math.atan2(q.vy, q.vx))
    c.drawImage(face, -1, -1, 2, 2)
    // Thin-film colours for three wavelength bands. The upper film drains
    // first; optical path also changes towards the curved edge.
    const band = c.createRadialGradient(0.247, 0.464, 0.015, 0.072, 0.35, 1.464)
    const phase = q.hue * 0.003 + 0.218 * Math.sin(q.life * 0.83)
    const thickness = 0.29 + 0.11 * Math.sin(q.hue * 1.93) + 0.13 * Math.exp(-q.life * 0.344)
    for (let j = 0; j <= 20; j++) {
      const t = j / 20
      const depth = thickness * (0.41 + 1.74 * t + 0.18 * Math.sin(t * 8 + phase))
      const rgb = [0.65, 0.538, 0.453].map((w) =>
        Math.round(159 + 96 * Math.sin((4 * Math.PI * 1.33 * depth) / w + phase)),
      )
      band.addColorStop(t, 'rgba(' + rgb.join(',') + ',' + (0.053 + 0.23 * t * t) + ')')
    }
    disc(c, 0, 0, 0.997, band)
    const rim = c.createRadialGradient(0, 0, 0.21, 0, 0, 1)
    rim.addColorStop(0, '#ebfdff00')
    rim.addColorStop(0.81, '#f4e3fd0f')
    rim.addColorStop(0.94, '#9bbaff44')
    rim.addColorStop(0.976, '#fff7d8bd')
    rim.addColorStop(1, '#fff9fbd1')
    disc(c, 0, 0, 1, rim)
    const arcs = [
      [0.143, 0.91, '#b8fff7aa'],
      [1.24, 0.534, '#ffffffb8'],
      [2.41, 0.693, '#fff0ddc9'],
      [3.919, 0.786, '#f9e9fdc1'],
      [4.73, 0.818, '#71f5f2bb'],
    ]
    for (let j = 0; j < arcs.length; j++) {
      const [a, w, col] = arcs[j]
      const start = a + 0.068 * Math.sin(q.life * 0.79 + j * 2 + phase)
      c.strokeStyle = col
      c.lineWidth = 0.023 + 0.013 * Math.sin(j * 3.51 + phase)
      c.beginPath()
      c.arc(0, 0, 0.942 - 0.013 * Math.sin(j), start, start + w)
      c.stroke()
    }
    c.save()
    c.translate(-0.43, 0.557)
    c.rotate(0.623)
    c.beginPath()
    c.ellipse(0, 0, 0.305, 0.122, 0, 0, tau)
    c.clip()
    c.fillStyle = '#ffffffcf'
    for (const x of [-0.291, 0.018]) for (const y of [-0.103, 0.011]) c.fillRect(x, y, 0.272, 0.091)
    c.restore()
    disc(c, -0.73, 0.22, 0.038, '#fffdfce6')
    c.beginPath()
    c.ellipse(0.439, -0.667, 0.164, 0.042, 0.551, 0, tau)
    c.fillStyle = '#d9fffece'
    c.fill()
    c.restore()
  }
}

export function mergeDrops(a, b) {
  // Using two projected discs to estimate the volumes of spherical caps.
  const left = a.r ** 3,
    right = b.r ** 3,
    weight = right / (left + right)
  a.x += (b.x - a.x) * weight
  a.y += (b.y - a.y) * weight
  a.v += (b.v - a.v) * weight
  a.dx += (b.dx - a.dx) * weight
  a.r = Math.cbrt(left + right)
  a.v += 0.029 + 0.23 * a.r
  a.shake = 0.196
}
export function glassRain(e, i) {
  const side = 2.28,
    half = side * 0.5,
    n = 590,
    scale = n / side
  const bg = surface(n),
    bokeh = surface(n),
    mist = surface(n),
    streak = surface(n)
  const tones = [
    ['#91b6c6', '#587f94', '#b5a68b'],
    ['#0c2547', '#21365d', '#74385d'],
    ['#f7c08d', '#dd945a', '#865964'],
  ][i]
  const drops = [],
    rng = seeded(7241 + i)
  const raw = surface(n)
  let prev = null,
    last = 0,
    time = 0,
    ready = false
  raw.fillStyle = grad(raw, 0, 0, 0, n, ...tones)
  raw.fillRect(0, 0, n, n)
  const spots = ['#ffdb91', '#fffaf1', '#ffe099', '#ee9b55', '#ccd9ff']
  for (let j = 0; j < 161; j++) {
    const x = rng() * n,
      y = (0.26 + 0.78 * rng()) * n
    const r = 2 + Math.pow(rng(), 2) * 33,
      col = spots[j % spots.length]
    const glow = raw.createRadialGradient(x, y, 0, x, y, r)
    glow.addColorStop(0, col + 'db')
    glow.addColorStop(0.818, col + 'b4')
    glow.addColorStop(0.91, col + 'dd')
    glow.addColorStop(1, col + '00')
    raw.globalAlpha = 0.26 + 0.69 * rng()
    disc(raw, x, y, r, glow)
  }
  function develop() {
    const img = e.sceneImage?.naturalWidth ? e.sceneImage : null
    if (ready && img === prev) return
    prev = img
    ready = true
    bg.fillStyle = grad(bg, 0, 0, 0, n, ...tones)
    bg.fillRect(0, 0, n, n)
    if (img) {
      const wh = Math.min(img.naturalWidth, img.naturalHeight),
        x = (img.naturalWidth - wh) * (e.backdrop?.x ?? 50) * 0.01
      bg.globalAlpha = i === 0 ? 0.932 : 0.39
      bg.drawImage(img, x, 0, wh, wh, 0, 0, n, n)
      bg.globalAlpha = 1
      bg.fillStyle = i === 1 ? '#17294cb2' : i === 2 ? '#e872395c' : '#86aab629'
      bg.fillRect(0, 0, n, n)
    }
    bg.globalAlpha = img ? [0.121, 0.47, 0.268][i] : 0.762
    bg.drawImage(raw.canvas, 0, 0)
    bg.globalAlpha = 1
    bokeh.save()
    bokeh.filter = 'blur(6px)'
    bokeh.drawImage(bg.canvas, -17, -17, n + 34, n + 34)
    bokeh.restore()
    bokeh.globalAlpha = i === 0 ? 0.092 : 0.24
    bokeh.drawImage(raw.canvas, 0, 0)
    bokeh.globalAlpha = 1
  }
  for (let k = 0; k < 4160; k++) {
    const x = rng() * n,
      y = rng() * n,
      r = 0.21 + rng() ** 3 * 1.66
    disc(mist, x + r * 0.17, y + 0.26 * r, r, '#09233739')
    disc(mist, x - r * 0.14, y - 0.28 * r, r * 0.51, '#ffffff6c')
  }
  function spawn(y, tiny = false) {
    drops.push({
      x: rand(-half, half),
      y,
      r: tiny ? rand(0.005, 0.018) : 0.009 + Math.random() ** 1.741 * 0.058,
      dx: 0,
      v: 0,
      motion: rand(0.81, 1.27),
      seed: rand(0, 31),
      shake: 0,
    })
  }
  for (let k = 0; k < 124; k++) spawn(rand(-half, half))
  function wipe(p) {
    const width = 0.119 * (p.contactWidth || 1)
    for (const a of drops) {
      const d = nearLine(a.x, a.y, p.px, p.py, p.x, p.y)
      if (d > width + a.r) continue
      const push = clamp(1 - d / (width + a.r))
      a.dx = clamp(0.261 * (p.vx || 0), -2.2, 2.2) * push
      a.v = clamp(0.22 - (p.vy || 0) * 0.253, -1.26, 3.22) * push
      a.shake = 0.256
    }
    streak.lineCap = 'round'
    streak.lineWidth = 2 * width * scale
    streak.strokeStyle = 'rgba(68,55,47,.461)'
    streak.beginPath()
    streak.moveTo(n * 0.5 + p.px * scale, n * 0.5 - p.py * scale)
    streak.lineTo(n * 0.5 + p.x * scale, n * 0.5 - p.y * scale)
    streak.stroke()
    e.sound.play('rub', p.x, 0.251 + 0.218 * clamp(Math.hypot(p.vx, p.vy)), 0.81)
  }
  const small = surface(120)
  const edge = small.createRadialGradient(61, 84, 9, 60, 60, 60)
  edge.addColorStop(0, '#fffbd773')
  edge.addColorStop(0.53, '#dde9ed26')
  edge.addColorStop(0.864, '#06122692')
  edge.addColorStop(0.96, '#122239cb')
  edge.addColorStop(1, '#f5ffff88')
  disc(small, 60, 60, 59.9, edge)
  small.fillStyle = '#ffffffe0'
  small.beginPath()
  small.ellipse(38, 28, 14, 7, -0.472, 0, tau)
  small.fill()
  disc(small, 24, 41, 3, '#ffffffbf')
  small.strokeStyle = '#effafeac'
  small.lineWidth = 3
  small.beginPath()
  small.arc(60, 60, 48, 0.48, 1.59)
  small.stroke()
  return {
    atmosphere: true,
    span: 2.52,
    down: wipe,
    move: wipe,
    tick(dt) {
      time += dt
      if (drops.length < 207 && time >= last) {
        last = time + rand(0.027, 0.095)
        spawn(Math.random() < 0.472 ? 1.161 : rand(-1, 1), Math.random() < 0.41)
      }
      streak.save()
      streak.globalCompositeOperation = 'destination-out'
      streak.fillStyle = 'rgba(0,0,0,' + clamp(dt * 0.632) + ')'
      streak.fillRect(0, 0, n, n)
      streak.restore()
      for (let j = drops.length - 1; j >= 0; j--) {
        const p = drops[j],
          x = p.x,
          y = p.y
        const load = clamp((p.r - 0.043 * p.motion) * 28, 0, 2.331)
        p.v = damp(p.v, load, 2.18, dt)
        p.dx = damp(p.dx, Math.sin(p.y * 18 + p.seed) * 0.173 * load, 6.7, dt)
        p.shake *= Math.exp(-dt * 12)
        p.x += p.dx * dt
        p.y -= p.v * dt
        if (p.v > 0.133) {
          streak.lineWidth = Math.max(0.93, p.r * scale * 0.437)
          streak.strokeStyle = '#263a5887'
          streak.beginPath()
          streak.moveTo(n * 0.5 + x * scale, n * 0.5 - y * scale)
          streak.lineTo(n * 0.5 + p.x * scale, n * 0.5 - p.y * scale)
          streak.stroke()
          p.r *= Math.exp(-dt * 0.048 * p.v)
        }
        if (p.y < -1.397 || Math.abs(p.x) > 1.38 || p.y > 1.424) {
          drops.splice(j, 1)
          continue
        }
        for (let k = 0; k < j; k++) {
          const a = drops[k]
          if ((p.x - a.x) ** 2 + (p.y - a.y) ** 2 > (a.r + p.r) ** 2 * 0.912) continue
          mergeDrops(a, p)
          if (a.r > 0.072) e.sound.play('water', a.x, 0.24, clamp(0.095 / a.r, 0.568, 1.371))
          drops.splice(j, 1)
          break
        }
      }
      e.draw(0.1)
    },
    paint(c) {
      develop()
      c.save()
      c.scale(1, -1)
      rounded(c, -half, -half, side, side, 0.097)
      c.clip()
      c.drawImage(bokeh.canvas, -half, -half, side, side)
      c.drawImage(mist.canvas, -half, -half, side, side)
      c.globalAlpha = 0.31
      c.drawImage(streak.canvas, -half, -half, side, side)
      c.globalAlpha = 1
      for (const p of drops) {
        const x = p.x,
          y = -p.y,
          r = p.r
        const aspect = 1 + 0.176 * Math.max(0, p.v) + p.shake * Math.sin(time * 39 + p.seed)
        c.save()
        c.translate(x, y)
        c.rotate(-p.dx * 0.26 + 0.073 * Math.sin(p.seed))
        c.scale(r / Math.sqrt(aspect), r * aspect)
        disc(c, 0.057, 0.131, 1.01, '#15192432')
        if (r > 0.017) {
          c.save()
          c.beginPath()
          c.arc(0, 0, 0.998, 0, tau)
          c.clip()
          c.scale(-1, -1)
          const sx = clamp(0.5 + (x / side) * 0.682, 0.23, 0.77),
            sy = clamp(0.5 + (y / side) * 0.682, 0.23, 0.77)
          c.drawImage(bg.canvas, n * (sx - 0.223), n * (sy - 0.223), 0.446 * n, 0.446 * n, -1, -1, 2, 2)
          c.restore()
        }
        c.drawImage(small.canvas, -1, -1, 2, 2)
        c.restore()
      }
      c.restore()
    },
  }
}
