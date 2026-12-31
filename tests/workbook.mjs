import assert from 'node:assert/strict'
import { Workbook, workspaceKey } from '../src/workbook.js'
import { iso, draft, nextDate, shift } from '../src/plan-model.js'
import { Pomodoro } from '../src/timer.js'
import { parseQuick, arrange, overlaps, exportCalendar, importCalendar } from '../src/agenda.js'
let now = new Date('2026-12-31T23:46:00').getTime(),
  events = []
const memory = new Map()
const storage = { getItem: (k) => memory.get(k) ?? null, setItem: (k, v) => memory.set(k, v) }
const day = iso(new Date(now))
const old = { ...draft(day), id: 1, title: '测试', target: 2, minutes: 17, repeat: '每周', weekdays: [0, 3] }
storage.setItem('pomoplay.plans1', JSON.stringify({ seq: 1, rows: [old], focus: [], skin: 1 }))
let b, t
function reload() {
  b = new Workbook(storage, () => now)
  t = new Pomodoro(
    b,
    (e) => events.push(e),
    () => now,
  )
}
reload()
assert.equal(b.migrated, true)
assert.equal(b.db.rows.length, 1)
assert.equal(nextDate(old), '2027-01-04')
assert.equal(nextDate({ ...old, interval: 2 }), '2027-01-11')
t.configure([30, 7, 19], 2, true)
t.bind(1, 17, 'pomodoro', true)
assert.equal(t.length, 17 * 60000)
assert.equal(t.s.dur[0], 30)
now += 600000
t.toggle()
reload()
assert.equal(t.remaining, 7 * 60000)
t.toggle()
now += 7 * 60000
t.tick()
reload()
t.tick()
assert.equal(b.db.focus.length, 1)
assert.equal(b.db.focus[0].day, '2027-01-01')
assert.equal(b.db.focus[0].minutes, 17)
assert.equal(t.s.mode, 1)
assert.equal(t.running, true)
now += 8 * 60000
t.tick()
assert.equal(b.db.breaks.length, 1)
assert.equal(t.running, false)
assert.equal(t.s.custom, 17)
t.toggle()
now += 37 * 60000
t.tick()
assert.equal(b.db.focus.length, 2)
assert.equal(b.db.breaks[1].minutes, 19)
assert.equal(t.running, false)
assert.equal(events.length, 4)
t.bind(1, 17, 'forward', true)
now += 59000
t.toggle()
reload()
assert.equal(t.remaining, 59000)
t.toggle()
now += 5000
assert(t.finishForward())
assert(!t.finishForward())
assert.equal(b.db.focus[2].seconds, 64)
assert.equal(t.s.cycle, 0)
b.plan('done', 1)
assert.equal(b.db.rows.length, 2)
assert.equal(b.db.rows[1].day, '2027-01-04')
b.undo()
assert.equal(b.db.rows.length, 1)
b.undo(true)
assert.equal(b.db.rows.length, 2)
b.plan('trash', 2, 'all')
assert(b.db.rows.every((x) => x.trash))
b.undo()
assert(!b.db.rows.some((x) => x.trash))
const saved = b.export()
assert.throws(() => b.restore('{"schema":2}'))
assert.equal(b.export(), saved)
b.restore(saved)
assert.equal(b.db.rows.length, 2)
const a = new Workbook(storage, () => now)
b.plan('first', 2)
a.plan('move', 2, '2027-01-08')
assert.equal(a.conflict, true)
reload()
assert.equal(b.db.queue[0], 2)
assert.equal(b.db.rows[1].day, '2027-01-04')
const u = parseQuick('2030-01-01 14:00-15:00 复习 #数学 35分钟 x2 !1 每周 提醒')
assert.deepEqual(
  [u.title, u.day, u.time, u.end, u.tag, u.minutes, u.target, u.q, u.repeat, u.rem],
  ['复习', '2030-01-01', '14:00', '15:00', '数学', 35, 2, 0, '每周', true],
)
const items = [
  { ...u, id: 1 },
  { ...u, id: 2, title: '读书,再读书\n重点;'.repeat(6), time: '', end: '' },
  { ...u, id: 3, title: '吃饭', time: '', end: '', target: 1 },
]
assert.equal(overlaps({ ...u, id: 5 }, items).length, 1)
const r = arrange(items, u.day, '13:00', '17:00', 5, [3])
assert.deepEqual(
  r.plan.map((x) => x.time),
  ['13:00', '15:05'],
)
const file = exportCalendar(items)
const parsed = importCalendar(file, [])
assert.equal(parsed.add.length, 3)
assert.equal(parsed.add[1].title, items[1].title)
assert.equal(importCalendar(file, items).skipped, 3)
storage.setItem(workspaceKey, 'broken')
reload()
t.toggle()
assert.equal(storage.getItem(workspaceKey), 'broken')
assert.equal(b.blocked, true)
console.log(
  'Workbook migration, conflict, undo, recurrence, exact intervals, session ledger, stopwatch and iCal passed',
)
