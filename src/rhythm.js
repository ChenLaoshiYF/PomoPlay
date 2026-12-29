import { clamp, tau, rand, damp, disc, rounded, grad, surface } from './common.js'
import { blownGlass, throat, brass } from './vessel.js'
import { palette } from './puzzle.js'
import { bed, catapult, relax, ring } from './rebound.js'
export function stroke(c, x1, y1, x2, y2, w, col) {
  c.beginPath()
  c.moveTo(x1, y1)
  c.lineTo(x2, y2)
  c.lineCap = 'round'
  c.lineWidth = w
  c.strokeStyle = col
  c.stroke()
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
    this.flight = new Uint8Array(W * H)
    this.tick = 0
    this.inside = []
    this.mode = v
    const neck = (this.aperture = [0.028, 0.052, 0.016][v])
    for (let y = 0; y < H; y++) {
      const h = Math.abs((y - 91) / S)
      const r = throat(h, neck)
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
      if (d[k] || k < 0 || k >= d.length) {
        this.flight[i] = 0
        continue
      }
      // In the packed bed the slip distance is one cell. Under the neck
      // unsupported grains accelerate and spread into a discontinuous jet.
      // Every cell on that path must be free, even in the tilted vessel.
      let fall = 0
      if (k === i + delta && d[k + delta] === 0) {
        fall = Math.min(19, this.flight[i] + 1)
        const extra = Math.min(3, Math.floor(fall * 0.19 + Math.random()))
        for (let step = 0; step < extra && d[k + delta] === 0; step++) k += delta
        if (fall > 5 && Math.random() < 0.034) {
          const drift = order[(j + (Math.random() < 0.5 ? 6 : 2)) & 7]
          if (d[k + drift] === 0) k += drift
        }
      }
      this.flight[k] = fall
      this.flight[i] = 0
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
    shell = blownGlass(e, box.aperture),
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
  const shadeMap = new Float32Array(W * H)
  for (const k of box.inside) {
    const y = Math.abs((Math.floor(k / W) - 91) / 92)
    const side = ((k % W) - 56) / (throat(y, box.aperture) * 92 + 0.6)
    shadeMap[k] = 1 - 0.24 * side * side - 0.105 * side
  }
  function raster() {
    const p = img.data,
      near = Math.cos(a) > 0 ? -W : W
    for (const k of box.inside) {
      const d = box.d[k],
        i = k * 4
      if (d) {
        const col = colors[d - 1]
        const light = shadeMap[k] + (box.d[k + near] === 0 ? 0.13 : 0) - (box.d[k - near] === 255 ? 0.18 : 0)
        p[i] = col[0] * light
        p[i + 1] = col[1] * light
        p[i + 2] = col[2] * light
        p[i + 3] = 255
      } else p[i + 3] = 0
    }
    tex.putImageData(img, 0, 0)
    shell.sand(tex)
  }
  raster()
  return {
    span: 2.78,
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
      shade(c, 0.94 + 0.27 * Math.abs(Math.sin(a)), -1.125)
      c.save()
      c.rotate(a)
      shell.draw(c, a)
      for (const i of [-1, 1]) {
        const x = 0.678 * i
        brass(c, x, 0, 0.053, 1.99)
        for (const end of [-1, 1]) {
          brass(c, x, end * 0.83, 0.082, 0.165)
          brass(c, x, end * 0.774, 0.092, 0.026)
          brass(c, x, end * 0.926, 0.116, 0.075)
        }
      }
      for (const i of [-1, 1]) {
        brass(c, 0, i * 0.927, 1.015, 0.037)
        brass(c, 0, i * 0.962, 1.443, 0.047)
        rounded(c, -0.747, i * 1.026 - 0.05, 1.494, 0.1, 0.028)
        c.fillStyle = grad(
          c,
          0,
          i * 1.026 - 0.05,
          0,
          i * 1.026 + 0.05,
          '#321c1a',
          '#5f2d1b',
          '#924b27',
          '#492015',
        )
        c.fill()
        c.fillStyle = grad(
          c,
          -0.75,
          0,
          0.75,
          0,
          '#18090ae0',
          '#ffe8a64d',
          '#ffdead14',
          '#18060b34',
          '#140602b8',
        )
        c.fill()
        brass(c, 0, i * 1.085, 1.533, 0.036)
        brass(c, 0, i * 1.019, 1.497, 0.012, 0.005)
        stroke(c, -0.651, i * 1.047, 0.651, i * 1.047, 0.005, '#ffe4a65a')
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
  if (imp > 0.38) {
    ring(a, imp * fa)
    ring(b, imp * fb)
  }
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
    idle = 0,
    burst = [],
    kick = 0,
    kickV = 0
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
    const dx = clamp(p.x - ax, -0.564, 0),
      dy = clamp(p.y - ay, -0.652, 0.461)
    shot.x = ax + dx
    shot.y = ay + dy
    const tension = clamp(Math.hypot(dx, dy) / 0.78)
    s.play('rub', p.x, 0.14 + 0.36 * tension, 0.81 + 0.44 * tension)
  }
  const gravity = [4.26, 2.48, 1.84][v]
  function v0() {
    return Math.min((ay - shot.y) * 7.3 + 0.25, Math.sqrt(Math.max(0, 2 * gravity * (1.058 - shot.y))))
  }
  function run(dt) {
    const bset = shot.flying ? [...balls, shot] : balls
    let impact = 0
    for (let i = bset.length - 1; i >= 0; i--) {
      const a = bset[i]
      relax(a, dt)
      if (!a.float && !a.rest) {
        a.vy -= gravity * dt
        a.x += dt * a.vx
        a.y += dt * a.vy
        if (a.y < -0.78 + a.r && a.x > 0.01 && a.x < 1.236 && a.y > -0.939 && a.vy < 0) {
          impact = Math.max(impact, -a.vy * 0.68)
          a.y = -0.78 + a.r
          if (a.vy < -0.3) ring(a, -a.vy)
          a.vy *= -0.51
          a.vx *= Math.exp(-dt * 9)
          a.spin = damp(a.spin || 0, -a.vx / a.r, 26, dt)
          if (Math.abs(a.vy) < 0.024) a.vy = 0
        }
      }
      for (let j = 0; j < i; j++) {
        const b = bset[j]
        if ((a.rest || a.float) && (b.rest || b.float)) continue
        const imp = contact(a, b, b.float ? 0.18 : 0.68)
        if (!imp) continue
        if ((a.rest || b.rest) && imp > 0.08) for (const other of balls) other.rest = false
        impact = Math.max(impact, imp)
        b.rest = false
        a.rest = false
        if (b.float && !b.popped) {
          for (let k = 0; k < 16; k++)
            burst.push({
              x: b.x,
              y: b.y,
              vx: rand(-1.1, 1.1),
              vy: rand(-1, 1),
              t: 0.44,
              col: b.col,
            })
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
      if (balls[k].popped || balls[k].y < -1.55 || balls[k].x < -1.6 || balls[k].x > 1.64) balls.splice(k, 1)
  }
  return {
    span: 2.88,
    state: () => ({ balls, shot, kick }),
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
      shot.vy = v0()
      shot.spin = clamp(-shot.vx * 1.46 + shot.vy * 0.52, -10, 10)
      kickV = Math.hypot(shot.vx, shot.vy) * 0.71
      shot.flying = true
      until = 2
      s.play('snap', shot.x, 0.71, 0.63)
      s.buzz(2)
    },
    tick(dt) {
      const moving = balls.some(
        (b) => !b.rest && !b.float && (b.y < -0.792 || Math.abs(b.vx) > 0.075 || Math.abs(b.vy) > 0.13),
      )
      if (shot.flying || idle > 0 || burst.length || moving) {
        if (shot.flying) {
          until -= dt
          idle = 2
        }
        const n = Math.max(1, Math.ceil(dt * 240))
        for (let step = 0; step < n; step++) {
          const ds = dt / n
          kickV -= (1590 * kick + 21 * kickV) * ds
          kick += kickV * ds
          run(ds)
        }
        for (const b of burst) {
          b.x += dt * b.vx
          b.y += dt * b.vy
          b.vy -= dt * 2
          b.t -= dt
        }
        burst = burst.filter((b) => b.t > 0)
        if (shot.flying && (until <= 0 || shot.y < -1.48 || shot.x < -1.6 || shot.x > 1.64)) reload()
        if (!balls.length && !shot.flying) {
          stack()
          e.hint('全部击落 · 新的一组来了')
        }
        idle -= dt
        e.draw(0.15)
      }
    },
    paint(c) {
      shade(c, 1.34, -1.032)
      catapult(c, ax, ay, shot, balls, kick)
      for (const p of burst) {
        c.globalAlpha = clamp(p.t * 2.8)
        disc(c, p.x, p.y, 0.025, p.col)
      }
      c.globalAlpha = 1
      if (held) {
        for (let k = 1; k < 11; k++) {
          const t = k * 0.048,
            x = shot.x + clamp((ax - shot.x) * 10, 2.13, 6.7) * t,
            y = shot.y + v0() * t - gravity * t * t * 0.5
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
      a.v += ((net[i - 1].y + net[i + 1].y - 2 * a.y) * 29100 + (a.rest - a.y) * 169 - a.v * 1.9) * dt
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
          a.v += dt * k * (4320 * (clamp(p.y, -0.96, -0.25) - a.y) - 108 * a.v)
        }
    }
    for (let j = 0; j < balls.length; j++) {
      const b = balls[j]
      relax(b, dt)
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
      // Integrate the force over the patch of fabric underneath the ball.
      // Equal and opposite impulses go back to those nodes. An incoming
      // wave may lift a ball, separating cloth cannot pull it back down.
      const idx = (b.x / 2.08 + 0.5) * count,
        left = Math.max(1, Math.floor(idx) - 3),
        right = Math.min(count - 1, Math.ceil(idx) + 3)
      const spread = b.r * 9.2 + 0.23
      let w = 0,
        y = 0,
        v = 0,
        slope = 0
      for (let i = left; i <= right; i++) {
        const k = Math.max(0, 1 - ((idx - i) / spread) ** 2) ** 2
        w += k
        y += net[i].y * k
        v += net[i].v * k
        slope += (k * (net[i + 1].y - net[i - 1].y) * count) / 4.16
      }
      y /= w
      v /= w
      slope = clamp(slope / w, -0.95, 0.95)
      const norm = 1 / Math.hypot(1, slope),
        depth = r - (b.y - y) * norm
      if (depth > 0) {
        const speed = (v - b.vy + slope * b.vx) * norm
        const mass = Math.max(0.29, (b.r / 0.182) ** 2)
        const impulse = dt * norm * Math.max(0, 2940 * depth + 2.1 * speed)
        b.vy = clamp(b.vy + impulse, -6.2, 6.2)
        b.vx = clamp(b.vx - impulse * slope, -2.24, 2.24) * Math.exp(-dt * 3)
        b.spin = damp(b.spin || 0, -b.vx / b.r, 18, dt)
        for (let i = left; i <= right; i++) {
          const k = Math.max(0, 1 - ((idx - i) / spread) ** 2) ** 2
          net[i].v -= (impulse * (mass / 0.039) * k) / w
        }
        if (speed > 0.5 && !b.touching) {
          s.play(
            'soft',
            b.x,
            clamp(0.16 * speed, 0.1, 0.78),
            clamp(1.14 + (0.142 - r) * 3 + 0.043 * speed, 0.87, 1.61),
          )
          ring(b, speed)
          s.buzz(speed > 3.2 ? 2 : 1, 'soft')
        }
        b.touching = true
      } else b.touching = false
      if (b.y < -1.12) {
        b.y = -1.12
        b.vy = Math.max(0, b.vy)
      }
      for (let k = 0; k < j; k++) if (!balls[k].held) contact(b, balls[k], 0.78)
    }
  }
  let active = 8
  return {
    span: 2.73,
    state: () => ({ balls, net }),
    down(p) {
      pick(p)
      s.buzz(1)
      active = 8
    },
    up(p, cancel) {
      if (p.a) {
        p.a.held = false
        p.a.vx = cancel ? 0 : clamp((p.vx || 0) * 0.43, -3, 3)
        p.a.vy = cancel ? 0 : clamp((p.vy || 0) * 0.43, -4.5, 4.5)
        p.a.spin = (-p.a.vx * 0.68) / p.a.r
      }
      active = 8
    },
    tick(dt) {
      const n = Math.max(1, Math.ceil(dt * 360))
      for (let k = 0; k < n; k++) step(dt / n)
      if (active > 0 || balls.some((b) => Math.abs(b.vy) > 0.16 || Math.abs(b.vx) > 0.14)) {
        e.draw(0.1)
        active -= dt
      }
    },
    paint(c) {
      shade(c, 1.13, -1.007)
      bed(c, net, balls)
    },
  }
}
