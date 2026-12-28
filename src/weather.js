import { clamp, seeded, rand, tau, grad, surface, disc, rounded, damp } from './common.js'

function oval(c, x, y, w, h, fill, angle = 0) {
  c.beginPath()
  c.ellipse(x, y, w, h, angle, 0, tau)
  c.fillStyle = fill
  c.fill()
}
function polygon(c, col, ...points) {
  c.fillStyle = col
  c.beginPath()
  for (let i = 0; i < points.length; i += 2) c.lineTo(points[i], points[i + 1])
  c.closePath()
  c.fill()
}
function drop(c, x, y, r, amount) {
  c.save()
  c.translate(x, y)
  c.scale(r, r * (1 + amount))
  const g = c.createRadialGradient(-0.14, 0.35, 0.14, 0, 0, 1)
  g.addColorStop(0, '#ffffff48')
  g.addColorStop(0.68, '#dbe6ef13')
  g.addColorStop(0.95, '#3045585e')
  g.addColorStop(1, '#e2f8ffd0')
  disc(c, 0.08, 0.15, 1, '#18324035')
  disc(c, 0, 0, 1, g)
  oval(c, -0.32, -0.53, 0.29, 0.13, '#ffffffcd', -0.4)
  oval(c, 0.37, 0.58, 0.28, 0.085, '#f2ffffa6', -0.56)
  c.restore()
}

