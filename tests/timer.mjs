import { Pomodoro, format } from '../src/timer.js'
import assert from 'node:assert/strict'
let now = new Date(2026, 11, 26, 12).getTime(),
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

// Crossing midnight resets the daily total, never the break cadence. Check
// both a running break and a focus ending at the start of the next year.
let samples = 0
for (const year of [2026, 2027, 2028]) {
  const midnight = +new Date(year + 1, 0, 1)
  for (let every = 1; every <= 12; every++) {
    for (const auto of [false, true]) {
      for (const shift of [-60000, -1, 0, 1, 45000]) {
        let ms = midnight + shift - 60000
        let raw
        const observed = []
        const fresh = () =>
          new Pomodoro(
            { getItem: () => raw, setItem: (_, v) => (raw = v) },
            (e) => observed.push(e),
            () => ms,
          )
        let timer = fresh()
        timer.configure([1, 2, 3], every, auto)
        // Complete enough focus intervals to make the test round a long break.
        ms -= (every - 1) * 180000
        for (let n = 1; n < every; n++) {
          timer.toggle()
          ms += 60000
          timer.tick()
          assert.equal(timer.label, '短休')
          assert.equal(format(timer.remaining), '02:00')
          if (!auto) timer.toggle()
          ms += 120000
          timer.tick()
        }
        timer.toggle()
        const end = midnight + shift
        assert.equal(timer.s.until, end)
        ms = Math.max(end, midnight + 5000)
        timer = fresh()
        timer.tick()
        assert.equal(timer.label, '长休')
        assert.equal(timer.s.cycle, 0)
        assert.equal(timer.s.rounds, shift < 0 ? 0 : 1)
        assert.equal(timer.s.total, shift < 0 ? 0 : 1)
        assert.equal(timer.running, auto)
        assert.equal(timer.remaining, 180000 - (auto ? ms - end : 0))
        if (!auto) timer.toggle()
        const breakEnd = timer.s.until
        ms += 13000
        timer.toggle()
        const paused = timer.remaining
        ms += 900000
        timer = fresh()
        timer.tick()
        assert.equal(timer.remaining, paused)
        timer.toggle()
        assert.equal(timer.s.until, breakEnd + 900000)
        ms += 24 * 3600000
        timer.tick()
        timer = fresh()
        timer.tick()
        assert.equal(timer.label, '专注')
        assert(!timer.running)
        assert.equal(timer.s.rounds, 0)
        assert.equal(timer.s.cycle, 0)
        assert.equal(observed.length, every * 2)
        assert.equal(observed.at(-2).at, end)
        assert.equal(observed.at(-1).mode, 2)
        assert.equal(observed.at(-1).at, breakEnd + 900000)
        samples++
      }
    }
  }
}
console.log(samples, 'New Year rollovers: 1-12 focus cadence, 2/3 minute breaks, resume, sleep, no duplicates')
