import { T, mesh, skin, flat, ball, group, cyl, cord, ring } from '../graphics.js'
import { clamp, tau, seeded } from '../common.js'
import { domeCover, flakes, batchFixed } from './vessel.js'

// A fusiform body bends toward the tail, with the two flukes oscillating
// together in the vertical plane. The fins pivot independently in a turn.
function swimmer(p, coat, bib, finColor) {
  const root = group(p),
    body = group(root),
    tail = group(body, -0.313, 0.007, 0)
  ball(body, 0.367, 0.188, 0.193, coat, 0.07, 0, 0, 38)
  ball(body, 0.294, 0.109, 0.16, bib, 0.128, -0.086, 0.002, 30)
  ball(tail, 0.203, 0.086, 0.105, coat, -0.036, 0.006, 0, 24)
  const flukes = group(tail, -0.204, 0, 0),
    fins = []
  for (const s of [-1, 1]) {
    const fin = group(body, 0.058, -0.041, 0.154 * s)
    ball(fin, 0.162, 0.041, 0.072, finColor, -0.069, 0, 0.043 * s, 24).rotation.y = s * 0.44
    fins.push(fin)
    const t = ball(flukes, 0.091, 0.033, 0.151, coat, -0.009, 0.006, 0.098 * s, 20)
    t.rotation.y = 0.48 * s
    ball(body, 0.026, 0.03, 0.019, '#172535', 0.267, 0.016, 0.16 * s, 14)
    ball(body, 0.009, 0.009, 0.006, flat('#f4ffff'), 0.275, 0.029, 0.176 * s, 10)
    ball(body, 0.03, 0.012, 0.011, '#ff9e81', 0.222, -0.017, 0.162 * s, 16)
    for (let i = 0; i < 5; i++) {
      const u = i * 0.046
      const x = -0.133 + u
      const r = 0.193 * Math.sqrt(1 - ((x - 0.07) / 0.367) ** 2 - (0.096 / 0.188) ** 2)
      ball(body, 0.0126, 0.012, 0.011, bib, x, 0.096, (r + 0.001) * s, 9)
    }
  }
  ball(body, 0.076, 0.092, 0.025, finColor, -0.095, 0.15, 0, 20).rotation.z = 0.57
  return {
    root,
    body,
    tail,
    flukes,
    fins,
    step(t, travel, wiggle) {
      root.position.set(
        0.403 * Math.sin(travel),
        0.16 + 0.066 * Math.sin(2.1 * t) + 0.065 * Math.sin(travel),
        0.408 * Math.cos(travel),
      )
      root.rotation.y = travel
      body.rotation.z = 0.075 * Math.cos(t * 2.1) + wiggle * 0.08
      tail.rotation.z = -0.37 * Math.cos(t * 3.7)
      flukes.rotation.z = -0.475 * Math.cos(t * 3.7 - 1.04)
      for (let i = 0; i < 2; i++) fins[i].rotation.x = (i ? 1 : -1) * (0.45 * Math.sin(t * 2.3) + 0.24)
    },
  }
}