export function steamedGlass(e, i) {
  e.sound.prime(2)
  const rng = seeded(462 + i)
  let veil,
    pane,
    w,
    h,
    scale,
    tail = [],
    since = 0,
    acted = false,
    preview = false
  function lay() {
    scale = Math.min(390, 1260 / (Math.max(e.halfW, e.halfH) * 2), e.u * 1.35)
    w = Math.ceil(scale * e.halfW * 2)
    h = Math.ceil(scale * e.halfH * 2)
    pane = surface(w, h)
    veil = surface(w, h)
    const c = pane
    const tones = [
      ['#d1e0edc7', '#dce8e5d6', '#8aa5a8c4'],
      ['#b9d5e2ee', '#f2fbffcf', '#a0bbc9e4'],
      ['#91aaafce', '#bed6c2bf', '#86939bd9'],
    ][i]
    c.fillStyle = grad(c, 0, 0, w * 0.43, h, ...tones)
    c.fillRect(0, 0, w, h)
    const noise = c.getImageData(0, 0, w, h)
    for (let j = 0; j < noise.data.length; j += 4) {
      const d = 23 * (rng() - 0.5)
      noise.data[j] += d
      noise.data[j + 1] += d
      noise.data[j + 2] += d
      noise.data[j + 3] += d
    }
    c.putImageData(noise, 0, 0)
    for (let j = 0; j < w * h * 0.00125; j++)
      drop(c, rng() * w, rng() * h, (0.002 + 0.018 * rng() ** 5) * scale, rng() * 0.39)
    if (i === 1) {
      function frost(x, y, a, l, d) {
        c.strokeStyle = d > 1 ? '#effeffad' : '#faffff89'
        c.lineWidth = 0.4 + d * 0.34
        const dx = Math.cos(a) * l,
          dy = Math.sin(a) * l
        c.beginPath()
        c.moveTo(x, y)
        c.lineTo(x + dx, y + dy)
        c.stroke()
        if (d < 1) return
        for (const k of [-1, 1])
          for (const f of [0.31, 0.65]) frost(x + f * dx, y + f * dy, a + k * 1.02, l * 0.34, d - 1)
      }
      for (let n = 0; n < 42; n++) {
        const x = rng() * w,
          y = rng() * h,
          r = scale * (0.047 + rng() * 0.096)
        for (let k = 0; k < 6; k++) frost(x, y, (Math.PI * k) / 3, r, 2)
      }
    }
    if (i === 2)
      for (let k = 0; k < 174; k++) {
        const x = rng() * w,
          y = rng() * h,
          r = scale * (0.02 + 0.065 * rng() ** 2)
        c.strokeStyle = '#f6ffff8d'
        c.lineWidth = 1.3
        c.beginPath()
        c.arc(x, y, r, 0, tau)
        c.stroke()
        oval(c, x - r * 0.46, y - r * 0.6, r * 0.26, 0.08 * r, '#fff9', -0.62)
      }
    veil.drawImage(c.canvas, 0, 0)
    tail = []
    since = 0
    acted = false
  }
  function stroke(x, y, u, v, r, opacity = 1) {
    const c = veil
    c.save()
    c.globalCompositeOperation = 'destination-out'
    c.globalAlpha = opacity
    c.lineWidth = r * 2
    c.lineCap = 'round'
    c.beginPath()
    c.moveTo(x, y)
    c.lineTo(u + 0.002, v + 0.002)
    c.stroke()
    c.restore()
  }
  function touch(p) {
    if (!veil) return
    const a = p.glass || [p.x, p.y]
    const x = w * 0.5 + a[0] * scale,
      y = h * 0.5 - a[1] * scale,
      u = w * 0.5 + p.x * scale,
      v = h * 0.5 - p.y * scale
    const r = scale * (i === 2 ? 0.197 : i === 1 ? 0.102 : 0.079) * (p.pen ? 0.68 + p.pressure : 0.995)
    stroke(x, y, u, v, r * 1.18, 0.32)
    stroke(x, y, u, v, r)
    if (i === 2) {
      for (let k = 0; k < 6; k++)
        stroke(x - r * 0.88, y + r * (k - 2) * 0.06, u + r * 0.89, v + r * (k - 2) * 0.06, r * 0.34)
    }
    const d = Math.hypot(x - u, y - v)
    if (!p.glass || d > scale * 0.008) {
      if (!preview) {
        e.sound.play(
          i === 1 ? 'scrub' : i === 2 ? 'wipe' : 'suds',
          p.x,
          clamp(0.25 + d / scale, 0.27, 0.74),
          0.8 + clamp(d / scale) * 0.43,
        )
        if (!p.glass) e.sound.buzz(1)
      }
      if ((!p.glass || rng() < 0.47) && tail.length < 68)
        tail.push({
          x: u + rand(-r * 0.86, r * 0.86),
          y: v + r * 0.86,
          r: r * (0.076 + rng() * 0.174),
          age: 0,
          speed: 0,
        })
    }
    p.glass = [p.x, p.y]
    since = 0
    acted = true
  }
  return {
    span: 2.86,
    windowView: true,
    resize: lay,
    down: touch,
    move: touch,
    thumbnail() {
      preview = true
      const p = {}
      for (let k = 0; k <= 100; k++) {
        const t = (tau * k) / 100
        p.x = 0.053 * 16 * Math.sin(t) ** 3
        p.y = 0.053 * (13 * Math.cos(t) - 5 * Math.cos(t * 2) - 2 * Math.cos(t * 3) - Math.cos(t * 4)) + 0.09
        touch(p)
      }
    },
    paint(c, dt) {
      if (!veil) lay()
      since += dt
      if (acted && i !== 1 && since > 2.7 && since < 25) {
        veil.globalAlpha = 0.052
        veil.drawImage(pane.canvas, 0, 0)
        veil.globalAlpha = 1
        e.draw(0.07)
      }
      c.save()
      c.scale(1 / scale, -1 / scale)
      c.translate(-w / 2, -h / 2)
      if (preview) {
        c.fillStyle = grad(c, 0, 0, 0, h, '#3e687d', '#085875', '#e19b64')
        c.fillRect(0, 0, w, h)
      }
      c.drawImage(veil.canvas, 0, 0)
      tail = tail.filter((q) => q.age < 7 && q.y < h + 12)
      for (const q of tail) {
        const old = q.y
        q.age += dt
        q.speed += dt * scale * 0.64
        q.speed *= Math.exp(-dt * (1.28 + (0.036 * scale) / q.r))
        if (q.age > 0.21) q.y += q.speed * dt
        if (q.r > 0.006 * scale) stroke(q.x, old, q.x, q.y, q.r * 0.89, 0.4)
        drop(c, q.x, q.y, q.r, 0.2 + q.speed / scale)
        q.r *= 1 - 0.19 * dt
        e.draw(0.09)
      }
      c.restore()
    },
    clearSample() {
      return veil.getImageData(Math.floor(w / 2), Math.floor(h / 2), 1, 1).data[3]
    },
  }
}

