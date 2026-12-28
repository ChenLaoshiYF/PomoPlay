import { makeCode, readCode } from '../src/ambience/code.js'
import assert from 'node:assert/strict'
for (const room of ['dawn', 'glow', 'carbon', 'local']) {
  const m = {
    scene: room,
    name: 'private',
    level: 0.6,
    visual: { dim: 0.17, blur: 3.6, weather: true },
    levels: { blue: 0.43, insects: 0.12, rain: 1 },
  }
  const text = makeCode(m)
  assert.equal(text.length, 46)
  assert.ok(!text.includes('private'))
  const decoded = readCode(text, 'jade')
  assert.equal(decoded.scene, room === 'local' ? 'jade' : room)
  assert.deepEqual(decoded.levels, m.levels)
  assert.ok(Math.abs(decoded.visual.blur - 3.6) < 0.01)
  assert.equal(decoded.level, 0.6)
}
for (const q of [
  '<img>',
  'PP3-',
  'PP3-' + 'FF'.repeat(21),
  'PP3-13' + '00'.repeat(20),
  'PP3-' + '01'.repeat(40),
])
  assert.equal(readCode(q), undefined)
console.log('Mix code round-trip, private photo omission and malformed inputs OK')
