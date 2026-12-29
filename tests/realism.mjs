import { ThrownClay, wetVolume } from '../src/throwing.js'
import { touchFeedback } from '../src/touch.js'
import assert from 'node:assert/strict'
import { Lattice, materials } from '../src/lattice.js'
import { BucklingSheet } from '../src/can.js'
import { Membrane } from '../src/membrane.js'
import { height, slices, slab, settle, width, span, boardY } from '../src/sand-pile.js'
import { level, spill, flowAt } from '../src/pour.js'
import { mergeDrops } from '../src/glass.js'
import { shoal, swim } from '../src/koi.js'
import { WaxCoating } from '../src/wax.js'
import { clearance } from '../src/studio/shards.js'
import { T, dispose } from '../src/graphics.js'
const approx = (a, b, tol = 0.0001) =>
  assert(Math.abs(a - b) < tol, `${a} differs from ${b} by at least ${tol}`)

// At the onset of pouring, the surface and lower lip must be at the
// same height. Fluid in flight counts towards the original fill.
for (const h of [0.811, 1.209]) {
  const w = 0.282
  for (let k = 1; k <= 199; k++) {
    const v = k / 200,
      angle = spill(v, w, h)
    approx(level(v, w, h, angle), 0.5 * (h * Math.cos(angle) - w * Math.sin(angle)), 1e-7)
    approx(level(1 - v, w, h, -angle), -level(v, w, h, angle), 1e-7)
  }
}
for (const count of [1, 2, 3, 4]) {
  let previous = 0
  for (let k = 0; k < 180; k++) {
    const flow = flowAt(k / 120, 4, count)
    approx(flow.left + flow.arriving + flow.air, 4, 1e-8)
    assert(flow.air >= 0 && flow.left >= 0 && flow.arriving >= previous)
    previous = flow.arriving
  }
  approx(previous, count)
}
// The same two contacts are held for 500 ms. Sample the core of each
// impression, the shoulder between them, and the recovery 1/6 s after release.
function probe(name, rate = 60, size = 1, force = 0.931) {
  const l = new Lattice(name),
    p = new Float32Array(15)
  l.floor = -0.727
  const ref = l.bind([-0.32, 0, 0.7, 0, 0, 0.7, 0.32, 0, 0.7, -0.133, 0, 0.7, 0, -0.684, -0.081])
  const hands = [-0.32, 0.32].map((x) => ({ x, y: 0, z: 0.7, dx: 0, dy: 0, wide: size, f: force }))
  const run = (sec, touch) => {
    for (let j = 0; j < Math.round(sec * rate); j++) l.update(1 / rate, touch)
    l.deform(ref, p)
    assert(p.every(Number.isFinite))
    assert(p[13] + p[14] * 0.235 >= l.floor - 0.0001)
    return [0, 1, 2, 3].map((i) => 0.7 - p[i * 3 + 2])
  }
  const [left, middle, right, edge] = run(0.5, hands)
  const [returning] = run(1 / 6, [])
  const [rest] = run(1.433, [])
  return { left, right, middle, edge, returning, rest }
}
const deep = {}
for (const name of Object.keys(materials)) {
  const a = (deep[name] = probe(name))
  assert(a.left > a.middle + 0.066 && a.right > a.middle + 0.066, name + ' must resolve two fingertips')
  assert(a.left > probe(name, 60, 1, 0.28).left + 0.122)
  for (const rate of [30, 90, 120]) approx(probe(name, rate).left, a.left, 0.046)
}
assert(deep.jelly.returning < -0.09 && deep.foam.returning > 0.23)
assert(deep.clay.rest > deep.slime.rest && deep.slime.rest > deep.foam.rest)
assert(probe('mochi', 60, 1.34).middle > probe('mochi', 60, 0.75).middle)
console.table(
  Object.fromEntries(
    Object.entries(deep).map(([k, v]) => [
      k,
      Object.fromEntries(Object.entries(v).map(([x, w]) => [x, +w.toFixed(4)])),
    ]),
  ),
)
// Check internal layers as well as skins. Several almost coincident
// fingers, or consecutive taps at one location, must not invert a pad.
function contactPatch(name, mode, half, aspect = 1) {
  const l = new Lattice(name),
    points = []
  l.softness = half < 0.3 ? 1.35 : 1
  let spacing = Infinity,
    peak = 0
  for (const [x, y] of [
    [0, 0],
    [0.16, 0],
    [0, 0.16],
    [-0.16, 0],
  ]) {
    for (let j = 0; j <= 20; j++) points.push(x, y, half * (1 - j / 10))
  }
  const b = l.bind(points),
    xyz = new Float32Array(points.length)
  const tip = (i = 0) => ({
    x: i ? Math.cos(i * 1.256) * 0.005 : 0,
    y: i ? Math.sin(i * 1.256) * 0.005 : 0,
    z: half,
    dx: 0,
    dy: 0,
    f: 1,
    aspect,
  })
  const hands = Array.from({ length: mode === 'overlap' ? 6 : 1 }, (_, i) => tip(i))
  for (let frame = 0; frame < 48; frame++) {
    l.update(1 / 60, mode === 'retap' ? [tip()] : hands)
    l.deform(b, xyz)
    for (let k = 2; k < xyz.length; k += 3) {
      if ((k - 2) % 63 !== 0) spacing = Math.min(spacing, (xyz[k - 3] - xyz[k]) / (half / 10))
    }
    peak = Math.max(peak, half - xyz[2])
  }
  assert(spacing > 0.09, name + ' ' + mode + ' axial compression ' + spacing)
  assert.equal(l.dents.length, hands.length)
  return { peak, x: half - xyz[65], y: half - xyz[128], spacing }
}
let worst = 1
for (const name of Object.keys(materials)) {
  const single = contactPatch(name, 'one', 0.7)
  const multi = contactPatch(name, 'overlap', 0.7)
  const thin = contactPatch(name, 'overlap', 0.18)
  const repeat = contactPatch(name, 'retap', 0.7)
  assert(multi.peak < single.peak * 1.2 && multi.peak >= single.peak * 0.97)
  approx(single.peak, repeat.peak, 0.001)
  worst = Math.min(worst, single.spacing, multi.spacing, thin.spacing, repeat.spacing)
}
const across = contactPatch('mochi', 'one', 0.7, 1.56)
const along = contactPatch('mochi', 'one', 0.7, 0.64)
assert(across.x > across.y + 0.048 && along.y > along.x + 0.048)
console.log('Retaps and 6 coincident fingers, minimum sampled local thickness ratio', worst)
for (const film of [false, true]) {
  const cap = new Membrane(0.134, film, 3.47)
  const pos = cap.xyz
  const start = pos.getZ(0)
  const last = pos.getZ(pos.count - 1)
  cap.update(0.51)
  const midway = pos.getZ(0)
  cap.update(1)
  const center = pos.getZ(0)
  assert(center < 0 && midway < start && start > 0.06)
  approx(pos.getZ(pos.count - 1), last)
  assert(cap.g.attributes.normal.array.every(Number.isFinite))
  if (film) {
    const z = [...Array(cap.n)].map((_, k) => pos.getZ(Math.floor(cap.m / 2) * cap.n + 1 + k))
    assert(Math.max(...z) - Math.min(...z) > 0.012, 'deflated film should retain creases')
  }
  cap.update(0)
  approx(start, pos.getZ(0))
  cap.g.dispose()
}
const foil = new BucklingSheet()
let changes = 0
for (let k = 0; k <= 36; k++) {
  const length = foil.update((1.145 * k) / 36)
  const stride = foil.radial + 1
  const a = foil.vertices
  assert(a.every(Number.isFinite))
  for (let row = 0; row <= foil.axial; row++) {
    for (let axis = 0; axis < 3; axis++)
      approx(a[3 * row * stride + axis], a[3 * (row * stride + foil.radial) + axis], 0.00001)
    for (let i = 0; i < stride; i++) {
      const m = 3 * (row * stride + i)
      assert(Math.abs(a[m + 1]) <= 0.5 * length + 0.0001, 'foil crosses platen')
      const radius = Math.hypot(a[m], a[m + 2])
      assert(radius > 0.086 && radius < 0.762)
      if (k == 17 && Math.abs(radius - 0.425) > 0.067) changes++
    }
  }
}
assert(changes > 45, 'expected distinct folds')
let a = { x: 0, y: 0.5, r: 0.061, v: 0.12, dx: 0.08 },
  b = { x: 0.1, y: 0.55, r: 0.037, v: 0.1, dx: 0.03 }
