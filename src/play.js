import { clamp, tau, damp, mix, grad, disc, rounded, nearLine, rand } from './common.js'
import { tile, palette, shuffle } from './puzzle.js'
export function tower(e, i) {
  const s = e.sound,
    pieces = [],
    drop = []
  let x = -0.68,
    y = 0,
    camera = 0,
    direction = 1,
    waiting = 0
  function init() {
    pieces.length = 0
    pieces.push({ x: 0, y: -0.835, w: 1.52, c: palette[1] })
    x = -0.68
    camera = 0
    y = 0
    waiting = 0
  }
  init()
  const top = () => pieces[pieces.length - 1]
  function down() {
    if (waiting > 0) return
    const n = pieces.length,
      t = top(),
      w = t.w
    if (Math.abs(t.x - x) < 0.056) x = t.x
    const l = Math.max(t.x - w / 2, x - w / 2),
      r = Math.min(t.x + w / 2, x + w / 2)
    const col = palette[(n + 1) % 8]
    if (r - l < 0.044) {
      drop.push({ x, y: t.y + 0.186, w, c: col, v: 0, angle: 0 })
      s.play('thud', x, 0.73)
      waiting = 0.67
      e.hint('搭到了 ' + (n - 1) + ' 层 · 这一块再试一次')
      return
    }
    if (w - r + l > 0.01) {
      const over = x < t.x ? l - (w - r + l) / 2 : r + (w - r + l) / 2
      drop.push({ x: over, y: t.y + 0.186, w: w - r + l, c: col, v: 0, angle: 0 })
    }
    pieces.push({ x: (l + r) / 2, y: t.y + 0.186, w: r - l, c: col })
    x = (n % 2 ? -1 : 1) * 0.921
    direction = n % 2 ? 1 : -1
    s.play('clack', x, 0.88, 1.034)
    s.buzz(1)
    e.hint(n + ' 层' + (t.x === (l + r) / 2 ? ' · 完美对齐' : ' · 轻点继续'))
    if (pieces.length > 1 && top().w < 0.166) top().w = 0.166
  }
  function layer(c, x, y, w, col) {
    tile(c, x, y, w, 0.172, col, 0.032)
    c.fillStyle = '#ffffff40'
    rounded(c, x - w / 2 + 0.02, y + 0.041, w - 0.04, 0.021, 0.008)
    c.fill()
  }
  return {
    span: 2.71,
    down,
    thumbnail() {
      for (let j = 0; j < 7; j++) {
        x = 0.032 * j
        down()
      }
    },
    paint(c, dt) {
      e.draw(0.08)
      waiting -= dt
      const t = top()
      camera = damp(camera, Math.max(0, t.y - 0.441), 8, dt)
      x += direction * dt * [0.69, 1.11, 1.71][i]
      const limit = 1.27 - t.w * 0.38
      if (Math.abs(x) > limit) {
        direction = -Math.sign(x)
        x = limit * Math.sign(x)
      }
      tile(c, 0, -1.004, 2.249, 0.162, '#89745d')
      c.save()
      c.translate(0, -camera)
      for (const b of pieces.slice(-17)) layer(c, b.x, b.y, b.w, b.c)
      if (waiting <= 0) layer(c, x, t.y + 0.186, t.w, palette[(pieces.length + 1) % 8])
      for (let j = drop.length - 1; j >= 0; j--) {
        const a = drop[j]
        a.v -= dt * 5
        a.y += a.v * dt
        a.angle -= Math.sign(a.x) * dt * 2
        c.save()
        c.translate(a.x, a.y)
        c.rotate(a.angle)
        layer(c, 0, 0, a.w, a.c)
        c.restore()
        if (a.y - camera < -1.6) drop.splice(j, 1)
      }
      c.restore()
    },
  }
}
export function maze(e, i) {
  const s = e.sound,
    n = [6, 9, 13][i],
    u = 2.13 / n,
    d = [
      [1, 0],
      [0, 1],
      [-1, 0],
      [0, -1],
    ]
  let walls = [],
    visited = {},
    stack = [],
    ball = [0, 0],
    x = 0,
    y = 0,
    done = false,
    round = 0
  const position = (k) => [k % n, Math.floor(k / n)]
  const cell = (x, y) => (x < 0 || x >= n || y < 0 || y >= n ? -1 : x + y * n)
  function carve() {
    stack = [0]
    visited = { 0: true }
    walls = Array(n * n).fill(15)
    ball = [0, 0]
    done = false
    x = y = 0
    round++
    while (stack.length) {
      const k = stack[stack.length - 1],
        [a, b] = position(k)
      const way = shuffle([0, 1, 2, 3]).find((w) => {
        const j = cell(a + d[w][0], b + d[w][1])
        return j >= 0 && !visited[j]
      })
      if (way === undefined) {
        stack.pop()
        continue
      }
      const next = cell(a + d[way][0], b + d[way][1])
      walls[k] &= ~(1 << way)
      walls[next] &= ~(1 << (way + 2) % 4)
      visited[next] = 1
      stack.push(next)
    }
  }
  carve()
  function down(p) {
    if (done) {
      carve()
      e.hint('第 ' + round + ' 座迷宫 · 滚向绿色终点')
      return
    }
    p.delay = 0
  }
  function step(p) {
    const [bx, by] = ball,
      k = cell(bx, by),
      dx = p.x / u + (n - 1) / 2 - bx,
      dy = (n - 1) / 2 - p.y / u - by
    const choices =
      Math.abs(dx) > Math.abs(dy) ? [dx > 0 ? 0 : 2, dy > 0 ? 1 : 3] : [dy > 0 ? 1 : 3, dx > 0 ? 0 : 2]
    for (const w of choices) {
      if (walls[k] & (1 << w) || Math.abs(w % 2 ? dy : dx) < 0.43) continue
      ball = [bx + d[w][0], by + d[w][1]]
      s.play('clack', p.x, 0.42, 1.14)
      s.buzz(1)
      if (cell(...ball) === n * n - 1) {
        done = true
        e.hint('顺利抵达 · 轻点生成新迷宫')
        s.play('pop', p.x)
      }
      return
    }
  }
  return {
    span: 2.58,
    down,
    move(p) {
      if (!done && p.delay <= 0) {
        step(p)
        p.delay = 0.042
      }
    },
    tick(dt) {
      if (!done)
        for (const p of e.hands.values()) {
          p.delay -= dt
          if (p.delay <= 0) {
            step(p)
            p.delay = 0.098
          }
        }
      x = damp(x, ball[0], 36, dt)
      y = damp(y, ball[1], 36, dt)
    },
    paint(c) {
      tile(c, 0, 0, 2.298, 2.298, '#9e6c49', 0.091)
      tile(c, 0, 0, 2.155, 2.155, '#ffdd9f', 0.028)
      c.save()
      c.translate(-1.065, 1.065)
      c.scale(u, -u)
      const q = n - 0.5
      disc(c, q, q, 0.327, '#438567')
      disc(c, q, q, 0.172, '#c3f2c2')
      c.lineWidth = 0.104
      c.strokeStyle = '#875638'
      c.lineCap = 'round'
      c.beginPath()
      for (let k = 0; k < walls.length; k++) {
        const [a, b] = position(k),
          w = walls[k]
        if (w & 1) {
          c.moveTo(a + 1, b)
          c.lineTo(a + 1, b + 1)
        }
        if (w & 2) {
          c.moveTo(a, b + 1)
          c.lineTo(a + 1, b + 1)
        }
      }
      c.moveTo(0, n)
      c.lineTo(0, 0)
      c.lineTo(n, 0)
      c.stroke()
      const g = c.createRadialGradient(x + 0.39, y + 0.375, 0.01, x + 0.5, y + 0.5, 0.326)
      g.addColorStop(0, '#fff9c3')
      g.addColorStop(0.46, '#fc7160')
      g.addColorStop(1, '#953423')
      disc(c, x + 0.5, y + 0.5, 0.318, g)
      c.restore()
    },
    state: () => ({ walls, ball, done }),
  }
}
function cross(a, b, c) {
  return (b.x - a.x) * (c.y - a.y) - (c.x - a.x) * (b.y - a.y)
}
export function knot(e, i) {
  const s = e.sound,
    n = [5, 7, 10][i]
  let points = [],
    done = false,
    knots = 0,
    round = 0
  function compute() {
    knots = 0
    points.forEach((t) => (t.crossed = false))
    for (let j = 0; j < n; j++)
      for (let k = j + 2; k < n; k++) {
        const a = points[j],
          b = points[(j + 1) % n],
          c = points[k],
          d = points[(k + 1) % n]
        if (cross(a, b, c) * cross(a, b, d) < -1e-6 && cross(c, d, a) * cross(c, d, b) < -1e-6) {
          a.crossed = c.crossed = true
          knots++
        }
      }
  }
  function init() {
    round++
    done = false
    points = []
    for (let j = 0; j < n; j++) {
      const a = (j * tau) / n + 0.3
      points.push({ x: 0.91 * Math.cos(a), y: 0.91 * Math.sin(a) })
    }
    do {
      shuffle(points)
      compute()
    } while (!knots)
    e.hint('拖动圆点解开交叉 · 还剩 ' + knots + ' 处')
  }
  init()
  function move(t) {
    if (!t.o || done) return
    const next = { x: clamp(t.x, -1.046, 1.046), y: clamp(t.y, -1.046, 1.046) }
    if (points.some((p) => p !== t.o && Math.hypot(p.x - next.x, p.y - next.y) < 0.19)) return
    Object.assign(t.o, next)
    const before = knots
    compute()
    if (before !== knots) {
      s.play('click', t.x, 0.64)
      s.buzz(1)
    }
    e.hint('拖动圆点解开交叉 · 还剩 ' + knots + ' 处')
  }
  return {
    span: 2.64,
    down(t) {
      if (done) {
        init()
        return
      }
      t.o = points.find((p) => Math.hypot(t.x - p.x, t.y - p.y) < 0.16)
    },
    move,
    up(t) {
      if (!done && !knots && t.o) {
        done = true
        e.hint('第 ' + round + ' 轮解开了 · 轻点再来一轮')
        s.play('pop')
        s.buzz(2)
      }
    },
    paint(c) {
      for (let j = 0; j < n; j++) {
        const p = points[j],
          q = points[(j + 1) % n]
        c.beginPath()
        c.lineWidth = 0.026
        c.strokeStyle = p.crossed ? '#df614c' : '#459187'
        c.moveTo(p.x, p.y)
        c.lineTo(q.x, q.y)
        c.stroke()
      }
      for (const p of points) {
        disc(c, p.x, p.y - 0.017, 0.103, '#49706368')
        disc(c, p.x, p.y, 0.103, '#fff9e8')
        disc(c, p.x, p.y, 0.074, grad(c, p.x, p.y + 0.069, p.x, p.y - 0.069, '#7ad1b1', '#327a68'))
      }
    },
  }
}
export function organizer(e, i) {
  const n = [3, 4, 5][i],
    s = e.sound,
    w = 2.08 / n,
    x = (j) => (j - (n - 1) / 2) * w
  let tokens = [],
    round = 0,
    done = false
  function init() {
    round++
    done = false
    const ids = shuffle(Array.from({ length: n * 3 }, (_, j) => j % n))
    tokens = ids.map((k, j) => ({
      k,
      x: x(j % n),
      y: -0.237 - 0.325 * Math.floor(j / n),
      ox: x(j % n),
      oy: -0.237 - 0.325 * Math.floor(j / n),
      placed: false,
    }))
  }
  init()
  function drag(t) {
    if (t.token) {
      t.token.x = t.x
      t.token.y = t.y
    }
  }
  return {
    span: 2.63,
    down(t) {
      if (done) {
        init()
        e.hint('第 ' + round + ' 轮 · 按色收纳')
        return
      }
      t.token = tokens.find((q) => !q.placed && !q.held && Math.hypot(q.x - t.x, q.y - t.y) < 0.202)
      if (t.token) {
        t.token.held = true
        s.buzz(1)
      }
    },
    move: drag,
    up(t, cancel) {
      const q = t.token
      if (!q) return
      q.held = false
      if (!cancel && t.y > 0.062 && Math.abs(t.x - x(q.k)) <= w * 0.51) {
        q.ox = x(q.k)
        q.oy = 0.273 + 0.293 * tokens.filter((a) => a.placed && a.k === q.k).length
        q.placed = true
        s.play('clack', t.x, 0.74)
        s.buzz(2)
        if (tokens.every((t) => t.placed)) {
          done = true
          s.play('pop')
          e.hint('收纳完成 · 轻点继续')
        }
      } else s.play('key', t.x, 0.49, 0.69)
      e.draw(0.46)
    },
    paint(c, dt) {
      tile(c, 0, 0, 2.282, 2.233, '#d0ad80', 0.102)
      for (let j = 0; j < n; j++) {
        tile(c, x(j), 0.565, w - 0.055, 0.928, palette[j], 0.076)
        tile(c, x(j), 0.565, w - 0.103, 0.877, '#FFFFFF65', 0.058)
      }
      tile(c, 0, -0.555, 2.106, 0.962, '#f2d8b5', 0.089)
      for (const q of tokens.slice().sort((a, b) => Number(!!a.held) - Number(!!b.held))) {
        if (!q.held) {
          q.x = damp(q.x, q.ox, 21, dt)
          q.y = damp(q.y, q.oy, 21, dt)
        }
        const r = q.held ? 0.156 : 0.13
        disc(c, q.x, q.y - 0.029, r, '#7959346b')
        const g = c.createRadialGradient(q.x - 0.05, q.y + 0.061, 0, q.x, q.y, r)
        g.addColorStop(0, '#fffff5')
        g.addColorStop(0.4, palette[q.k])
        g.addColorStop(0.998, palette[q.k])
        disc(c, q.x, q.y, r, g)
        c.strokeStyle = '#251d232b'
        c.lineWidth = 0.009
        c.stroke()
        disc(c, q.x, q.y, 0.034, '#653d3375')
      }
    },
  }
}
