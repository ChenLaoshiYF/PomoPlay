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
import { Loaf } from './kinetic-sand.js'
import { slices } from './sand-pile.js'
import { soda } from './can.js'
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
        e.sound.buzz(2, 'crack')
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
    base = baseShadow(e.root, 2.71, -1.108, 0.358)
  const root = group(e.root, 0, -0.793, 0)
  root.rotation.x = 0.105
  const plate = piston(root),
    obj = [soda, crystals, elastic][i](root)
  const m = steel()
  const gunmetal = skin('#33393b', { metal: 0.64, grain: 0.173, gloss: 0.39 })
  box(root, 2.36, 0.132, 1.72, 0.052, gunmetal, 0, -0.228, -0.121, 4)
  for (const x of [-1, 1]) {
    for (const z of [-0.783, 0.552]) {
      cyl(root, 0.081, 0.057, gunmetal, x, -0.308, z, 36)
      cyl(root, 0.047, 0.019, m, x, -0.16, z, 6)
    }
    cyl(root, 0.091, 0.026, gunmetal, x * 1.01, 0.089, -0.64)
    hring(root, 0.109, 0.009, m, 0.028).position.set(x * 1.01, 0.028, -0.64)
  }
  cyl(root, 0.947, 0.142, steel('#706865'), 0, -0.108)
  cyl(root, 0.919, 0.069, m, 0, -0.035)
  for (const r of [0.78, 0.721, 0.681]) hring(root, r, 0.008, steel('#777479'), 0.002)
  hring(root, 0.917, 0.017, m, -0.149)
  for (const k of [-1, 1]) {
    cyl(root, 0.068, 3.664, m, k * 1.01, 1.708, -0.64)
    cyl(root, 0.115, 0.237, steel('#666265'), k * 1.01, -0.042, -0.64)
  }
  const end = i === 0 ? 1.145 : i === 1 ? 1.295 : 1.104
  let y = 1.73,
    target = y,
    fold = 0,
    plastic = 0,
    travel = 0,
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
      const contact = y <= obj.h - plastic + 0.017 && target < y
      let speed = y < obj.h && hand?.slide ? 1.87 : hand ? 1.07 : 1.43
      if (i === 0 && contact) {
        // A ring of metal first resists, then gives way as its hinges form.
        const cycle = (d / 0.19083) % 1
        const load = 0.36 + 0.67 * (1 - Math.exp(-9 * cycle)) * (1 - 0.31 * cycle)
        speed *= load
      }
      if (i === 2 && contact) speed *= 1 - 0.621 * (d / end) ** 2
      travel = damp(travel, Math.sign(target - y) * speed, 27, dt)
      const dy =
        Math.sign(target - y) === Math.sign(travel)
          ? clamp(target - y, -Math.abs(travel) * dt, Math.abs(travel) * dt)
          : 0
      if (Math.abs(dy) > 0.0002) {
        s.play('motor', 0, 0.23, dy < 0 ? 0.92 : 1.26)
        s.play('pump', 0, 0.36, dy < 0 ? 0.94 : 1.27)
        e.draw(0.12)
      }
      y += dy
      plate.position.y = y
      const active = clamp(obj.h - y, 0, end)
      if (i === 2) d = active
      else if (i === 0) {
        const springback = Math.min(0.024, active * 0.098)
        plastic = Math.max(plastic, active - springback)
        d = Math.max(active, damp(d, plastic, 21, dt))
        if (d - plastic < 0.00013 && active <= plastic) d = plastic
      } else {
        d = Math.max(d, active)
        plastic = d
      }
      if (d > 0.002 && was <= 0.002) {
        s.play('thud', 0, 0.8)
        s.buzz(2, i === 2 ? 'soft' : 'fold')
      }
      if (i === 0 && fold < 6 && d > fold * 0.19083 + 0.037) {
        fold++
        const force = clamp(Math.abs(dy) / dt, 0.21, 1.43)
        s.play('buckle', 0.04 * Math.sin(fold), 0.45 + 0.24 * force, 0.782 + 0.033 * fold)
        s.play('metal', 0, 0.31 + 0.113 * force, 0.568 + 0.096 * force)
        s.play('chip', 0, 0.27 + 0.174 * force, 0.71 + 0.047 * fold)
        s.buzz(force > 0.93 ? 3 : 2, 'fold')
      }
      if (i === 2 && d > was && Math.floor(d / 0.19) !== Math.floor(was / 0.19)) s.play('soft', 0, 0.48, 0.9)
      if (d >= end - 0.001 && was < end - 0.001) {
        s.play('thud', 0, 1)
        s.buzz(3, 'fold')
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
  const knifeG = knife(g)
  const sand = new Loaf(e, g, palette, i)
  let down = 0,
    goal = 0,
    lock = false,
    blade = sand.edge,
    auto = 0
  knifeG.position.set(blade, 0.896, 0)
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
      if (lock || sand.count >= slices) goal = 0
      if (e.hands.size && !lock && sand.count < slices) {
        auto += dt
        if (auto > 0.14) goal = 1
      }
      const speed = down < 0.12 ? 4.6 : 2.51 - 0.427 * Math.sin(down * Math.PI)
      down += clamp(goal - down, -dt * 3.72, dt * speed)
      const cut = clamp((down * 1.004 - 0.114) / 0.89)
      if (!lock && sand.count < slices) {
        blade = damp(blade, sand.edge, 24, dt)
        sand.stroke(cut, goal > 0)
        if (cut > 0.008 && cut < 0.985 && goal) {
          const resistance = 0.37 + 0.36 * Math.sin(cut * Math.PI)
          s.play('sand', blade, resistance, 0.966 + 0.067 * i - 0.089 * cut)
        }
        if (down > 0.994) {
          s.play('cut', blade, 0.81, i === 2 ? 1.13 : 0.912)
          s.buzz(2, 'snap')
          sand.sever()
          lock = true
          goal = 0
        }
      }
      if (lock && down < 0.021) {
        lock = false
        auto = 0
        if (sand.count === slices) e.hint('全部切好了，轻点重玩再来一块')
      }
      knifeG.position.set(blade, 0.818 - 1.004 * down, 0.08 - 0.197 * down)
      knifeG.rotation.x = -0.054 * Math.sin(Math.PI * down)
      knifeG.rotation.z = -0.036 * Math.sin(Math.PI * down)
      sand.tick(dt)
      if (down > 0 || lock) e.draw(0.09)
    },
  }
}
