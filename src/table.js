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
import { clamp, damp, tau, rand, seeded, grad, surface, disc, nearLine, mix } from './common.js'
function board(e, color = '#684c41', w = 2.24, h = 2.24) {
  shadow(e.root, 0.05, -0.095, -0.52, w * 1.53, h * 1.46, 0.41, '#473225')
  return box(e.root, w, h, 0.15, 0.073, skin(color, { grain: 0.28 }), 0, 0, -0.18, 5)
}
function frontCyl(p, r, h, m, x, y, z) {
  const q = cyl(p, r, h, m, x, y, z)
  q.rotation.x = Math.PI / 2
  return q
}
export function switchboard(e, i) {
  const m = skin(['#e7dfd2', '#424353', '#92c0b4'][i], { gloss: 0.31 }),
    s = e.sound
  board(e, ['#728584', '#373841', '#f3e8cd'][i], 2.32, 2.28)
  const switches = []
  for (let j = 0; j < 6; j++) {
    const x = ((j % 3) - 1) * 0.705,
      y = j < 3 ? 0.51 : -0.51,
      g = group(e.root, x, y, 0)
    box(g, 0.616, 0.937, 0.126, 0.062, skin('#272932'), 0, 0, -0.058)
    const lever = group(g)
    box(lever, 0.536, 0.824, 0.172, 0.079, m, 0, 0, 0.048, 5)
    const light = ball(lever, 0.109, 0.026, 0.013, flat('#837e78'), 0, 0.257, 0.142)
    ring(lever, 0.052, 0.009, flat(i === 1 ? '#cccce2' : '#6d635c'), 0, -0.248, 0.136, 24)
    const on = j % 3 === 0 || j === 4
    switches.push({ lever, light, on, x, y, t: on ? -1 : 1, v: 0 })
  }
  function act(p) {
    const k = switches.findIndex((o) => Math.abs(p.x - o.x) < 0.319 && Math.abs(p.y - o.y) < 0.46)
    if (k < 0 || p.key === k) return
    p.key = k
    const o = switches[k]
    o.on = !o.on
    o.v = o.on ? -6 : 6
    s.play('click', p.x, 0.97, o.on ? 0.87 : 1.14)
    s.play('key', p.x, 0.62, 0.73)
    s.buzz(2)
  }
  return {
    span: 2.69,
    down: act,
    move: act,
    tick(dt) {
      for (const q of switches) {
        const d = q.on ? -1 : 1
        q.v += dt * 765 * (d - q.t)
        q.v *= Math.exp(-dt * 22)
        q.t += q.v * dt
        q.lever.rotation.x = 0.243 * q.t
        q.light.material.color.set(q.t < 0 ? ['#ff6230', '#66ffe1', '#f85f5c'][i] : '#817971')
        if (Math.abs(q.v) > 0.01) e.draw(0.091)
      }
    },
  }
}
export function pins(e, i) {
  const n = [26, 34, 22][i],
    count = n * n,
    spacing = 1.974 / n,
    h = spacing * 0.46
  board(e, '#50555e', 2.146, 2.146)
  const geo = new T.CylinderGeometry(h, h * 0.68, 0.256, 12)
  geo.rotateX(Math.PI / 2)
  const mat = new T.MeshStandardMaterial({ roughness: 0.31, metalness: 0.25 })
  const batch = new T.InstancedMesh(geo, mat, count)
  e.root.add(batch)
  const key = new T.DirectionalLight('#fff2cf', 2)
  key.position.set(-3, 5, 4)
  e.root.add(key, new T.HemisphereLight('#ffffff', '#deb9ac', 1.92))
  const transform = new T.Object3D(),
    col = new T.Color(),
    values = new Float32Array(count),
    targets = values.slice()
  const g = group(e.root)
  g.rotation.x = 0.189
  g.rotation.y = -0.083
  g.add(batch)
  function brush(p) {
    for (let j = 0; j < count; j++) {
      const x = ((j % n) - (n - 1) * 0.5) * spacing,
        y = (((j / n) | 0) - (n - 1) * 0.5) * spacing
      const d = nearLine(x, y, p.x, p.y, p.px, p.py)
      if (d < 0.246) targets[j] = Math.max(targets[j], Math.sqrt(1 - (d / 0.246) ** 2))
    }
    e.sound.play('clack', p.x, 0.47, 1.53)
    e.sound.buzz(1)
  }
  function tick(dt) {
    let changed = false
    for (let j = 0; j < count; j++) {
      const x = ((j % n) - (n - 1) * 0.5) * spacing,
        y = (((j / n) | 0) - (n - 1) * 0.5) * spacing
      if (i === 1) targets[j] *= Math.exp(-dt * 0.9)
      const f = (values[j] = damp(values[j], targets[j], 21, dt))
      const reveal = i === 2 ? f : 1 - f
      transform.position.set(x, y, 0.033 + reveal * 0.268)
      transform.updateMatrix()
      batch.setMatrixAt(j, transform.matrix)
      col.setHSL((0.64 + 0.17 * x + 0.11 * y + f * 0.27) % 1, i === 0 ? 0.22 : 0.82, 0.49 + reveal * 0.21)
      batch.setColorAt(j, col)
      if (Math.abs(f - targets[j]) > 0.002 || (i === 1 && f > 0.009)) changed = true
    }
    batch.instanceMatrix.needsUpdate = true
    batch.instanceColor.needsUpdate = true
    if (changed) e.draw(0.08)
  }
  return {
    span: 2.56,
    down: brush,
    move: brush,
    tick,
    thumbnail() {
      for (let j = 0; j < 40; j++) {
        const t = (tau * j) / 40
        brush({
          x: 0.48 * Math.cos(t),
          y: 0.49 * Math.sin(t),
          px: 0.48 * Math.cos(t + 0.16),
          py: 0.49 * Math.sin(t + 0.16),
        })
      }
      values.set(targets)
    },
    destroy() {
      batch.dispose()
    },
  }
}
export function zip(e, i) {
  const s = e.sound,
    shade = skin(['#24567b', '#9c4d3c', '#714470'][i], { grain: 0.84, gloss: 0.06 }),
    m = i === 1 ? steel('#e6c06c') : steel()
  const rail = skin('#37343e'),
    lines = []
  for (const side of [-1, 1]) {
    const fabric = mesh(e.root, new T.PlaneGeometry(1.078, 2.2, 7, 44), shade, 0, 0, -0.065)
    const teeth = []
    for (let k = 0; k < 30; k++) {
      const y = 1.056 - k * 0.073 + (side === 1 ? 0.031 : 0)
      const tooth = box(e.root, 0.129, 0.042, 0.068, 0.013, m, 0, y, 0.015, 1)
      teeth.push({ tooth, y })
    }
    lines.push({ side, fabric, teeth })
  }
  const tab = group(e.root, 0, 0.547, 0.148)
  box(tab, 0.334, 0.307, 0.136, 0.061, m)
  box(tab, 0.102, 0.223, 0.078, 0.028, steel('#cdd3df'), 0, 0.009, 0.072)
  const pull = group(tab, 0, -0.088, 0.115)
  box(pull, 0.168, 0.372, 0.049, 0.024, m, 0, -0.186, 0)
  box(pull, 0.087, 0.139, 0.051, 0.025, skin('#302e32'), 0, -0.26, 0)
  let y = 0.47,
    dest = y,
    last = 0
  function move(p) {
    dest = clamp(p.y, -1, 1.055)
  }
  return {
    span: 2.52,
    down: move,
    move,
    tick(dt) {
      y = damp(y, dest, 28, dt)
      const a = (v) => 0.062 + Math.pow(Math.max(0, v - y), 1.55) * 0.291
      for (const { side, fabric, teeth } of lines) {
        const pos = fabric.geometry.attributes.position
        for (let j = 0; j < pos.count; j++) {
          const v = pos.getY(j),
            t = (j % 8) / 7,
            x = side === 1 ? t : 1 - t
          pos.setX(j, side * (a(v) + 0.009 + (1.092 - a(v)) * x))
          pos.setZ(j, 0.016 * Math.sin(x * 27 + v * 3) + 0.054 * (1 - x))
        }
        pos.needsUpdate = true
        fabric.geometry.computeVertexNormals()
        for (const { tooth, y: v } of teeth) {
          tooth.position.x = side * a(v)
          tooth.rotation.z = -side * Math.atan(0.449 * Math.max(0, v - y) ** 0.55)
        }
      }
      tab.position.y = y
      pull.rotation.z = damp(pull.rotation.z, clamp((dest - y) * 1.5, -0.66, 0.66), 18, dt)
      if (Math.abs(dest - y) > 0.002) e.draw(0.16)
      const k = Math.round(y / 0.073)
      if (k !== last) {
        if (last !== 0) {
          s.play('clack', 0, 0.43, k > last ? 1.52 : 1.28)
          s.play('sand', 0, 0.74)
          s.buzz(1)
        }
        last = k
      }
    },
  }
}
function ballPool(e, i, mode) {
  const s = e.sound
  const pegs = mode === 'pegs',
    magnets = mode === 'magnet'
  const p = e.root,
    items = [],
    pins = [],
    rng = seeded(978),
    colors = [
      ['#e66a40', '#fdc23b', '#4fab9e', '#6e82c9', '#f3e9bd'],
      ['#9e76c7', '#cfb5fb', '#ff9ba4', '#fddede', '#ecdaff'],
      ['#81beac', '#f9cf8a', '#9b86a7', '#87b5dd', '#ff795d'],
    ][i]
  const wall = skin('#ad744c', { pattern: 5, accent: '#d89f65', grain: 0.31 })
  const floor = box(
    p,
    2.275,
    2.29,
    0.114,
    0.058,
    skin(magnets ? '#46535f' : '#dfc092', { grain: 0.53 }),
    0,
    0,
    -0.225,
  )
  for (const u of [-1, 1]) {
    box(p, 2.35, 0.084, 0.238, 0.036, wall, 0, u * 1.13, 0)
    box(p, 0.084, 2.26, 0.239, 0.039, wall, u * 1.13, 0, 0)
  }
  const tint = colors.map((c) => skin(c, { gloss: 0.59, gel: 0.24, grain: 0.057 }))
  const chrome = steel(),
    pegM = steel('#c6ac7f')
  if (pegs) {
    for (let y = 0; y < 7; y++)
      for (let x = 0; x < 7 + (y % 2); x++) {
        const a = (x - 3 - (y % 2) * 0.5) * 0.276,
          b = 0.677 - y * 0.216
        frontCyl(p, 0.039, 0.129, pegM, a, b, -0.091)
        ball(p, 0.042, 0.042, 0.032, chrome, a, b, -0.025, 14)
        pins.push({ x: a, y: b, r: 0.042 })
      }
  }
  function add(x, y, r) {
    const o = ball(p, r, r, r, magnets ? chrome : tint[items.length % 5], x, y, -0.066, 20)
    const sh = shadow(p, x + 0.017, y - 0.031, -0.154, r * 2.47, r * 2.24, 0.41)
    const item = { x, y, vx: rand(-0.234, 0.234), vy: 0, r, o, sh }
    items.push(item)
    return item
  }
  if (!pegs)
    for (let j = 0; j < (magnets ? 68 : 49); j++) {
      const r = magnets ? 0.068 : 0.076 + 0.046 * rng(),
        x = ((j % 7) - 3) * 0.271,
        y = (Math.floor(j / 7) - 3) * 0.238
      add(x, clamp(y, -0.93, 0.93), r)
    }
  else for (let k = 0; k < 7; k++) add(-0.84 + k * 0.27, 0.899, 0.054)
  function releaseMarble(t) {
    const x = clamp(t.x, -1, 1)
    if (items.length >= 90) {
      const a = items.shift()
      a.x = x
      a.y = 0.962
      a.vy = 0
      items.push(a)
    } else add(x, 0.952, 0.054)
    s.play('click', x, 0.45, 1.1)
    t.last = 0.21
  }
  let time = 0
  function step(dt) {
    for (const a of items) {
      const { x, y, r } = a
      if (!magnets) a.vy -= dt * (pegs ? 3.33 : i === 1 ? 1.88 : 4.42)
      for (const h of e.hands.values()) {
        if (pegs) break
        const dx = x - h.x,
          dy = y - h.y,
          d = Math.hypot(dx, dy) || 0.00001
        if (magnets) {
          const sign = i === 1 ? -1 : 1,
            f = sign * dt * Math.min(24, 5 / (0.074 + d * d))
          a.vx -= (dx / d) * f
          a.vy -= (dy / d) * f
        } else if (d < 0.32 + r) {
          const f = dt * 132 * (0.34 + r - d)
          a.vx += (dx / d) * f + 0.03 * h.vx
          a.vy += (dy / d) * f + 0.03 * h.vy
        }
      }
      const damp = Math.exp(-dt * (magnets ? 2 : 0.43))
      a.vx = clamp(a.vx * damp, -5, 5)
      a.vy = clamp(a.vy * damp, -5, 5)
      a.x += a.vx * dt
      a.y += a.vy * dt
    }
    for (let k = 0; k < items.length; k++) {
      const a = items[k],
        limit = 1.09 - a.r
      if (Math.abs(a.x) > limit) {
        a.x = clamp(a.x, -limit, limit)
        a.vx *= -0.71
      }
      if (Math.abs(a.y) > limit) {
        a.y = clamp(a.y, -limit, limit)
        a.vy *= -0.61
        if (Math.abs(a.vy) < 0.12) a.vy = 0
      }
      for (let j = k + 1; j < items.length + pins.length; j++) {
        const fixed = j >= items.length,
          b = fixed ? pins[j - items.length] : items[j]
        const dx = b.x - a.x,
          dy = b.y - a.y,
          r = a.r + b.r,
          d2 = dx * dx + dy * dy
        if (d2 >= r * r) {
          if (magnets && d2 < 0.16) {
            const f = dt * (i === 2 ? 10 : 2.85)
            a.vx += dx * f
            a.vy += dy * f
            b.vx -= dx * f
            b.vy -= dy * f
          }
          continue
        }
        const d = Math.sqrt(d2) || 0.0001,
          nx = dx / d,
          ny = dy / d,
          move = (r - d) * (fixed ? 1 : 0.5)
        a.x -= move * nx
        a.y -= move * ny
        if (!fixed) {
          b.x += move * nx
          b.y += move * ny
        }
        const rel = nx * (a.vx - (b.vx || 0)) + ny * (a.vy - (b.vy || 0))
        if (rel > 0) {
          const impulse = rel * (fixed ? 1.672 : magnets ? 0.656 : 0.87)
          a.vx -= impulse * nx
          a.vy -= impulse * ny
          if (!fixed) {
            b.vx += impulse * nx
            b.vy += impulse * ny
          }
          if (rel > 0.77)
            s.play(magnets ? 'metal' : 'clack', a.x, clamp(rel * 0.23, 0.12, 0.72), 0.83 + a.r * 2)
        }
      }
    }
  }
  return {
    span: 2.58,
    down(t) {
      if (pegs) releaseMarble(t)
      else s.buzz()
    },
    tick(dt) {
      for (const t of e.hands.values())
        if (pegs) {
          t.last -= dt
          if (t.last < 0) releaseMarble(t)
        }
      const steps = Math.ceil(170 * dt)
      for (let j = 0; j < steps; j++) step(dt / steps)
      let speed = 0
      for (const a of items) {
        a.o.position.set(a.x, a.y, -0.05)
        a.sh.position.x = a.x + 0.015
        a.sh.position.y = a.y - 0.028
        speed += Math.abs(a.vx) + Math.abs(a.vy)
      }
      if (speed > (magnets ? 0.45 : 4.4) || (pegs && items.some((a) => a.vy < -0.18))) e.draw(0.075)
    },
    thumbnail() {
      for (let j = 0; j < 67; j++) step(0.008)
    },
  }
}
export const marbles = (mode) => (e, i) => ballPool(e, i, mode)
