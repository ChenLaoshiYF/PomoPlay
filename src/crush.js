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
import { clamp, damp, tau, rand, seeded, grad, surface, disc } from './common.js'
function hring(p, r, t, m, y) {
  const q = ring(p, r, t, m, 0, y, 0)
  q.rotation.x = Math.PI / 2
  return q
}
function piston(root) {
  const m = steel(),
    dark = steel('#5e6069')
  const g = group(root)
  cyl(g, 0.848, 0.195, dark, 0, 0.114)
  cyl(g, 0.838, 0.154, steel('#f9d47a'), 0, 0.129)
  const ctx = surface(1536, 64)
  ctx.fillStyle = '#ffbb24'
  ctx.fillRect(0, 0, 1536, 64)
  ctx.fillStyle = '#35343a'
  for (let i = -1; i < 12; i++) {
    const x = i * 128
    ctx.beginPath()
    ctx.moveTo(x, 0)
    ctx.lineTo(x + 65, 0)
    ctx.lineTo(x + 110, 64)
    ctx.lineTo(x + 45, 64)
    ctx.fill()
  }
  const band = mesh(
    g,
    new T.CylinderGeometry(0.852, 0.852, 0.129, 96, 1, true),
    canvasMat(ctx, false),
    0,
    0.118,
    0,
  )
  cyl(g, 0.735, 0.06, m, 0, 0.239)
  cyl(g, 0.436, 0.118, dark, 0, 0.299)
  cyl(g, 0.349, 2.15, m, 0, 1.39)
  hring(g, 0.379, 0.027, m, 0.371)
  return g
}
function soda(root) {
  const g = group(root),
    m = steel('#e9e7ed')
  const body = skin('#eb4235', { gloss: 0.56, metal: 0.24, pattern: 6, accent: '#fff1ce' })
  const can = mesh(g, new T.CylinderGeometry(0.425, 0.425, 1.208, 88, 64, true), body, 0, 0.708, 0)
  const a = can.geometry.attributes.position,
    o = a.array.slice()
  can.geometry.setAttribute('rest', new T.BufferAttribute(o, 3))
  const head = group(g, 0, 1.313)
  cyl(head, 0.425, 0.094, steel('#eee2be'), 0, 0.034, 0, 80, 0.376)
  hring(head, 0.384, 0.022, m, 0.082)
  cyl(head, 0.382, 0.023, m, 0, 0.077)
  ring(head, 0.082, 0.022, steel('#706662'), 0, 0.097, 0.053).rotation.x = Math.PI / 2
  cyl(g, 0.38, 0.118, steel('#d9cbd2'), 0, 0.065, 0, 80, 0.425)
  hring(g, 0.376, 0.021, m, 0.021)
  const ctx = surface(384, 235)
  ctx.font = 'italic 900 112px Arial'
  ctx.textAlign = 'center'
  ctx.fillStyle = '#fffeea'
  ctx.fillText('POP', 192, 129)
  ctx.fillRect(61, 151, 262, 8)
  ctx.font = '600 31px Arial'
  ctx.fillText('SPARKLING', 192, 199)
  const label = mesh(
    g,
    new T.CylinderGeometry(0.43, 0.43, 0.429, 48, 1, true, -0.873, 1.746),
    canvasMat(ctx),
    0,
    0.744,
    0,
  )
  label.rotation.z = 0.025
  return {
    h: 1.415,
    apply(d) {
      const h = 1.415 - d,
        available = Math.max(0.035, h - 0.207)
      head.position.y = h - 0.102
      can.position.y = available / 2 + 0.104
      label.position.y = h * 0.525
      label.scale.y = Math.max(0, 1 - d * 1.8)
      label.visible = d < 0.12
      for (let j = 0; j < o.length; j += 3) {
        const x = o[j],
          z = o[j + 2],
          t = o[j + 1] / 1.208 + 0.5,
          theta = Math.atan2(z, x)
        const f = Math.sin(Math.PI * t),
          phase = t * Math.PI * 9 + 0.92 * Math.cos(theta * 3 + t * 5) + 0.55 * Math.sin(theta * 6 - t * 5)
        const amp = Math.min(1, Math.sqrt(d * 1.88)) * Math.pow(f < 0 ? 0 : f, 0.59)
        const ridge = 1 + amp * (0.124 + 0.246 * Math.sin(phase) + 0.073 * Math.sin(theta * 9 + 2 * t))
        a.setXYZ(
          j / 3,
          x * ridge + d * 0.073 * f,
          available * (t - 0.5) + 0.028 * amp * Math.sin(phase + 1.2) * Math.min(1, available * 4),
          z * ridge,
        )
      }
      a.needsUpdate = true
      can.geometry.computeVertexNormals()
    },
  }
}
function crystals(root) {
  const items = [],
    rng = seeded(28),
    mats = ['#7a61cd', '#9b82eb', '#c3b7fd', '#8a72ee', '#725ce8'].map((c) =>
      skin(c, { gloss: 0.78, gel: 0.64 }),
    )
  for (let j = 0; j < 60; j++) {
    const k = j % 12,
      row = Math.floor(j / 12),
      x = ((k % 4) - 1.5) * 0.22,
      z = (Math.floor(k / 4) - 1) * 0.233,
      y = 0.142 + row * 0.262
    const geo = new T.DodecahedronGeometry(0.181, 0)
    const o = mesh(root, geo, mats[j % 5], x, y, z)
    o.rotation.set(rng() * 3, rng(), rng() * 2)
    o.scale.set(0.94, 1.04, 1)
    items.push({ o, x, y, z, at: 1.43 - (y + 0.143) + rng() * 0.083, v: V(), r: 0.121 })
  }
  return {
    h: 1.43,
    apply(d, e, dt) {
      let broken = false
      for (const it of items) {
        const { o, x, y, z, at, v, r } = it
        if (it.broken) {
          v.y -= 9 * dt
          o.position.addScaledVector(v, dt)
          o.rotation.x += dt * v.z * 4
          o.rotation.z += dt * v.x * 4
          const p = o.position
          if (Math.abs(p.x) < 0.87 && Math.abs(p.z) < 0.87 && p.y < r && v.y < 0) {
            p.y = r
            v.y *= -0.37
            v.x *= 0.92
            v.z *= 0.96
          }
          if (p.y < -3) o.visible = false
          if (o.visible && v.length() > 0.14) e.draw(0.16)
        } else if (d >= at) {
          it.broken = broken = true
          v.set((Math.sign(x) || 1) * rand(0.7, 2.98), rand(-0.36, 0.52), z * 3.5 + rand(0.3, 1.7))
        } else {
          o.position.y = Math.min(y, 1.43 - d - 0.115)
        }
      }
      if (broken) {
        e.sound.play('shatter', 0, 0.64, 1.12)
        e.sound.play('chip', 0, 0.61, 1.08)
        e.sound.buzz(2)
      }
    },
  }
}
function elastic(root) {
  const g = group(root, 0, 0.67),
    b = ball(
      g,
      0.67,
      0.67,
      0.67,
      skin('#ff813f', { pattern: 2, accent: '#ffd263', gloss: 0.73, gel: 0.38 }),
      0,
      0,
      0,
      90,
    )
  const pos = b.geometry.attributes.position,
    o = pos.array.slice()
  b.geometry.setAttribute('rest', new T.BufferAttribute(o, 3))
  return {
    h: 1.34,
    apply(d) {
      g.position.y = (1.34 - d) / 2
      const t = d / 1.34,
        w = Math.min(1.79, 1 / Math.sqrt(1 - t * 0.941))
      for (let j = 0; j < o.length; j += 3) {
        const r = o[j + 1] / 0.67,
          f = w * (1 + 0.18 * t * r * r)
        pos.setXYZ(
          j / 3,
          o[j] * f,
          (Math.tanh(r * (1 + 3 * t)) / Math.tanh(1 + 3 * t)) * (1 - t) * 0.67,
          o[j + 2] * f,
        )
      }
      pos.needsUpdate = true
      b.geometry.computeVertexNormals()
    },
  }
}
export function press(e, i) {
  e.sound.prime?.(1)
  const s = e.sound,
    base = baseShadow(e.root, 2.4, -1.041, 0.48)
  const root = group(e.root, 0, -0.793, 0)
  root.rotation.x = 0.105
  const plate = piston(root),
    obj = [soda, crystals, elastic][i](root)
  const m = steel()
  cyl(root, 0.947, 0.142, steel('#706865'), 0, -0.108)
  cyl(root, 0.919, 0.069, m, 0, -0.035)
  for (const r of [0.78, 0.721, 0.681]) hring(root, r, 0.008, steel('#777479'), 0.002)
  hring(root, 0.917, 0.017, m, -0.149)
  for (const k of [-1, 1]) {
    cyl(root, 0.068, 3.91, m, k * 1.01, 1.65, -0.64)
    cyl(root, 0.115, 0.26, steel('#666265'), k * 1.01, -0.058, -0.64)
  }
  const end = i === 0 ? 1.145 : i === 1 ? 1.295 : 1.104
  let y = 1.73,
    target = y,
    fold = 0,
    d = 0,
    velocity = 0,
    was = 0
  plate.position.y = y
  return {
    span: 2.87,
    down(p) {
      p.plate = y
      p.age = 0
      s.play('key', p.x, 0.74)
      s.buzz(1)
    },
    up(p) {
      s.play('pump', p.x, 0.75, 1.15)
    },
    tick(dt) {
      const hand = e.hands.values().next().value
      if (hand) {
        hand.age += dt
        if (Math.abs(hand.oy - hand.y) > 0.046) hand.slide = true
        target = hand.slide ? hand.plate + (hand.y - hand.oy) * 1.49 : hand.plate - hand.age * 0.735
        target = clamp(target, obj.h - end, 1.73)
      } else target = 1.73
      const speed = y < obj.h && hand?.slide ? 1.87 : hand ? 1.07 : 1.43
      const dy = clamp(target - y, -speed * dt, speed * dt)
      if (Math.abs(dy) > 0.0002) {
        s.play('motor', 0, 0.23, dy < 0 ? 0.92 : 1.26)
        s.play('pump', 0, 0.36, dy < 0 ? 0.94 : 1.27)
        e.draw(0.12)
      }
      y += dy
      plate.position.y = y
      const active = clamp(obj.h - y, 0, end)
      if (i === 2) d = active
      else d = Math.max(d, active)
      if (d > 0.002 && was <= 0.002) {
        s.play('thud', 0, 0.8)
        s.buzz(2)
      }
      if (i === 0 && Math.floor(d / 0.157) > fold) {
        fold++
        s.play('buckle', 0, 0.74, 0.86)
        s.play('metal', 0, 0.51, 0.59)
        s.play('chip', 0, 0.56, 0.67)
        s.buzz(2)
      }
      if (i === 2 && d > was && Math.floor(d / 0.19) !== Math.floor(was / 0.19)) s.play('soft', 0, 0.48, 0.9)
      if (d >= end - 0.001 && was < end - 0.001) {
        s.play('thud', 0, 1)
        s.buzz(3)
        if (i < 2) e.hint('已压到底，按重玩换一件新的')
      }
      if (was !== d || i === 1 || !velocity) obj.apply(d, e, dt)
      velocity = 1
      was = d
    },
  }
}
function knife(p) {
  const g = group(p)
  const a = steel('#f6f7ff')
  box(g, 0.052, 0.406, 1.49, 0.023, a, 0, 0, 0, 3)
  box(g, 0.018, 0.041, 1.46, 0.009, steel('#fcfcfd'), 0, -0.213, 0)
  box(
    g,
    0.141,
    0.18,
    0.625,
    0.068,
    skin('#61412f', { pattern: 5, accent: '#af7951', grain: 0.37 }),
    0,
    0.104,
    0.934,
  )
  box(g, 0.157, 0.207, 0.078, 0.02, steel(), 0, 0.1, 0.68)
  for (const z of [0.81, 1.055]) ball(g, 0.076, 0.016, 0.017, steel(), 0, 0.105, z, 14)
  return g
}
export function slicing(e, i) {
  const s = e.sound,
    g = group(e.root, 0, -0.064, 0)
  g.rotation.set(0.425, -0.42, -0.034)
  const base = baseShadow(e.root, 2.88, -0.771, 0.75)
  const palette = [
    ['#6f5dec', '#ff9fd1'],
    ['#fc8c45', '#ffe46a'],
    ['#4ecca9', '#e1f9bd'],
  ][i]
  const wood = skin('#bb8454', { accent: '#e2b87c', pattern: 5, grain: 0.33, gloss: 0.11 })
  box(g, 2.61, 0.145, 1.596, 0.067, wood, 0, -0.497, 0)
  const knifeG = knife(g),
    w = 1.97,
    n = 16,
    sw = w / n,
    blocks = [],
    chips = []
  const geo = new T.DodecahedronGeometry(0.016),
    ms = palette.map((v) => skin(v, { grain: 0.87 }))
  for (let k = 0; k < n; k++) {
    const col = skin(palette[0], {
      accent: palette[1],
      pattern: 3,
      grain: i === 2 ? 0.43 : 1.8,
      gloss: i === 2 ? 0.48 : 0.02,
    })
    const pivot = group(g, w / 2 - k * sw, -0.418, 0)
    const o = box(pivot, sw * 1.014, 0.89, 1.043, 0.009, col, -sw / 2, 0.446, 0, 2)
    blocks.push({ pivot, o })
  }
  let count = 0,
    down = 0,
    goal = 0,
    lock = false,
    blade = w * 0.5 - sw,
    auto = 0
  knifeG.position.set(blade, 0.896, 0)
  function cut() {
    const b = blocks[count]
    b.v = 0.64
    b.cut = true
    for (let j = 0; j < 34; j++) {
      const o = mesh(g, geo, ms[j % 2], blade, 0.022, rand(-0.545, 0.545))
      o.scale.setScalar(rand(0.27, 1.5))
      chips.push({ o, v: V(rand(0.35, 1.75), rand(0.4, 2.32), rand(-1.14, 1.14)) })
    }
    s.play('cut', blade, 0.95, i === 2 ? 1.22 : 0.93)
    s.buzz(2)
    count++
    lock = true
    goal = 0
  }
  return {
    span: 3.47,
    down(p) {
      p.startY = p.y
      auto = 0
      goal = 1
    },
    move(p) {
      if (p.y - p.startY > 0.18) goal = 0
      else if (p.y - p.startY < -0.04) goal = 1
    },
    up() {
      goal = 0
    },
    tick(dt) {
      if (lock || count >= n) goal = 0
      if (e.hands.size && !lock && count < n) {
        auto += dt
        if (auto > 0.14) goal = 1
      }
      down += clamp(goal - down, -dt * 3.8, dt * (down < 0.18 ? 5 : 2.54))
      if (down > 0.38 && down < 0.86 && goal) s.play('sand', blade, 0.85)
      if (down >= 0.94 && !lock && count < n) cut()
      if (lock && down < 0.04) {
        lock = false
        auto = 0
        if (count >= n) e.hint('全部切好了，轻点重玩再来一块')
      }
      if (!lock && count < n) blade = damp(blade, w / 2 - (count + 1) * sw, 20, dt)
      knifeG.position.set(blade, 0.814 - 1.025 * down, 0.104 - down * 0.156)
      for (const b of blocks)
        if (b.cut && b.pivot.visible) {
          const p = b.pivot
          b.v += dt * 4
          p.rotation.z -= dt * b.v * 1.27
          p.position.x += b.v * dt * 0.67
          p.position.y += dt * (b.v < 1.12 ? 0.11 : -b.v * 0.77)
          if (p.position.y < -2.8 || p.position.x > 2.68) p.visible = false
          else e.draw(0.13)
        }
      for (const { v, o } of chips)
        if (o.visible) {
          v.y -= 6.8 * dt
          o.position.addScaledVector(v, dt)
          o.rotation.x += dt * 6
          if (o.position.y < -0.414 && Math.abs(o.position.x) < 1.29 && Math.abs(o.position.z) < 0.79) {
            o.position.y = -0.413
            v.y *= -0.34
            v.x *= 0.86
            v.z *= 0.86
          }
          if (o.position.y < -2.4) o.visible = false
        }
      if (down > 0 || lock) e.draw(0.09)
    },
  }
}
