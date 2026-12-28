import assert from 'node:assert/strict'
import { noiseSamples, seam } from '../src/ambience/noise.js'
const power = (xs) => Math.sqrt(xs.reduce((n, q) => n + q * q, 0) / xs.length)
const results = {}
for (const kind of ['white', 'pink', 'brown', 'blue', 'fan', 'hush']) {
  const x = noiseSamples(kind, 32000, 5)
  const rms = power(x)
  assert.ok(rms > 0.028 && rms < 0.091)
  const loop = seam(x, 28837)
  assert.equal(loop.length, x.length - 28837)
  assert.equal(loop[0], x[loop.length])
  assert.equal(loop[loop.length - 1], x[loop.length - 1])
  assert.equal(loop[28836], x[28836])
  const flux = power(x.subarray(1).map((v, j) => v - x[j])) / rms
  let low = 0,
    lowSq = 0
  for (const v of x) {
    low = low * 0.97 + v * 0.03
    lowSq += low ** 2
  }
  results[kind] = { rms, flux, low: Math.sqrt(lowSq / x.length) / rms }
}
console.table(results)
const { brown, pink, white, blue } = results
assert.ok(brown.flux < pink.flux && pink.flux < white.flux && white.flux < blue.flux)
assert.ok(brown.low > pink.low && pink.low > white.low && white.low > blue.low)
assert.ok(Math.abs(white.flux - Math.sqrt(2)) < 0.04)
