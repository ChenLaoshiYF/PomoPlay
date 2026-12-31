import { T, group, mesh, ring, box, ball, skin, cyl, cord, flat, V } from '../graphics.js'
import { seeded, tau, clamp } from '../common.js'
import { link, brass, hoop, domeCover, flakes, batchFixed } from './vessel.js'

function ridge(p, x, z, size, h, snow, rng) {
  const root = group(p, x, -0.515, z),
    pts = [[], [], []]
  const sides = 13
  const point = (i, t) => {
    const [bx, bz, height, drift] = sections[(i + sides) % sides]
    return [bx * (1 - t) + 0.085 * t + drift * Math.sin(3 * t), height * t, bz * (1 - t) + 0.035 * t]
  }
  const sections = Array.from({ length: sides }, (_, i) => {
    const a = (i / sides) * tau,
      r = size * (0.86 + 0.22 * rng())
    return [Math.cos(a) * r, Math.sin(a) * r, h, (rng() - 0.5) * 0.16]
  })
  const edges = sections.map(() => 0.54 + 0.25 * rng())
  const tri = (k, a, b, c) => pts[k].push(...a, ...b, ...c)
  for (let i = 0; i < sides; i++) {
    const a = point(i, 0),
      b = point(i + 1, 0),
      u = point(i, edges[i]),
      v = point(i + 1, edges[(i + 1) % sides]),
      top = point(i, 1)
    tri(i % 2, a, v, b)
    tri(i % 2 === 0 ? 0 : 1, a, u, v)
    tri(2, u, top, v)
  }
  const rock = skin('#7b999e', { grain: 0.57 }),
    shadow = skin('#546e7e', { grain: 0.62 })
  pts.forEach((vertices, i) => {
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
    g.computeVertexNormals()
    mesh(root, g, [rock, shadow, snow][i])
  })
}
function forest(holder, treeLocations, snow, rng) {
  const fir = [skin('#194e44'), skin('#2e6e5f'), skin('#346859')],
    trunk = skin('#71482b')
  for (const [x, z, h] of treeLocations) {
    const tree = group(holder, x, -0.5, z)
    tree.scale.setScalar(h)
    tree.rotation.z = (rng() - 0.5) * 0.16
    cyl(tree, 0.042, 0.26, trunk, 0, 0.085, 0, 8)
    for (let j = 0; j < 3; j++) {
      const r = 0.29 - 0.05 * j,
        y = 0.32 + j * 0.234
      cyl(tree, r, 0.43, fir[j], 0, y, 0, 12, 0.018)
      cyl(tree, r * 0.71, 0.329, snow, 0, y + 0.084, 0, 12, 0.006)
    }
  }
}
function cabin(p, x, z, y = -0.42, scale = 1) {
  const c = group(p, x, y, z)
  c.scale.setScalar(scale)
  const wood = skin('#913d25', { grain: 0.4 }),
    snow = skin('#eaf9ff'),
    lamp = flat('#ffde83')
  box(c, 0.33, 0.22, 0.235, 0.012, wood, 0, 0, 0)
  for (const k of [-1, 1]) {
    box(c, 0.081, 0.084, 0.015, 0.004, lamp, k * 0.094, 0.012, 0.118)
    box(c, 0.01, 0.09, 0.014, 0, wood, k * 0.094, 0.012, 0.128)
    box(c, 0.252, 0.04, 0.34, 0.014, snow, k * 0.097, 0.154, 0).rotation.z = -0.53 * k
  }
  box(c, 0.062, 0.138, 0.018, 0.006, '#512f22', 0, -0.036, 0.122)
  box(c, 0.038, 0.112, 0.054, 0.005, wood, 0.126, 0.181, -0.03)
}
function baseLandscape(p, sea = false) {
  const snow = skin('#e8f9fb', { grain: 0.24, gloss: 0.22 })
  cyl(p, 0.749, 0.135, sea ? '#88b99d' : snow, 0, -0.578, 0, 70, 0.765)
  ball(p, 0.78, 0.141, 0.77, snow, 0, -0.569, -0.01)
  hoop(p, 0.759, -0.574, 0.016, brass())
  return snow
}
export function alps(p) {
  const snow = baseLandscape(p),
    rng = seeded(365),
    iron = brass('#665d50')
  ridge(p, 0.214, -0.103, 0.484, 1.31, snow, rng)
  ridge(p, -0.264, -0.26, 0.385, 1.053, snow, rng)
  ridge(p, -0.488, -0.103, 0.239, 0.686, snow, rng)
  forest(
    p,
    [
      [-0.5, 0.244, 0.346],
      [-0.615, 0.156, 0.39],
      [-0.11, 0.43, 0.28],
      [0.03, 0.465, 0.206],
      [0.4, 0.34, 0.431],
      [0.554, 0.27, 0.341],
      [0.374, 0.535, 0.232],
      [-0.48, -0.419, 0.525],
      [0.521, -0.186, 0.537],
      [0.172, -0.593, 0.45],
    ],
    snow,
    rng,
  )
  cabin(p, -0.338, 0.357, -0.351, 0.888)
  const start = [-0.561, 0.097, 0.439],
    end = [0.403, 0.782, 0.164]
  for (const [x, y, z] of [start, end]) {
    link(p, [x, -0.44, z], [x, y, z], 0.014, iron)
    box(p, 0.138, 0.025, 0.086, 0.01, iron, x, y, z)
    cyl(p, 0.044, 0.061, '#373738', x, y + 0.036, z, 18).rotation.x = Math.PI / 2
  }
  const path = new T.CatmullRomCurve3([
    V(-0.561, 0.129, 0.47),
    V(-0.092, 0.348, 0.361),
    V(0.403, 0.818, 0.205),
  ])
  mesh(p, new T.TubeGeometry(path, 36, 0.007, 8, false), iron)
  const cart = group(p),
    red = skin('#db3924', { gloss: 0.6 }),
    glass = skin('#23495f', { metal: 0.35, gloss: 0.65 })
  cyl(cart, 0.011, 0.12, iron, 0, -0.057, 0, 9)
  ball(cart, 0.04, 0.021, 0.026, iron, 0, 0, 0, 12)
  box(cart, 0.287, 0.234, 0.233, 0.061, red, 0, -0.212, 0)
  box(cart, 0.294, 0.107, 0.239, 0.041, glass, 0, -0.192, 0)
  for (const k of [-1, 1]) box(cart, 0.014, 0.124, 0.245, 0.004, red, k * 0.067, -0.192, 0)
  box(cart, 0.28, 0.038, 0.232, 0.014, snow, 0, -0.104, 0)
  box(cart, 0.284, 0.022, 0.232, 0.007, '#ffda9a', 0, -0.26, 0)
  const snowstorm = flakes(p, 84, 0.91, 'snow', rng)
  domeCover(p)
  batchFixed(p, [cart])
  return (t, f, kick, spin) => {
    cart.position.copy(path.getPointAt(f))
    cart.rotation.z = Math.sin(t * 1.7) * 0.03 + clamp(spin, -1, 1) * 0.36 + kick * 0.16 * Math.sin(t * 8)
    snowstorm(t, kick)
  }
}

