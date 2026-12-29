import {
  T,
  V,
  group,
  mesh,
  box,
  cyl,
  ball,
  ring,
  baseShadow,
  shadow,
  skin,
  flat,
  steel,
  canvasMat,
  cord,
} from './graphics.js'
import { clamp, damp, tau, rand, seeded, grad, surface, disc, nearLine } from './common.js'
import { Pendulum, stringLength, suspension, tilt } from './pendulum.js'
import { Membrane, siliconeRow } from './membrane.js'
const rows = [
  ['#fa7266', '#ffae5a', '#ffdf6c', '#67cd93', '#5bb7ed', '#a989f8'],
  ['#78c6df', '#85d6d8', '#baf2e0', '#fbefb6', '#ffcda7', '#ffa080'],
  ['#cf8fef', '#bd96f4', '#a98bea', '#7a79cc', '#5359a9', '#434a8f'],
]
export function gridToy(type) {
  return (e, i) => {
    const s = e.sound,
      p = group(e.root),
      wrap = type === 'wrap',
      keys = type === 'keys'
    const N = keys ? 4 : wrap ? [8, 11, 6][i] : [6, 5, 7][i],
      space = 1.926 / N,
      r = space * 0.404
    const cells = []
    let count = 0,
      turn = 0,
      spin = 0,
      seq = [],
      goal = 0,
      next = 0,
      playing = false,
      first = true
    shadow(e.root, 0.034, -0.068, -0.51, 3.01, 2.883, 0.31, '#4c2d24')
    if (keys) box(p, 2.088, 2.088, 0.181, 0.091, skin('#5e575a', { gloss: 0.29 }), 0, 0, -0.12)
    if (wrap) {
      const film = skin('#c6d9dc', { gloss: 0.458, grain: 0.243, gel: 0.26 })
      film.defines = { FILM_BASE: 1 }
      box(p, 2.069, 2.065, 0.018, 0.008, film, 0, 0, -0.037)
    }
    const colors = keys
      ? [
          ['#f9ebd2', '#e78759', '#88afa4', '#515455'],
          ['#b5bef8', '#fff2e8', '#9692e8', '#595881'],
          ['#7dd3b7', '#65bcd3', '#ffd54a', '#ff7c79'],
        ][i]
      : rows[i]
    for (let j = 0; j < N; j++) {
      const y = space * ((N - 1) * 0.5 - j),
        c = colors[Math.floor((j * colors.length) / N)]
      const mat = skin(c, { gloss: wrap ? 0.81 : 0.19, grain: 0.29 })
      if (!keys && !wrap) siliconeRow(p, y, r, N, space, mat)
      for (let k = 0; k < N; k++) {
        const x = space * (k - (N - 1) * 0.5),
          g = group(p, x, y),
          pivot = group(g)
        const cell = { x, y, g, pivot, value: 0, v: 0, held: new Set(), on: false }
        if (keys) {
          const color = k === N - 1 || j === N - 1 ? colors[1] : j === 0 && k === 0 ? colors[2] : colors[0]
          box(g, space * 0.938, space * 0.938, 0.137, 0.05, skin(colors[3]), 0, -0.012, 0.003)
          const cap = skin(color, { gloss: 0.239, grain: 0.351 })
          const geo = new T.BoxGeometry(0.404, 0.404, 0.204, 14, 14, 8)
          const top = mesh(pivot, geo, cap, 0, 0, 0.127)
          const a = geo.attributes.position
          const rad = 0.042
          for (let q = 0; q < a.count; q++) {
            let x = a.getX(q),
              y = a.getY(q),
              z = a.getZ(q)
            const px = clamp(x, -0.202 + rad, 0.202 - rad),
              py = clamp(y, -0.202 + rad, 0.202 - rad)
            const pz = clamp(z, -0.102 + rad, 0.102 - rad)
            const r = rad / (Math.hypot(x - px, y - py, z - pz) || rad)
            x = px + (x - px) * r
            y = py + (y - py) * r
            z = pz + (z - pz) * r
            const f = 0.973 - 0.83 * z
            const dish = 0.019 * clamp((z - 0.043) * 17) * (1 - (x / 0.202) ** 2)
            a.setXYZ(q, x * f, y * f, z - dish)
          }
          geo.computeVertexNormals()
          const c = surface(128)
          c.fillStyle = '#433c46'
          c.textAlign = 'center'
          c.textBaseline = 'middle'
          c.font = '600 70px Arial'
          c.fillText(
            ['Esc', '1', '2', '3', 'Q', 'W', 'E', 'R', 'A', 'S', 'D', 'F', 'Z', 'X', 'C', '↵'][j * N + k],
            64,
            64,
            122,
          )
          if (e.renderer) {
            cap.defines = { PRINTED_KEY: 1 }
            cap.uniforms.glyph = { value: new T.CanvasTexture(c.canvas) }
          } else mesh(pivot, new T.PlaneGeometry(0.22, 0.22), canvasMat(c), 0, 0, 0.218)
          cell.cap = top
        } else {
          ring(
            g,
            r,
            r * (wrap ? 0.028 : 0.098),
            wrap ? skin('#abc5d9', { gloss: 0.91 }) : mat,
            0,
            0,
            wrap ? -0.012 : -0.004,
            36,
          )
          const color = wrap ? '#accdd4' : c
          const material = skin(color, {
            gloss: wrap ? 0.86 : 0.318,
            gel: wrap ? 0.56 : 0.112,
            grain: wrap ? 0.104 : 0.272,
          })
          const pocket = (cell.pocket = new Membrane(
            r * 0.974,
            wrap,
            (j * N + k) * 2.399963,
            e.prefs.quality === 1 || !e.renderer,
          ))
          cell.cap = mesh(pivot, pocket.g, material)
          cell.mat = material
          if (wrap) material.defines = { AIR_POCKET: 1 }
        }
        cells.push(cell)
      }
    }
    if (keys) p.rotation.x = 0.204
    else p.rotation.x = wrap ? 0.061 : 0.086
    let demoTimer = 0,
      playStep = 0
    function demo() {
      seq.push((Math.random() * 16) | 0)
      goal = 0
      playing = true
      playStep = 0
      demoTimer = 0.3
      e.draw(0.4)
      e.hint('记住亮起的顺序 · 第 ' + seq.length + ' 轮')
    }
    function touch(hand) {
      if (turn || playing) return
      for (const q of cells) {
        const d = nearLine(q.x, q.y, hand.px, hand.py, hand.x, hand.y)
        if (keys) {
          const current = Math.hypot(hand.x - q.x, hand.y - q.y) < space * 0.53
          if (!current) q.held.delete(hand.id)
          if (d >= space * 0.453 || q.held.has(hand.id)) continue
          if (current) q.held.add(hand.id)
          if (!current && Math.hypot(hand.px - q.x, hand.py - q.y) < space * 0.48) continue
          q.value = 0.176
          q.v = 16
          s.play('key', q.x, 0.85, 1.09 - q.x * 0.17)
          s.buzz(1)
          if (i === 2 && seq.length) {
            if (cells.indexOf(q) === seq[goal]) {
              goal++
              if (goal === seq.length) {
                s.play('clack', 0, 0.72)
                demo()
                break
              }
            } else {
              e.hint('这一轮记到了第 ' + goal + ' 个，再试一次')
              seq = []
              first = true
              s.play('thud', 0, 0.5)
              break
            }
          }
        } else if (d < r * 1.08 && !q.on) {
          q.on = true
          const approach = clamp(Math.hypot(hand.vx || 0, hand.vy || 0) * 0.14)
          const energy = hand.pen ? clamp(hand.pressure + 0.179) : 0.673 + 0.21 * approach
          q.v = (wrap ? 14 : 7) + energy * 6
          count++
          s.play(
            wrap ? 'snap' : 'pop',
            q.x,
            0.466 + energy * 0.532,
            rand(0.947, 1.057) * (0.898 + 0.138 * energy) * Math.sqrt(N / (wrap ? 8 : 6)),
          )
          s.buzz(wrap ? 1 : 2, 'snap')
          if (count === N * N) {
            turn = 0.001
            e.hint(wrap ? '换一张新的气泡纸' : '整板翻面，接着按吧')
          }
        }
      }
    }
    if (keys && i === 2) e.hint('轻点开始记忆挑战，按顺序复现亮起的按键')
    function release(h) {
      for (const q of cells) if (q.held.delete(h.id)) s.play('key', q.x, 0.42, 1.41)
    }
    return {
      span: 2.524,
      down(h) {
        if (keys && i === 2 && first) {
          first = false
          demo()
          return
        }
        touch(h)
      },
      move: touch,
      up: release,
      tick(dt) {
        if (playing) {
          demoTimer -= dt
          if (demoTimer <= 0) {
            if (playStep >= seq.length * 2) {
              playing = false
              e.hint('轮到你了 · 按刚才的顺序轻点')
            } else {
              const q = cells[seq[playStep >> 1]]
              if (playStep % 2 === 0) {
                q.held.add(-1)
                s.play('key', q.x, 0.72)
                demoTimer = 0.38
              } else {
                q.held.delete(-1)
                demoTimer = 0.21
              }
              playStep++
            }
          }
          e.draw(0.1)
        }
        for (const q of cells) {
          const u = keys ? (q.held.size ? 1 : 0) : q.on ? 1 : 0
          if (Math.abs(u - q.value) < 0.001 && Math.abs(q.v) < 0.01) continue
          for (let j = 0; j < 3; j++) {
            q.v += (u - q.value) * dt * 520
            q.v *= Math.exp(-dt * 13)
            q.value += (q.v * dt) / 3
          }
          const f = clamp(q.value, 0, 1.1)
          if (keys) {
            q.pivot.position.z = -0.105 * f
            q.pivot.rotation.x = -0.056 * f
            q.pivot.position.y = -0.029 * f
            q.cap.material.uniforms.gloss.value = 0.239 + (playing ? 0.62 : 0.038) * f
          } else {
            q.pocket.update(f)
            q.mat.uniforms.gloss.value = wrap ? 0.86 - 0.167 * f : 0.318 - 0.152 * f
            q.mat.uniforms.gel.value = wrap ? 0.56 - 0.233 * f : 0.112
          }
          e.draw(0.08)
        }
        if (turn > 0) {
          turn += dt
          const a = clamp((turn - 0.29) / 0.66)
          p.rotation.y = e.prefs.gentle ? 0 : Math.PI * 2 * a * a * (3 - 2 * a)
          if (turn > 0.6 && count) {
            for (const q of cells) {
              q.on = false
              q.value = 1
            }
            count = 0
          }
          if (a >= 1) {
            p.rotation.y = turn = 0
            e.hint(wrap ? '滑过气泡，逐个捏破' : '手指划过一整行，按完自动翻面')
          }
          e.draw(0.17)
        }
      },
    }
  }
}
export function spinner(e, i) {
  const g = group(e.root),
    s = e.sound
  shadow(e.root, 0.068, -0.102, -0.364, 2.68, 2.57, 0.28)
  const m =
    i === 0
      ? skin('#2cadaa', { gloss: 0.53, metal: 0.21 })
      : i === 1
        ? skin('#e79832', { gloss: 0.51, metal: 0.59 })
        : skin('#fc878e', { gloss: 0.36 })
  const n = [3, 5, 4][i],
    q = i === 0 ? 0.318 : 0.279
  const back = skin('#39404d', { gloss: 0.4, metal: 0.76 }),
    bright = steel()
  for (let j = 0; j < n; j++) {
    const l = group(g)
    l.rotation.z = (j * tau) / n
    box(l, q * 1.69, 0.78, 0.123, 0.061, m, 0, 0.355, 0)
    ring(l, q * 0.777, q * 0.293, m, 0, 0.732, 0)
    ring(l, q * 0.59, q * 0.123, bright, 0, 0.732, 0.019)
    ring(l, q * 0.419, q * 0.091, back, 0, 0.732, 0.015)
    for (let k = 0; k < 9; k++)
      ball(
        l,
        0.019,
        0.019,
        0.019,
        bright,
        q * 0.505 * Math.cos((k * tau) / 9),
        0.732 + q * 0.505 * Math.sin((k * tau) / 9),
        0.037,
        12,
      )
  }
  ring(g, 0.267, 0.11, m)
  const cap = cyl(g, 0.261, 0.076, bright, 0, 0, 0.113)
  cap.rotation.x = Math.PI / 2
  ball(g, 0.226, 0.226, 0.082, m, 0, 0, 0.144)
  ring(g, 0.168, 0.009, bright, 0, 0, 0.201)
  let a = 0,
    w = 0
  return {
    span: 2.55,
    down(p) {
      p.a = Math.atan2(p.y, p.x)
      p.dragged = false
      w *= 0.18
      s.buzz()
    },
    move(p) {
      if (Math.hypot(p.x, p.y) < 0.22) return
      const angle = Math.atan2(p.y, p.x),
        da = Math.atan2(Math.sin(angle - p.a), Math.cos(angle - p.a))
      p.a = angle
      a += da
      w = clamp((p.x * p.vy - p.y * p.vx) / Math.max(0.09, p.x * p.x + p.y * p.y), -36, 36)
      p.dragged = true
    },
    up(p, cancel) {
      if (!p.dragged && !cancel) w = 24 * (p.x < 0 ? -1 : 1)
      if (cancel) w = 0
    },
    tick(dt) {
      if (!e.hands.size) {
        a += w * dt
        w *= Math.exp(-[0.29, 0.52, 0.19][i] * dt)
        w = Math.sign(w) * Math.max(0, Math.abs(w) - dt * 0.43)
      }
      g.rotation.z = a
      if (Math.abs(w) > 0.02) {
        e.draw(0.16)
        s.play('spin', 0, Math.min(0.88, Math.abs(w) * 0.036), 0.78 + Math.abs(w) * 0.039)
      }
    },
  }
}
export function cradle(e, i) {
  const s = e.sound,
    stand = new Pendulum(i)
  const { balls, radius: r } = stand
  const m =
    i === 0
      ? skin('#d1d6df', { gloss: 0.77, metal: 0.91, grain: 0.045 })
      : i === 1
        ? skin('#cd8951', { gloss: 0.31, metal: 0.028, pattern: 5, accent: '#ffe19d', grain: 0.24 })
        : skin('#4cbcb2', { gloss: 0.89, gel: 0.79 })
  const rod = steel(i === 1 ? '#d5ae70' : '#c3cad7')
  const cordMat = skin(i === 1 ? '#825734' : '#605959', { metal: 0.43, gloss: 0.44 })
  const root = group(e.root)
  root.rotation.x = tilt
  const wood = skin(i === 2 ? '#443e40' : '#76412b', {
    pattern: 5,
    accent: i === 2 ? '#65534d' : '#b8865c',
    grain: 0.41,
  })
  const trim = steel(i === 1 ? '#d8ad5f' : '#b8bfca')
  baseShadow(e.root, 2.88, -1.006, 0.382)
  box(root, 2.596, 0.133, 1.135, 0.043, wood, 0, -0.846, 0, 5)
  box(root, 2.552, 0.018, 1.092, 0.008, trim, 0, -0.777)
  box(root, 2.534, 0.052, 1.064, 0.022, wood, 0, -0.746)
  const gap = 0.402,
    ties = []
  for (const z of [-gap, gap]) {
    for (const side of [-1, 1]) {
      cyl(root, 0.083, 0.061, rod, side * 1.139, -0.705, z, 28)
      cyl(root, 0.054, 0.102, rod, side * 1.139, -0.651, z, 28)
    }
    cord(
      root,
      [
        [-1.139, -0.694, z],
        [-1.139, suspension - 0.139, z],
        [-1.094, suspension - 0.039, z],
        [-1.02, suspension, z],
        [-0.884, suspension, z],
        [0.884, suspension, z],
        [1.02, suspension, z],
        [1.094, suspension - 0.039, z],
        [1.139, suspension - 0.139, z],
        [1.139, -0.694, z],
      ],
      0.036,
      rod,
      84,
    )
  }
  for (const b of balls) {
    const pivot = group(root, b.x, suspension)
    for (const z of [-gap, gap]) {
      // Each thread pivots about a point exactly on the two fixed rails.
      cyl(root, 0.048, 0.056, trim, b.x, suspension, z, 20).rotation.z = Math.PI / 2
      const thread = cyl(
        pivot,
        0.00645,
        Math.hypot(stringLength, z),
        cordMat,
        0,
        -stringLength * 0.5,
        z * 0.5,
        8,
      )
      thread.rotation.x = Math.atan2(z, stringLength)
    }
    ball(pivot, r, r, r, m, 0, -stringLength, 0, 48)
    const sh = shadow(root, b.x, -0.718, 0, r * 2.91, r * 2.95, 0.52, '#1b100c')
    sh.rotation.x = -Math.PI * 0.5
    ties.push({ b, pivot, sh })
  }
  function project() {
    let active = false
    for (const { b, pivot, sh } of ties) {
      pivot.rotation.z = b.a
      const height = 1 - Math.cos(b.a)
      sh.position.x = b.x + stringLength * Math.sin(b.a) + 0.03 + height * 0.11
      sh.scale.setScalar(2.95 * r * (1 + height * 0.968))
      sh.material.opacity = 0.62 * Math.exp(-height * 5.27) * clamp((1.239 - Math.abs(sh.position.x)) / 0.26)
      if (Math.abs(b.w) + Math.abs(b.a) > 0.003) active = true
    }
    return active
  }
  return {
    span: 3.53,
    stand,
    thumbnail() {
      balls[0].a = -0.731
      project()
    },
    down(p) {
      stand.hold(p)
    },
    move(p) {
      stand.move(p)
    },
    up(p, cancel) {
      stand.release(p, cancel)
    },
    tick(dt) {
      stand.advance(dt)
      if (stand.hit > 0.25) {
        const v = clamp(0.042 + stand.hit * 0.358, 0.09, 0.94)
        s.play(i === 1 ? 'clack' : 'metal', stand.soundX, v, [0.93, 0.714, 1.31][i])
        if (i === 1) s.play('knock', stand.soundX, v * 0.66, 0.74)
        s.buzz(v > 0.72 ? 2 : 1, i === 1 ? 'fold' : 'key')
      }
      if (project()) e.draw(0.088)
    },
  }
}
