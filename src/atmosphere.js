import { tau, rand, mix, damp, clamp, seeded, surface, disc, grad, rounded, nearLine } from './common.js'
import { palette } from './puzzle.js'
import { bubbleLens } from './glass.js'
export { glassRain as rain } from './glass.js'
export function soap(e, i) {
  const lens = bubbleLens(e)
  const bubbles = [],
    bursts = [],
    r = seeded(13)
  function add(x, y, size) {
    const q = { x, y, r: size, hue: rand(130, 348), vx: rand(-0.21, 0.21), vy: rand(0.037, 0.19), life: 0 }
    bubbles.push(q)
    return q
  }
  for (let j = 0; j < 9; j++) add((r() - 0.5) * 1.79, (r() - 0.5) * 1.8, 0.103 + r() * 0.21)
  function pop(j) {
    const t = bubbles.splice(j, 1)[0]
    for (let k = 0; k < 19; k++) {
      const a = rand(0, tau)
      bursts.push({
        x: t.x + t.r * Math.cos(a),
        y: t.y + t.r * Math.sin(a),
        vx: 0.31 * Math.cos(a),
        vy: 0.31 * Math.sin(a),
        life: rand(0.16, 0.42),
      })
    }
    e.sound.play('pop', t.x, 0.78, clamp(0.28 / t.r, 0.68, 1.66))
    e.sound.buzz(1)
  }
  function popAt(p) {
    for (let j = bubbles.length - 1; j >= 0; j--) {
      const q = bubbles[j]
      if (q !== p.b && nearLine(q.x, q.y, p.x, p.y, p.px, p.py) < q.r) {
        pop(j)
        return true
      }
    }
  }
  return {
    atmosphere: true,
    down(p) {
      if (!popAt(p)) p.b = add(p.x, p.y, 0.086)
    },
    move(p) {
      if (p.b) {
        p.b.x = p.x
        p.b.y = p.y
        p.b.vx = 0.24 * p.vx
        p.b.vy = 0.21 * p.vy
      } else popAt(p)
    },
    tick(dt) {
      e.draw(0.09)
      for (const p of e.hands.values())
        if (p.b) {
          p.b.r = Math.min(0.58, p.b.r + dt * 0.294)
          p.b.x = p.x
          p.b.y = p.y
        }
      for (let j = bubbles.length - 1; j >= 0; j--) {
        const q = bubbles[j]
        q.life += dt
        q.x += q.vx * dt
        q.y += q.vy * dt
        q.vx *= Math.exp(-dt * 0.67)
        q.vy = damp(q.vy, i === 1 ? 0.032 : 0.23, 1.4, dt)
        if (q.y > e.halfH + q.r || q.x < -e.halfW - q.r || q.x > e.halfW + q.r) bubbles.splice(j, 1)
        else if (i === 2 && q.life > 3.4) pop(j)
      }
      for (let j = 0; j < bubbles.length; j++)
        for (let k = 0; k < j; k++) {
          const a = bubbles[j],
            b = bubbles[k],
            x = a.x - b.x,
            y = a.y - b.y,
            d = Math.hypot(x, y) || 0.001
          if (d < a.r + b.r) {
            const f = ((a.r + b.r - d) / d) * 0.751
            const share = b.r ** 2 / (a.r ** 2 + b.r ** 2)
            const impact = (Math.max(0, (b.vx - a.vx) * x + (b.vy - a.vy) * y) * 1.368) / (d * d)
            a.x += x * f * share
            a.y += y * f * share
            b.x -= x * f * (1 - share)
            b.y -= y * f * (1 - share)
            a.vx += impact * x * share
            a.vy += impact * y * share
            b.vx -= impact * x * (1 - share)
            b.vy -= impact * y * (1 - share)
          }
        }
      if (bubbles.length < 9 && Math.random() < dt * 3.7)
        add(rand(-0.92, 0.92), -e.halfH - 0.12, rand(0.088, 0.329))
      while (bubbles.length > 50) bubbles.shift()
      for (let j = bursts.length - 1; j >= 0; j--) {
        const q = bursts[j]
        q.x += q.vx * dt
        q.y += q.vy * dt
        q.vy -= dt * 1.69
        q.life -= dt
        if (q.life < 0) bursts.splice(j, 1)
      }
    },
    paint(c) {
      for (const a of bubbles) lens(c, a)
      for (const q of bursts) {
        c.globalAlpha = clamp(q.life * 4)
        disc(c, q.x, q.y, 0.011, '#fff')
      }
    },
  }
}
export function fireworks(e, i) {
  const parts = [],
    tails = [],
    s = e.sound
  function launch(x, y) {
    const hue = rand(0, 360)
    for (let j = 0; j < 108; j++) {
      const a = (j * tau) / 108,
        v =
          (0.79 + 0.58 * Math.random()) *
          (i === 1 ? 0.69 + 0.34 * Math.sin(5 * a) : j % 2 === 0 ? 1 : rand(0.13, 0.77))
      parts.push({
        x,
        y,
        vx: Math.cos(a) * v,
        vy: Math.sin(a) * v + 0.14,
        t: 0,
        life: rand(0.63, 1.62),
        col: 'hsl(' + (i === 2 ? 38 + rand(-11, 17) : hue + rand(-31, 31)) + ',100%,74%)',
      })
    }
    if (parts.length > 1404) parts.splice(0, parts.length - 1404)
    s.play('thud', x, 0.71, 1.18)
    s.play('chip', x, 0.54, 1.17)
    s.buzz(2)
  }
  function step(dt) {
    for (let j = parts.length - 1; j >= 0; j--) {
      const p = parts[j]
      p.t += dt
      p.x += p.vx * dt
      p.y += p.vy * dt
      p.vy -= dt * 0.66
      p.vx *= Math.exp(-dt * 0.96)
      p.vy *= Math.exp(-dt * 0.96)
      if (p.t > p.life) parts.splice(j, 1)
    }
  }
  launch(-0.39, 0.34)
  for (let j = 0; j < 23; j++) step(0.02)
  launch(0.51, -0.14)
  for (let j = 0; j < 12; j++) step(0.02)
  const stars = Array.from({ length: 100 }, () => [rand(-2.1, 2.1), rand(-1.6, 1.6), rand(0.001, 0.007)])
  return {
    atmosphere: true,
    down(p) {
      p.ready = 0
      launch(p.x, p.y)
    },
    tick(dt) {
      for (const p of e.hands.values()) {
        p.ready += dt
        if (p.ready > 0.51) {
          launch(p.x, p.y)
          p.ready = 0
        }
      }
      step(dt)
      if (parts.length) e.draw(0.12)
    },
    paint(c) {
      for (const star of stars) disc(c, ...star, '#ffffff99')
      c.lineCap = 'round'
      c.globalCompositeOperation = 'lighter'
      for (const p of parts) {
        const f = 1 - p.t / p.life
        c.strokeStyle = p.col
        c.globalAlpha = f * 0.71
        c.lineWidth = 0.015 * f + 0.003
        c.beginPath()
        c.moveTo(p.x, p.y)
        c.lineTo(p.x - p.vx * 0.099, p.y - p.vy * 0.099)
        c.stroke()
        c.globalAlpha = f
        disc(c, p.x, p.y, 0.0095, p.col)
      }
    },
  }
}
export function breathe(e, i) {
  let t = 0.3,
    stop = false,
    previous = '',
    drag = 0
  const modes = [
      [4, 6],
      [5, 5],
      [3, 4],
    ],
    colors = [
      ['#367877', '#d3f2ce'],
      ['#726195', '#efd4ff'],
      ['#b46849', '#fcefba'],
    ][i]
  return {
    down() {
      stop = !stop
      e.sound.buzz(1)
      e.hint(stop ? '已暂停，轻点继续' : '跟随圆环自然呼吸，轻点暂停')
    },
    tick(dt) {
      if (!stop) {
        t += dt
        e.draw(0.09)
      }
    },
    paint(c) {
      const [a, b] = modes[i],
        t0 = t % (a + b),
        inhale = t0 < a,
        stage = inhale ? t0 / a : 1 - (t0 - a) / b
      const f = 0.5 - 0.5 * Math.cos(stage * Math.PI)
      for (let j = 0; j < 8; j++) {
        c.save()
        c.rotate((j * tau) / 8 + t * 0.037)
        const r = 0.349 + 0.29 * f,
          g = c.createRadialGradient(0, 0.6 * r, 0.03, 0, 0.6 * r, r)
        g.addColorStop(0, colors[0] + '61')
        g.addColorStop(1, colors[0] + '1d')
        disc(c, 0, 0.6 * r, r, g)
        c.strokeStyle = colors[0] + '46'
        c.lineWidth = 0.004
        c.stroke()
        c.restore()
      }
      const radius = 0.677 + 0.45 * f
      c.strokeStyle = colors[0] + '80'
      c.lineWidth = 0.006
      c.beginPath()
      c.arc(0, 0, radius, 0, tau)
      c.stroke()
      const theta = Math.PI / 2 - (t0 / (a + b)) * tau
      disc(c, radius * Math.cos(theta), radius * Math.sin(theta), 0.045, colors[0])
      disc(c, 0, 0, 0.344, '#fffffaca')
      c.scale(0.001, -0.001)
      c.textAlign = 'center'
      c.textBaseline = 'middle'
      c.fillStyle = colors[0]
      c.font = 'bold 123px sans-serif'
      c.fillText(stop ? '暂停' : inhale ? '吸气' : '呼气', 0, 0)
    },
  }
}
export function sandfall(e, i) {
  const W = 162,
    H = 179,
    data = new Uint8Array(W * H),
    ctx = surface(W, H),
    img = ctx.createImageData(W, H),
    walls = new Uint8Array(W * H)
  let col = 1,
    t = 0,
    last = 0
  const pal = [
    [251, 183, 80],
    [252, 128, 94],
    [235, 91, 123],
    [143, 113, 199],
    [87, 174, 225],
    [67, 198, 173],
    [235, 219, 164],
  ]
  function sprinkle(x, y, n) {
    const X = Math.round(W * (x / 2.17 + 0.5)),
      Y = Math.round(H * (0.5 - y / 2.37))
    for (let k = 0; k < n; k++) {
      const a = X + ((Math.random() * 12) | 0) - 6,
        b = Y + ((Math.random() * 8) | 0) - 4,
        u = a + b * W
      if (a > 0 && a < W - 1 && b >= 0 && b < H && !walls[u]) data[u] = col
    }
  }
  if (i === 1)
    for (let j = 0; j < 49; j++) {
      walls[((j * 0.42 + 58) | 0) * W + j + 18] = 1
      walls[((j * 0.42 + 58) | 0) * W + W - 20 - j] = 1
    }
  for (let j = 0; j < 28; j++)
    for (let k = 0; k < W; k++)
      if (22 + 8 * Math.sin(0.038 * k) - j > 0)
        data[k + W * (H - j - 1)] = 1 + (Math.floor((j + 4 * Math.cos(k * 0.047) + 5) / 6) % 7)
  function step() {
    let changed = false
    for (let y = H - 2; y >= 0; y--) {
      const dir = Math.random() > 0.5 ? 1 : -1
      for (let x = dir > 0 ? 1 : W - 2; x >= 1 && x < W - 1; x += dir) {
        const j = x + y * W
        if (!data[j]) continue
        const side = Math.random() > 0.5 ? 1 : -1
        let k = j + W
        if (data[k] || walls[k]) {
          if (!data[k + side] && !walls[k + side]) k += side
          else if (!data[k - side] && !walls[k - side]) k -= side
          else continue
        }
        data[k] = data[j]
        data[j] = 0
        changed = true
      }
    }
    return changed
  }
  function place(p) {
    if (i === 2) {
      const x = Math.round(W * (p.x / 2.17 + 0.5)),
        y = Math.round(H * (0.5 - p.y / 2.37))
      for (let u = -6; u <= 6; u++)
        for (let v = -6; v <= 6; v++)
          if (u * u + v * v < 37 && x + u >= 0 && x + u < W) data[x + u + (v + y) * W] = 0
    } else sprinkle(p.x, p.y, 26)
  }
  return {
    span: 2.66,
    down(p) {
      col = (col % 7) + 1
      place(p)
      e.sound.buzz(1)
    },
    move: place,
    tick(dt) {
      for (const p of e.hands.values()) {
        place(p)
        e.sound.play('sand', p.x, 0.67)
      }
      t += dt
      last += dt
      if (i === 2) {
        if (last > 0.68) {
          last = 0
          col = (col % 7) + 1
        }
        sprinkle(0.698 * Math.sin(performance.now() * 0.0012), 1.14, 24)
        e.draw(0.2)
      }
      while (t > 1 / 120) {
        if (step()) e.draw(0.1)
        t -= 1 / 120
      }
    },
    thumbnail() {
      for (let k = 0; k < 73; k++) {
        if (k % 22 === 0) col++
        sprinkle(Math.sin(k * 0.057) * 0.53, 0.79, 25)
        step()
      }
    },
    paint(c) {
      const b = img.data
      for (let j = 0; j < data.length; j++) {
        const color = walls[j] ? [240, 240, 240] : data[j] ? pal[data[j] - 1] : [37, 41, 57]
        const f = data[j] ? 0.92 + 0.14 * (((j * 41) % 113) / 113) : 1
        b[4 * j] = color[0] * f
        b[4 * j + 1] = color[1] * f
        b[4 * j + 2] = color[2] * f
        b[4 * j + 3] = 255
      }
      ctx.putImageData(img, 0, 0)
      c.scale(1, -1)
      rounded(c, -1.107, -1.211, 2.214, 2.422, 0.147)
      c.fillStyle = '#a28972'
      c.fill()
      rounded(c, -1.08, -1.185, 2.16, 2.37, 0.133)
      c.clip()
      c.imageSmoothingEnabled = false
      c.drawImage(ctx.canvas, -1.08, -1.185, 2.16, 2.37)
    },
  }
}
export function stars(e, i) {
  const count = [136, 198, 268][i],
    list = []
  for (let j = 0; j < count; j++) {
    const a = j * 2.3999,
      r = Math.sqrt(j / count) * 1.135
    list.push({
      x: r * Math.cos(a),
      y: r * Math.sin(a),
      vx: 0,
      vy: 0,
      r: 0.006 + Math.random() * 0.012,
      h: j / count,
    })
  }
  return {
    atmosphere: true,
    down(p) {
      e.sound.play('water', p.x, 0.52)
    },
    tick(dt) {
      for (const p of list) {
        const x = p.x,
          y = p.y
        const f = e.hands.size ? 0.14 : 0.64
        p.vx += dt * (-x * f - 0.45 * y)
        p.vy += dt * (-y * f + 0.45 * x)
        for (const q of e.hands.values()) {
          const dx = q.x - x,
            dy = q.y - y,
            r = Math.sqrt(dx * dx + dy * dy + 0.03),
            k = clamp(2.26 / (r * r + 0.197), 0, 8)
          if (i === 2) {
            p.vx += dt * k * dy
            p.vy -= dt * k * dx
          } else {
            p.vx += ((i === 0 ? 1 : -1) * dt * k * dx) / r
            p.vy += ((i === 0 ? 1 : -1) * dt * k * dy) / r
          }
        }
        p.vx *= Math.exp(-dt * 0.62)
        p.vy *= Math.exp(-dt * 0.62)
        p.x += p.vx * dt
        p.y += p.vy * dt
        if (Math.abs(p.x) > e.halfW * 0.985) {
          p.x = clamp(p.x, -e.halfW * 0.985, e.halfW * 0.985)
          p.vx *= -0.75
        }
        if (Math.abs(p.y) > e.halfH * 0.985) {
          p.y = clamp(p.y, -e.halfH * 0.985, e.halfH * 0.985)
          p.vy *= -0.75
        }
      }
      e.draw(0.11)
    },
    paint(c) {
      c.lineWidth = 0.003
      let edges = 0
      for (let j = 0; j < count; j++) {
        const p = list[j]
        c.strokeStyle = '#76d7f9'
        for (let k = j + 1; k < count && edges < 1900; k++) {
          const q = list[k],
            d = (q.x - p.x) ** 2 + (q.y - p.y) ** 2
          if (d < 0.0576) {
            c.globalAlpha = 0.34 * (1 - d / 0.0576)
            c.beginPath()
            c.moveTo(p.x, p.y)
            c.lineTo(q.x, q.y)
            c.stroke()
            edges++
          }
        }
        c.globalAlpha = 1
        disc(c, p.x, p.y, p.r, 'hsl(' + (180 + 104 * p.h) + ',84%,78%)')
      }
    },
  }
}
