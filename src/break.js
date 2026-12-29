import { clamp, damp, tau, rand, seeded, grad, surface, disc, nearLine, mix, rounded } from './common.js'
import { palette, tile } from './puzzle.js'
import { T, group, mesh, ball, box, skin, shadow, cyl, steel, baseShadow } from './graphics.js'
import { glassSheet } from './ice.js'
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
  const sheet = glassSheet(e, cols)
  e.sound.prime(0)
  e.sound.prime(1)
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
      f.stress = Math.max(f.stress || 0, clamp((0.674 - d) * 2.38))
      if (d < 0.245 + rand(0, 0.146)) {
        f.delay = 0.033 + 0.207 * d
        f.t = 0.001
        f.w = rand(-6, 6)
        f.vx = 3 * (f.x - p.x) + rand(-0.73, 0.73)
        f.vy = 2 * (f.y - p.y) + rand(0.48, 1.65)
        hit++
      }
    }
    if (hit) {
      sheet.strike(p.x, p.y)
      const energy = clamp(Math.sqrt(hit) * 0.17, 0.26, 1)
      s.play('chip', p.x, 0.41 + 0.367 * energy, 1.19)
      s.play(
        i === 0 ? 'ice' : i === 1 ? 'shatter' : 'sugar',
        p.x,
        0.31 + 0.36 * energy,
        1.18 - 0.284 * energy,
      )
      if (hit > 8) s.play('tinkle', p.x, 0.357, 0.919)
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
          f.delay = 0
          f.dx = f.vx * 0.23
          f.dy = f.vy * 0.24 - 0.12
          f.angle = 0.31
        }
    },
    paint(c, dt) {
      tile(c, 0, 0, 2.233, 2.233, '#445063', 0.05)
      const well = grad(c, -1, 1, 1, -1, '#182630', '#293b46', '#222531')
      c.fillStyle = well
      c.fillRect(-1.071, -1.071, 2.142, 2.142)
      if (first) {
        sheet.plate(c)
        return
      }
      sheet.bake()
      for (const f of cells) {
        if (f.t > 1.36) continue
        if (f.delay > 0) {
          f.delay -= dt
          e.draw(0.096)
        } else if (f.t) {
          f.t += dt
          f.vy -= 5.77 * dt
          f.dy += f.vy * dt
          f.dx += f.vx * dt
          f.angle += dt * f.w
          e.draw(0.11)
        }
        sheet.draw(c, f)
      }
      sheet.radiate(c, dt)
    },
  }
}
export function shred(e, i) {
  const page = surface(480, 620),
    s = e.sound
  page.fillStyle = ['#fffdf1', '#ffe1db', '#d8f1df'][i]
  page.fillRect(0, 0, 480, 620)
  const rng = seeded(96341)
  for (let j = 0; j < 9531; j++) {
    page.fillStyle = rng() < 0.5 ? '#996f4c19' : '#ffffff61'
    page.fillRect(rng() * 480, rng() * 620, 0.64 + 3.5 * rng(), 0.72)
  }
  page.fillStyle = grad(page, 0, 0, 480, 0, '#5f44351b', '#ffffff31', '#fffff300', '#78614b0e')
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
      c.shadowColor = '#40271873'
      c.shadowOffsetY = 5
      c.shadowBlur = 8
      c.drawImage(page.canvas, -0.712, -0.998 + dist, 1.424, 1.84)
      c.shadowColor = 'transparent'
      const shade = grad(c, 0, 0.229, 0, 0.498, '#46374800', '#5f505317', '#281d2954')
      c.fillStyle = shade
      c.fillRect(-0.712, Math.max(0.229, -0.998 + dist), 1.424, Math.max(0, Math.min(0.269, 1.496 - dist)))
      c.restore()
      for (let j = 0; j < 24; j++) {
        const w = 0.0592,
          x = (j - 12) * w,
          h = Math.max(0, Math.min(1.84, dist + 0.29)),
          offset = Math.max(0, dist - 1.51)
        c.save()
        c.translate(x, 0.65 + offset + Math.max(0, dist - 1.79) * 4)
        const phase = j * 47.37 + dist * 6.3
        const pieces = 12,
          step = h / pieces
        for (let k = 0; k < pieces; k++) {
          const t = (k + 0.5) / pieces
          const bend = 0.121 * Math.sin(phase + t * 5.7) * t + 0.098 * Math.cos(j * 19)
          c.rotate(bend * 0.29)
          const width = w * (0.93 - 0.176 * Math.sin(phase + t * 5))
          c.drawImage(
            page.canvas,
            j * 20,
            620 - (h - step * k) * 337,
            20,
            step * 337,
            0,
            0,
            width,
            step + 0.0021,
          )
          c.fillStyle = 'rgba(61,39,39,' + (0.096 + 0.092 * Math.cos(phase + t * 7)) + ')'
          c.fillRect(0, 0, width, step + 0.001)
          c.translate(0, step)
        }
        c.restore()
      }
      tile(c, 0, 0.649, 2.069, 0.356, '#242635', 0.093)
      tile(
        c,
        0,
        0.615,
        2.06,
        0.349,
        grad(c, 0, 0.451, 0, 0.806, '#828995', '#484b56', '#3c414b', '#3a404d', '#222733'),
        0.096,
      )
      tile(c, 0, 0.515, 1.737, 0.068, '#242936', 0.032)
      for (let j = 0; j < 29; j++) {
        c.fillStyle = grad(c, 0, 0.493, 0, 0.543, '#363743', '#9ba2a9', '#272b34')
        c.fillRect(-0.832 + j * 0.058, 0.5 + 0.006 * Math.sin(dist * 104 + j), 0.042, 0.029)
      }
      for (let k = 0; k < 6; k++) {
        rounded(c, -0.892 + k * 0.043, 0.637, 0.023, 0.073, 0.008)
        c.fillStyle = '#242938'
        c.fill()
      }
      disc(c, 0.856, 0.672, 0.071, '#19222f')
      disc(c, 0.856, 0.672, 0.052, run ? '#fca662' : '#57dba2')
      disc(c, 0.844, 0.659, 0.017, '#eaffeecb')
      c.scale(0.001, 0.001)
      c.textAlign = 'center'
      c.fillStyle = 'white'
      c.font = 'bold 109px sans-serif'
      c.fillText(run ? '粉碎中' : '按下碎纸', 0, 709)
      c.restore()
    },
  }
}
export { roller } from './fruit.js'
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
