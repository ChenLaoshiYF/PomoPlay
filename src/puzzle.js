import { clamp, damp, rand, tau, mix, disc, grad, rounded } from './common.js'
import { showPour, flowAt } from './pour.js'
export const palette = [
  '#ee7659',
  '#49ad9e',
  '#f8bd50',
  '#7487cc',
  '#dc84b2',
  '#82ba59',
  '#a685d2',
  '#4994b5',
  '#b97750',
  '#62bccb',
  '#ca9856',
  '#d36274',
  '#78866b',
  '#cea25a',
  '#b58ed5',
  '#ea9fba',
  '#b55535',
  '#209987',
  '#ffb941',
]
export const shuffle = (a) => {
  for (let k = a.length - 1; k > 0; k--) {
    const j = Math.floor(Math.random() * (k + 1))
    ;[a[k], a[j]] = [a[j], a[k]]
  }
  return a
}
export function tile(c, x, y, w, h, fill, r = 0.052, press = 0) {
  c.save()
  c.translate(x, y)
  // A rounded edge catches light at the top left. As the cap travels
  // down, its contact shadow and the visible skirt shrink together.
  const l = -w * 0.5,
    b = -h * 0.5,
    size = Math.min(w, h)
  const depth = Math.min(0.024, size * 0.064) * (1 - press * 0.823)
  const rim = Math.min(0.012, size * 0.034)
  rounded(c, l + depth * 0.206 - rim * 0.5, b - depth * 1.18 - rim * 0.5, w + rim, h + rim, r + rim * 0.5)
  c.fillStyle = '#27171431'
  c.fill()
  rounded(c, l, b - depth, w, h, r)
  c.fillStyle = fill
  c.fill()
  c.fillStyle = grad(c, l, 0, -l, 0, '#33150864', '#250f1249', '#26151479')
  c.fill()
  rounded(c, l, b, w, h, r)
  c.fillStyle = fill
  c.fill()
  c.fillStyle = grad(c, l * 0.36, -b, -l * 0.36, b, '#fffef239', '#fffdf40a', '#50312114')
  c.fill()
  c.lineWidth = rim
  rounded(c, l + rim * 0.5, b + rim * 0.5, w - rim, h - rim, Math.max(0, r - rim * 0.5))
  c.strokeStyle = grad(c, l * 0.258, -b, -l * 0.258, b, '#ffffffad', '#fff8eb32', '#49221332')
  c.stroke()
  c.restore()
}
function text(c, x, y, str, color = '#493d38', size = 0.12) {
  c.save()
  c.translate(x, y)
  c.scale(0.001, -0.001)
  c.textBaseline = 'middle'
  c.textAlign = 'center'
  c.font = 'bold ' + size * 1000 + 'px Arial, sans-serif'
  c.fillStyle = color
  c.fillText(str, 0, 0)
  c.restore()
}
function star(c, x, y, r, n, color) {
  c.fillStyle = color
  c.beginPath()
  for (let j = 0; j < n * 2; j++) {
    const a = (Math.PI * j) / n,
      l = j % 2 ? r * 0.54 : r
    c.lineTo(x + Math.sin(a) * l, y + Math.cos(a) * l)
  }
  c.closePath()
  c.fill()
}
function token(c, id, r) {
  c.fillStyle = palette[id % palette.length]
  switch (id % 6) {
    case 0:
      star(c, 0, 0, r, 5, c.fillStyle)
      break
    case 1:
      disc(c, 0, 0, r * 0.87, c.fillStyle)
      disc(c, 0, 0, r * 0.318, '#fffaf3')
      break
    case 2:
      for (let k = 0; k < 5; k++) {
        c.rotate(tau / 5)
        disc(c, 0, r * 0.515, r * 0.409, c.fillStyle)
      }
      disc(c, 0, 0, r * 0.27, '#fff2dc')
      break
    case 3:
      c.rotate(Math.PI / 4)
      rounded(c, -r * 0.65, -r * 0.65, r * 1.3, r * 1.3, r * 0.13)
      c.fill()
      break
    case 4:
      c.beginPath()
      c.moveTo(0, -r * 0.89)
      c.bezierCurveTo(-2 * r, 0.32 * r, -0.56 * r, 1.49 * r, 0, r * 0.466)
      c.bezierCurveTo(r * 0.56, 1.49 * r, r * 2, 0.32 * r, 0, -r * 0.89)
      c.fill()
      break
    case 5:
      star(c, 0, 0, r, 7, c.fillStyle)
      disc(c, 0, 0, r * 0.27, '#ffe6b6')
      break
  }
}
export function gridGame(type) {
  return (e, v) => {
    const s = e.sound,
      n = {
        pairs: [4, 4, 6],
        order: [4, 5, 6],
        slide: [3, 4, 5],
        lights: [3, 4, 5],
        wire: [3, 4, 5],
        color: [3, 4, 5],
      }[type][v],
      h = type === 'pairs' ? [3, 4, 6][v] : n,
      N = n * h,
      u = 2.06 / n
    const dirs = [
      [1, 0],
      [0, -1],
      [-1, 0],
      [0, 1],
    ]
    const index = (x, y) => (x < 0 || y < 0 || x >= n || y >= h ? -1 : y * n + x)
    const adj = (k, d) => index((k % n) + dirs[d][0], ((k / n) | 0) + dirs[d][1])
    function neighbours(k) {
      return [0, 1, 2, 3].map((d) => adj(k, d)).filter((k) => k >= 0)
    }
    let a = [],
      selected = -1,
      other = -1,
      done = false,
      t = 0,
      hold = 0,
      round = 1,
      expect = 0,
      flash = -1,
      demo = false
    const pulse = Array(N).fill(0),
      solved = Array(N).fill(false),
      power = new Set()
    const coords = (k) => [u * ((k % n) - (n - 1) / 2), u * ((h - 1) / 2 - ((k / n) | 0))]
    function switchLights(k) {
      for (const j of [k, ...neighbours(k)]) a[j] ^= 1
    }
    function connect() {
      power.clear()
      power.add(0)
      for (const k of power)
        for (let d = 0; d < 4; d++) {
          const j = adj(k, d)
          if (j >= 0 && a[k] & (1 << d) && a[j] & (1 << (d + 2) % 4)) power.add(j)
        }
    }
    function rotate(k) {
      a[k] = ((a[k] << 1) & 15) | (a[k] >> 3)
    }
    function create() {
      a = Array.from({ length: N }, (_, k) => k)
      selected = other = -1
      hold = expect = 0
      done = false
      solved.fill(false)
      if (type === 'slide') {
        let hole = N - 1,
          last = -1
        for (let k = 0; k < N * 24; k++) {
          const choices = neighbours(hole).filter((j) => j !== last)
          const j = choices[(Math.random() * choices.length) | 0]
          a[hole] = a[j]
          a[j] = N - 1
          last = hole
          hole = j
        }
        if (a.every((j, k) => j === k)) {
          a[N - 1] = N - 2
          a[N - 2] = N - 1
        }
      } else if (type === 'pairs') a = shuffle(a.map((k) => k >> 1))
      else if (type === 'lights') {
        a.fill(0)
        for (let k = 0; k < N; k++) if (Math.random() < 0.47) switchLights(k)
        if (!a.includes(1)) switchLights(0)
      } else if (type === 'wire') {
        a.fill(0)
        const visited = new Set([0]),
          stack = [0]
        while (stack.length) {
          const k = stack[stack.length - 1],
            ds = shuffle([0, 1, 2, 3]).filter((d) => adj(k, d) >= 0 && !visited.has(adj(k, d)))
          if (!ds.length) {
            stack.pop()
            continue
          }
          const d = ds[0],
            j = adj(k, d)
          a[k] |= 1 << d
          a[j] |= 1 << (d + 2) % 4
          stack.push(j)
          visited.add(j)
        }
        for (let k = 0; k < N; k++) for (let d = 0, r = (Math.random() * 4) | 0; d < r; d++) rotate(k)
        connect()
        if (power.size === N) {
          rotate(0)
          connect()
        }
      } else if (type === 'color') {
        const ids = a.filter((k) => k !== 0 && k !== n - 1 && k !== N - n && k !== N - 1),
          sh = shuffle(ids.slice())
        ids.forEach((k, j) => (a[k] = sh[j]))
        if (a.every((j, k) => j === k)) [a[1], a[n]] = [a[n], a[1]]
      } else shuffle(a)
    }
    create()
    function finish() {
      done = true
      s.buzz(2)
      s.play('pop', 0, 0.9)
      e.hint('第 ' + round + ' 轮完成 · 轻点棋盘再来一轮')
      t = 0.625
      e.draw(0.72)
    }
    function down(p) {
      const x = Math.floor(p.x / u + n / 2),
        y = Math.floor(h / 2 - p.y / u),
        k = index(x, y)
      if (k < 0 || hold > 0) return
      if (done) {
        if (t > 0) return
        round++
        create()
        e.hint('第 ' + round + ' 轮')
        return
      }
      if (type === 'pairs') {
        if (k === selected || solved[k]) return
        if (selected < 0) selected = k
        else if (a[selected] === a[k]) {
          solved[k] = solved[selected] = true
          selected = -1
          if (solved.every(Boolean)) return finish()
          s.play('pop', p.x, 0.61, 1.27)
        } else {
          other = k
          hold = 0.741
        }
      } else if (type === 'order') {
        if (a[k] === expect) {
          solved[k] = true
          expect++
          if (expect === N) return finish()
          e.hint('下一枚 · ' + (expect + 1))
        } else {
          flash = k
          hold = 0.22
        }
      } else if (type === 'lights') {
        switchLights(k)
        if (!a.includes(1)) return finish()
      } else if (type === 'wire') {
        rotate(k)
        connect()
        if (power.size === N) return finish()
      } else if (type === 'color') {
        if ([0, n - 1, N - n, N - 1].includes(k)) return
        if (selected < 0) selected = k
        else {
          ;[a[k], a[selected]] = [a[selected], a[k]]
          selected = -1
          if (a.every((j, z) => z === j)) return finish()
        }
      } else if (type === 'slide') {
        const empty = a.indexOf(N - 1)
        if (!neighbours(k).includes(empty)) return
        a[empty] = a[k]
        a[k] = N - 1
        pulse[empty] = 0.667
        if (a.every((j, z) => z === j)) return finish()
      }
      pulse[k] = 1
      s.buzz(1)
      s.play('click', p.x, 0.73, rand(0.87, 1.31))
      e.draw(0.32)
    }
    function paint(c, dt) {
      if (t > 0) t -= dt
      if (hold > 0) {
        hold -= dt
        e.draw(0.09)
        if (hold <= 0) {
          other = flash = selected = -1
        }
      }
      tile(c, 0, 0, 2.194, h * u + 0.132, type === 'wire' || type === 'lights' ? '#32374b' : '#baa58e', 0.138)
      for (let k = 0; k < N; k++) {
        const [x, y] = coords(k),
          id = a[k],
          ctrl = k === selected || k === other,
          sz = u * 0.923
        c.save()
        c.translate(x, y)
        pulse[k] = Math.max(0, pulse[k] - dt * 4.57)
        const travel = Math.sin(Math.PI * pulse[k])
        c.translate(0, -Math.min(0.024, sz * 0.064) * 0.823 * travel)
        let sc = 1 - 0.027 * travel
        if (t > 0) sc += 0.079 * Math.sin(t * 8 + k * 0.63)
        c.scale(type === 'pairs' ? sc * (1 - 0.78 * travel) : sc, sc)
        const cap = (col) => tile(c, 0, 0, sz, sz, col, 0.052, travel)
        if (type === 'wire') {
          const active = power.has(k)
          cap(active ? '#345860' : '#48516a')
          c.strokeStyle = active ? '#adf7d6' : '#a3adc0'
          c.lineWidth = 0.148 * u
          c.lineCap = 'round'
          c.beginPath()
          for (let j = 0; j < 4; j++)
            if (id & (1 << j)) {
              c.moveTo(0, 0)
              c.lineTo(dirs[j][0] * 0.506 * u, dirs[j][1] * 0.506 * u)
            }
          c.stroke()
          disc(c, 0, 0, u * 0.13, c.strokeStyle)
          if (!k) disc(c, 0, 0, u * 0.092, '#ffad3b')
        } else if (type === 'lights') {
          const on = id === 1
          cap(on ? '#f3a953' : '#495167')
          if (on) {
            c.shadowBlur = 17
            c.shadowColor = '#ffd06d'
            star(c, 0, 0, u * 0.293, 5, '#fff2b2')
          } else {
            disc(c, 0, 0, u * 0.101, '#3d4358')
            disc(c, 0, 0, u * 0.053, '#8f97ac')
          }
        } else if (type === 'pairs') {
          const up = ctrl || solved[k] || (demo && k % 3 === 0)
          cap(up ? (solved[k] ? '#e0f1d7' : '#fff7e7') : '#dc6658')
          if (up) token(c, id, u * 0.311)
          else {
            c.strokeStyle = '#ffba9e'
            c.lineWidth = 0.012
            rounded(c, -sz * 0.43, -sz * 0.43, sz * 0.86, sz * 0.86, 0.043)
            c.stroke()
            star(c, 0, 0, u * 0.211, 4, '#ffcfad')
          }
        } else if (type === 'color') {
          const col =
            'hsl(' +
            (13 + (Math.floor(id / n) * 95) / (n - 1) + ((id % n) * 63) / (n - 1)) +
            ',78%,' +
            (46 + ((id % n) * 31) / (n - 1)) +
            '%)'
          cap(col)
          if (ctrl) {
            c.strokeStyle = '#fff'
            c.lineWidth = 0.026
            rounded(c, -sz / 2, -sz / 2, sz, sz, 0.05)
            c.stroke()
          }
          if ([0, n - 1, N - n, N - 1].includes(k)) disc(c, 0, 0, 0.021, '#594035a0')
        } else {
          const blank = type === 'slide' && id === N - 1
          const col = blank
            ? '#94816e'
            : solved[k]
              ? '#c3dfd3'
              : k === flash
                ? '#ee9e8d'
                : type === 'slide' && id === k
                  ? '#b9dfcc'
                  : '#fff5df'
          if (blank) {
            rounded(c, -sz * 0.5, -sz * 0.5, sz, sz, 0.052)
            c.fillStyle = grad(c, 0, sz * 0.5, 0, -sz * 0.5, '#684d40', col, '#a58d78')
            c.fill()
          } else {
            cap(col)
            text(c, 0, -0.006, id + 1, solved[k] ? '#639785' : '#674939', u * 0.398)
          }
        }
        c.restore()
      }
    }
    return {
      span: 2.58,
      down,
      paint,
      thumbnail() {
        demo = true
      },
      state: () => ({ a: [...a], done, selected, expect, solved: [...solved], connected: power.size }),
    }
  }
}
export function sortWater(e, i) {
  const s = e.sound,
    n = [3, 5, 7][i],
    capacity = 4
  let move = null
  let bottles,
    sel = -1,
    history = [],
    won = false,
    round = 1
  const rows = n + 2 > 5 ? 2 : 1
  const layout = (k) => {
    const m = Math.ceil((n + 2) / rows),
      r = (k / m) | 0,
      cols = Math.min(m, n + 2 - r * m)
    return [((k % m) - (cols - 1) / 2) * 0.46, rows === 1 ? 0.091 : 0.591 - r * 1.04]
  }
  const h = rows === 1 ? 1.265 : 0.867
  function reset() {
    bottles = Array.from({ length: n + 2 }, (_, k) => (k < n ? Array(4).fill(k) : []))
    // Reverse only legal pours. Keep a spare empty tube.
    const max = n * 25
    for (let k = 0; k < max; k++) {
      const sources = bottles
        .map((b, j) => (b.length > 1 && b.slice(-1)[0] === b.slice(-2)[0] ? j : -1))
        .filter((j) => j >= 0)
      if (!sources.length) break
      const from = sources[(Math.random() * sources.length) | 0],
        b = bottles[from]
      const choices = bottles
        .map((cell, j) =>
          j < n + 1 && j !== from && cell.length < 4 && cell.slice(-1)[0] !== b.slice(-1)[0] ? j : -1,
        )
        .filter((j) => j >= 0)
      if (!choices.length) continue
      const dest = bottles[choices[(Math.random() * choices.length) | 0]]
      dest.push(b.pop())
    }
    if (bottles.every((q) => q.length === 0 || q.every((v) => v === q[0]))) {
      bottles[0].pop()
      bottles[n].push(0)
    }
    won = false
    history = []
    sel = -1
  }
  reset()
  function down(p) {
    // Tapping through the animation always operates on the completed move.
    move = null
    if (won) {
      round++
      reset()
      e.hint('第 ' + round + ' 轮 · 同色倒在一起')
      return
    }
    if (p.y < -1.012) {
      if (history.length) {
        bottles = history.pop()
        sel = -1
        s.play('key', 0, 0.6)
      }
      return
    }
    const k = bottles.findIndex((b, j) => {
      const [x, y] = layout(j)
      return Math.abs(x - p.x) < 0.207 && Math.abs(y - p.y) < h * 0.6
    })
    if (k === -1 || k === sel) {
      sel = -1
      return
    }
    if (sel === -1) {
      if (bottles[k].length) {
        sel = k
        s.play('click', p.x, 0.54)
        s.buzz(1)
      }
      return
    }
    const from = bottles[sel],
      to = bottles[k],
      col = from.slice(-1)[0]
    if (to.length === capacity || (to.length && to.slice(-1)[0] !== col)) {
      sel = k
      s.play('key', p.x, 0.54)
      return
    }
    history.push(bottles.map((q) => q.slice()))
    const list = from.slice()
    do {
      to.push(from.pop())
    } while (from.length && to.length < 4 && from.slice(-1)[0] === col)
    const count = list.length - from.length
    move = { from: sel, to: k, list, count, t: 0, end: flowAt(0, list.length, count).end }
    e.draw(move.end + 0.06)
    sel = -1
    s.buzz(1)
    if (bottles.every((q) => q.length === 0 || (q.length === 4 && q.every((v) => v === q[0])))) {
      won = true
      e.hint('已分好 · 轻点再来一轮')
      s.play('pop')
    }
  }
  return {
    span: 2.83,
    down,
    paint(c, dt) {
      move = showPour(c, dt, bottles, sel, h, layout, palette, move, e)
      tile(c, 0, -1.171, 0.785, 0.232, history.length ? '#fff7e8' : '#ffffff6a', 0.094)
      text(c, 0, -1.172, '撤销  ' + history.length, '#604f46', 0.111)
    },
    state: () => ({ bottles: bottles.map((q) => q.slice()), won }),
  }
}
