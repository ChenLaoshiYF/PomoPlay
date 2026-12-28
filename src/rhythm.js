import { clamp, tau, rand, damp, disc, rounded, grad, surface, nearLine } from './common.js'
import { palette, tile } from './puzzle.js'
export function stroke(c, x1, y1, x2, y2, w, col) {
  c.beginPath()
  c.moveTo(x1, y1)
  c.lineTo(x2, y2)
  c.lineCap = 'round'
  c.lineWidth = w
  c.strokeStyle = col
  c.stroke()
}
export function sphere(c, x, y, r, col, gloss = 1) {
  const g = c.createRadialGradient(x - 0.35 * r, y + 0.4 * r, 0.05 * r, x, y, r)
  g.addColorStop(0, '#ffffff')
  g.addColorStop(0.22, col)
  g.addColorStop(0.7, col)
  g.addColorStop(1, '#4c3e53')
  c.save()
  disc(c, x, y, r, g)
  c.globalAlpha *= 0.18 * gloss
  disc(c, x - r * 0.34, y + r * 0.41, r * 0.214, '#fff')
  c.restore()
}
function shade(c, w = 0.85, y = -1.14) {
  c.save()
  c.scale(1, 0.14)
  const g = c.createRadialGradient(0, y / 0.14, 0, 0, y / 0.14, w)
  g.addColorStop(0, '#63341942')
  g.addColorStop(1, '#63341900')
  disc(c, 0, y / 0.14, w, g)
  c.restore()
}
// Directional falling-sand cellular automaton. Each grain advances at most
// once per substep and can only move into an empty cell of the rotated vessel.
export class Glass {
  constructor(v = 0) {
    const W = (this.w = 113),
      H = (this.h = 183),
      S = (this.scale = 92)
    this.d = new Uint8Array(W * H)
    this.touched = new Uint32Array(W * H)
    this.tick = 0
    this.inside = []
    this.mode = v
    const neck = [0.028, 0.052, 0.016][v]
    for (let y = 0; y < H; y++) {
      const h = Math.abs((y - 91) / S)
      const r = Math.min(
        0.542,
        neck + h * 0.86,
        Math.sqrt(Math.max(0, 0.54 ** 2 - Math.max(0, h - 0.62) ** 2)),
      )
      for (let x = 0; x < W; x++) {
        let k = x + y * W
        if (Math.abs((x - 56) / S) > r || h > 0.965) this.d[k] = 255
        else {
          this.inside.push(k)
          if (y > 1 && y < 93 && h < 0.78) this.d[k] = 1 + Math.floor(Math.random() * 3) + (y < 53 ? 3 : 0)
        }
      }
    }
  }
  step(a) {
    const W = this.w,
      d = this.d,
      t = this.touched,
      q = ++this.tick
    const order = [W, W - 1, -1, -1 - W, -W, 1 - W, 1, W + 1]
    const f = (a * 8) / tau + 8 * 20
    const j = (Math.floor(f) + (Math.random() < f % 1 ? 1 : 0)) & 7
    const delta = order[j],
      sg = Math.random() < 0.5 ? 1 : -1,
      d2 = order[(j + sg) & 7],
      d3 = order[(j - sg) & 7]
    let n = 0
    for (let ix = 0; ix < this.inside.length; ix++) {
      const i = this.inside[delta > 0 ? this.inside.length - ix - 1 : ix]
      if (d[i] === 0 || t[i] === q) continue
      let k = i + delta
      if (d[k]) k = i + d2
      if (d[k]) k = i + d3
      if (d[k] || k < 0 || k >= d.length) continue
      d[k] = d[i]
      t[k] = q
      d[i] = 0
      n++
    }
    return n
  }
}
export function hourglass(e, v) {
  const box = new Glass(v),
    W = box.w,
    H = box.h,
    tex = surface(W, H),
    img = tex.createImageData(W, H)
  const colors = [
    ['e4a340', 'ecbd61', 'c77f29', 'f9d682', 'dd983b', 'ffdf9e'],
    ['2c9392', '4db5af', '1b7d8e', '85d2c2', '4eb3ae', 'c0ebd1'],
    ['9568a6', 'b785c1', '8d528a', 'de9aaa', 'efb6c2', 'efc7c6'],
  ][v].map((x) => [parseInt(x.slice(0, 2), 16), parseInt(x.slice(2, 4), 16), parseInt(x.slice(4), 16)])
  let a = 0,
    dest = 0,
    acc = 0,
    moving = 1,
    drag = false
  function raster() {
    const p = img.data
    for (const k of box.inside) {
      const d = box.d[k],
        i = k * 4
      if (d) {
        const col = colors[d - 1]
        p[i] = col[0]
        p[i + 1] = col[1]
        p[i + 2] = col[2]
        p[i + 3] = 255
      } else p[i + 3] = 0
    }
    tex.putImageData(img, 0, 0)
  }
  raster()
  function size(c) {
    return grad(
      c,
      -0.76,
      0,
      0.76,
      0,
      '#4b2e23',
      '#b77b49',
      '#fbd491',
      '#a56237',
      '#774126',
      '#c99255',
      '#412515',
    )
  }
  return {
    span: 2.65,
    glass: box,
    down(p) {
      if (drag) return
      drag = p
      p.ax = Math.atan2(p.y, p.x)
      p.travel = 0
      dest = a
    },
    move(p) {
      if (drag !== p) return
      const w = Math.atan2(p.y, p.x),
        delta = Math.atan2(Math.sin(w - p.ax), Math.cos(w - p.ax))
      p.ax = w
      if (Math.hypot(p.x, p.y) > 0.17) {
        dest += delta
        p.travel += Math.abs(delta)
      }
    },
    up(p, cancel) {
      if (drag !== p) return
      drag = false
      if (!cancel && p.travel < 0.15) dest = Math.round(dest / Math.PI) * Math.PI + Math.PI
      else dest = Math.round(dest / Math.PI) * Math.PI
      e.sound.play('clack', 0, 0.4, 0.8)
      e.sound.buzz(1)
    },
    tick(dt) {
      const prev = a
      a = damp(a, dest, drag ? 28 : 6, dt)
      acc += dt * 136
      let changed = 0
      while (acc >= 1) {
        changed += box.step(a)
        acc--
      }
      if (changed > 0) raster()
      if (changed > 0 || Math.abs(a - dest) > 0.0001) moving = 0.22
      moving -= dt
      if (moving > 0) e.draw(0.09)
      if (changed > 24)
        e.sound.play('sand', 0, clamp(changed / 900, 0.035, 0.52), Math.abs(prev - a) > 0.001 ? 0.83 : 1.19)
    },
    paint(c) {
      shade(c, 0.94, -1.125)
      c.save()
      c.rotate(a)
      function glass() {
        c.beginPath()
        for (const i of [1, -1]) {
          c.moveTo(-0.461, 0.994 * i)
          c.bezierCurveTo(-0.632, 0.618 * i, -0.564, 0.447 * i, -0.046, 0)
          c.lineTo(0.046, 0)
          c.bezierCurveTo(0.564, 0.447 * i, 0.632, 0.618 * i, 0.461, 0.994 * i)
          c.closePath()
        }
      }
      glass()
      c.fillStyle = grad(
        c,
        -0.54,
        0,
        0.54,
        0,
        '#6f9d9a66',
        '#f9ffff82',
        '#ffffff2a',
        '#a8b7b24c',
        '#fffefba1',
      )
      c.fill()
      c.save()
      c.scale(1, -1)
      c.imageSmoothingEnabled = false
      c.drawImage(tex.canvas, -W / 184, -H / 184, W / 92, H / 92)
      c.restore()
      glass()
      c.lineWidth = 0.014
      c.strokeStyle = '#f9ffffbd'
      c.stroke()
      for (const i of [-1, 1]) {
        c.beginPath()
        c.moveTo(-0.397, 0.91 * i)
        c.quadraticCurveTo(-0.578, 0.594 * i, -0.214, 0.309 * i)
        c.lineWidth = 0.037
        c.strokeStyle = '#ffffffb9'
        c.stroke()
        c.beginPath()
        c.moveTo(0.458, 0.776 * i)
        c.quadraticCurveTo(0.495, 0.55 * i, 0.384, 0.443 * i)
        c.lineWidth = 0.065
        c.strokeStyle = '#ffffff63'
        c.stroke()
        const x = 0.676 * i
        stroke(
          c,
          x,
          -1,
          x,
          1,
          0.058,
          grad(c, x - 0.029, 0, x + 0.029, 0, '#602f23', '#dfaa66', '#fff1bd', '#754727'),
        )
      }
      for (const i of [-1, 1]) {
        tile(c, 0, i * 1.039, 1.524, 0.14, size(c), 0.046)
        tile(c, 0, i * 0.966, 1.38, 0.047, grad(c, -0.76, 0, 0.76, 0, '#694026', '#fbd38f', '#81512e'))
        stroke(c, -0.692, i * 1.076, 0.692, i * 1.076, 0.008, '#fff9d785')
      }
      c.restore()
    },
  }
}
const ball2 = (x, y, r, col) => ({ x, y, vx: 0, vy: 0, r, col })
function contact(a, b, restitution = 0.79) {
  const dx = b.x - a.x,
    dy = b.y - a.y,
    sum = a.r + b.r,
    d = Math.hypot(dx, dy)
  if (d >= sum || d < 0.000001) return 0
  const nx = dx / d,
    ny = dy / d,
    fa = (b.r * b.r) / (a.r * a.r + b.r * b.r),
    fb = 1 - fa
  a.x -= nx * (sum - d) * fa
  a.y -= ny * (sum - d) * fa
  b.x += nx * (sum - d) * fb
  b.y += ny * (sum - d) * fb
  const imp = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny
  if (imp <= 0) return 0
  const k = imp * (1 + restitution)
  a.vx -= nx * k * fa
  a.vy -= ny * k * fa
  b.vx += nx * k * fb
  b.vy += ny * k * fb
  return imp
}
export function sling(e, v) {
  const balls = [],
    s = e.sound,
    ax = -0.736,
    ay = -0.28
  let held,
    shot,
    until = 0,
    age = 0,
    idle = 0,
    burst = []
  function stack() {
    balls.length = 0
    if (v === 1) {
      for (let i = 0; i < 8; i++)
        balls.push({
          ...ball2(0.23 + (i % 3) * 0.317, 0.84 - Math.floor(i / 3) * 0.357, 0.128, palette[(i + 1) % 8]),
          float: true,
        })
    } else {
      const n = v === 2 ? 5 : 4,
        r = v === 2 ? 0.092 : 0.119
      for (let y = 0; y < n; y++)
        for (let x = 0; x < n - y; x++) {
          const b = ball2(
            0.62 + (x - (n - y - 1) / 2) * 2.001 * r,
            -0.78 + r + y * Math.sqrt(3) * r,
            r,
            palette[(y + (v === 2 ? 3 : 0)) % 7],
          )
          b.rest = true
          balls.push(b)
        }
    }
  }
  function reload() {
    shot = ball2(ax, ay, 0.125, '#acdaf2')
    held = null
    until = 0
  }
  stack()
  reload()
  function drag(p) {
    if (p !== held) return
    const dx = clamp(p.x - ax, -0.596, 0),
      dy = clamp(p.y - ay, -0.652, 0.461)
    shot.x = ax + dx
    shot.y = ay + dy
    s.play('rub', p.x, 0.38, 1.07)
  }
  function run(dt) {
    const bset = shot.flying ? [...balls, shot] : balls
    let impact = 0
    for (let i = bset.length - 1; i >= 0; i--) {
      const a = bset[i]
      if (!a.float && !a.rest) {
        a.vy -= [4.26, 2.48, 1.84][v] * dt
        a.x += dt * a.vx
        a.y += dt * a.vy
        if (a.y < -0.78 + a.r && a.x > 0.01 && a.x < 1.236 && a.y > -0.939 && a.vy < 0) {
          impact = Math.max(impact, -a.vy * 0.68)
          a.y = -0.78 + a.r
          a.vy *= -0.51
          a.vx *= 0.893
          if (Math.abs(a.vy) < 0.024) a.vy = 0
        }
        if (a.x > 1.205 - a.r && a.y > -0.798 && a.vx > 0) {
          a.x = 1.205 - a.r
          a.vx *= -0.61
        }
        if (a.y > 1.22 - a.r && a.vy > 0) {
          a.y = 1.22 - a.r
          a.vy *= -0.58
        }
      }
      for (let j = 0; j < i; j++) {
        const b = bset[j]
        if ((a.rest || a.float) && (b.rest || b.float)) continue
        const imp = contact(a, b)
        if (!imp) continue
        impact = Math.max(impact, imp)
        b.rest = false
        a.rest = false
        if (b.float && !b.popped) {
          for (let k = 0; k < 16; k++)
            burst.push({ x: b.x, y: b.y, vx: rand(-1.1, 1.1), vy: rand(-1, 1), t: 0.44, col: b.col })
          b.popped = true
          s.play('pop', b.x, 0.81)
        }
      }
    }
    if (impact > 0.45) {
      s.play('clack', 0.45, clamp(impact * 0.27, 0.16, 0.83), 0.8 + rand(-0.11, 0.31))
      if (impact > 1.5) s.buzz(1)
    }
    for (let k = balls.length - 1; k >= 0; k--)
      if (balls[k].popped || balls[k].y < -1.55 || balls[k].x < -1.42) balls.splice(k, 1)
  }
  return {
    span: 2.83,
    down(p) {
      if (!held && !shot.flying) {
        held = p
        drag(p)
        s.buzz(1)
      }
    },
    move: drag,
    up(p, cancel) {
      if (p !== held) return
      held = null
      if (cancel) {
        reload()
        return
      }
      shot.vx = clamp((ax - shot.x) * 10, 2.13, 6.7)
      shot.vy = (ay - shot.y) * 7.3 + 0.25
      shot.flying = true
      until = 2
      s.play('snap', shot.x, 0.71, 0.63)
      s.buzz(2)
    },
    tick(dt) {
      age += dt
      if (shot.flying || idle > 0 || burst.length) {
        if (shot.flying) {
          until -= dt
          idle = 2
        }
        for (let step = 0; step < 4; step++) run(dt * 0.25)
        for (const b of burst) {
          b.x += dt * b.vx
          b.y += dt * b.vy
          b.vy -= dt * 2
          b.t -= dt
        }
        burst = burst.filter((b) => b.t > 0)
        if (shot.flying && (until <= 0 || shot.y < -1.48 || shot.x < -1.6)) reload()
        if (!balls.length && !shot.flying) {
          stack()
          e.hint('全部击落 · 新的一组来了')
        }
        idle -= dt
        e.draw(0.15)
      }
    },
    paint(c) {
      shade(c, 1.34, -1.039)
      tile(
        c,
        0.622,
        -0.886,
        1.236,
        0.207,
        grad(c, 0, -0.79, 0, -0.97, '#dba370', '#ad663d', '#6f432e'),
        0.052,
      )
      stroke(c, 0, -0.782, 1.231, -0.782, 0.039, '#f5d7a1')
      for (const a of balls) {
        if (a.float) stroke(c, a.x, a.y, a.x - 0.02, a.y - 0.22, 0.008, '#867156a3')
        sphere(c, a.x, a.y, a.r, a.col)
      }
      for (const p of burst) {
        c.globalAlpha = clamp(p.t * 2.8)
        disc(c, p.x, p.y, 0.028, p.col)
      }
      c.globalAlpha = 1
      function wood(x, y, u, w) {
        stroke(c, x, y, u, w, 0.114, '#754224')
        stroke(c, x - 0.012, y + 0.014, u - 0.012, w + 0.014, 0.072, '#b77946')
        stroke(c, x - 0.025, y + 0.03, u - 0.025, w + 0.03, 0.022, '#e7ac67')
      }
      wood(ax, -0.978, ax, ay - 0.296)
      for (const side of [-1, 1]) {
        const bx = ax + side * 0.107,
          by = ay + side * 0.09
        wood(ax, ay - 0.296, bx, by)
        stroke(c, bx, by, shot.flying ? ax : shot.x, shot.flying ? ay : shot.y, 0.035, '#644235')
        disc(c, bx, by, 0.044, '#f3a23b')
        if (side < 0) sphere(c, shot.x, shot.y, shot.r, shot.col)
      }
      if (held) {
        for (let k = 1; k < 11; k++) {
          const t = k * 0.048,
            x = shot.x + clamp((ax - shot.x) * 10, 2.13, 6.7) * t,
            y = shot.y + ((ay - shot.y) * 7.3 + 0.25) * t - ([4.26, 2.48, 1.84][v] * t * t) / 2
          if (x < 1.21 && y < 1.22) disc(c, x, y, 0.029 - 0.0014 * k, '#75442a7c')
        }
      }
    },
  }
}
export function trampoline(e, v) {
  const count = 35,
    net = [],
    balls = [],
    s = e.sound
  const nball = [1, 4, 9][v]
  for (let i = 0; i <= count; i++)
    net.push({
      x: (i / count - 0.5) * 2.08,
      y: -0.503 - 0.044 * Math.sin((i * Math.PI) / count),
      v: 0,
      rest: -0.503 - 0.044 * Math.sin((i * Math.PI) / count),
    })
  for (let k = 0; k < nball; k++)
    balls.push(
      ball2(
        (k - (nball - 1) / 2) * 0.174,
        0.49 + Math.sin(2.5 * k) * 0.148,
        v === 0 ? 0.182 : v === 1 ? 0.123 : 0.092,
        palette[k % 8],
      ),
    )
  function pick(p) {
    if (p.a) return
    const a = balls.find((q) => Math.hypot(q.x - p.x, q.y - p.y) < q.r + 0.065 && !q.held)
    if (a) {
      a.held = true
      p.a = a
    } else if (p.y > -0.33) {
      const q = balls.reduce((a, b) => (Math.abs(a.x - p.x) < Math.abs(b.x - p.x) ? a : b))
      q.vx = clamp((p.x - q.x) * 3, -2, 2)
      q.vy = -2.5
    }
  }
  function step(dt) {
    for (let i = 1; i < count; i++) {
      let a = net[i]
      a.v += ((net[i - 1].y + net[i + 1].y - 2 * a.y) * 7600 + (a.rest - a.y) * 91 - a.v * 3.2) * dt
    }
    for (let i = 1; i < count; i++) net[i].y += net[i].v * dt
    for (const p of e.hands.values()) {
      if (p.a) {
        p.a.x = clamp(p.x, -0.91, 0.91)
        p.a.y = clamp(p.y, -0.46, 1.08)
      } else if (p.y < -0.268)
        for (let i = 1; i < count; i++) {
          let a = net[i],
            k = Math.exp(-((a.x - p.x) ** 2) / 0.039)
          a.y += k * (clamp(p.y, -1, -0.25) - a.y) * 0.72
        }
    }
    for (let j = 0; j < balls.length; j++) {
      const b = balls[j]
      if (b.held) continue
      b.vy -= dt * 4.67
      b.x += dt * b.vx
      b.y += dt * b.vy
      const r = b.r
      if (Math.abs(b.x) + r > 1.02) {
        let sign = Math.sign(b.x)
        b.x = sign * (1.02 - r)
        b.vx = -sign * Math.abs(b.vx) * 0.91
      }
      if (b.y + r > 1.19) {
        b.y = 1.19 - r
        b.vy = -Math.abs(b.vy) * 0.91
      }
      const idx = Math.round((b.x / 2.08 + 0.5) * count),
        u = net[idx]
      if (b.y - r < u.y) {
        const speed = u.v - b.vy
        b.y = u.y + r
        if (speed > 0) {
          b.vy = clamp(b.vy + speed * 1.682, 0.01, 5)
          b.vx = clamp(b.vx * 0.955 + (net[idx - 1].y - net[idx + 1].y) * speed * 1.5, -1.88, 1.88)
          for (let i = 1; i < count; i++) net[i].v -= speed * 0.412 * Math.exp(-((idx - i) ** 2) / 10)
          if (speed > 0.41) {
            s.play('soft', b.x, clamp(0.13 * speed, 0.1, 0.72), 1.26)
            s.buzz(1)
          }
        }
      }
      for (let k = 0; k < j; k++) if (!balls[k].held) contact(b, balls[k], 0.78)
    }
  }
  let active = 8
  return {
    span: 2.73,
    down(p) {
      pick(p)
      s.buzz(1)
      active = 8
    },
    up(p) {
      if (p.a) {
        p.a.held = false
        p.a.vx = clamp(p.vx * 0.43, -3, 3)
        p.a.vy = clamp(p.vy * 0.43, -4.5, 4.5)
      }
      active = 8
    },
    tick(dt) {
      for (let k = 0; k < 7; k++) step(dt / 7)
      if (active > 0 || balls.some((b) => Math.abs(b.vy) > 0.16 || Math.abs(b.vx) > 0.14)) {
        e.draw(0.1)
        active -= dt
      }
    },
    paint(c) {
      shade(c, 1.13, -1.007)
      for (const side of [-1, 1]) {
        stroke(c, side * 1.04, -0.937, side * 1.04, -0.48, 0.081, '#818692')
        stroke(c, side * 1.033, -0.92, side * 1.033, -0.48, 0.028, '#eff1e4')
        tile(c, side * 1.04, -0.946, 0.233, 0.086, '#453e48')
        disc(c, side * 1.04, -0.5, 0.076, '#ef8145')
      }
      for (let i = 1; i <= count; i++) {
        const a = net[i - 1],
          b = net[i]
        for (let k = 0; k < 4; k++)
          stroke(
            c,
            a.x,
            a.y - k * 0.025,
            b.x,
            b.y - k * 0.025,
            0.034,
            k === 0 ? '#5fbeb2' : k === 3 ? '#314354' : i % 2 ? '#436175' : '#3a5568',
          )
      }
      for (const b of balls) sphere(c, b.x, b.y, b.r, b.col)
    },
  }
}
