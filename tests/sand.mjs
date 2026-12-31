import assert from 'node:assert/strict'
import { capacity, fillFraction, sandProfile, chamberHeight, radius } from '../src/travels/sand.js'
function integral(h) {
  const n = 4096
  let sum = 0
  for (let j = 0; j < n; j++) sum += Math.PI * radius((h * (j + 0.5)) / n) ** 2
  return (h * sum) / n
}
// Integrate the actual rendered surface over annuli, independently of the
// analytic inverse table. No part of a cone should project through the glass.
function cap({ h, r, tip }) {
  const n = 512
  let volume = 0
  for (let i = 0; i < n; i++) {
    const k = (i + 0.5) / n,
      z = tip + k * (h - tip)
    assert(r * k <= radius(z) + 1e-7)
    volume += (2 * Math.PI * r * r * k * (h - z)) / n
  }
  return volume
}
const reference = integral(1)
assert(Math.abs(capacity - reference) < 1e-6)
let largest = 0,
  high = 1,
  low = 1,
  center = 1,
  tip = 1
for (let i = 0; i <= 512; i++) {
  const f = i / 512,
    { upper: a, lower: b } = sandProfile(f)
  const top = integral(a.h) - cap(a),
    bottom = reference - integral(b.h) + cap(b)
  largest = Math.max(largest, Math.abs((top + bottom) / reference - fillFraction))
  assert(Math.abs(bottom / reference - fillFraction * f) < 1e-6)
  assert(high + 2e-8 >= a.h && low + 2e-8 >= b.h && a.h >= 0 && b.h <= 1)
  assert(a.tip >= 0 && a.tip <= center + 2e-8 && b.tip >= 0 && b.tip <= tip + 2e-8)
  assert.equal(a.visible, f < 1)
  assert.equal(b.visible, f > 0)
  if (f > 0) assert(Math.abs(Math.atan(((b.h - b.tip) * chamberHeight) / b.r) - Math.PI / 6) < 1e-8)
  high = a.h
  low = b.h
  center = a.tip
  tip = b.tip
}
assert.deepEqual(sandProfile(-1), sandProfile(0))
assert.deepEqual(sandProfile(2), sandProfile(1))
assert(largest < 1e-6)
console.log(
  '513 sloping sand volume, wall clearance and direction checks. Largest drift divided by chamber capacity',
  largest,
)
