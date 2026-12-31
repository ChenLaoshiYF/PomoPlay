import assert from 'node:assert/strict'
import { routines, planLines, templateFromRows } from '../src/routines.js'
import { valid, shift, nextDate, readPlan } from '../src/plan-model.js'
import { Workbook, decodeSnapshot } from '../src/workbook.js'
import { parseQuick, scheduleDue, exportCalendar, importCalendar, arrange } from '../src/agenda.js'

const day = '2027-01-04',
  now = new Date(day + 'T09:01').getTime()
const data = new Map()
const store = { getItem: (key) => data.get(key) || null, setItem: (key, v) => data.set(key, v) }
const book = new Workbook(store, () => now)
const row = book.edit(() => book.add(parseQuick('待定 修理旧耳机 #生活 20分钟 x2 !3', day)))
assert.equal(row.title, '修理旧耳机')
assert.equal(row.undated, true)
assert.equal(book.next.length, 0)
assert.equal(scheduleDue(row), Infinity)
assert.equal(arrange(book.db.rows, day).plan.length, 0)
assert.ok(!exportCalendar(book.db.rows).includes('耳机'))
book.plan('move', row.id, day)
assert.equal(book.next.length, 1)
assert.equal(arrange(book.db.rows, day).plan.length, 1)
const saved = templateFromRows(book.db.rows)
assert.equal(saved[0], '修理旧耳机 #生活 20分钟 x2 !3')
const from = planLines(saved.join('\n'), day, 25, book.db.rows)
assert.equal(from.dupes.length, 1)
book.undo()
assert.equal(book.next.length, 0)
const parsed = parseQuick('每周一三五 9:15 朗读 提前10分钟提醒 #学习 20分钟 x2 !1', day)
assert.equal(parsed.day, day)
assert.deepEqual(parsed.weekdays, [0, 2, 4])
assert.equal(nextDate(parsed), shift(day, 2))
assert.equal(scheduleDue(parsed), now + 240000)
assert.equal(parsed.minutes, 20)
assert.equal(parsed.title, '朗读')
assert.equal(nextDate(parseQuick('每3天 照料绿植', day)), shift(day, 3))
assert.throws(() => planLines('+5000 跑步', day, 25))
assert.throws(() => planLines('每天 10:00', day, 25))
let tasks = 0
for (const r of routines) {
  const { result, dupes } = planLines(r.steps.join('\n'), day, 25)
  assert.equal(result.length, r.steps.length)
  assert.equal(dupes.length, 0)
  result.forEach((t) => {
    assert.ok(valid(t.day))
    assert.ok(t.title)
  })
  tasks += result.length
}
const r = planLines('09:00-10:00 设计\n09:30 早会\n+1 09:30 早会', day, 25)
assert.equal(r.collisions.length, 1)
assert.equal(r.result[2].day, shift(day, 1))
const t = book.edit(() => book.add(r.result[0]))
book.edit((db) => db.routines.push({ title: '自定义', steps: ['+1 09:30 早会'] }), ['routines'])
assert.equal(decodeSnapshot(book.export(), now).db.routines[0].steps.length, 1)
const snap = JSON.parse(book.export())
snap.db.rows[0].created = '\rDTEND:x'
assert.throws(() => readPlan(JSON.stringify(snap.db)))
t.body = 'a\rb\r\nc\nd'
const cal = exportCalendar([t])
assert.ok(!cal.replaceAll('\r\n', '').includes('\r'))
assert.equal(importCalendar(cal, []).add[0].body, 'a\nb\nc\nd')
console.log(
  routines.length,
  'templates with',
  tasks,
  'tasks, inbox, reminders, overlap, dedup and restore OK',
)
