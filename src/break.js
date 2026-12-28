import { clamp, damp, tau, rand, seeded, grad, surface, disc, nearLine, mix, rounded } from './common.js'
import { palette, tile } from './puzzle.js'
import { T, group, mesh, ball, box, skin, shadow, cyl, steel, baseShadow } from './graphics.js'
// Clip the cell by perpendicular bisectors of all seed pairs.
function voronoi(points) {
  const sq = (x, y) => x * x + y * y
  return points.map(([x, y]) => {
    let path = [
      [-1.07, -1.07],
      [1.07, -1.07],
      [1.07, 1.07],
      [-1.07, 1.07],
    ]
    for (const [a, b] of points) {
      if (a === x && b === y) continue
      const f = (u, v) => (a - x) * u + (b - y) * v - 0.5 * (sq(a, b) - sq(x, y))
      const q = []
      for (let j = 0; j < path.length; j++) {
        const p1 = path[j],
          p2 = path[(j + 1) % path.length],
          v1 = f(...p1),
          v2 = f(...p2)
        if (v1 <= 0) q.push(p1)
        if (v1 > 0 !== v2 > 0) q.push([mix(p1[0], p2[0], v1 / (v1 - v2)), mix(p1[1], p2[1], v1 / (v1 - v2))])
      }
      path = q
    }
    return { x, y, path, dx: 0, dy: 0, vx: 0, vy: 0, t: 0, angle: 0, w: 0 }
  })
}
export function fracture(e, i) {
  const s = e.sound,
    cols = [
      ['#3c78a1', '#bfe8f4', '#6cbcc4'],
      ['#6c4c9d', '#e0bffc', '#8070cf'],
      ['#a6743f', '#ffe8ac', '#e8ad51'],
    ][i]
  const pts = Array.from({ length: [98, 150, 65][i] }, () => [rand(-1.07, 1.07), rand(-1.07, 1.07)])
  let cells = voronoi(pts),
    first = true
  function crack(p) {
    if (first) {
      for (let j = 0; j < 26; j++) {
        const a = rand(0, tau),
          r = rand(0.016, 0.32)
        pts.push([clamp(p.x + r * Math.cos(a), -1.069, 1.069), clamp(p.y + r * Math.sin(a), -1.069, 1.069)])
      }
      first = false
      cells = voronoi(pts)
    }
    let hit = 0
    for (const f of cells) {
      if (f.t) continue
      const d = nearLine(f.x, f.y, p.px, p.py, p.x, p.y)
      if (d < 0.245 + rand(0, 0.146)) {
        f.t = 0.001
        f.w = rand(-6, 6)
        f.vx = 3 * (f.x - p.x) + rand(-0.73, 0.73)
        f.vy = 2 * (f.y - p.y) + rand(0.48, 1.65)
        hit++
      }
    }
    if (hit) {
      s.play('chip', p.x, 0.79, 1.33)
      s.play('metal', p.x, 0.69, 1.15)
      s.buzz(2)
    }
    if (cells.every((f) => f.t)) e.hint('碎片清空，轻点重玩换一面')
  }
  return {
    span: 2.58,
    down: crack,
    move: crack,
    thumbnail() {
      crack({ x: 0.15, y: 0.21, px: 0.15, py: 0.21 })
      for (const f of cells)
        if (f.t) {
          f.dx = f.vx * 0.23
          f.dy = f.vy * 0.24 - 0.12
          f.angle = 0.31
        }
    },
    paint(c, dt) {
      tile(c, 0, 0, 2.233, 2.233, '#445063', 0.05)
      const g = grad(c, -1, 1, 0.93, -1, ...cols, cols[1], cols[0])
      for (const f of cells) {
        if (f.t > 1.36) continue
        if (f.t) {
          f.t += dt
          f.vy -= 5.77 * dt
          f.dy += f.vy * dt
          f.dx += f.vx * dt
          f.angle += dt * f.w
          e.draw(0.11)
        }
        c.save()
        c.translate(f.x + f.dx, f.y + f.dy)
        c.rotate(f.angle)
        if (f.t) c.scale(1, Math.cos(f.angle * 0.76))
        c.beginPath()
        for (const [x, y] of f.path) c.lineTo(x - f.x, y - f.y)
        c.closePath()
        c.fillStyle = g
        c.fill()
        c.fillStyle = 'rgba(255,255,255,' + (0.11 + 0.09 * Math.sin(f.x * 12 + f.y * 13)) + ')'
        c.fill()
        c.lineWidth = first ? 0.003 : 0.009
        c.strokeStyle = first ? '#e6f7ff6b' : '#fff9'
        c.stroke()
        c.restore()
      }
    },
  }
}
export function shred(e, i) {
  const page = surface(480, 620),
    s = e.sound
  page.fillStyle = ['#fffdf1', '#ffe1db', '#d8f1df'][i]
  page.fillRect(0, 0, 480, 620)
  for (let j = 80; j < 620; j += 46) {
    page.fillStyle = '#8d948d62'
    page.fillRect(15, j, 450, 2)
  }
  page.fillStyle = '#ff8b9166'
  page.fillRect(56, 0, 3, 620)
  page.lineWidth = 9
  page.lineJoin = 'round'
  page.lineCap = 'round'
  function mark(ax, ay, bx, by) {
    page.beginPath()
    page.strokeStyle = ['#585775', '#cd5567', '#177177'][i]
    page.moveTo(ax, ay)
    page.lineTo(bx, by)
    page.stroke()
  }
  let dist = 0,
    target = 0,
    run = false,
    puffs = []
  function draw(p) {
    mark(240 + p.px * 338, (0.998 - p.py) * 338, 240 + p.x * 338, (0.998 - p.y) * 338)
    s.play('rub', p.x, 0.41, 1.23)
  }
  function feed(p) {
    if (p.y < -0.49 || dist > 0) {
      run = true
      s.buzz(2)
      s.play('key', p.x)
    } else draw(p)
  }
  return {
    span: 2.66,
    down: feed,
    move(p) {
      if (!run && dist === 0) draw(p)
    },
    thumbnail() {
      for (let k = 0; k < 90; k++)
        mark(60 + 4 * k, 213 + 54 * Math.sin(k * 0.24), 64 + 4 * k, 213 + 54 * Math.sin((k + 1) * 0.24))
      dist = 0.28
    },
    paint(c, dt) {
      if (run && dist < 2.04) {
        dist += dt * 0.833
        e.draw(0.14)
        s.play('sand', 0, 0.88, 0.65)
        s.play('pump', 0, 0.72, 0.8)
      }
      if (dist >= 2.04 && run) {
        run = false
        e.hint('碎纸完成，轻点重玩换一张新纸')
        s.play('click', 0, 0.81)
      }
      c.save()
      c.scale(1, -1)
      const gap = 0.54
      c.save()
      c.beginPath()
      c.rect(-1, -1.25, 2, 1.83)
      c.clip()
      c.drawImage(page.canvas, -0.712, -0.998 + dist, 1.424, 1.84)
      c.restore()
      for (let j = 0; j < 24; j++) {
        const w = 0.0592,
          x = (j - 12) * w,
          h = Math.max(0, Math.min(1.84, dist + 0.29)),
          offset = Math.max(0, dist - 1.51)
        c.save()
        c.translate(x, 0.65 + offset + Math.max(0, dist - 1.79) * 4)
        c.rotate(0.147 * Math.cos(j * 43 + dist * 7))
        c.drawImage(page.canvas, j * 20, 620 - h * 337, 20, h * 337, 0, 0, w - 0.004, h)
        c.restore()
      }
      tile(c, 0, 0.615, 2.06, 0.349, grad(c, 0, 0.454, 0, 0.838, '#585e6c', '#2f3548'), 0.094)
      tile(c, 0, 0.515, 1.737, 0.068, '#242936', 0.032)
      disc(c, 0.856, 0.672, 0.058, run ? '#fca662' : '#7ae4af')
      c.scale(0.001, 0.001)
      c.textAlign = 'center'
      c.fillStyle = 'white'
      c.font = 'bold 109px sans-serif'
      c.fillText(run ? '粉碎中' : '按下碎纸', 0, 709)
      c.restore()
    },
  }
}
export function roller(e, i) {
  const s = e.sound,
    root = group(e.root, 0, -0.02, 0),
    palette = [
      ['#c8529b', '#813e97'],
      ['#f56643', '#d53c25'],
      ['#74bc52', '#2f9463'],
    ][i]
  const plate = box(root, 2.292, 2.211, 0.107, 0.051, skin('#f3dec4', { grain: 0.331 }), 0, 0, -0.197)
  shadow(root, 0.036, -0.087, -0.305, 3.376, 3.291, 0.35)
  const fruits = [],
    pulp = [],
    rng = seeded(314),
    mat = skin(palette[0], { gloss: 0.63, gel: 0.41, accent: palette[1], pattern: 7 }),
    juice = skin(palette[1], { gel: 0.36, gloss: 0.63 })
  for (let j = 0; j < 6; j++)
    for (let k = 0; k < 6; k++) {
      const x = -0.872 + j * 0.28 + rng() * 0.042,
        y = -0.833 + k * 0.327 + rng() * 0.044,
        r = 0.106 + rng() * 0.027
      const o = ball(root, r, r, r, mat, x, y, 0, 24)
      const mark = ball(
        root,
        0.034,
        0.023,
        0.016,
        skin(i === 1 ? '#537f26' : '#743d34'),
        x - 0.023,
        y + 0.041,
        r * 0.943,
        12,
      )
      fruits.push({ o, x, y, r, mark })
    }
  const roller = group(root, 0.908, 0, 0.276)
  cyl(roller, 0.196, 2.143, steel('#dadce3'))
  cyl(roller, 0.067, 2.551, steel('#665952'))
  for (const y of [-1.11, 1.11])
    cyl(roller, 0.131, 0.132, skin('#a06c3e', { accent: '#e6b287', pattern: 5 }), 0, y)
  for (let k = 0; k < 23; k++) cyl(roller, 0.201, 0.006, steel('#acaaa4'), 0, k * 0.091 - 0.995)
  const sh = shadow(root, 0.953, -0.046, 0.116, 0.594, 2.79, 0.43)
  let target = 0.916
  function move(p) {
    target = clamp(p.x, -1.107, 1.107)
  }
  return {
    span: 2.76,
    down: move,
    move,
    tick(dt) {
      const before = roller.position.x,
        x = (roller.position.x = damp(before, target, 23, dt))
      sh.position.x = x + 0.06
      roller.rotation.y = x * 5.1
      if (Math.abs(x - target) > 0.003) {
        s.play('spin', x, 0.83)
        e.draw(0.12)
      }
      for (const f of fruits) {
        const pos = clamp(f.x, Math.min(before, x), Math.max(before, x))
        if (f.gone || Math.abs(pos - f.x) > 0.165) continue
        f.gone = true
        f.mark.visible = false
        f.o.scale.set(1.23, 1.132, 0.094)
        f.o.position.z = -0.116
        s.play('goo', f.x, 0.81, rand(0.82, 1.52))
        s.play('pop', f.x, 0.63, rand(0.75, 1.51))
        s.buzz(1)
        for (let k = 0; k < 6; k++) {
          const r = rand(0.012, 0.041),
            o = ball(root, r, r, r, juice, f.x, f.y, 0.02, 8)
          pulp.push({ o, dx: rand(-1.14, 1.14), dy: rand(-1.21, 1.21), dz: rand(0.16, 1.32), stop: false })
        }
      }
      for (const b of pulp)
        if (!b.stop) {
          const p = b.o.position
          p.x += b.dx * dt
          p.y += b.dy * dt
          b.dz -= 5.6 * dt
          p.z += b.dz * dt
          if (p.z <= -0.122) {
            p.z = -0.124
            b.stop = true
            b.o.scale.set(1.27, 1.38, 0.42)
          }
          e.draw(0.11)
        }
    },
  }
}
export function cords(e, i) {
  const s = e.sound,
    N = [11, 16, 8][i],
    bands = []
  for (let j = 0; j < N; j++)
    bands.push({ x: ((j - (N - 1) / 2) * 1.83) / (N - 1), col: palette[j % 9], phase: 0, at: 0 })
  function slice(t) {
    const x = t.x,
      y = t.y
    for (const b of bands) {
      if (b.phase || nearLine(b.x, y, t.px, t.py, x, y) > 0.052 || Math.abs(y) > 0.92) continue
      b.phase = 0.001
      b.at = y
      s.play('snap', b.x, 0.93, 0.81 + jitter(b.x))
      s.buzz(1)
    }
    if (bands.every((x) => x.phase)) e.hint('全部断开，轻点重玩再来一次')
  }
  const jitter = (x) => 0.32 * (1 + x)
  return {
    span: 2.56,
    down: slice,
    move: slice,
    paint(c, dt) {
      tile(c, 0, 0, 2.235, 2.23, '#cab08a', 0.136)
      tile(c, 0, 0, 2.024, 1.79, '#64533f', 0.074)
      for (const b of bands) {
        if (b.phase > 0) {
          b.phase += dt
          if (b.phase < 1) e.draw(0.06)
        }
        const d = Math.exp(-b.phase * 9),
          w = 0.069 * (12 / N) ** 0.7
        for (const sign of [-1, 1]) {
          const anchor = 0.977 * sign
          disc(c, b.x, anchor, 0.052, '#6a6057')
          disc(c, b.x - 0.012, anchor + 0.016, 0.032, '#fff0c6')
          const x = b.x + Math.sin(b.phase * 46) * d * 0.23 * sign,
            y = mix(anchor, b.at, d)
          c.lineCap = 'round'
          c.lineWidth = w
          c.strokeStyle = b.col
          c.beginPath()
          c.moveTo(b.x, anchor)
          c.quadraticCurveTo(x + 0.033 * (1 - d), mix(anchor, y, 0.59), x, y)
          c.stroke()
          c.lineWidth = w * 0.26
          c.strokeStyle = '#ffffff4f'
          c.stroke()
        }
      }
    },
  }
}