function miniature(i) {
  const c = surface(700),
    rng = seeded(1029)
  c.translate(350, 350)
  c.scale(350, -350)
  function fir(x, y, s) {
    c.save()
    c.translate(x, y)
    c.scale(s, s)
    c.fillStyle = '#473237'
    c.fillRect(-0.04, 0, 0.08, 0.55)
    for (let j = 0; j < 4; j++) {
      const a = j * 0.185 + 0.15,
        r = 0.29 - j * 0.046
      polygon(c, j % 2 ? '#24515c' : '#123c49', -r, a, 0, a + 0.378, r, a)
      polygon(c, '#e3f1ff', -r * 0.75, a + 0.1, 0, a + 0.39, r * 0.76, a + 0.1, 0, a + 0.16)
    }
    c.restore()
  }
  if (!i) {
    oval(c, 0, -0.79, 0.86, 0.28, grad(c, 0, -0.54, 0, -0.9, '#fff9f7', '#abc5eb'))
    fir(-0.45, -0.63, 0.91)
    fir(-0.74, -0.69, 0.53)
    fir(0.57, -0.66, 0.64)
    c.fillStyle = grad(c, -0.4, 0, 0.31, 0, '#582d28', '#ab6039')
    c.fillRect(-0.33, -0.528, 0.68, 0.434)
    c.fillStyle = '#a16051'
    c.fillRect(0.208, 0.01, 0.089, 0.24)
    polygon(c, '#472d32', -0.452, -0.18, 0, 0.25, 0.46, -0.18)
    polygon(c, '#eff8ff', -0.487, -0.15, 0, 0.305, 0.49, -0.15, 0.41, -0.17, 0, 0.156, -0.402, -0.173)
    for (const x of [-0.263, 0.124])
      for (let k = 0; k < 4; k++) {
        c.fillStyle = '#ffc660'
        c.fillRect(x + (k % 2) * 0.078, -0.413 + Math.floor(k * 0.5) * 0.094, 0.064, 0.079)
      }
    c.fillStyle = '#521f22'
    c.fillRect(-0.072, -0.531, 0.15, 0.288)
    disc(c, 0.041, -0.391, 0.014, '#ffe18a')
    oval(c, 0, -0.698, 0.68, 0.18, grad(c, 0, -0.53, 0, -0.81, '#ffffff', '#a1c0dd'))
    disc(c, 0.232, 0.555, 0.137, '#fff8d2')
    disc(c, 0.296, 0.596, 0.119, '#224567')
  } else if (i === 1) {
    oval(c, 0, -0.78, 0.93, 0.281, grad(c, 0, -0.55, 0, -0.87, '#9cb071', '#405f53'))
    const branch = (x, y, w, h, a, n) => {
      const u = x + Math.sin(a) * h,
        v = y + Math.cos(a) * h
      c.lineCap = 'round'
      c.lineWidth = w
      c.strokeStyle = n > 2 ? '#6c4436' : '#814343'
      c.beginPath()
      c.moveTo(x, y)
      c.lineTo(u, v)
      c.stroke()
      if (n === 0) {
        for (let j = 0; j < 36; j++)
          disc(
            c,
            u + rng() * 0.25 - 0.125,
            v + rng() * 0.22 - 0.11,
            0.013 + 0.044 * rng(),
            ['#ef75a1', '#ffabc1', '#ffd1d9', '#ffecf2'][j % 4],
          )
        return
      }
      for (const s of [-1, 1]) branch(u, v, w * 0.68, h * 0.73, a + s * (0.24 + 0.62 * rng()), n - 1)
    }
    branch(-0.06, -0.639, 0.117, 0.373, 0.17, 5)
    for (let k = 0; k < 19; k++) oval(c, rng() * 1.02 - 0.51, -0.636 - rng() * 0.11, 0.022, 0.011, '#ffbdd0')
  } else {
    oval(c, 0, -0.803, 0.86, 0.245, grad(c, 0, -0.55, 0, -0.9, '#efd2a3', '#9b7c6a'))
    for (let k = 0; k < 30; k++) {
      const x = (k % 2 ? 1 : -1) * (0.33 + 0.39 * rng())
      const y = -0.61
      const d = 0.22 + 0.45 * rng()
      c.strokeStyle = ['#286861', '#379c87', '#a5d878'][k % 3]
      c.lineWidth = 0.026
      c.lineCap = 'round'
      c.beginPath()
      c.moveTo(x, y)
      c.bezierCurveTo(x - 0.14, y + 0.25 * d, x + 0.093, y + 0.57 * d, x, y + d)
      c.stroke()
    }
    for (let k = 0; k < 25; k++)
      oval(c, rng() * 1.04 - 0.52, -0.702 + rng() * 0.13, 0.035 * rng() + 0.014, 0.025, '#eac18d')
  }
  return c.canvas
}

