export { wheel as pottery } from './stoneware.js'
import { implementsFor, windowView } from './wipe.js'
import { clamp, tau, seeded, mix, grad, surface, disc, rounded } from './common.js'
function scenic(c, i) {
  const sky = [
    ['#5798d1', '#a7dcec', '#ffe7b5', '#fef1dd'],
    ['#a572a9', '#fe9b86', '#ffe5a1', '#e8bcc9'],
    ['#101e44', '#254976', '#609aba', '#9ec4cd'],
  ][i]
  const rng = seeded(421 + i)
  c.fillStyle = grad(c, 0, 0, 0, 800, ...sky)
  c.fillRect(0, 0, 800, 800)
  if (i === 2) for (let k = 0; k < 174; k++) disc(c, rng() * 800, rng() * 380, rng() * 1.8, '#fcf8decc')
  const sun = c.createRadialGradient(557, 212, 26, 557, 212, 143)
  sun.addColorStop(0, '#fffee1aa')
  sun.addColorStop(1, '#fffff100')
  disc(c, 557, 212, 153, sun)
  disc(c, 557, 212, 64, i === 2 ? '#fffce6' : '#fff9d5')
  for (let k = 0; k < 4; k++) {
    c.fillStyle = [
      ['#9bbfc5', '#85aaa5', '#487e82', '#294e56'],
      ['#cd8d95', '#a8748a', '#865572', '#624166'],
      ['#45678c', '#314e75', '#222d50', '#171f39'],
    ][i][k]
    c.beginPath()
    c.moveTo(0, 650)
    for (let j = 0; j <= 800; j += 2)
      c.lineTo(
        j,
        290 +
          54 * k +
          83 * Math.sin(j / 154 + k * 2.3) +
          37 * Math.cos(j / 69 + k) +
          9 * Math.sin(j / 13.4) +
          rng() * 9,
      )
    c.lineTo(800, 644)
    c.fill()
  }
  c.fillStyle = grad(c, 0, 502, 0, 800, sky[2], sky[1], sky[0])
  c.fillRect(0, 502, 800, 298)
  for (let j = 0; j < 620; j++) {
    const y = rng() * 295,
      x = rng() * 800
    c.fillStyle = Math.abs(x - 555) < 30 + y * 0.25 ? '#fff6c994' : '#fff8eb3d'
    c.fillRect(x, y + 503, 8 + rng() * 50, 1 + rng() * 3)
  }
  for (let z = 0; z < 19; z++) {
    const x = rng() * 800,
      y = 718 + 78 * Math.cos((x - 430) * 0.006),
      h = (1 + rng()) * (49 + Math.abs(x - 400) * 0.234)
    c.fillStyle = i === 0 ? '#1a5250' : i === 1 ? '#473449' : '#122138'
    c.fillRect(x - 4, y - h, 8, h + 126)
    for (let k = 0; k < 7; k++) {
      const t = k / 8,
        w = h * (t * 0.16 + 0.079)
      c.beginPath()
      c.moveTo(x, y - h + h * t)
      c.lineTo(x - w, y - h + h * t + 0.32 * h)
      c.lineTo(x + w, y - h + h * t + 0.32 * h)
      c.fill()
    }
  }
}
function carpet(c, i) {
  const r = seeded(),
    p = [
      ['#143647', '#4a8f8b', '#efb762', '#fedba1', '#d4523a'],
      ['#452e52', '#735576', '#eda992', '#ffdda6', '#d8677d'],
      ['#26516a', '#5798a1', '#d6dbb2', '#fff4cb', '#adbe5f'],
    ][i]
  c.fillStyle = p[0]
  c.fillRect(0, 0, 800, 800)
  for (let j = 0; j < 6; j++) {
    c.strokeStyle = p[(j * 3 + 1) % 5]
    c.lineWidth = 6
    c.strokeRect(13 + j * 9, 13 + j * 9, 774 - j * 18, 774 - j * 18)
  }
  c.save()
  c.translate(400, 400)
  for (let k = 0; k < 16; k++) {
    c.rotate(tau / 16)
    c.fillStyle = p[1]
    c.beginPath()
    c.ellipse(0, 207, 43, 113, 0, 0, tau)
    c.fill()
    c.fillStyle = p[2]
    c.beginPath()
    c.ellipse(0, 232, 19, 46, 0, 0, tau)
    c.fill()
    disc(c, 0, 285, 14, p[4])
  }
  for (let k = 0; k < 4; k++) {
    c.rotate(tau / 4)
    disc(c, 258, 258, 57, p[2])
    disc(c, 258, 258, 44, p[4])
    disc(c, 258, 258, 26, p[3])
  }
  for (let k = 0; k < 3; k++) disc(c, 0, 0, 143 - k * 18, p[3 - k])
  for (let k = 0; k < 10; k++) {
    c.rotate(tau / 10)
    c.fillStyle = p[3]
    c.beginPath()
    c.ellipse(0, 59, 15, 42, 0, 0, tau)
    c.fill()
  }
  disc(c, 0, 0, 41, p[4])
  disc(c, 0, 0, 19, p[2])
  c.restore()
  for (let j = 0; j < 99000; j++) {
    c.fillStyle = r() > 0.5 ? '#fff3d52b' : '#16162e28'
    c.fillRect(r() * 800, r() * 800, 1.26, 3 + r() * 4)
  }
}
export function scrub(type) {
  return (e, i) => {
    e.sound.prime?.(2)
    const fog = type === 'fog',
      paint = type === 'roller',
      a = surface(800),
      b = surface(800),
      rng = seeded(81),
      seen = new Uint8Array(50 * 50)
    if (fog || paint) scenic(a, i)
    else carpet(a, i)
    if (fog) {
      b.filter = 'blur(24px)'
      b.drawImage(a.canvas, -80, -80, 960, 960)
      b.filter = 'none'
      b.fillStyle = '#f0faffb2'
      b.fillRect(0, 0, 800, 800)
      windowView(e, i, a, b)
      for (let j = 0; j < 640; j++) {
        const x = rng() * 800,
          y = rng() * 800,
          r = 1 + rng() ** 3 * 12
        disc(b, x, y, r, grad(b, x, y - r, x, y + r, '#69869677', '#c9e7eb08', '#ffffffcd'))
        disc(b, x - r * 0.26, y - r * 0.52, r * 0.21, '#fff9')
      }
    } else if (paint) {
      b.fillStyle = '#fffbf0'
      b.fillRect(0, 0, 800, 800)
      for (let k = 20; k < 800; k += 40) for (let j = 20; j < 800; j += 40) disc(b, j, k, 2, '#baaca452')
    } else {
      b.drawImage(a.canvas, 0, 0)
      b.fillStyle = '#856640b6'
      b.fillRect(0, 0, 800, 800)
      for (let j = 0; j < 1880; j++) {
        const x = rng() * 800,
          y = rng() * 800,
          r = 2 + rng() ** 2 * 58
        const g = b.createRadialGradient(x, y, 0, x, y, r)
        g.addColorStop(0, rng() > 0.5 ? '#42301c78' : '#b993566a')
        g.addColorStop(1, '#8c694300')
        disc(b, x, y, r, g)
      }
    }
    let count = 0,
      done = false
    const tools = implementsFor(e, type, i)
    function erase(x, y, px = x, py = y) {
      if (done) return
      const r = fog ? 57 : 76
      b.save()
      b.globalCompositeOperation = 'destination-out'
      if (paint) {
        // Hull of the previous and current footprint. A translucent dot-grid
        // paint or discrete rectangular stamps leave gaps along diagonal moves.
        const w = x >= px ? 101 : -101,
          h = y >= py ? 42 : -42
        b.fillStyle = '#000'
        b.beginPath()
        b.moveTo(px - w, py - h)
        b.lineTo(px + w, py - h)
        b.lineTo(x + w, y - h)
        b.lineTo(x + w, y + h)
        b.lineTo(x - w, y + h)
        b.lineTo(px - w, py + h)
        b.closePath()
        b.fill()
      } else {
        const g = b.createRadialGradient(x, y, r * 0.76, x, y, r)
        g.addColorStop(0, 'black')
        g.addColorStop(1, 'transparent')
        disc(b, x, y, r, g)
      }
      b.restore()
      for (let k = Math.max(0, Math.floor((y - r) / 16)); k <= Math.min(49, Math.floor((y + r) / 16)); k++)
        for (
          let j = Math.max(0, Math.floor((x - 101) / 16));
          j <= Math.min(49, Math.floor((x + 101) / 16));
          j++
        ) {
          const dx = j * 16 + 8 - x,
            dy = k * 16 + 8 - y,
            u = j + k * 50
          if (
            !seen[u] &&
            (paint ? Math.abs(dx) <= 101 && Math.abs(dy) <= 42 : dx * dx + dy * dy < r * r * 0.77)
          ) {
            seen[u] = 1
            count++
          }
        }
      if (count >= 2425) {
        done = true
        b.clearRect(0, 0, 800, 800)
        e.sound.play('pop', 0, 0.77)
        e.sound.buzz(2)
      }
    }
    function touch(p) {
      const steps = Math.ceil(Math.hypot(p.x - p.px, p.y - p.py) * 18) || 1
      for (let k = 1; k <= steps; k++) {
        const x = 400 + mix(p.px, p.x, k / steps) * 370,
          y = 400 - mix(p.py, p.y, k / steps) * 370
        erase(x, y, x - (370 * (p.x - p.px)) / steps, y + (370 * (p.y - p.py)) / steps)
        tools.touch(p, x, y)
      }
      if (!done) e.sound.play(fog ? 'wipe' : paint ? 'sand' : 'scrub', p.x, 0.63, paint ? 0.78 : 1.07)
      e.hint(
        done
          ? paint
            ? '上色完成，轻点重玩再来一幅'
            : '清理完成，轻点重玩再来一幅'
          : (paint ? '上色进度' : '清晰度') + ' ' + Math.round(count * 0.04) + '%',
      )
    }
    const demo = () => {
      for (let j = 0; j < 95; j++) erase(171 + 4.33 * j, 181 + 3.65 * j + 68 * Math.sin(j * 0.09))
    }
    if (paint) for (let k = 0; k <= 13; k++) erase(k * 16, 110)
    return {
      span: 2.5,
      down: touch,
      move: touch,
      up: tools.release,
      state: () => ({ contacts: tools.active(), count, done }),
      thumbnail: demo,
      paint(c, dt) {
        c.scale(1, -1)
        c.scale(0.0027, 0.0027)
        c.translate(-400, -400)
        c.shadowColor = '#52392945'
        c.shadowBlur = 26
        c.shadowOffsetY = 13
        c.fillStyle = fog ? '#ece2c9' : paint ? '#bbb094' : '#8e6143'
        rounded(c, -20, -20, 840, 840, 46)
        c.fill()
        c.shadowColor = 'transparent'
        rounded(c, 0, 0, 800, 800, 31)
        c.clip()
        c.drawImage(a.canvas, 0, 0)
        c.drawImage(b.canvas, 0, 0)
        tools.draw(c, dt)
      },
    }
  }
}
export function symmetry(e, i) {
  const n = [8, 12, 5][i],
    s = surface(1024),
    rng = seeded(94)
  const colors = [
    ['#fff695', '#ff996c', '#fd7fb4', '#86d9f8'],
    ['#83f9ff', '#8d90fc', '#dd8dff', '#f3a1d8'],
    ['#80eaae', '#fff889', '#ff748b', '#ffd49e'],
  ][i]
  let k = 0
  function stroke(ax, ay, bx, by, col) {
    s.save()
    s.translate(512, 512)
    s.lineCap = 'round'
    s.strokeStyle = col
    s.lineWidth = 5
    s.shadowBlur = 14
    s.shadowColor = col
    s.beginPath()
    for (let j = 0; j < n; j++) {
      s.rotate(tau / n)
      for (const sign of [1, -1]) {
        s.moveTo(ax * 395 * sign, ay * 395)
        s.lineTo(bx * 395 * sign, by * 395)
      }
    }
    s.stroke()
    s.restore()
  }
  function demo() {
    for (let j = 0; j < 65; j++) {
      const t = (j / 65) * tau
      stroke(
        0.12 + 0.17 * Math.sin(3 * t),
        0.51 + 0.428 * Math.cos(t),
        0.12 + 0.17 * Math.sin(3 * (t + 0.1)),
        0.51 + 0.428 * Math.cos(t + 0.1),
        colors[(j >> 4) & 3],
      )
    }
  }
  for (let j = 0; j < n; j++) stroke(0, 0.075, 0.036, 0.111, colors[0])
  return {
    span: 2.64,
    down(p) {
      p.col = colors[k++ % 4]
      stroke(p.x, p.y, p.x + 0.002, p.y, p.col)
      e.sound.buzz(1)
    },
    move(p) {
      stroke(p.x, p.y, p.px, p.py, p.col)
      e.sound.play('rub', p.x, 0.49, 1.36)
    },
    thumbnail: demo,
    paint(c) {
      c.strokeStyle = '#ffffff2a'
      c.lineWidth = 0.003
      for (let d = 0.27; d < 1.22; d += 0.27) {
        c.beginPath()
        c.arc(0, 0, d, 0, tau)
        c.stroke()
      }
      c.drawImage(s.canvas, -1.296, -1.296, 2.592, 2.592)
    },
  }
}
