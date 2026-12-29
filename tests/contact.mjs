import { Pendulum, stringLength, suspension, tilt } from '../src/pendulum.js'
import { SandTray } from '../src/turntable.js'
import { Panel } from '../src/drape.js'
import { Glass, trampoline, sling } from '../src/rhythm.js'
import { seeded } from '../src/common.js'
import assert from 'node:assert/strict'
for (let mode = 0; mode < 3; mode++) {
  const cloth = new Panel(mode),
    n = cloth.live
  const p = { x: 0, y: -0.05, vx: 1, vy: 0 },
    hands = new Map([[1, p]])
  if (mode !== 2) cloth.grab(p)
  for (let i = 0; i < 150; i++) {
    p.px = p.x
    p.py = p.y
    p.x = 1.19 * Math.sin(i * 0.068)
    p.y = -0.06 - 0.28 * Math.sin(i * 0.025)
    if (mode === 2) cloth.slit(p)
    cloth.step(1 / 90, hands)
  }
  cloth.release(p)
  hands.clear()
  for (let i = 0; i < 200; i++) cloth.step(1 / 90, hands)
  console.log(
    'cloth',
    mode,
    n - cloth.live,
    'broken of',
    n,
    Math.max(...cloth.nodes.map((t) => Math.abs(t.y))).toFixed(3),
  )
  assert(cloth.nodes.every((q) => [q.x, q.y, q.z].every((x) => Number.isFinite(x) && Math.abs(x) < 6)))
  assert(mode ? cloth.live < n : cloth.live === n)
  const f = new Glass(mode)
  const count = () => Array.from(f.d).filter((x) => x > 0 && x < 255).length
  const total = count()
  for (let k = 0; k < 4; k++) {
    const a = k * Math.PI
    for (let i = 0; i < 32; i++) f.step(a - Math.PI + (i * Math.PI) / 32)
    for (let i = 0; i < 2500; i++) f.step(a)
    assert.equal(count(), total)
    const high = f.inside.filter((i) => f.d[i] && i < 91 * f.w).length
    if (!k) console.log('hourglass', mode, total, 'in vessel,', high, 'remaining above neck')
    assert(k % 2 ? high > total * 0.92 : high < total * 0.08)
  }
}

