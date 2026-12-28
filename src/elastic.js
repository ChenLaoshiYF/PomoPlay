import { T, mesh, skin, baseShadow, group, ring, ball } from './graphics.js'
import { tau, clamp, damp } from './common.js'

// A spring centreline with mass, damping and positional constraints. The coil
// follows the line continuously, including when two fingers pull in opposition.
export function coil(e, variant) {
  const total = 33,
    turns = [38, 27, 46][variant],
    slices = turns * (e.prefs.quality === 1 ? 17 : 27),
    sides = 9
  const tube = new T.BufferGeometry(),
    xyz = new Float32Array((slices + 1) * sides * 3),
    rest = new Float32Array(xyz.length),
    tri = []
  const spring = mesh(
    e.root,
    tube,
    skin(['#d57684', '#cddde7', '#ff9186'][variant], {
      pattern: [9, 0, 10][variant],
      metal: [0.24, 0.76, 0.06][variant],
      gloss: 0.65,
      grain: 0.063,
    }),
  )
  spring.frustumCulled = false
  for (let j = 0; j < slices; j++)
    for (let k = 0; k < sides; k++) {
      const a = j * sides + k,
        b = j * sides + ((k + 1) % sides)
      tri.push(a, a + sides, b, b, a + sides, b + sides)
    }
  tube.setIndex(tri)
  tube.setAttribute('position', new T.BufferAttribute(xyz, 3).setUsage(T.DynamicDrawUsage))
  tube.setAttribute('rest', new T.BufferAttribute(rest, 3))
  const nodes = Array.from({ length: total }, (_, j) => {
    const f = (j / (total - 1)) * Math.PI
    const x = -0.824 * Math.cos(f),
      y = -0.655 + 1.458 * Math.sin(f)
    return { x, y, a: x, b: y, ox: x, oy: y }
  })
  const restLengths = nodes.slice(1).map((p, j) => Math.hypot(p.x - nodes[j].x, p.y - nodes[j].y))
  const mid = Array.from({ length: slices + 1 }, () => new T.Vector3())
  const radius = [0.239, 0.201, 0.264][variant],
    wire = [0.022, 0.024, 0.0195][variant]
  const shadows = [-1, 1].map((s) => {
    const a = baseShadow(e.root, 0.732, -0.694, 0.232)
    a.position.x = s * 0.81
    return a
  })
  const dir = new T.Vector3(),
    r1 = new T.Vector3(),
    r2 = new T.Vector3()
  function geometry() {
    for (let j = 0; j <= slices; j++) {
      const f = ((total - 1) * j) / slices,
        k = Math.min(total - 2, Math.floor(f))
      const left = nodes[Math.max(0, k - 1)],
        b = nodes[k],
        d = nodes[k + 1],
        right = nodes[Math.min(total - 1, k + 2)]
      const u = f - k
      const blend = (key) =>
        b[key] +
        0.5 *
          u *
          (d[key] -
            left[key] +
            u *
              (2 * left[key] -
                5 * b[key] +
                4 * d[key] -
                right[key] +
                u * (3 * b[key] - 3 * d[key] + right[key] - left[key])))
      const a = Math.atan2(
        d.y - b.y + 0.52 * ((1 - u) * (b.y - left.y) + u * (right.y - d.y)),
        d.x - b.x + 0.52 * ((1 - u) * (b.x - left.x) + u * (right.x - d.x)),
      )
      const t = (turns * tau * j) / slices
      const x = -Math.sin(a) * Math.cos(t),
        y = Math.cos(a) * Math.cos(t),
        z = Math.sin(t)
      mid[j].set(blend('x') + x * radius, blend('y') + y * radius, z * radius)
      r1.set(x, y, z)
      const prev = mid[Math.max(j - 1, 0)]
      if (j === 0) dir.set(0, 0, 1)
      else dir.subVectors(mid[j], prev).normalize()
      r2.crossVectors(dir, r1).normalize()
      r1.crossVectors(r2, dir).normalize()
      for (let l = 0; l < sides; l++) {
        const m = (j * sides + l) * 3,
          co = Math.cos((l * tau) / sides) * wire,
          si = Math.sin((l * tau) / sides) * wire
        xyz[m] = mid[j].x + r1.x * co + r2.x * si
        xyz[m + 1] = mid[j].y + r1.y * co + r2.y * si
        xyz[m + 2] = mid[j].z + r1.z * co + r2.z * si
        rest[m] = j / slices
        rest[m + 1] = 0.062
      }
    }
    tube.attributes.position.needsUpdate = true
    tube.computeVertexNormals()
    tube.boundingSphere = null
  }
  geometry()
  let moving = false,
    resting = 0
  function integrate(dt) {
    const factor = Math.exp(-[4.15, 2.68, 6.2][variant] * dt)
    let energy = 0
    for (let j = 0; j < nodes.length; j++) {
      const q = nodes[j],
        hand = q.grip
      const dx = (q.x - q.ox) * factor,
        dy = (q.y - q.oy) * factor
      q.ox = q.x
      q.oy = q.y
      const stiffness = j === 0 || j === total - 1 ? 160 : [39, 55, 23][variant]
      const ax = hand ? clamp(hand.x, -1.176, 1.176) : q.a
      const ay = hand ? clamp(hand.y, -1.05, 1.11) : q.b
      const k = hand ? 0.745 : stiffness * dt * dt
      q.x += dx * (hand ? 0.13 : 1) + (ax - q.x) * k
      q.y += dy * (hand ? 0.13 : 1) + (ay - q.y) * k
      energy += dx * dx + dy * dy
    }
    for (let pass = 0; pass < 6; pass++) {
      for (let j = 1; j < nodes.length; j++) {
        const a = nodes[j - 1],
          b = nodes[j]
        const dx = b.x - a.x,
          dy = b.y - a.y
        const d = Math.max(0.0001, Math.hypot(dx, dy))
        const amount = ((d - restLengths[j - 1]) / d) * (pass === 0 ? 0.388 : 0.228)
        if (!a.grip) {
          a.x += dx * amount
          a.y += dy * amount
        }
        if (!b.grip) {
          b.x -= dx * amount
          b.y -= dy * amount
        }
      }
      for (let j = 1; j < total - 1; j++) {
        const q = nodes[j],
          a = nodes[j - 1],
          b = nodes[j + 1]
        if (q.grip) continue
        q.x += 0.091 * ((a.x + b.x) * 0.5 - q.x + q.a - (a.a + b.a) * 0.5)
        q.y += 0.091 * ((a.y + b.y) * 0.5 - q.y + q.b - (a.b + b.b) * 0.5)
        q.x = clamp(q.x, -1.235, 1.235)
        q.y = clamp(q.y, -1.015, 1.178)
      }
    }
    return energy
  }
  return {
    span: 2.99,
    nodes,
    down(p) {
      let best = 1.25
      for (const q of nodes) {
        const d = Math.hypot(q.x - p.x, q.y - p.y)
        if (d < best && !q.grip) {
          best = d
          p.ring = q
        }
      }
      if (!p.ring) return
      p.ring.grip = p
      resting = 0
      moving = true
      e.sound.play('clack', p.x, 0.49, 0.79)
      e.sound.buzz(1)
    },
    move(p) {
      if (!p.ring) return
      const k = clamp(Math.hypot(p.vx, p.vy) / 5)
      e.sound.play(variant === 1 ? 'spin' : 'rub', p.x, 0.19 + k * 0.41, 0.81 + k * 0.49)
    },
    up(p, cancel) {
      if (!p.ring) return
      p.ring.grip = null
      if (!cancel) e.sound.play(variant === 1 ? 'metal' : 'snap', p.x, 0.51, 0.76)
    },
    tick(dt) {
      if (!moving) return
      let energy = 0
      const count = Math.max(1, Math.ceil(dt * 110))
      for (let j = 0; j < count; j++) energy = Math.max(energy, integrate(dt / count))
      geometry()
      for (let j = 0; j < 2; j++) {
        const q = nodes[j * (total - 1)]
        shadows[j].position.x = q.x
        shadows[j].scale.x = clamp(1 - (q.y + 0.65) * 0.34, 0.4, 1.21)
      }
      if (!e.hands.size && energy < 0.00007) resting += dt
      else resting = 0
      if (resting > 0.52) moving = false
      else e.draw(0.11)
    },
  }
}