export function train(p) {
  const snow = baseLandscape(p, true),
    rng = seeded(42342)
  const steel = brass('#6c645f'),
    earth = skin('#ac7653', { grain: 0.5 })
  const hill = skin('#54865b', { grain: 0.47 })
  ball(p, 0.706, 0.334, 0.674, hill, 0.01, -0.4, -0.1)
  cyl(p, 0.814, 0.21, earth, 0, -0.472, 0, 74, 0.81)
  ball(p, 0.72, 0.121, 0.73, hill, 0, -0.371, 0)
  ridge(p, 0.136, -0.195, 0.46, 1.067, snow, rng)
  ridge(p, -0.351, -0.222, 0.305, 0.783, snow, rng)
  cabin(p, -0.118, 0.225, -0.057, 1.01)
  forest(
    p,
    [
      [-0.435, 0.071, 0.651],
      [-0.47, 0.2, 0.531],
      [0.284, 0.247, 0.733],
      [0.355, 0.121, 0.859],
      [-0.37, -0.27, 0.753],
      [0.554, -0.184, 0.575],
    ],
    snow,
    rng,
  )
  const route = group(p, 0, -0.322)
  for (let i = 0; i < 44; i++) {
    const a = (i / 44) * tau
    box(route, 0.061, 0.024, 0.23, 0, earth, 0.7 * Math.sin(a), -0.019, 0.7 * Math.cos(a)).rotation.y = a
  }
  for (const r of [0.652, 0.752]) hoop(route, r, 0, 0.012, steel)
  const paint = skin('#c63425', { gloss: 0.44 }),
    vanilla = skin('#fff0c9'),
    teal = skin('#1f6467', { gloss: 0.32 }),
    window = skin('#36495a', { metal: 0.34 })
  const wagon = (front, index) => {
    const b = group(route),
      c = index === 0 ? paint : index === 1 ? teal : vanilla
    box(b, 0.338, 0.062, 0.197, 0.017, steel, 0, 0.076)
    if (front) {
      box(b, 0.146, 0.193, 0.195, 0.013, c, -0.093, 0.192)
      box(b, 0.173, 0.031, 0.224, 0.011, '#283b45', -0.09, 0.298)
      box(b, 0.092, 0.072, 0.202, 0.007, '#ffd774', -0.093, 0.223)
      cyl(b, 0.084, 0.175, c, 0.061, 0.166, 0, 24).rotation.z = Math.PI / 2
      cyl(b, 0.074, 0.022, steel, 0.158, 0.166, 0, 24).rotation.z = Math.PI / 2
      cyl(b, 0.031, 0.113, steel, 0.103, 0.27, 0, 15, 0.043)
      ball(b, 0.02, 0.023, 0.023, flat('#ffeec1'), 0.172, 0.189, 0, 14)
    } else {
      box(b, 0.329, 0.197, 0.19, 0.024, c, 0, 0.183)
      box(b, 0.339, 0.053, 0.223, 0.023, teal, 0, 0.281)
      for (const x of [-0.101, 0, 0.101]) box(b, 0.075, 0.075, 0.201, 0.011, window, x, 0.181)
    }
    for (const x of [-0.094, 0.094]) {
      cyl(b, 0.049, 0.212, '#2a2927', x, 0.053, 0, 18).rotation.x = Math.PI / 2
      cyl(b, 0.027, 0.224, steel, x, 0.053, 0, 12).rotation.x = Math.PI / 2
    }
    return b
  }
  const cars = [wagon(true, 0), wagon(false, 1), wagon(false, 2)]
  const smoke = Array.from({ length: 6 }, () => ball(p, 0.056, 0.056, 0.052, skin('#faf4e9'), 0, 0, 0, 12))
  domeCover(p, '#a5e1ff')
  batchFixed(p, [...cars, ...smoke])
  return (t, f, kick) => {
    const a = 0.32 + tau * f * 3
    cars.forEach((car, i) => {
      const angle = a - i * 0.545
      car.position.set(0.7 * Math.sin(angle), 0.007 * Math.sin(t * 6 + i), 0.7 * Math.cos(angle))
      car.rotation.y = angle
    })
    smoke.forEach((o, i) => {
      const y = (i / 6 + t * (0.4 + kick * 0.65)) % 1,
        dir = a + 0.14 - y * 0.43
      o.position.set(Math.sin(dir) * 0.7, 0.014 + y * 0.556, Math.cos(dir) * 0.7)
      o.scale.setScalar(0.2 + Math.sin(Math.PI * y) * 0.89)
    })
  }
}