// Independently integrate the same drop with seven different frame budgets.
// A patch of the fabric should deflect before the ball leaves it. The next
// apex must be lower than the release and similar at every refresh rate.
const rig = { hands: new Map(), sound: { play() {}, buzz() {} }, draw() {}, hint() {} }
const apex = []
for (const rate of [20, 30, 60, 75, 90, 120, 144]) {
  const toy = trampoline(rig, 0),
    {
      balls: [ball],
      net,
    } = toy.state()
  const start = ball.y
  let peak = -Infinity,
    low = Infinity,
    time
  for (let n = 0; n < rate * 14; n++) {
    toy.tick(1 / rate)
    if (ball.touching && time === undefined) time = n / rate
    if (time !== undefined && n / rate < time + 0.95) peak = Math.max(peak, ball.y)
    low = Math.min(low, ...net.map((t) => t.y))
  }
  assert(low < -0.65 && low > -0.83 && peak > 0.065 && peak < start - 0.1)
  assert(Math.abs(ball.vy) < 0.06, 'failed to settle')
  apex.push(peak)
  console.log('rebound', rate, 'Hz, minimum mesh height', low.toFixed(4), 'apex', peak.toFixed(4))
}
assert(Math.max(...apex) - Math.min(...apex) < 0.012)
for (const mode of [0, 1, 2]) {
  const rng = seeded(7884),
    jump = trampoline(rig, mode),
    { balls, net } = jump.state()
  for (let i = 0; i < 12; i++) {
    const p = { x: rng() - 0.5, y: -0.52, vx: 0.25, vy: -0.4 }
    rig.hands.set(0, p)
    jump.down(p)
    for (let n = 0; n < 54; n++) {
      p.x = 0.63 * Math.sin(n * 0.13 + i)
      p.y = -0.72 + 0.27 * Math.sin(n * 0.26)
      jump.tick(n % 4 === 0 ? 1 / 22 : 1 / 60)
      assert(net.every((t) => Number.isFinite(t.v) && Math.abs(t.y) < 1.27))
      assert(balls.every((b) => Number.isFinite(b.vx + b.vy + b.strain) && Math.abs(b.y) < 1.23))
    }
    rig.hands.clear()
    jump.up(p, i % 2 === 0)
  }
  const launch = sling(rig, mode),
    { balls: stack } = launch.state()
  const p = { x: -1.24, y: -0.506 },
    size = stack.length
  launch.down(p)
  launch.up(p, true)
  assert(!launch.state().shot.flying && stack.length === size)
  launch.down(p)
  launch.up(p, false)
  let hit = false
  for (let i = 0; i < 480; i++) {
    launch.tick(1 / 60)
    if (stack.length < size) hit = true
    assert(stack.every((b) => Number.isFinite(b.x + b.y + b.vx + b.vy)))
  }
  assert(hit)
  assert(
    stack.every((b) => b.y > -0.793),
    'a fallen target froze mid-air',
  )
  console.log('fabric and sling', mode, stack.length, 'of', size, 'left')
}
// Across the rim and three fixed stones, compare the height integral,
// protected cells, and contact coverage after fast and slow passes.
for (let style = 0; style < 3; style++) {
  const tray = new SandTray(style, 253)
  const before = tray.heights.slice()
  const mass = before.reduce((a, b) => a + b, 0)
  const project = (x, y) =>
    Math.floor(tray.n * 0.5 + x * tray.unit) + tray.n * Math.floor(tray.n * 0.5 - y * tray.unit)
  tray.stroke(-1.23, 0, 1.21, 0, 0.76)
  let coverage = 0
  for (let k = -90; k <= 90; k++) {
    const q = project(k / 100, 0)
    if (tray.heights[q] < before[q] - 0.087) coverage++
  }
  assert(coverage > 170, 'missing track ' + coverage)
  for (let j = 0; j < 126; j++) {
    const a = j * 0.13
    tray.stroke(
      0.89 * Math.cos(a),
      0.83 * Math.sin(a),
      0.89 * Math.cos(a + 0.13),
      0.83 * Math.sin(a + 0.13),
      0.82,
      1.4,
    )
  }
  for (let k = 0; k < 22; k++) tray.stroke(-1.1, 0.2 + k * 0.02, 1.06, 0.475 - k * 0.09, 1)
  const error = Math.abs(mass - tray.heights.reduce((a, b) => a + b, 0))
  let peakHeight = 0
  tray.heights.forEach((h, k) => {
    if (!tray.free[k]) assert.equal(h, before[k])
    peakHeight = Math.max(peakHeight, Math.abs(h))
  })
  console.log(
    'turntable',
    style,
    'coverage',
    coverage,
    '/181, height sum drift',
    error.toExponential(3),
    'peak',
    peakHeight.toFixed(3),
  )
  assert(peakHeight < 4.5 && error < 0.004)
  let final = 0
  for (const rate of [30, 60, 144]) {
    tray.speed = tray.angle = 0
    for (let k = 0; k < rate; k++) tray.step(1 / rate, true)
    const v = tray.speed
    const a = tray.angle
    tray.step(1 / rate, false)
    if (style === 1) assert.equal(tray.angle, 0)
    else assert(Math.abs(tray.angle) > Math.abs(a) && Math.abs(tray.speed) < Math.abs(v))
    for (let t = 1; t < 2 * rate; t++) tray.step(1 / rate, false)
    assert.equal(tray.speed, 0)
    if (rate > 30) assert(Math.abs(tray.angle - final) < 0.00005)
    final = tray.angle
  }
}
// Lifting one or two balls must launch the same count at the other
// end, with fixed anchor points and material-dependent loss.
function swing(type, side, n, rate) {
  const stand = new Pendulum(type),
    b = stand.balls
  const row = side < 0 ? [...b] : [...b].reverse()
  const h = { x: row[n - 1].x, y: (suspension - stringLength) * Math.cos(tilt) }
  stand.hold(h)
  assert.equal(h.string.group.length, n)
  h.x += side * stringLength * Math.sin(0.71)
  h.y += stringLength * (1 - Math.cos(0.71)) * Math.cos(tilt)
  stand.move(h)
  stand.release(h)
  const energy = () => b.reduce((a, q) => a + 0.5 * q.w ** 2 + 11.2 * (1 - Math.cos(q.a)), 0)
  const start = energy(),
    peak = new Array(b.length).fill(0)
  for (let k = 0; k < rate * 4; k++) {
    stand.advance(1 / rate)
    assert(energy() < start * 1.002)
    for (let j = 1; j < b.length; j++) assert(b[j - 1].a - b[j].a < 0.00032)
    if (k / rate < 1.3)
      row.forEach((q, j) => {
        peak[j] = Math.max(peak[j], -side * q.a)
      })
  }
  assert(peak.slice(-n).every((a) => a > 0.43) && peak.slice(0, -n).every((a) => a < 0.1))
  return energy() / start
}
for (let n = 1; n <= 2; n++) {
  const retained = []
  for (let type = 0; type < 3; type++) {
    const reference = swing(type, 1, n, 60)
    for (const rate of [30, 72, 120, 144]) {
      const r = swing(type, -1, n, rate)
      assert(Math.abs(r - reference) < 0.002)
    }
    retained.push(+reference.toFixed(4))
  }
  assert(retained[0] > retained[2] && retained[2] > retained[1])
  console.log('cradle', n, 'energy fraction at 4s (steel, wood, glass)', retained)
}
{
  const stand = new Pendulum(0),
    y = (suspension - stringLength) * Math.cos(tilt)
  const l = { x: stand.balls[0].x, y },
    r = { x: stand.balls[4].x, y }
  stand.hold(l)
  stand.hold(r)
  l.x -= 1
  r.x += 1
  stand.move(l)
  stand.move(r)
  stand.release(l, true)
  for (let k = 0; k < 45; k++) stand.advance(1 / 60)
  assert(stand.balls[4].lock === r && stand.balls[4].a > 0.52)
  stand.release(r, true)
  assert(stand.balls.every((b) => b.lock === null))
}
