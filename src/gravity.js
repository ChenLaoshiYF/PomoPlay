import Matter from 'matter-js'
import { clamp, seeded, grad, disc, tau, rounded } from './common.js'
import { pebble, ellipseShade } from './rake.js'
const { Engine, Bodies, Body, Composite, Events, Sleeping, Query } = Matter
const colors = ['#f18761', '#f4bd45', '#6dc791', '#6ebacb', '#9584de', '#d87799']
const point = (p) => ({ x: p.x * 200, y: -p.y * 200 })
const distance = (p, q) => Math.hypot(p.x - q.x, p.y - q.y)
function sphere(c, x, y, r, hue, metal = false) {
  const light = c.createRadialGradient(
    x - r * 0.33,
    y - r * 0.54,
    r * 0.07,
    x - r * 0.09,
    y - r * 0.14,
    r * 1.14,
  )
  if (metal) {
    for (const [t, col] of [
      [0, '#fffcde'],
      [0.26, hue],
      [0.47, '#754622'],
      [0.66, '#ffc86b'],
      [0.95, '#9e552d'],
      [1, '#f1c983'],
    ])
      light.addColorStop(t, col)
  } else {
    light.addColorStop(0, '#fffff4')
    light.addColorStop(0.45, hue)
    light.addColorStop(0.77, hue)
    light.addColorStop(1, '#38302ecb')
  }
  disc(c, x, y, r, light)
  disc(c, x - r * 0.39, y - r * 0.45, 0.184 * r, '#ffffffcc')
}
function simulation(e, g, wall = 264) {
  const engine = Engine.create({ enableSleeping: true, positionIterations: 9, velocityIterations: 7 })
  engine.gravity.y = g
  const world = engine.world
  let carry = 0,
    elapsed = 0
  const insert = (b, data = {}) => {
    Object.assign(b, data)
    Composite.add(world, b)
    return b
  }
  const edge = { isStatic: true, friction: 0.78, frictionStatic: 1.05, restitution: 0.05 }
  insert(Bodies.rectangle(0, wall + 38, wall * 2 + 190, 76, edge))
  insert(Bodies.rectangle(0, -wall - 55, wall * 2 + 190, 110, edge))
  for (const s of [-1, 1]) insert(Bodies.rectangle(s * (wall + 45), 0, 90, wall * 2 + 138, edge))
  function tick(dt) {
    elapsed += dt
    carry += Math.min(0.058, dt)
    const step = 1 / 120
    let awake = false
    while (carry >= step) {
      for (const b of world.bodies) {
        if (b.isStatic || b.isSleeping) continue
        if (b.hand) {
          Sleeping.set(b, false)
          const to = point(b.hand)
          const dx = clamp(to.x + b.off.x, -wall + 4, wall - 4) - b.position.x
          const dy = clamp(to.y + b.off.y, -wall + 4, wall - 4) - b.position.y
          Body.setVelocity(b, { x: clamp(dx * 0.28, -18, 18), y: clamp(dy * 0.28, -18, 18) - g * 0.19 })
          Body.setAngularVelocity(b, b.angularVelocity * 0.48 - b.angle * 0.061)
        } else if (b.speed > 23) Body.setSpeed(b, 23)
        awake = true
      }
      Engine.update(engine, 1000 * step)
      carry -= step
    }
    if (awake || world.bodies.some((b) => !b.isStatic && !b.isSleeping)) e.draw(0.116)
  }
  const hear = (id = 'clack', level = 0.6, min = 1.12) => {
    Events.on(engine, 'collisionStart', (ev) => {
      if (elapsed < 0.21) return
      let amount = min,
        x = 0,
        peg = null
      for (const { bodyA: a, bodyB: b, collision } of ev.pairs) {
        const n = collision.normal
        const impulse = Math.abs(n.x * (a.velocity.x - b.velocity.x) + n.y * (a.velocity.y - b.velocity.y))
        if (impulse > amount) {
          amount = impulse
          x = (a.position.x + b.position.x) * 0.0022
          peg = a.peg ? a : b.peg ? b : null
        }
      }
      if (amount === min) return
      if (peg) peg.glow = 0.97
      e.sound.play(id, x, level * clamp(amount * 0.159, 0.16, 1), clamp(1.108 - 0.035 * amount, 0.48, 1.09))
      if (amount > 9) e.sound.buzz(1)
    })
  }
  const hold = (p, items) => {
    const at = point(p)
    const b = Query.point(items, at)
      .filter((b) => !b.hand)
      .pop()
    if (!b) return
    p.grab = b
    b.hand = p
    b.off = { x: b.position.x - at.x, y: b.position.y - at.y }
    Sleeping.set(b, false)
    e.sound.buzz(1)
    return b
  }
  const release = (p, cancel) => {
    if (!p.grab) return
    const b = p.grab
    b.hand = null
    p.grab = null
    if (cancel || performance.now() - p.time > 80) Body.setVelocity(b, { x: 0, y: 0 })
    e.draw(1.3)
  }
  return {
    insert,
    world,
    tick,
    hold,
    release,
    hear,
    destroy() {
      Events.off(engine)
      Composite.clear(world, false)
      Engine.clear(engine)
    },
  }
}
export function balance(e, i) {
  const sim = simulation(e, [0.83, 0.32, 1.12][i], 282)
  const pieces = []
  const setup = [
    [-3, 245, 112, 37],
    [-5, 183, 89, 32],
    [5, 128, 68, 27],
    [11, 80, 49, 22],
    [-196, 237, 66, 32],
    [193, 238, 62, 29],
    [-180, 161, 51, 24],
    [181, 141, 46, 22],
    [55, 7, 41, 24],
  ]
  const add = (k) => {
    const [x, y, w, h] = setup[k]
    const art = pebble(146 + k * 7, [1, 3, 2, 4, 5, 1, 0, 3, 4][k], 0.82)
    const pts = art.vertices.map((v) => ({ x: v.x * w, y: v.y * h }))
    const b = Bodies.fromVertices(x, y, [Matter.Vertices.hull(pts)], {
      friction: 0.96,
      frictionStatic: 2.9,
      frictionAir: 0.037,
      restitution: 0.045,
      density: 0.002,
      sleepThreshold: 54,
    })
    pieces.push(sim.insert(b, { w, h, img: art.img }))
  }
  for (let j = 0; j < (i === 2 ? 9 : 8); j++) add(j)
  sim.hear('knock', 0.86, 1.01)
  return {
    span: 3.19,
    pieces,
    destroy: sim.destroy,
    down(p) {
      const rock = sim.hold(p, pieces)
      if (rock) e.sound.play('rub', p.x, 0.39, 0.65)
    },
    move(p) {
      if (p.grab && Math.hypot(p.vx, p.vy) > 0.2) e.sound.play('sand', p.x, 0.21, 0.57)
    },
    up: sim.release,
    tick: sim.tick,
    paint(c) {
      c.scale(0.005, -0.005)
      ellipseShade(c, 10, 286, 346, 29, 0.51)
      c.fillStyle = grad(c, -281, 284, 262, 299, '#634634', '#d0a86d', '#89673e')
      rounded(c, -290, 280, 580, 19, 9)
      c.fill()
      c.fillStyle = '#e6c284'
      rounded(c, -283, 281, 566, 4, 2)
      c.fill()
      for (const b of pieces) {
        const { x, y } = b.position
        ellipseShade(c, x + 3, 280, b.w * 1.22, 15, Math.max(0.08, 0.74 - (280 - y) * 0.003))
      }
      for (const b of pieces.slice().sort((a, b) => !!a.hand - !!b.hand || b.position.y - a.position.y)) {
        c.save()
        c.translate(b.position.x, b.position.y)
        c.rotate(b.angle)
        if (!b.hand) ellipseShade(c, 4, b.h * 0.83, b.w, 0.29 * b.h, 0.65)
        c.drawImage(b.img, -b.w * 1.046, -b.h * 1.076, b.w * 2.092, b.h * 2.152)
        c.restore()
      }
    },
  }
}