const volume = a.r ** 3 + b.r ** 3,
  moment = a.r ** 3 * a.x + b.r ** 3 * b.x
mergeDrops(a, b)
approx(a.r ** 3, volume, 1e-10)
approx(a.x * volume, moment, 1e-10)
const sho = shoal(4)
for (let j = 0; j < 2400; j++)
  for (let k = 0; k < 4; k++) {
    const f = sho[k]
    swim(sho, k, j / 60, 1 / 60, j % 91 < 12 ? [{ x: f.x + 0.02, y: f.y - 0.1, age: 0.1 }] : [])
    assert(Math.hypot(f.x, f.y) <= 0.824)
  }
const pile = []
for (let j = 0; j < slices; j++) {
  const next = slab(span / 2 - width * (j + 0.5) + 0.061, 0.222)
  next.angle = -0.087
  pile.push(next)
  const wall = j === slices - 1 ? -10 : span / 2 - width * (j + 1) + 0.015
  for (let step = 0; step < 52; step++) {
    const result = settle(pile, wall, 1 / 60)
    assert(result.energy < 160 && Number.isFinite(result.peak))
  }
}
let speed
for (let j = 0; j < 118; j++) speed = settle(pile, -10, 1 / 60).energy
const stayed = pile.filter((t) => !t.done)
assert(stayed.length >= 3 && stayed.length <= slices)
assert(stayed.every((t) => t.y > boardY - height * 0.6 && t.y < boardY + 1.7 * height))
console.log('sand', stayed.length, 'resting, kinetic energy', speed)
assert(speed < 0.65)
const parent = new T.Group()
const calls = []
const wax = new WaxCoating(
  {
    prefs: { quality: 1 },
    sound: {
      play(id) {
        calls.push(id)
      },
      buzz() {},
    },
  },
  parent,
  '#fff1c2',
  0,
)
const t = { wide: 1, age: 0, f: 0.91 },
  hit = { x: 0, y: 0 }
