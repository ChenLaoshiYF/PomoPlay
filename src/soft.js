import {
  T,
  color,
  skin,
  flat,
  group,
  mesh,
  ball,
  ring,
  baseShadow,
  canvasMat,
  cord,
  V,
  shadow,
} from './graphics.js'
import { tau, clamp, seeded, rand, damp, disc, grad } from './common.js'
import { Ground } from './ground.js'
import { WaxCoating } from './wax.js'
import { Lattice } from './lattice.js'
const spec = {
  cat: ['mochi', 'jelly', 'foam'],
  paw: ['foam', 'mochi', 'rubber'],
  pudding: ['jelly', 'rubber', 'mochi'],
  slime: ['slime', 'clay', 'jelly'],
  toast: ['foam', 'clay', 'mochi'],
  shell: ['jelly', 'mochi', 'slime'],
}
const colors = {
  cat: [
    ['#fff2dd', '#ffb16d'],
    ['#ffe1e2', '#fc879c'],
    ['#f1eddf', '#b7ae98'],
  ],
  paw: [
    ['#fff1d3', '#ff8a99'],
    ['#ecd6ff', '#b277e2'],
    ['#40404d', '#ffb2c4'],
  ],
  pudding: [
    ['#ffd86b', '#a13b0e'],
    ['#ffc4d1', '#cf2351'],
    ['#b7e688', '#537730'],
  ],
  slime: [
    ['#7442be', '#ff91cf'],
    ['#00a99c', '#96ffe3'],
    ['#3976ee', '#a5dafa'],
  ],
  toast: [
    ['#ffe6a3', '#a84916'],
    ['#b75c32', '#5b2313'],
    ['#fff1b5', '#dc8446'],
  ],
  shell: [
    ['#fa598a', '#ffe2be'],
    ['#58c4ad', '#fff1d1'],
    ['#a990ee', '#b1def5'],
  ],
}
// Lathe and sphere geometries have unshared vertices on the UV seam.
function weldNormals(g) {
  const p = g.attributes.position,
    n = g.attributes.normal
  if (!g.index || p.count < 96) return null
  const map = new Map(),
    groups = []
  for (let i = 0; i < p.count; i++) {
    const key =
      (Math.round(p.getX(i) * 4096) + 8192) * 268435456 +
      (Math.round(p.getY(i) * 4096) + 8192) * 16384 +
      Math.round(p.getZ(i) * 4096)
    const ids = map.get(key)
    if (!ids) map.set(key, [i])
    else {
      if (ids.length === 1) groups.push(ids)
      ids.push(i)
    }
  }
  if (!groups.length) return null
  return () => {
    for (const group of groups) {
      let x = 0,
        y = 0,
        z = 0
      for (const i of group) {
        x += n.getX(i)
        y += n.getY(i)
        z += n.getZ(i)
      }
      const inv = 1 / (Math.hypot(x, y, z) || 1)
      for (const i of group) n.setXYZ(i, x * inv, y * inv, z * inv)
    }
    n.needsUpdate = true
  }
}
function modify(o, fn) {
  const a = o.geometry.attributes.position
  for (let i = 0; i < a.count; i++) a.setXYZ(i, ...fn(a.getX(i), a.getY(i), a.getZ(i)))
  o.geometry.computeVertexNormals()
  return o
}
function face(p, z, eyes = 0.277, base = -0.015) {
  for (const s of [-1, 1]) {
    ball(p, 0.056, 0.07, 0.029, skin('#321f22', { gloss: 0.29 }), s * eyes, base + 0.047, z, 20)
    ball(p, 0.014, 0.015, 0.009, flat('#fff7e9'), s * eyes - 0.012, base + 0.073, z + 0.027, 12)
    cord(
      p,
      [
        [0, base + 0.005, z + 0.036],
        [0.034 * s, base - 0.037, z + 0.035],
        [0.088 * s, base - 0.038, z + 0.027],
        [0.118 * s, base - 0.009, z + 0.023],
      ],
      0.012,
      skin('#6d3628'),
      12,
    )
  }
  ball(p, 0.035, 0.022, 0.016, skin('#8d4d47'), 0, base + 0.012, z + 0.04, 16)
}
function cat(p, a, b, i, printed) {
  const m = skin(a, {
    accent: b,
    pattern: 1,
    phase: i,
    gloss: [0.21, 0.51, 0.06][i],
    grain: [0.39, 0.15, 0.85][i],
  })
  const primary = modify(ball(p, 1, 1, 1, m, 0, 0, 0, 108), (x, y, z) => {
    const t = Math.max(0, y) * Math.exp(-((Math.abs(x) - 0.624) ** 2) / 0.031 - (z * z) / 0.06)
    const xx = x * (1 - 0.092 * y)
    return [
      xx * 1.036 + Math.sign(x) * t * 0.105,
      y * 0.754 - 0.046 + Math.pow(Math.max(0, -y - 0.6), 2) * 0.57 + t * 0.422,
      z * 0.745 * (1 - 0.095 * y),
    ]
  })
  for (const s of [-1, 1]) {
    const ear = ball(
      p,
      0.093,
      0.114,
      0.046,
      skin('#f99989', { gloss: 0.11, grain: 0.54 }),
      s * 0.675,
      0.678,
      0.163,
      30,
    )
    ear.rotation.z = -s * 0.39
    modify(ear, (x, y, z) => [x * (1 - y * 2.8), y, z])
    if (!printed)
      for (let i = 0; i < 2; i++) {
        const y = -0.081 + i * 0.079
        cord(
          p,
          [
            [s * 0.563, y, 0.627],
            [s * 0.629, y + 0.012, 0.601],
            [s * 0.701, y + 0.024, 0.567],
          ],
          0.0105,
          skin('#bb6550', { gloss: 0 }),
          12,
        )
      }
    // Moulded paws and individual toe creases ride the same deformation cage as the body.
    const cream = skin(i === 1 ? '#fff2f5' : '#fff5e3', { grain: 0.48, gloss: 0.16 })
    const foot = ball(p, 0.204, 0.139, 0.19, cream, s * 0.39, -0.57, 0.486, 34)
    for (const j of [-1, 1]) {
      const x = s * 0.39 + j * 0.051
      cord(
        p,
        [
          [x, -0.575, 0.672],
          [x, -0.615, 0.663],
          [x, -0.65, 0.633],
        ],
        0.005,
        skin('#d59f83', { gloss: 0.08 }),
        8,
      )
    }
    if (printed) {
      const eye = ball(
        p,
        0.069,
        0.087,
        0.043,
        skin('#392226', { gloss: 0.93, grain: 0.015 }),
        s * 0.301,
        0.019,
        0.702,
        34,
      )
      eye.rotation.y = s * 0.218
      ball(p, 0.016, 0.018, 0.008, flat('#fffcf3'), s * 0.3 - 0.012, 0.049, 0.741, 14)
      ball(p, 0.007, 0.008, 0.006, flat('#ffe9c4'), s * 0.3 + 0.023, -0.004, 0.742, 12)
      const fore = ball(p, 0.126, 0.182, 0.087, cream, s * 0.508, -0.32, 0.554, 32)
      fore.rotation.z = -s * 0.46
      fore.rotation.x = 0.36
    }
    foot.rotation.z = s * 0.15
  }
  const tail = skin(b, { grain: 0.43, gloss: 0.18 })
  cord(
    p,
    [
      [0.42, -0.43, -0.31],
      [0.8, -0.415, -0.4],
      [1.021, -0.26, -0.33],
      [1.095, -0.035, -0.247],
      [1.047, 0.101, -0.164],
    ],
    0.102,
    tail,
    28,
  )
  ball(p, 0.106, 0.112, 0.111, skin(a, { grain: 0.55 }), 1.044, 0.102, -0.163, 25)
  if (printed) {
    const nose = ball(p, 0.048, 0.034, 0.025, skin('#a9574d', { gloss: 0.51 }), 0, -0.024, 0.747, 24)
    modify(nose, (x, y, z) => [x * (1 + y * 9), y, z])
    return primary
  }
  face(p, 0.708, 0.302, -0.038)
  for (const j of [-1, 0, 1]) {
    const y = 0.462 + 0.038 * Math.abs(j)
    const t = ball(
      p,
      0.043,
      j ? 0.084 : 0.122,
      0.027,
      skin(b, { grain: 0.45, gloss: 0.14 }),
      j * 0.143,
      y,
      0.499 - 0.047 * Math.abs(j),
      24,
    )
    t.rotation.x = -0.84
    t.rotation.z = -j * 0.29
  }
  return primary
}
function paw(p, a, b, i) {
  const m = skin(a, { grain: 0.51, gloss: 0.115 }),
    pad = skin(b, { gloss: 0.37, gel: 0.16 })
  const primary = ball(p, 0.839, 0.668, 0.496, m, 0, -0.237, 0, 76)
  for (let i = 0; i < 4; i++) {
    const t = (i - 1.5) * 0.554,
      x = Math.sin(t) * 0.99,
      y = 0.119 + 0.57 * Math.cos(t)
    ball(p, 0.291, 0.366, 0.37, m, x, y, 0, 42).rotation.z = -t * 0.72
    ball(p, 0.169, 0.22, 0.132, pad, x, y, 0.31, 36).rotation.z = -t * 0.72
  }
  const bean = ball(p, 0.517, 0.356, 0.204, pad, 0, -0.273, 0.407, 72)
  modify(bean, (x, y, z) => [x * (1 - y * 0.59), y + Math.cos(x * 8) * 0.089 - x * x * 0.036, z])
  return primary
}
function pudding(p, a, b, i, printed) {
  const lathe = (profile, m) => {
    const pts = new T.SplineCurve(profile.map((v) => new T.Vector2(...v))).getPoints(45)
    return modify(mesh(p, new T.LatheGeometry(pts, 145), m), (x, y, z) => {
      const f = 1 + 0.043 * Math.cos(12 * Math.atan2(x, z)) * (1.22 - y * 0.66)
      return [x * f, y, z * f]
    })
  }
  const body = lathe(
    [
      [0.001, -0.75],
      [0.849, -0.75],
      [0.99, -0.655],
      [0.96, -0.434],
      [0.792, 0.211],
      [0.753, 0.363],
      [0.725, 0.461],
      [0.694, 0.497],
      [0.637, 0.519],
      [0.392, 0.529],
      [0.18, 0.532],
      [0.001, 0.53],
    ],
    skin(a, { gloss: 0.553, gel: 0.54, grain: 0.067, accent: '#fff1bd', pattern: 7 }),
  )
  // The glaze is a coating of the same fluted surface. Project it in
  // mould space so it can't detach or clip while the custard wobbles.
  if (printed) body.material.uniforms.topping = { value: color(b) }
  else
    lathe(
      [
        [0.747, 0.403],
        [0.732, 0.482],
        [0.688, 0.514],
        [0.6, 0.532],
        [0.306, 0.538],
        [0.001, 0.537],
      ],
      skin(b, { gloss: 0.82, gel: 0.18 }),
    )
  ball(p, 0.194, 0.187, 0.186, skin('#c92532', { gloss: 0.88, gel: 0.36 }), 0.061, 0.699, 0.03)
  cord(
    p,
    [
      [0.055, 0.85, 0],
      [0.097, 0.956, 0.013],
      [0.2, 1.03, 0.012],
      [0.282, 1.04, 0.024],
    ],
    0.018,
    skin('#538030'),
  )
  p.rotation.x = 0.21
  return body
}
function slime(p, a, b, i) {
  const body = modify(
    ball(
      p,
      1.084,
      0.846,
      0.62,
      skin(a, { accent: b, pattern: 2, gloss: 0.837, gel: 0.694, grain: 0.068 }),
      0,
      0,
      0,
      102,
    ),
    (x, y, z) => {
      const f = 1 + 0.055 * Math.sin(x * 6.8 + y * 5.1) + 0.044 * Math.sin(y * 8.3 - z * 2.3)
      return [x * f, y * f, z * f + 0.017 * Math.cos(10 * x + 6 * y)]
    },
  )
  const rng = seeded(85),
    mats = ['#ffd86d', '#fff5dc', '#ffa4be', '#c0f6ff'].map((c) => skin(c, { gloss: 0.51, metal: 0.31 }))
  for (let j = 0; j < 115; j++) {
    const rad = Math.sqrt(rng()) * 0.962,
      t = rng() * tau,
      x = 1.084 * rad * Math.cos(t),
      y = 0.846 * rad * Math.sin(t),
      z = 0.62 * Math.sqrt(1 - rad * rad)
    const f = 1 + 0.055 * Math.sin(x * 6.8 + y * 5.1) + 0.044 * Math.sin(y * 8.3 - z * 2.3),
      r = 0.011 + rng() * 0.029
    ball(p, r, r * 0.89, r * 0.6, mats[j % 4], x * f, y * f, z * f + 0.017 * Math.cos(10 * x + 6 * y), 9)
  }
  return body
}
// Keep a uniform grid over the bread face. A bevel-only primitive fills
// its whole centre with two triangles, so it cannot take a fingerprint.
function loaf(parent, width, height, depth, radius, material, x, y, z, n) {
  const g = new T.BoxGeometry(width, height, depth, n, n, Math.max(6, Math.round((n * depth) / width)))
  const core = V(width, height, depth).multiplyScalar(0.5).subScalar(radius)
  const low = core.clone().negate(),
    a = V(),
    q = V()
  const p = g.attributes.position
  for (let i = 0; i < p.count; i++) {
    a.fromBufferAttribute(p, i)
    q.copy(a).clamp(low, core)
    a.sub(q).setLength(radius).add(q)
    p.setXYZ(i, a.x, a.y, a.z)
  }
  g.computeVertexNormals()
  return mesh(parent, g, material, x, y, z)
}
function toast(p, a, b, i, printed) {
  const m = skin(a, { accent: b, pattern: 4, grain: 1, gloss: 0.034 })
  const mod = (x, y, z) => [
    x * (1 + 0.133 * Math.exp(-((y - 0.515) ** 2) / 0.055)),
    y + Math.max(0, y - 0.4) * Math.cos(x * 4.9) * 0.26,
    z + 0.022 * Math.cos(x * 5 + y) * Math.cos(y * 3.4),
  ]
  const body = modify(loaf(p, 1.69, 1.64, 0.648, 0.216, m, 0, -0.018, 0, 62), mod)
  const rim = modify(
    loaf(p, 1.8, 1.725, 0.51, 0.219, skin(b, { grain: 0.92, gloss: 0.055 }), 0, -0.018, -0.084, 40),
    mod,
  )
  if (!printed) {
    for (const s of [-1, 1]) {
      ball(p, 0.111, 0.057, 0.027, skin('#f59577'), 0.448 * s, -0.15, 0.325, 20)
      ball(p, 0.053, 0.07, 0.027, skin('#472929'), 0.3 * s, -0.025, 0.344, 16)
    }
    cord(
      p,
      [
        [-0.095, -0.093, 0.355],
        [0, -0.153, 0.36],
        [0.095, -0.093, 0.355],
      ],
      0.014,
      skin('#613a28'),
    )
  }
  loaf(p, 0.436, 0.277, 0.115, 0.046, skin('#ffd349', { gloss: 0.55 }), 0.075, 0.392, 0.376, 14).rotation.z =
    -0.24
  p.rotation.set(0.094, -0.21, -0.115)
  return body
}
function shell(p, a, b) {
  const body = ball(
    p,
    0.905,
    0.905,
    0.905,
    skin(a, { gloss: 0.74, gel: 0.54, pattern: 2, accent: '#fff3b6' }),
    0,
    0,
    0,
    80,
  )
  return body
}
export function soft(kind) {
  return (e, i = 0) => {
    e.sound.prime(3)
    e.sound.prime(4)
    const m = spec[kind][i],
      s = e.sound,
      l = new Lattice(m),
      base = e.rig
        ? null
        : baseShadow(
            e.root,
            kind === 'paw' ? 2.05 : 2.42,
            kind === 'shell'
              ? -0.974
              : kind === 'slime'
                ? -0.874
                : kind === 'toast'
                  ? -0.984
                  : kind === 'paw'
                    ? -0.917
                    : -0.791,
            0.465,
          )
    const root = group(e.root),
      [a, b] = colors[kind][i]
    const body = { cat, paw, pudding, slime, toast, shell }[kind](root, a, b, i, !!e.renderer)
    const through = !!e.renderer && ['slime', 'pudding', 'shell'].includes(kind)
    if (through) {
      body.layers.enable(1)
      body.material.defines = { SOFT_OPTICS: kind === 'pudding' ? 1 : kind === 'slime' ? 2 : 3 }
    }
    const parts = []
    root.updateMatrixWorld(true)
    root.traverse((o) => {
      if (!o.geometry) return
      const g = o.geometry
      g.applyMatrix4(o.matrixWorld)
      const at = g.attributes.position
      const binding = l.bind(at.array)
      // Decals must follow the mesh even when the pressure cage is reoriented.
      g.setAttribute('rest', new T.BufferAttribute(binding.points.slice(), 3))
      o.userData.pressRest = new T.BufferAttribute(binding.points, 3)
      g.setAttribute('pinch', new T.BufferAttribute(new Float32Array(at.count), 1))
      o.frustumCulled = false
      o.position.set(0, 0, 0)
      o.rotation.set(0, 0, 0)
      parts.push({ g, at, binding, o, seam: weldNormals(g) })
    })
    root.rotation.set(0, 0, 0)
    const caster = kind === 'shell' ? group(e.root) : root
    if (caster !== root) caster.add(root)
    const wax = kind === 'shell' ? new WaxCoating(e, caster, b, i) : null
    const floorHeights = {
      cat: -0.692,
      paw: -0.893,
      pudding: -0.766,
      toast: -0.88,
      shell: -0.967,
      slime: -0.857,
    }
    l.floor = floorHeights[kind]
    if (kind === 'shell') l.floor = -0.919
    const taps = []
    const floor = e.rig ? new Ground(e, caster, floorHeights[kind], 0.235) : null
    let idle = false,
      settle = 0
    // Rotate the actual mesh, then embed its rest coordinates in the world-space
    // lattice again. This keeps ray hits, pressure and gravity in the same frame.
    let turning = 0,
      direction = 1,
      turns = 0,
      waiting = 0
    function startTurn(dir) {
      direction = dir
      turning = e.prefs.gentle ? 0.001 : 0.36
      taps.length = 0
      idle = false
      settle = 0
      e.draw(0.65)
    }
    function rotate(dir) {
      if (e.hands.size || wax) return
      const step = dir === -1 ? -1 : 1
      // A burst of clicks names a final face. Full turns need not form an
      // arbitrarily long animation queue. Opposing pending clicks cancel.
      if (turning) waiting = (waiting + step) % 4
      else startTurn(step)
    }
    function orient(next) {
      const delta = (next - turns + 4) % 4
      if (!delta) return
      for (const { binding } of parts) {
        const xyz = binding.points
        for (let k = 0; k < xyz.length; k += 3) {
          const x = xyz[k],
            z = xyz[k + 2]
          xyz[k] = delta === 2 ? -x : delta === 1 ? z : -z
          xyz[k + 2] = delta === 2 ? -z : delta === 1 ? -x : x
        }
        l.bind(xyz, binding)
      }
      turns = next
    }
    function turnStep(dt) {
      turning = Math.max(0, turning - dt)
      const t = 1 - turning / 0.36
      root.rotation.y = direction * Math.PI * 0.5 * t * t * (3 - 2 * t)
      if (!turning) {
        orient((turns + direction + 4) % 4)
        l.quarterTurn(direction)
        root.rotation.y = 0
        idle = false
        settle = 0
        if (waiting) {
          const next = Math.sign(waiting)
          waiting -= next
          startTurn(next)
        }
      }
      floor?.refresh()
    }
    function adopt(other) {
      if (wax || !other?.rotate || other.lattice?.mat !== l.mat) return
      orient(other.turns)
      l.copyMotion(other.lattice)
      // In-progress turns resume on the new surface, with no gesture IDs,
      // meshes or WebGL resources shared between rendering contexts.
      const motion = other.rotationState
      turning = motion.left
      waiting = motion.waiting
      direction = motion.direction
      root.rotation.y = motion.angle
      taps.length = 0
      idle = false
      settle = 0
      e.draw(0.65)
    }
    function press(p) {
      if (turning) return
      const hit = e.hit(p, [root])
      if (!hit) return
      const { point, object, face } = hit
      const a = object.geometry.attributes.position
      const rest = object.userData.pressRest
      const vertex = (k) => V().fromBufferAttribute(a, k)
      const w = T.Triangle.getBarycoord(point, vertex(face.a), vertex(face.b), vertex(face.c), V())
      const q = V()
        .fromBufferAttribute(rest, face.a)
        .multiplyScalar(w.x)
        .addScaledVector(V().fromBufferAttribute(rest, face.b), w.y)
        .addScaledVector(V().fromBufferAttribute(rest, face.c), w.z)
      p.touch = {
        x: q.x,
        y: q.y,
        z: q.z,
        screenX: p.x,
        screenY: p.y,
        wide: p.contactWidth || 1,
        aspect: p.contactAspect || 1,
        dx: 0,
        dy: 0,
        f: 0.24,
        age: 0,
      }
      p.ooX = p.x
      p.ooY = p.y
      idle = false
      settle = 0
      p.touch.covered = wax?.press(p, p.touch, 0)
      if (p.touch.covered) s.play('knock', p.x, 0.5, 1.14)
      else {
        s.contact('press', p.touch, m, p.x, p.pressure)
        s.play(kind === 'slime' ? 'goo' : 'soft', p.x, 0.58, m === 'foam' ? 0.78 : 1)
      }
      s.buzz(p.pen && p.pressure > 0.68 ? 2 : 1, p.touch.covered ? 'key' : 'soft')
    }
    return {
      span: kind === 'paw' || kind === 'pudding' || kind === 'toast' ? 2.72 : 2.64,
      rotate: wax ? null : rotate,
      adopt: wax ? null : adopt,
      get rotationState() {
        return { left: turning, direction, waiting, angle: root.rotation.y }
      },
      get turns() {
        return turns
      },
      down: press,
      move(p) {
        if (!p.touch) return press(p)
        const speed = Math.hypot(p.vx, p.vy)
        p.touch.speed = speed
        if (speed > 0.09) {
          s.play(
            kind === 'slime' ? 'wet' : 'rub',
            p.x,
            clamp(0.12 + speed * 0.11, 0.12, 0.53),
            0.81 + clamp(speed * 0.11, 0, 0.52),
          )
          if (kind === 'slime' && speed > 0.72) s.play('goo', p.x, 0.42, 0.82)
        }
      },
      up(p, cancel) {
        if (p.touch && !cancel && !p.touch.covered) {
          if (p.touch.age < 0.045) {
            p.touch.remaining = 0.062 - p.touch.age
            p.touch.f = 0.57
            if (taps.length < 5) taps.push(p.touch)
          }
          s.contact('release', p.touch, m, p.x, p.touch.f, 0, Math.hypot(p.touch.dx, p.touch.dy))
          s.play(m === 'foam' ? 'rub' : 'peel', p.x, 0.46, 1.02)
          s.buzz(1, Math.hypot(p.touch.dx, p.touch.dy) > 0.37 ? 'snap' : 'soft')
        }
      },
      tick(dt) {
        if (turning) {
          turnStep(dt)
          // Let the material recoil in its own frame during a spin.
          idle = false
        }
        const touches = taps.slice()
        for (let j = taps.length - 1; j >= 0; j--) {
          taps[j].remaining -= dt
          if (taps[j].remaining <= 0) taps.splice(j, 1)
        }
        for (const p of e.hands.values()) {
          const t = p.touch
          if (!t) continue
          t.age += dt
          t.f = p.pen
            ? clamp(0.13 + p.pressure * 1.16)
            : (0.33 + 0.67 * (1 - Math.exp(-t.age * 7.63))) *
              clamp(0.83 + 0.34 * (p.pressure || 0.5), 0.85, 1.16)
          t.wide = damp(t.wide, p.contactWidth || 1, 19, dt)
          t.aspect = damp(t.aspect, p.contactAspect || 1, 19, dt)
          t.screenX = p.x
          t.screenY = p.y
          t.dx = p.x - p.ooX
          t.dy = p.y - p.ooY
          t.speed = (t.speed || 0) * Math.exp(-dt * 8.4)
          if (wax) {
            const locked = wax.press(p, t, dt)
            if (t.covered && !locked) s.contact('press', t, m, p.x, t.f)
            t.covered = locked
            if (locked) {
              t.dx *= 0.21
              t.dy *= 0.21
            }
          }
          if (!t.covered)
            s.contact('hold', t, m, p.x, t.f * e.prefs.softness, t.speed, Math.hypot(t.dx, t.dy))
          touches.push(t)
        }
        if (wax?.tick(dt)) {
          e.draw(0.098)
          if (idle) floor?.refresh()
        }
        if (idle) return
        l.softness = e.prefs.softness
        l.speed = e.prefs.speed
        l.update(dt, touches)
        if (!touches.length) {
          settle += dt
          if (l.energy < 0.0012 || settle > (m === 'clay' ? 19 : 9)) {
            idle = true
            l.dents.length = 0
            l.d.fill(0)
            l.v.fill(0)
            l.hist.fill(0)
          }
        } else settle = 0
        for (const { g, at, binding, seam } of parts) {
          l.deform(binding, at.array, g.attributes.pinch.array)
          at.needsUpdate = true
          g.attributes.pinch.needsUpdate = true
          if (at.count > 90) {
            g.computeVertexNormals()
            seam?.()
          }
          g.boundingSphere = null
        }
        if (base) base.scale.x = 1 + clamp(l.energy) * 0.19
        floor?.refresh()
        if (turning || !idle) e.draw(0.075)
      },
      lattice: l,
      wax,
      through,
    }
  }
}
