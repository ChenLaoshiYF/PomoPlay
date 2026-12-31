import assert from 'node:assert/strict'
import { Workbook, workspaceKey, durationText } from '../src/workbook.js'
import { summary } from '../src/device.js'
import { Pomodoro, format } from '../src/timer.js'
import { iso } from '../src/plan-model.js'
let now = Date.parse('2026-12-31T10:00:00')
const day = iso(new Date(now)),
  db = new Map()
const storage = { getItem: (key) => db.get(key) ?? null, setItem: (k, v) => db.set(k, v) }
let book = new Workbook(storage, () => now),
  t = new Pomodoro(
    book,
    () => {},
    () => now,
  )
const scheduled = (enabled) => summary(book.db, t, enabled, now)
const task = book.edit(() =>
  book.add({ title: '样例提醒', day, time: '10:30', lead: 10, rem: true, minutes: 1 }),
)
assert.equal(scheduled(true).events[0].at, now + 1200000)
assert.equal(scheduled(false).events.length, 0)
assert.ok(!JSON.stringify(scheduled(false)).includes('样例提醒'))
book.plan('trash', 1)
assert.equal(scheduled(true).events.length, 0)
book.undo()
t.configure([120, 3, 19], 2, true)
assert.equal(format(t.remaining), '120:00')
assert.equal(format(7201000), '02:00:01')
t.bind(task.id, 1, 'pomodoro', true)
assert.deepEqual(
  scheduled(true).events.map((e) => e.at - now),
  [60000, 240000, 1200000],
)
now += 21500
const frozen = book.export()
assert.equal(JSON.parse(frozen).clock.until, 0)
assert.equal(JSON.parse(db.get(workspaceKey)).clock.until, now + 38500)
t.toggle()
assert.equal(scheduled(true).events.length, 1)
t.toggle()
book.edit(
  (d) => {
    d.focus.push({ day, minutes: 30, id: 0 })
  },
  ['focus'],
)
book.edit((d) => (d.rows[0].minutes = 21))
assert.equal(t.length, 60000)
now += 38500
t.tick()
assert.equal(t.s.mode, 1)
assert.equal(t.s.total, 31)
book.undo()
book.undo()
assert.equal(book.db.focus.length, 1)
assert.equal(t.s.total, 1)
book.undo(true)
book.undo(true)
assert.equal(book.db.focus.length, 2)
now += 3 * 60000
t.tick()
assert.equal(t.length, 21 * 60000)
assert.equal(t.remaining, 21 * 60000)
now += 4200000
book.restore(frozen)
assert.equal(t.remaining, 38500)
assert.equal(t.running, false)
t.bind(1, 1, 'forward', true)
now += 21500
const forward = book.export()
now += 300000
book.restore(forward)
assert.equal(t.remaining, 21000)
assert.equal(t.running, false)
assert(t.finishForward())
assert.equal(t.s.rounds, 0)
assert.equal(durationText(t.s.total), '21 秒')
assert.equal(durationText(book.db.focus), '21 秒')
book.db.settings.finishTarget = true
t.bind(1, 1, 'pomodoro', true)
now += 60000
t.tick()
assert.equal(book.db.rows[0].done, day)
assert.equal(scheduled(true).count, 1)
assert.equal(scheduled(true).done, 1)
assert.equal(scheduled(true).events.length, 1)
now += 180000
t.tick()
assert.equal(book.active, undefined)
assert.equal(t.length, 120 * 60000)
const old = book.export()
const bad = JSON.parse(old)
bad.db.rows[0].time = '50:12'
assert.throws(() => book.restore(JSON.stringify(bad)))
const before = book.db.rows.length
assert.throws(() =>
  book.edit(() => {
    book.add({ title: 'rollback' })
    throw Error('forced')
  }),
)
assert.equal(book.db.rows.length, before)
assert.equal(book.export(), old)
const write = storage.setItem
storage.setItem = () => {
  throw Error('quota')
}
assert.throws(() => book.restore(frozen))
storage.setItem = write
assert.equal(book.export(), old)
console.log(
  'Timer maximum, notification cancellation, private summary, undo across completion, frozen backups and recovery passed',
)

const privacyBook = new Workbook(
  {
    getItem() {
      return null
    },
    setItem() {},
  },
  () => now,
)
const privacyTimer = new Pomodoro(
  privacyBook,
  () => {},
  () => now,
)
privacyTimer.configure([25, 5, 17], 1, true)
privacyTimer.toggle()
const future = iso(new Date(now + 86400000))
privacyBook.add({ title: '下周的会', day: future, time: '15:30', rem: true, lead: 5 })
const widget = summary(privacyBook.db, privacyTimer, true, now)
assert.equal(widget.credit, 25 * 60)
assert.deepEqual(widget.after, { label: '长休', until: privacyTimer.s.until + 17 * 60000 })
assert.deepEqual(widget.upcoming[future], [1, 0])
assert.equal(widget.events.at(-1).wall, future + 'T15:30')
assert.equal(widget.events.at(-1).lead, 5)
assert(!JSON.stringify(widget).includes('下周的会'))
assert(JSON.stringify(summary(privacyBook.db, privacyTimer, true, now, false, true)).includes('下周的会'))
privacyTimer.toggle()
assert.equal(summary(privacyBook.db, privacyTimer, true, now).after, null)
assert.equal(summary(privacyBook.db, privacyTimer, true, now).credit, 0)
console.log('Offline widget pause, automatic long rest, title opt-in and local due times OK')