export function cascade(e, i) {
  const sim = simulation(e, [0.76, 0.98, 0.46][i])
  const marbles = [],
    pegs = [],
    dividers = [],
    rng = seeded(560 + i)
  const rows = i === 1 ? 9 : 8,
    space = i === 1 ? 48 : 56
  const r = i === 1 ? 8.3 : 9.8
  const post = (x, y) =>
    pegs.push(
      sim.insert(Bodies.circle(x, y, 6.3, { isStatic: true, restitution: 0.63, friction: 0.07 }), {
        peg: true,
        glow: 0,
      }),
    )
  for (let row = 0; row < rows; row++) {
    const count = (i === 1 ? 10 : 9) - (row % 2)
    for (let n = 0; n < count; n++) post((n - (count - 1) * 0.5) * space, -161 + row * (i === 1 ? 39 : 43))
  }
  for (let j = -3; j <= 3; j++) {
    const x = j * 67
    dividers.push(x)
    sim.insert(Bodies.rectangle(x, 226, 6, 83, { isStatic: true, chamfer: { radius: 2 } }))
  }
  const drop = (x, y = -235) => {
    const color = colors[Math.floor(rng() * colors.length)]
    if (marbles.length >= 106) Composite.remove(sim.world, marbles.shift())
    const b = sim.insert(
      Bodies.circle(clamp(x, -244, 244), y, r, {
        frictionAir: 0.004,
        restitution: i === 2 ? 0.87 : 0.43,
        friction: 0.27,
        density: 0.002,
      }),
      { color },
    )
    Body.setVelocity(b, { x: rng() * 1.17 - 0.57, y: 0 })
    marbles.push(b)
  }
  for (let k = 0; k < 19; k++) drop((rng() - 0.5) * 435, -219 + k * 23)
  sim.hear('clack', 0.38, 2.51)
  function stream(p) {
    drop(p.x * 200)
    p.next = i === 1 ? 0.103 : 0.164
    e.sound.play('key', p.x, 0.29, 1.18)
  }
  return {
    span: 2.99,
    pegs,
    marbles,
    destroy: sim.destroy,
    down: stream,
    tick(dt) {
      for (const p of e.hands.values()) {
        p.next -= dt
        if (p.next < 0) stream(p)
      }
      for (const q of pegs) q.glow *= Math.exp(-dt * 7.87)
      sim.tick(dt)
    },
    paint(c) {
      c.scale(0.005, -0.005)
      for (const [r, y, col] of [
        [282, 10, '#664529'],
        [282, 0, grad(c, -240, -283, 258, 272, '#edc684', '#a16b33', '#f1be75')],
        [271, 0, '#211e29'],
        [265, 0, grad(c, -58, -272, 0, 271, '#31465a', '#1e3041', '#14202e')],
      ]) {
        rounded(c, -r, -r + y, r * 2, r * 2, 23)
        c.fillStyle = col
        c.fill()
      }
      for (const x of dividers) {
        rounded(c, x - 3, 184, 6, 81, 3)
        c.fillStyle = '#bf8a54'
        c.fill()
      }
      for (const q of pegs) {
        const { x, y } = q.position
        disc(c, x + 2, y + 4, 7.2, '#0d1725ae')
        if (q.glow > 0.01) {
          c.globalAlpha = q.glow
          disc(c, x, y, 15, '#ffedab61')
          c.globalAlpha = 1
        }
        sphere(c, x, y, 6.5, '#f6c779', true)
      }
      for (const b of marbles) {
        const { x, y } = b.position
        disc(c, x + 2, y + 4, r, '#11192799')
        sphere(c, x, y, r, b.color)
      }
      for (const p of e.hands.values()) {
        const a = clamp(p.x * 200, -237, 237)
        c.fillStyle = '#ffe9af'
        rounded(c, a - 21, -262, 42, 11, 5)
        c.fill()
      }
    },
  }
}

