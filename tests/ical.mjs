import assert from 'node:assert/strict'
import { exportCalendar, importCalendar, range, parseQuick } from '../src/agenda.js'
import { readPlan } from '../src/plan-model.js'
process.env.TZ = 'UTC'
const begin = 'BEGIN:VCALENDAR\nVERSION:2.0\n',
  end = '\nEND:VCALENDAR'
const event = (s, title = '上午讨论') => 'BEGIN:VEVENT\nSUMMARY:' + title + '\n' + s + '\nEND:VEVENT'
const input = (events, span = { start: '2024-01-01', end: '2024-12-31' }) =>
  importCalendar(begin + events.join('\n') + end, [], 25, span)
const week = event(
  'UID:one\nDTSTART:20240101T090000\nDURATION:PT52M\nRRULE:FREQ=WEEKLY;BYDAY=MO,WE,FR;COUNT=7\nEXDATE:20240103T090000\nBEGIN:VALARM\nTRIGGER:-PT12M\nACTION:DISPLAY\nDESCRIPTION:alarm\nEND:VALARM',
)
const move = event('UID:one\nRECURRENCE-ID:20240105T090000\nDTSTART:20240105T123000', '变更')
let a = input([week, move])
assert.deepEqual(
  a.add.map((x) => x.day),
  ['2024-01-01', '2024-01-08', '2024-01-10', '2024-01-12', '2024-01-15', '2024-01-05'],
)
assert.equal(a.repeated, 5)
assert.equal(a.add[0].lead, 12)
assert.equal(a.add[0].rem, true)
assert.equal(a.add[0].end, '09:52')
assert.equal(a.add[0].title, '上午讨论')
assert.equal(a.add[5].time, '12:30')
assert.equal(input([week], null).skipped, 1)
assert.equal(input([week], { start: '2024-01-03', end: '2024-01-09' }).add.length, 2)
a = input([event('DTSTART:20240103\nRRULE:FREQ=WEEKLY;INTERVAL=2;BYDAY=MO,WE;COUNT=4')])
assert.deepEqual(
  a.add.map((t) => t.day),
  ['2024-01-03', '2024-01-15', '2024-01-17', '2024-01-29'],
)
a = input([event('DTSTART:20240131\nRRULE:FREQ=MONTHLY;COUNT=4')])
assert.deepEqual(
  a.add.map((t) => t.day),
  ['2024-01-31', '2024-03-31', '2024-05-31', '2024-07-31'],
)
a = input([event('DTSTART:20240227\nRRULE:FREQ=DAILY;UNTIL=20240302;INTERVAL=2')])
assert.deepEqual(
  a.add.map((t) => t.day),
  ['2024-02-27', '2024-02-29', '2024-03-02'],
)
const tz = 'DTSTART;TZID=America/New_York:'
a = input([
  event(tz + '20240101T090000\nDTEND;TZID=America/New_York:20240101T093000'),
  event(tz + '20240701T090000\nDURATION:PT2H'),
  event(tz + '20240310T023000'),
  event('DTSTART:20240101T140000Z'),
  event('DTSTART;TZID=Asia/Wrong:20240501T120000'),
  event('DTSTART:20240230T114000'),
  event('DTSTART:20240501T010000\nSTATUS:CANCELLED'),
  event('DTSTART:20240501T230000\nDTEND:20240502T050000'),
  event('DTSTART:20240501T090000\nRRULE:FREQ=SECONDLY;COUNT=1000'),
])
assert.equal(a.skipped, 7, JSON.stringify(a.reasons))
assert.equal(a.withZone, 2)
assert.deepEqual(
  a.add.map((x) => x.time),
  ['14:00', '13:00'],
)
assert.equal(a.add[1].end, '15:00')
const test = event(
  'DTSTART:20240101T235100\nDTEND:20240102T000000\nDESCRIPTION:BEGIN:VEVENT\\nEND:VEVENT\nBEGIN:VALARM\nACTION:DISPLAY\nTRIGGER:-P1D\nEND:VALARM',
  '提交文档',
)
const r = input([test]).add[0]
assert.equal(r.body, 'BEGIN:VEVENT\nEND:VEVENT')
assert.equal(r.end, '24:00')
assert.equal(r.lead, 1440)
assert.deepEqual(range(r), [1431, 1440])
r.id = 1
const roundtrip = importCalendar(exportCalendar([r]), []).add[0]
assert.equal(roundtrip.rem, true)
assert.equal(roundtrip.lead, 1440)
assert.equal(roundtrip.end, '24:00')
assert.equal(parseQuick('23:00-24:00 夜读').end, '24:00')
readPlan(JSON.stringify({ skin: 0, rows: [r], seq: 1, focus: [] }))
console.log(
  'Calendar import, UTC and DST, exclusions, moved meetings, finite recurrence, midnight and alarms OK',
)

const repeat = (start, rule) => input([event('DTSTART:' + start + '\nRRULE:' + rule)]).add.map((r) => r.day)
assert.deepEqual(repeat('20240101', 'FREQ=DAILY;INTERVAL=2;BYDAY=MO,WE,FR;COUNT=4'), [
  '2024-01-01',
  '2024-01-03',
  '2024-01-05',
  '2024-01-15',
])
assert.deepEqual(repeat('20240103', 'FREQ=WEEKLY;WKST=SU;BYDAY=WE,SU;INTERVAL=2;COUNT=4'), [
  '2024-01-03',
  '2024-01-14',
  '2024-01-17',
  '2024-01-28',
])
assert.deepEqual(repeat('20240131', 'FREQ=MONTHLY;BYMONTHDAY=-1;COUNT=4'), [
  '2024-01-31',
  '2024-02-29',
  '2024-03-31',
  '2024-04-30',
])
assert.deepEqual(repeat('20240108', 'FREQ=MONTHLY;BYDAY=2MO;COUNT=4'), [
  '2024-01-08',
  '2024-02-12',
  '2024-03-11',
  '2024-04-08',
])
assert.deepEqual(repeat('20240126', 'FREQ=MONTHLY;BYDAY=-1FR;COUNT=4'), [
  '2024-01-26',
  '2024-02-23',
  '2024-03-29',
  '2024-04-26',
])
assert.deepEqual(repeat('20240131', 'FREQ=MONTHLY;BYDAY=5WE;COUNT=3'), [
  '2024-01-31',
  '2024-05-29',
  '2024-07-31',
])
assert.deepEqual(repeat('20200229', 'FREQ=YEARLY;COUNT=2;BYMONTH=2;BYMONTHDAY=29'), ['2024-02-29'])
assert.deepEqual(repeat('20240101', 'FREQ=MONTHLY;BYDAY=1FR'), [])
assert.deepEqual(repeat('20240101T120000Z', 'FREQ=DAILY;UNTIL=20240103T115900Z'), [
  '2024-01-01',
  '2024-01-02',
])
assert.equal(input([week, move], null).add.length, 0)
assert.equal(input([event('DTSTART:20240501', '树'.repeat(161))]).reasons['文字过长'], 1)
assert.throws(
  () => input([event('DTSTART:20240501\nDESCRIPTION:' + '林'.repeat(10000) + '\nRRULE:FREQ=DAILY')]),
  /内容过多/,
)
console.log('Weekdays, Sunday week start, monthly ordinals, end of month, leap dates and expansion limits OK')
