import { Pomodoro, format } from '../src/timer.js'
import assert from 'node:assert/strict'
let now = Date.parse('2026-12-26T12:00:00+08:00'),
  events = 0,
  data
const storage = {
  getItem: () => data,
  setItem: (key, x) => {
    data = x
  },
}
const reload = () =>
  new Pomodoro(
    storage,
    () => events++,
    () => now,
  )
let t = reload()
assert.equal(format(t.remaining), '25:00')
t.toggle()
now += 65019
t.toggle()
assert.equal(format(t.remaining), '23:55')
now += 810000
t = reload()
assert.equal(format(t.remaining), '23:55')
t.toggle()
now += 1200000
t = reload()
assert.equal(format(t.remaining), '03:55')
now += 240000
t.tick()
t.tick()
assert.equal(events, 1)
assert.equal(t.s.mode, 1)
for (let i = 0; i < 3; i++) {
  t.reset(0)
  t.toggle()
  now += 1500000
  t.tick()
}
assert.equal(t.s.rounds, 4)
assert.equal(t.s.total, 100)
assert.equal(t.s.mode, 2)
assert.equal(t.s.pending.next, 2)
assert(!t.running)
t.set(200, 2)
assert.equal(t.length, 7200000)
t.set(0.2)
assert.equal(t.length, 60000)
t.toggle()
now += 3000
t.reset()
assert(!t.running)
assert.equal(t.remaining, 60000)
now += 86400000
t.tick()
assert.equal(t.s.total, 0)
assert.equal(t.s.rounds, 0)
console.log(
  'Timer passed: pause, restart, resume, sleep, one-shot completion, long break, limits, reset, new day',
)
