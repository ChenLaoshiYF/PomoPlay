import { Panel } from '../src/drape.js'
import { Glass, trampoline, sling } from '../src/rhythm.js'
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
