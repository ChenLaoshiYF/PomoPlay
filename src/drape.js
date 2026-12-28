import { T, mesh, cyl, box, ball, steel, skin, baseShadow } from './graphics.js'
import { clamp, nearLine } from './common.js'

// Verlet panel. Structural and diagonal links share the same live topology
// as the mesh. Pinned points and grabbed points have zero inverse mass.
export class Panel {
  constructor(mode) {
    this.mode = mode
    this.w = 29
    this.h = 25
    const n = this.w * this.h,
      w = this.w
    this.nodes = []
    this.links = []
    this.faces = []
    this.fixed = new Set()
    this.live = 0
    this.dirty = true
    this.age = 0
    const get = (a, b, stretch) => {
      const t = this.nodes[a],
        q = this.nodes[b]
      const link = { a: t, b: q, len: Math.hypot(t.x - q.x, t.y - q.y, t.z - q.z) * stretch, broken: false }
      this.links.push(link)
      return link
    }
    for (let j = 0; j < this.h; j++)
      for (let i = 0; i < w; i++) {
        const k = i + j * w,
          x = (i - 14) * 0.0668,
          y = 0.841 - j * 0.0695,
          z = 0.08 * Math.sin(i * 0.899) * (0.78 + 0.22 * Math.cos(j * 0.24))
        const pin = j === 0 && i % 7 === 0
        if (pin) this.fixed.add(k)
        const node = { k, x, y, z, px: x, py: y, pz: z, pin, hold: false }
        this.nodes.push(node)
        if (i > 0) node.l = get(k, k - 1, 1.002)
        if (j > 0) node.t = get(k, k - w, 1.002)
        if (i > 0 && j > 0) {
          const diag = get(k - 1, k - w, 1),
            other = get(k, k - w - 1, 1)
          other.mate = diag
          diag.mate = other
          this.faces.push({
            a: k - w - 1,
            b: k - 1,
            c: k - w,
            s: [this.nodes[k - 1].t, diag, this.nodes[k - w].l],
          })
          this.faces.push({ a: k - 1, b: k, c: k - w, s: [node.l, node.t, diag] })
        }
      }
    this.live = this.links.length
  }
  cut(l) {
    if (l.broken) return
    this.dirty = true
    l.broken = true
    this.live--
    if (l.mate) this.cut(l.mate)
  }
  slit(p) {
    const r = 0.035
    for (const l of this.links) {
      if (l.broken) continue
      const a = l.a,
        b = l.b
      if (
        nearLine((a.x + b.x) * 0.5, (a.y + b.y) * 0.5, p.px, p.py, p.x, p.y) < r ||
        nearLine(a.x, a.y, p.px, p.py, p.x, p.y) < r * 0.63
      )
        this.cut(l)
    }
  }
  grab(p) {
    let best = 0.17
    for (const q of this.nodes) {
      if (q.pin || q.hold) continue
      const d = Math.hypot(q.x - p.x, q.y - p.y)
      if (d < best) {
        best = d
        p.node = q
      }
    }
    if (p.node) p.node.hold = true
  }
  release(p) {
    const n = p.node
    if (n) {
      n.hold = false
      n.px = n.x - clamp(p.vx * 0.004, -0.042, 0.042)
      n.py = n.y - clamp(p.vy * 0.004, -0.042, 0.042)
      p.node = null
    }
  }
  step(dt, hands) {
    this.age += dt
    for (const q of this.nodes) {
      if (q.pin || q.hold) continue
      const u = q.x,
        v = q.y,
        w = q.z
      q.x += clamp((u - q.px) * 0.989, -0.087, 0.087)
      q.y = Math.max(-3.5, v + clamp((v - q.py) * 0.989, -0.087, 0.087) - dt * dt * 5.4)
      q.z +=
        clamp((w - q.pz) * 0.976, -0.072, 0.072) +
        dt * dt * (0.32 * Math.sin(this.age * 2.6 + u * 5) - w * 4.2)
      q.px = u
      q.py = v
      q.pz = w
    }
    for (const p of hands.values()) {
      const a = p.node
      if (!a) continue
      a.x += clamp(p.x - a.x, -0.074, 0.074)
      a.y += clamp(p.y - a.y, -0.074, 0.074)
      a.z += clamp(0.27 - a.z, -0.016, 0.016)
    }
    for (let j = 0; j < 5; j++) {
      const n = this.links.length
      for (let k = 0; k < n; k++) {
        const l = this.links[j & 1 ? n - 1 - k : k]
        if (l.broken) continue
        const { a, b, len } = l
        const dx = b.x - a.x,
          dy = b.y - a.y,
          dz = b.z - a.z
        const d = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-6
        if (d > len * 1.93 && this.mode === 1 && (a.hold || b.hold || d > len * 2.6)) {
          this.cut(l)
          continue
        }
        const a0 = a.pin || a.hold,
          b0 = b.pin || b.hold
        const f = (1 - len / d) * (a0 || b0 ? 0.92 : 0.46)
        if (!a0) {
          a.x += f * dx
          a.y += f * dy
          a.z += f * dz
        }
        if (!b0) {
          b.x -= f * dx
          b.y -= f * dy
          b.z -= f * dz
        }
      }
    }
  }
}
export function cloth(e, v) {
  const l = new Panel(v),
    r = e.root,
    s = e.sound
  const rod = cyl(r, 0.027, 2.27, steel('#dbab71'), 0, 0.939, 0, 40)
  rod.rotation.z = Math.PI / 2
  for (const sign of [-1, 1]) ball(r, 0.054, 0.054, 0.054, steel('#cf985d'), 1.138 * sign, 0.939, 0, 20)
  const material = skin(['#fff6e4', '#fff2e2', '#fff8e5'][v], {
    accent: ['#d14e43', '#3e7d97', '#729449'][v],
    pattern: 8,
    grain: 0.67,
    gloss: 0.042,
  })
  for (const k of l.fixed) {
    const q = l.nodes[k]
    box(
      r,
      0.056,
      0.145,
      0.066,
      0.013,
      skin('#c78d4b', { pattern: 5, accent: '#f3bb7c' }),
      q.x,
      0.887,
      q.z + 0.046,
    )
    ball(r, 0.013, 0.013, 0.012, steel(), q.x, 0.9, q.z + 0.08, 14)
  }
  baseShadow(r, 2.1, -1.016, 0.219)
  const g = new T.BufferGeometry()
  const rest = l.nodes.flatMap((q) => [q.x, q.y, q.z])
  const pos = new T.Float32BufferAttribute(rest, 3)
  g.setAttribute('position', pos)
  g.setAttribute('rest', new T.Float32BufferAttribute(rest, 3))
  g.setIndex(new T.BufferAttribute(new Uint16Array(l.faces.length * 3), 1))
  const sheet = mesh(r, g, material)
  sheet.frustumCulled = false
  let acc = 0,
    live = l.live,
    timer = 2.5
  function slice(p) {
    if (v === 2) l.slit(p)
  }
  return {
    span: 2.51,
    panel: l,
    down(p) {
      timer = 3
      if (v === 2) slice(p)
      else l.grab(p)
      if (p.node) {
        s.buzz(1)
        s.play('rustle', p.x, 0.45)
      }
    },
    move(p) {
      slice(p)
      if (p.node) s.play('rub', p.x, 0.47, 1.04)
    },
    up(p) {
      l.release(p)
      timer = 4
    },
    tick(dt) {
      acc += Math.min(dt, 0.046)
      while (acc >= 1 / 90) {
        l.step(1 / 90, e.hands)
        acc -= 1 / 90
      }
      for (const q of l.nodes) pos.setXYZ(q.k, q.x, q.y, q.z)
      pos.needsUpdate = true
      if (l.dirty) {
        let i = 0
        for (const f of l.faces) {
          if (f.s.some((a) => a.broken)) {
            g.index.setX(i++, 0)
            g.index.setX(i++, 0)
            g.index.setX(i++, 0)
            continue
          }
          g.index.setX(i++, f.a)
          g.index.setX(i++, f.b)
          g.index.setX(i++, f.c)
        }
        g.index.needsUpdate = true
        l.dirty = false
        if (live > l.live) {
          s.play('sand', 0, 0.91, 1.2)
          s.play('snap', 0, 0.38, 0.72)
          s.buzz(1)
          live = l.live
        }
      }
      g.computeVertexNormals()
      timer -= dt
      if (timer > 0) e.draw(0.09)
    },
  }
}