wax.press(hit, t, 0)
assert.equal(wax.sheet.broken, 0)
for (let j = 0; j < 350; j++) {
  if (j < 62) {
    t.age = j / 60
    t.f = 0.89
    wax.press(hit, t, 1 / 60)
  }
  wax.tick(1 / 60)
  for (const q of wax.sheet.cells) {
    if (q.state === 1 || q.state === 2) assert(q.pos.z >= clearance(q) - 0.004, 'chip penetrated floor')
  }
}
assert(wax.sheet.broken > 1 && wax.sheet.broken < wax.sheet.cells.length * 0.51)
assert(wax.sheet.cells.some((q) => q.state === 2))
assert(calls.includes('wax'))
console.log(
  'wax',
  wax.sheet.broken,
  'detached,',
  wax.sheet.cells.filter((q) => q.state === 2).length,
  'resting',
)
dispose(parent)
// Vary the grip radius and the height. The foot and rolled rim are
// separate pieces, but displaced material in the wall must be preserved.
for (let mode = 0; mode < 3; mode++) {
  const path = new ThrownClay(mode)
  const hand = { x: 0.2, y: -0.02 }
  path.touch(hand)
  let volumeError = 0
  for (let frame = 0; frame < 500; frame++) {
    hand.x = 0.38 + 0.31 * Math.sin(frame * 0.046)
    hand.y = 0.78 * Math.sin(frame * 0.022)
    path.step(1 / 60)
    volumeError = Math.max(volumeError, Math.abs(wetVolume(path.rad, path.inside) / path.mass - 1))
    assert(path.rad.every((r, j) => r > path.inside[j] + 0.01 && r < 1.04 && path.inside[j] > 0.06))
  }
  assert(volumeError < 0.00004)
  path.release(hand)
  const fixed = path.rad.slice()
  path.step(1 / 30)
  assert.deepEqual(path.rad, fixed)
  const ratios = [30, 60, 90, 120].map((hz) => {
    const body = new ThrownClay(mode)
    body.touch({ x: 0.18, y: 0.03 })
    const initial = body.rad[42]
    for (let i = 0; i < hz * 0.5; i++) body.step(1 / hz)
    return body.rad[42] / initial
  })
  assert(ratios[0] < 0.88 && ratios[0] > 0.24)
  assert(Math.max(...ratios) - Math.min(...ratios) < 0.0005)
  console.log(
    'wheel',
    mode,
    'worst body volume error',
    volumeError.toExponential(2),
    'waist ratio',
    ratios[0].toFixed(3),
  )
}
// Opt-out, no motor, old web shells, waveform-capable bridges and
// alternating gestures. Calls within the quiet interval must be coalesced.
const motor = { prefs: { vibrate: true }, lastBuzz: -Infinity }
const fired = [],
  bridge = { feel: (k, p) => fired.push([k, p]) }
for (const [i, k] of ['key', 'soft', 'crack', 'fold', 'snap', 'tooth'].entries()) {
  const time = i * 170
  assert(touchFeedback(motor, 8, k, time, bridge))
  assert(!touchFeedback(motor, 1, k, time + 19, bridge))
  assert.deepEqual(fired[i], [i, 3])
}
motor.prefs.vibrate = false
assert(!touchFeedback(motor, 1, 'crack', 2000, bridge))
motor.prefs.vibrate = true
assert(touchFeedback(motor, 0, 'soft', 2100, { pulse: (x) => fired.push(x) }))
assert.equal(fired.at(-1), 1)
assert(touchFeedback(motor, 2, 'crack', 2300, null, { vibrate: (x) => fired.push(x) }))
assert.deepEqual(fired.at(-1), [10, 14, 5])
assert(!touchFeedback(motor, 1, 'soft', 2500, null, {}))
assert(!touchFeedback(motor, NaN, 'soft', 2800, bridge))
assert.equal(fired.length, 8)
console.log('six tactile events, opt out, throttle, fallback passed')
console.log('realism checks passed')