export function ocean(holder) {
  const sand = skin('#f6dea7', { grain: 0.57 }),
    shell = skin('#ebe0b9', { gloss: 0.33 }),
    reef = skin('#347668'),
    gold = skin('#ffa534', { gloss: 0.5 })
  const rng = seeded(398)
  cyl(holder, 0.76, 0.104, sand, 0, -0.606, 0, 64, 0.762)
  ball(holder, 0.754, 0.19, 0.728, sand, 0, -0.599, 0, 48)
  for (let i = 0; i < 15; i++) {
    const a = (i / 15) * tau,
      r = 0.32 + 0.372 * rng()
    const stone = ball(
      holder,
      0.047 + 0.045 * rng(),
      0.036 + 0.042 * rng(),
      0.062 + 0.04 * rng(),
      i % 2 ? shell : reef,
      r * Math.sin(a),
      -0.437 - 0.067 * r,
      r * Math.cos(a),
      11,
    )
    stone.rotation.set(0.2, rng(), 0.25)
  }
  for (const [x, z, c] of [
    [-0.419, 0.32, '#ed6853'],
    [0.454, 0.266, '#f68d62'],
    [0.122, -0.506, '#df626a'],
  ]) {
    const coral = skin(c, { grain: 0.37, gloss: 0.23 })
    for (let i = 0; i < 4; i++) {
      const branch = group(holder, x, -0.482, z)
      branch.rotation.y = i * 1.37
      branch.scale.setScalar(0.714 + 0.49 * rng())
      const tube = (points, r) => {
        cord(branch, points, r, coral, 12)
        ball(branch, r, r, r, coral, ...points[points.length - 1], 8)
      }
      tube(
        [
          [0, 0, 0],
          [0.038, 0.121, 0.01],
          [0.04, 0.235, 0.017],
          [0.072, 0.313, 0.01],
        ],
        0.024,
      )
      tube(
        [
          [0.038, 0.145, 0.01],
          [0.095, 0.167, 0],
          [0.127, 0.245, 0.015],
        ],
        0.016,
      )
      tube(
        [
          [0.032, 0.1, 0],
          [-0.031, 0.132, 0.01],
          [-0.044, 0.206, 0],
        ],
        0.019,
      )
    }
  }
  const green = skin('#3ca884', { gloss: 0.26 }),
    lime = skin('#9aca63', { gloss: 0.17 })
  const weed = []
  for (let i = 0; i < 15; i++) {
    const x = (rng() - 0.5) * 1.2
    const h = 0.155 + 0.227 * rng()
    const base = group(holder, x, -0.479, -0.236 - rng() * 0.304)
    ball(base, 0.048, h, 0.024, i % 3 === 0 ? lime : green, 0, h * 0.77, 0, 14).rotation.z =
      (rng() - 0.5) * 0.83
    weed.push(base)
  }
  const whale = swimmer(
    holder,
    skin('#387aad', { gloss: 0.53, grain: 0.17 }),
    skin('#e1faff'),
    skin('#29568e'),
  )
  const fish = []
  for (let i = 0; i < 4; i++) {
    const o = group(holder)
    ball(o, 0.101, 0.051, 0.033, i % 2 ? gold : shell, 0, 0, 0, 12)
    for (const s of [-1, 1]) ball(o, 0.009, 0.009, 0.006, '#2b2222', -0.062, 0.014, 0.027 * s, 8)
    cyl(o, 0.051, 0.086, gold, 0.112, 0, 0, 6, 0.013).rotation.z = Math.PI / 2
    fish.push(o)
  }
  const bubbles = flakes(holder, 68, 0.905, 'sea', rng)
  domeCover(holder, '#66dcff', 1.16)
  const fluid = domeCover(holder, '#66dcff', 0.1, flat('#249ccf', 0.158), 0.981)
  fluid.material.side = T.BackSide
  fluid.renderOrder = 1
  batchFixed(holder, [...fish, ...weed, whale.root, whale.body, whale.tail, whale.flukes, ...whale.fins])
  return (time, f, kick, spin) => {
    whale.step(time, f * tau * 2 + 0.056 * Math.sin(time), kick)
    bubbles(time, kick)
    fish.forEach((o, i) => {
      const a = f * tau * 3 + time * 0.22 + i * 0.51
      o.position.set(
        -0.414 * Math.sin(a),
        -0.176 - 0.056 * (i % 2) + 0.036 * Math.sin(time + i),
        0.513 * Math.cos(a),
      )
      o.rotation.y = -a + 0.24 * Math.cos(time * 5 + i)
    })
    weed.forEach(
      (o, i) => (o.rotation.z = 0.227 * Math.sin(time * 0.91 + i * 0.34) + clamp(spin, -1, 1) * 0.21),
    )
  }
}