export function globe(e, i) {
  e.sound.prime(4)
  const rng = seeded(774 + i),
    deco = miniature(i),
    low = e.prefs.quality === 1
  const flakes = Array.from({ length: (i === 0 ? 470 : i === 1 ? 219 : 135) * (low ? 0.7 : 1) }, () => {
    let x, y, z
    do {
      x = rng() * 2 - 1
      y = rng() * 2 - 1
      z = rng() * 2 - 1
    } while (x * x + y * y + z * z > 0.91)
    return { x, y, z, dx: 0, dy: 0, dz: 0, r: 0.002 + rng() * 0.013, f: rng() * tau }
  })
  let time = 0,
    tilt = 0,
    lean = 0,
    swirl = 0.06,
    shake = 0,
    push = 0
  function agitate(p) {
    const x = clamp(p.vx * 0.412, -2, 2),
      y = clamp(p.vy * 0.391, -2, 2)
    const speed = Math.min(2.5, Math.hypot(x, y))
    push += clamp(x * 0.16, -0.27, 0.27)
    shake = Math.min(1.52, shake + 0.08 + speed * 0.16)
    swirl = clamp(swirl + x * 0.18, -2.4, 2.4)
    for (const q of flakes) {
      q.dx = clamp(q.dx - x * 0.103 + rand(-0.19, 0.19) * shake, -2.83, 2.83)
      q.dy = clamp(q.dy - y * 0.13 + rand(0.049, 0.19) * shake, -2.9, 3.08)
      q.dz = clamp(q.dz + rand(-0.32, 0.32) * shake, -2.25, 2.25)
    }
    e.sound.play(i === 2 ? 'flow' : 'snowShake', p.x, 0.26 + 0.413 * shake, 1.11 - 0.31 * shake)
  }
  return {
    span: 2.87,
    atmosphere: true,
    down(p) {
      if (Math.hypot(p.x, p.y - 0.122) > 1.26) return
      p.shaking = true
      shake = 0.77
      swirl += p.x < 0 ? 0.83 : -0.83
      for (const q of flakes) q.dy += rand(0.62, 2.42)
      agitate(p)
      e.sound.buzz(1)
    },
    move(p) {
      if (p.shaking) agitate(p)
    },
    tick(dt) {
      time += dt
      shake *= Math.exp(-dt * 2.13)
      swirl *= Math.exp(-dt * 0.78)
      lean += push - tilt * 64 * dt
      push = 0
      lean *= Math.exp(-dt * 5.83)
      tilt = clamp(tilt + dt * lean, -0.315, 0.315)
      if (shake > 0.25) e.sound.play('snowShake', 0, shake * 0.31, 0.8)
      for (const q of flakes) {
        const drag = Math.exp(-dt * (1.18 + q.r * 52))
        q.dx = (q.dx + dt * (q.z * swirl + Math.sin(time * 1.51 + q.f) * 0.062 - tilt * 0.39)) * drag
        q.dz = (q.dz - q.x * swirl * dt) * drag
        q.dy =
          (q.dy +
            dt * ((i === 2 ? 0.19 : -0.088) + (i === 2 ? 4 : -5.4) * q.r + Math.cos(q.f + time) * 0.041)) *
          drag
        q.x += q.dx * dt
        q.y += q.dy * dt
        q.z += q.dz * dt
        const m = Math.hypot(q.x, q.y, q.z)
        if (m > 0.977) {
          const f = ((q.dx * q.x + q.dy * q.y + q.dz * q.z) * 1.36) / (m * m)
          if (f > 0) {
            q.dx -= q.x * f
            q.dy -= q.y * f
            q.dz -= q.z * f
          }
          q.x *= 0.977 / m
          q.y *= 0.977 / m
          q.z *= 0.977 / m
        }
        if (i === 2 && q.y > 0.82) {
          q.y = -0.62
          q.x = rand(-0.46, 0.46)
          q.z = rand(-0.32, 0.32)
        }
        if (i !== 2 && q.y < -0.762) {
          q.y = -0.762
          q.dy = Math.abs(q.dy) * 0.19
        }
      }
      if (!e.prefs.gentle || shake > 0.035 || Math.abs(lean) > 0.01) e.draw(0.064)
    },
    paint(c) {
      const shadow = c.createRadialGradient(0, 0, 0, 0, 0, 1)
      shadow.addColorStop(0, '#20121bd6')
      shadow.addColorStop(1, '#241c1900')
      c.save()
      c.translate(0.05, -1.136)
      c.scale(1.1, 0.174)
      disc(c, 0, 0, 1, shadow)
      c.restore()
      c.translate(0, -1.04)
      c.rotate(tilt)
      c.translate(0, 1.17)
      const wood = grad(c, -0.77, 0, 0.77, 0, '#47251a', '#956040', '#b27b58', '#77412a', '#41211d')
      const gilt = grad(c, -0.73, 0, 0.73, 0, '#815834', '#fff3c4', '#bf8b50', '#ffe9a5', '#875a2c')
      rounded(c, -0.79, -1.242, 1.58, 0.581, 0.121)
      c.fillStyle = wood
      c.fill()
      rounded(c, -0.832, -1.255, 1.664, 0.12, 0.05)
      c.fillStyle = gilt
      c.fill()
      oval(c, 0, -0.745, 0.783, 0.162, '#351b16')
      c.save()
      c.beginPath()
      c.arc(0, 0, 1.057, 0, tau)
      c.clip()
      const skies = [
        ['#0c233f', '#345e87', '#e3b799'],
        ['#6598ae', '#f4dae0', '#f5e4ae'],
        ['#90ebe7', '#14798f', '#1b3150'],
      ][i]
      c.fillStyle = grad(c, 0, 1, 0, -0.83, ...skies)
      c.fillRect(-1.1, -1.1, 2.2, 2.2)
      for (let layer = 0; layer < 2; layer++) {
        if (layer === 1) {
          c.save()
          c.scale(1, -1)
          c.drawImage(deco, -1.043, -1.043, 2.086, 2.086)
          c.restore()
          if (i === 2)
            for (let k = 0; k < 4; k++) {
              const t = time * (0.65 + k * 0.064) + k * 1.88
              c.save()
              c.translate(Math.sin(t) * 0.558, 0.19 + Math.sin(t * 0.38 + k * 1.24) * 0.35)
              c.scale(Math.cos(t) < 0 ? -1 : 1, 1)
              const f = k % 2 ? '#f6c55a' : '#ff8664'
              polygon(c, f, -0.08, 0, -0.219, 0.092, -0.209, -0.089)
              oval(c, 0, 0, 0.17, 0.087, f)
              oval(c, 0.04, 0, 0.028, 0.08, '#fff5e0')
              disc(c, 0.108, 0.022, 0.019, '#201d1b')
              c.restore()
            }
        }
        for (const q of flakes) {
          if (+(q.z >= 0) !== layer) continue
          const r = q.r * (1 + q.z * 0.24)
          const x = q.x * 1.034,
            y = q.y * 1.034
          if (i === 0) disc(c, x, y, r, layer ? '#fffffff0' : '#e6f5ff99')
          else if (i === 1)
            oval(
              c,
              x,
              y,
              r * 2.3,
              r * (0.63 + 0.65 * Math.abs(Math.cos(time + q.f))),
              layer ? '#ffcee4' : '#d36991',
              time * 0.7 + q.f,
            )
          else {
            c.beginPath()
            c.arc(x, y, r * 1.68, 0, tau)
            c.lineWidth = 0.0036
            c.strokeStyle = '#d2ffffa0'
            c.stroke()
          }
        }
      }
      const rim = c.createRadialGradient(-0.07, 0.06, 0.64, 0, 0, 1.065)
      rim.addColorStop(0, '#ffffff00')
      rim.addColorStop(0.69, '#a8e6ff24')
      rim.addColorStop(0.89, '#c8e8ff79')
      rim.addColorStop(0.98, '#3f495fbd')
      rim.addColorStop(1, '#f3fffffc')
      disc(c, 0, 0, 1.07, rim)
      oval(c, -0.545, 0.661, 0.321, 0.089, '#ffffffe5', 0.684)
      oval(c, -0.823, 0.267, 0.151, 0.036, '#ffffffb8', 1.216)
      oval(c, 0.778, 0.385, 0.33, 0.057, '#ffffff7a', -1.1)
      c.restore()
      c.fillStyle = wood
      c.fillRect(-0.77, -1.141, 1.54, 0.269)
      oval(c, 0, -0.872, 0.786, 0.099, wood)
      rounded(c, -0.804, -0.952, 1.61, 0.073, 0.032)
      c.fillStyle = gilt
      c.fill()
      for (let j = -4; j <= 4; j++) disc(c, j * 0.149, -1.052, 0.014 + (4 - Math.abs(j)) * 0.004, gilt)
    },
    flakes,
  }
}
