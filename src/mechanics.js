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
    if (wrap) box(p, 2.134, 2.134, 0.037, 0.018, skin('#d8eef6', { gloss: 0.23, grain: 0.8 }), 0, 0, -0.115)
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
      if (!keys && !wrap) box(p, 2.05, space + 0.01, 0.132, 0.058, mat, 0, y, -0.091, 4)
      for (let k = 0; k < N; k++) {
        const x = space * (k - (N - 1) * 0.5),
          g = group(p, x, y),
          pivot = group(g)
        const cell = { x, y, g, pivot, value: 0, v: 0, held: new Set(), on: false }
        if (keys) {
          const color = k === N - 1 || j === N - 1 ? colors[1] : j === 0 && k === 0 ? colors[2] : colors[0]
          box(g, space * 0.938, space * 0.938, 0.137, 0.05, skin(colors[3]), 0, -0.012, 0.003)
          const top = box(
            pivot,
            space * 0.88,
            space * 0.87,
            0.188,
            0.06,
            skin(color, { gloss: 0.16, grain: 0.45 }),
            0,
            0,
            0.123,
          )
          const a = top.geometry.attributes.position
          for (let q = 0; q < a.count; q++) {
            const f = 1 - a.getZ(q) * 0.93
            a.setXYZ(q, a.getX(q) * f, a.getY(q) * f, a.getZ(q))
          }
          top.geometry.computeVertexNormals()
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
          mesh(pivot, new T.PlaneGeometry(0.22, 0.22), canvasMat(c), 0, 0, 0.219)
          cell.cap = top
        } else {
          ring(
            g,
            r,
            r * (wrap ? 0.028 : 0.098),
            wrap ? skin('#abc5d9', { gloss: 0.91 }) : mat,
            0,
            0,
            -0.006,
            36,
          )
          const color = wrap ? '#b9deeb' : c
          const material = skin(color, {
            gloss: wrap ? 0.93 : 0.26,
            gel: wrap ? 0.73 : 0,
            grain: wrap ? 0.15 : 0.38,
          })
          const geo = new T.SphereGeometry(r * 0.97, 32, 12, 0, tau, 0, Math.PI / 2)
          geo.rotateX(Math.PI / 2)
          const bubble = mesh(pivot, geo, material)
          cell.cap = bubble
          cell.mat = material
          const dim = wrap ? '#bfd8e1' : c
          const back = ball(
            g,
            r * 0.944,
            r * 0.944,
            0.008,
            skin(dim, { gloss: 0.05, grain: wrap ? 1 : 0.25 }),
            0,
            0,
            -0.03,
            24,
          )
          cell.back = back
          if (!wrap) {
            back.visible = false
          }
          if (wrap)
            for (let l = 0; l < 3; l++) {
              const t = (l * tau) / 3 + k
              const q = cord(
                g,
                [
                  [0, 0, -0.011],
                  [r * 0.2 * Math.sin(t + 0.392), r * 0.3 * Math.cos(t), -0.011],
                  [r * 0.8 * Math.sin(t), r * 0.78 * Math.cos(t), -0.012],
                ],
                r * 0.019,
                skin('#f4fcff'),
                5,
              )
              q.visible = false
              ;(cell.cracks ??= []).push(q)
            }
          pivot.scale.z = 0.641
        }
        cells.push(cell)
      }
    }
    if (keys) p.rotation.x = 0.204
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
          q.value = 0.79
          q.v = 3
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
          q.v = 11
          count++
          s.play(
            wrap ? 'snap' : 'pop',
            q.x,
            rand(0.66, 0.94),
            rand(0.86, 1.16) * (wrap && i === 2 ? 0.74 : 1),
          )
          s.buzz(wrap ? 1 : 2)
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
            q.pivot.position.z = -0.124 * f
            q.pivot.position.y = -0.029 * f
            q.cap.material.uniforms.gloss.value = 0.16 + 0.8 * f
          } else {
            q.pivot.scale.z = wrap ? 0.64 - 0.618 * f : 0.65 - 1.095 * f
            q.mat.uniforms.gloss.value = wrap ? 0.93 - 0.81 * f : 0.26 - 0.22 * f
            q.mat.uniforms.gel.value = wrap ? 0.73 * (1 - f) : 0
            q.cap.visible = !wrap || f < 0.91
            if (q.cracks) for (const o of q.cracks) o.visible = f >= 0.9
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
    N = [5, 6, 4][i],
    r = 0.858 / N,
    Y = 0.715,
    L = 1.197,
    balls = []
  const m =
    i === 0
      ? steel()
      : i === 1
        ? skin('#d09b57', { gloss: 0.39, metal: 0.29, pattern: 5, accent: '#ffe094' })
        : skin('#61bdb6', { gloss: 0.82, gel: 0.75 })
  const rod = steel('#adb6c5'),
    root = group(e.root)
  baseShadow(root, 2.86, -0.964, 0.39)
  box(
    root,
    2.532,
    0.161,
    0.777,
    0.068,
    skin('#695044', { pattern: 5, accent: '#9b7157', grain: 0.42 }),
    0,
    -0.83,
    -0.2,
  ).rotation.x = 0.22
  for (const z of [-0.54, 0.34]) {
    const y = Y - z * 0.19
    cord(
      root,
      [
        [-1.122, -0.805 - z * 0.18, z],
        [-1.122, y - 0.086, z],
        [-1.049, y, z],
        [-0.89, y, z],
        [0.89, y, z],
        [1.049, y, z],
        [1.122, y - 0.086, z],
        [1.122, -0.805 - z * 0.18, z],
      ],
      0.035,
      rod,
      54,
    )
  }
  for (let j = 0; j < N; j++) {
    const x = (j - (N - 1) * 0.5) * 2 * r
    const pivot = group(root, x, Y, 0)
    for (const z of [-0.48, 0.34]) {
      const line = cord(
        pivot,
        [
          [0, -z * 0.193, z],
          [0, -L / 2 - z * 0.092, z * 0.48],
          [0, -L + r * 0.91, 0],
        ],
        0.006,
        skin('#635b4d'),
      )
      ball(pivot, 0.026, 0.029, 0.026, rod, 0, -z * 0.193, z, 12)
    }
    ball(pivot, r, r, r, m, 0, -L, 0)
    const sh = shadow(root, x, -0.795, 0.21, r * 2.54, 0.101, 0.39)
    balls.push({ x, pivot, a: 0, w: 0, sh })
  }
  let drag = null,
    time = 0
  function move(p) {
    if (p.id !== drag?.id) return
    const b = balls[drag.k]
    let a = clamp(Math.atan2(p.x - b.x, Math.max(0.18, Y - p.y)), -1.29, 1.29)
    if (drag.k < N / 2) a = Math.min(a, 0)
    else a = Math.max(a, 0)
    for (let j = 0; j < N; j++)
      if (drag.k < N / 2 ? j <= drag.k : j >= drag.k) {
        balls[j].a = a
        balls[j].w = 0
      }
  }
  return {
    span: 3.49,
    thumbnail() {
      balls[0].pivot.rotation.z = balls[0].a = -0.678
    },
    down(p) {
      const x = p.x
      let k = 0
      for (let j = 1; j < N; j++) if (Math.abs(x - balls[j].x) < Math.abs(x - balls[k].x)) k = j
      drag = { id: p.id, k }
      move(p)
    },
    move,
    up(p, cancel) {
      if (p.id !== drag?.id) return
      const b = balls[drag.k]
      if (Math.abs(b.a) < 0.087 && !cancel) b.a = drag.k < N / 2 ? -0.72 : 0.72
      drag = null
    },
    tick(dt) {
      const steps = Math.ceil(dt * 300),
        sub = dt / steps
      for (let k = 0; k < steps; k++) {
        for (const [j, b] of balls.entries()) {
          if (drag && (drag.k < N / 2 ? j <= drag.k : j >= drag.k)) continue
          b.w -= (Math.sin(b.a) * 10.6 + 0.043 * b.w) * sub
          b.a += b.w * sub
        }
        for (let t = 0; t < N; t++)
          for (let j = 0; j < N - 1; j++) {
            const a = balls[j],
              b = balls[j + 1]
            if (a.a > b.a) {
              const imp = a.w - b.w
              if (imp > 0) {
                a.w -= 0.997 * imp
                b.w += 0.997 * imp
                if (imp > 0.26 && !drag) {
                  s.play(i === 1 ? 'clack' : 'metal', a.x, Math.min(0.93, imp * 0.44), i === 2 ? 1.31 : 0.95)
                  s.buzz(1)
                }
              }
              const error = (a.a - b.a) * 0.5
              a.a -= error
              b.a += error
            }
          }
      }
      for (const b of balls) {
        b.pivot.rotation.z = b.a
        b.sh.position.x = b.x + L * Math.sin(b.a)
        b.sh.material.opacity = 0.34 * Math.max(0, 1 - Math.abs(b.a) * 1.19)
        if (Math.abs(b.w) + Math.abs(b.a) > 0.005) e.draw(0.1)
      }
    },
  }
}