// The surface of a magnetically responsive droplet. Local peak directions
// are fixed in material coordinates and a moving field excites their height.
export function ferrofluid(e, i) {
  const low = e.prefs.quality === 1 || !e.renderer
  const count = [88, 142, 53][i],
    g = new T.SphereGeometry(1, low ? 116 : 218, low ? 77 : 136)
  const base = group(e.root, 0, 0.02, 0)
  const surface = mesh(
    base,
    g,
    skin(['#253744', '#b1cad3', '#976bcb'][i], {
      gloss: 0.97,
      metal: i === 2 ? 0.63 : 0.9,
      grain: 0.015,
      pattern: i === 2 ? 11 : 0,
    }),
  )
  const shadow = baseShadow(e.root, 2.29, -0.92, 0.468)
  const pos = g.attributes.position,
    original = pos.array.slice()
  const near = new Uint16Array(pos.count),
    height = new Float32Array(pos.count)
  const tips = Array.from({ length: count }, (_, j) => {
    const a = 2.39996323 * j,
      z = 1 - (2 * (j + 0.5)) / count,
      r = Math.sqrt(1 - z * z)
    return { x: r * Math.cos(a), y: r * Math.sin(a), z, scale: 0.39 + 0.165 * Math.sin(a * 3), speed: 0 }
  })
  for (let j = 0; j < pos.count; j++) {
    let d = -1,
      k = 0
    const x = pos.getX(j),
      y = pos.getY(j),
      z = pos.getZ(j)
    for (let a = 0; a < tips.length; a++) {
      const q = tips[a],
        f = x * q.x + y * q.y + z * q.z
      if (f > d) {
        d = f
        k = a
      }
    }
    near[j] = k
    const distance = Math.sqrt(Math.max(0, 2 - 2 * d) * count)
    height[j] = Math.pow(Math.max(0, 1 - distance * 0.563), 2.04)
  }
  let time = 0,
    vx = 0,
    vy = 0,
    bump = 0.37
  return {
    span: 2.96,
    tips,
    atmosphere: true,
    down(p) {
      bump = 1
      e.sound.play('wet', p.x, 0.65, 0.66)
      e.sound.buzz(1)
    },
    move(p) {
      const k = clamp(Math.hypot(p.vx, p.vy) * 0.31)
      e.sound.play('flow', p.x, 0.51 * k, 0.57 + 0.53 * k)
    },
    up(p, cancel) {
      if (!cancel) e.sound.play('goo', p.x, 0.38, 0.73)
    },
    tick(dt) {
      time += dt
      bump *= Math.exp(-4 * dt)
      let x = 0,
        y = 0
      const hands = [...e.hands.values()].map((p) => {
        const r = Math.hypot(p.x, p.y)
        const f = Math.max(1, r)
        x += p.x / f
        y += p.y / f
        return { x: p.x / f, y: p.y / f, z: Math.sqrt(Math.max(0.04, 1 - r * r)) }
      })
      vx = damp(vx, clamp(x, -1, 1) * 0.115, 7, dt)
      vy = damp(vy, clamp(y, -1, 1) * 0.123, 7, dt)
      for (const q of tips) {
        let magnetic = 0
        for (const p of hands)
          magnetic = Math.max(magnetic, clamp((q.x * p.x + q.y * p.y + q.z * p.z - 0.53) * 2.24))
        const target = hands.length
          ? 0.065 + magnetic ** 1.27 * 0.947
          : 0.48 + 0.17 * Math.cos(1.25 * time + q.x * 6 + q.y * 3.5 + q.z * 1.74) + bump * 0.18
        q.speed += (target - q.scale) * dt * 212
        q.speed *= Math.exp(-9.25 * dt)
        q.scale = clamp(q.scale + q.speed * dt, 0, 1.24)
      }
      for (let j = 0; j < pos.count; j++) {
        const k = j * 3
        const q = tips[near[j]]
        const r = 0.805 + q.scale * (height[j] * 0.454 + 0.129)
        pos.setXYZ(j, original[k] * r, original[k + 1] * r * 0.978, original[k + 2] * r)
      }
      base.position.set(vx, vy + 0.016, 0)
      shadow.position.x = vx
      shadow.scale.x = 1 - 0.22 * vy
      pos.needsUpdate = true
      g.computeVertexNormals()
      if (!e.prefs.gentle || bump > 0.008 || hands.length || Math.abs(vx) + Math.abs(vy) > 0.001) e.draw(0.05)
    },
  }
}