export function doodle(e, i) {
  const sim = simulation(e, [0.85, 0.32, 1.02][i], 268)
  const bodies = [],
    rng = seeded(303)
  let color = 0
  const add = (path, ink) => {
    const pieces = []
    if (path.length < 2) {
      const { x, y } = path[0]
      pieces.push(Bodies.circle(x, y, 16))
    } else
      for (let j = 1; j < path.length; j++) {
        const a = path[j - 1],
          b = path[j],
          length = distance(a, b)
        if (length < 2) continue
        pieces.push(
          Bodies.rectangle((a.x + b.x) / 2, (a.y + b.y) / 2, length + 6, 15, {
            angle: Math.atan2(b.y - a.y, b.x - a.x),
          }),
        )
      }
    if (!pieces.length) return
    const b = Body.create({
      parts: pieces,
      friction: 0.41,
      restitution: i === 2 ? 0.91 : 0.3,
      frictionAir: i === 2 ? 0.002 : 0.015,
    })
    const local = path.map((p) => ({ x: p.x - b.position.x, y: p.y - b.position.y }))
    if (bodies.length > 29) Composite.remove(sim.world, bodies.shift())
    bodies.push(sim.insert(b, { local, ink }))
  }
  const star = Array.from({ length: 11 }, (_, j) => ({
    x: -84 + Math.sin((j * Math.PI) / 5) * (j % 2 ? 44 : 84),
    y: 77 - Math.cos((j * Math.PI) / 5) * (j % 2 ? 44 : 84),
  }))
  add(star, colors[1])
  add(
    [
      { x: 38, y: 78 },
      { x: 125, y: -23 },
      { x: 193, y: 81 },
      { x: 38, y: 78 },
    ],
    colors[3],
  )
  add(
    Array.from({ length: 19 }, (_, j) => ({ x: -143 + j * 16, y: -123 + Math.sin(j * 0.69) * 31 })),
    colors[5],
  )
  sim.hear('thud', 0.72, 1.61)
  function stroke(c, points, hue) {
    if (points.length === 1) {
      disc(c, points[0].x, points[0].y, 16, hue)
      return
    }
    c.lineCap = 'round'
    c.lineJoin = 'round'
    for (const [color, size, shift] of [
      ['#2115114f', 19, 4],
      [hue, 16, 0],
      ['#ffffffe0', 2, -4],
    ]) {
      c.lineWidth = size
      c.strokeStyle = color
      c.beginPath()
      for (const p of points) c.lineTo(p.x, p.y + shift)
      c.stroke()
    }
  }
  function locate(p) {
    const a = point(p)
    return { x: clamp(a.x, -249, 249), y: clamp(a.y, -249, 249) }
  }
  return {
    span: 3,
    bodies,
    destroy: sim.destroy,
    down(p) {
      p.ink = colors[color++ % colors.length]
      p.line = [locate(p)]
      e.sound.play('key', p.x, 0.42, 0.81)
    },
    move(p) {
      if (!p.line || p.line.length >= 64) return
      const a = locate(p)
      if (distance(a, p.line[p.line.length - 1]) < 12) return
      p.line.push(a)
      e.sound.play('rub', p.x, 0.35, 1.25)
    },
    up(p, cancel) {
      if (cancel) return
      add(p.line, p.ink)
      e.sound.play('pop', p.x, 0.41, 0.72 + rng() * 0.51)
      e.sound.buzz(1)
    },
    tick: sim.tick,
    paint(c) {
      c.scale(0.005, -0.005)
      for (const [w, h] of [
        [280, '#baaa96'],
        [275, '#faf8eb'],
      ]) {
        rounded(c, -w, -w, 2 * w, 2 * w, 22)
        c.fillStyle = h
        c.fill()
      }
      for (let x = -240; x <= 240; x += 30)
        for (let y = -240; y <= 240; y += 30) disc(c, x, y, 1.55, '#b5a5979f')
      for (const b of bodies) {
        c.save()
        c.translate(b.position.x, b.position.y)
        c.rotate(b.angle)
        stroke(c, b.local, b.ink)
        c.restore()
      }
      for (const p of e.hands.values()) if (p.line) stroke(c, p.line, p.ink)
    },
  }
}
