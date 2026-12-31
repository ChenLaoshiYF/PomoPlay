import assert from 'node:assert/strict'
import { period, publicSummary } from '../src/notebook/period.js'
const db = {
  rows: [
    { kind: 'task', title: 'private 1', day: '2024-03-01', done: '2024-02-29' },
    { kind: 'task', trash: '2024-03-02', done: '2024-02-29' },
  ],
  focus: ['2023-12-31', '2024-01-01', '2024-02-29', '2024-03-01', '2024-03-04', '2025-01-01'].map(
    (day, i) => ({
      day,
      time: '12:30',
      id: 77,
      title: 'private 2',
      tag: 'private 3',
      minutes: 25,
      seconds: i === 2 ? 29 : 1500,
      kind: i === 2 ? 'forward' : 'focus',
    }),
  ),
  breaks: [{ day: '2024-02-29', minutes: 5 }],
}
const reports = [0, 1, 2, 3].map((mode) => period(db, '2024-02-29', mode))
assert.deepEqual(
  reports.map((r) => r.series.length),
  [24, 7, 29, 12],
)
assert.deepEqual(
  reports.map((r) => r.records.length),
  [1, 2, 1, 4],
)
assert.ok(reports.every((r) => Math.abs(r.total - r.series.reduce((s, x) => s + x.minutes, 0)) < 1e-7))
assert.deepEqual(
  reports.map((r) => r.rounds),
  [0, 1, 0, 3],
)
assert.deepEqual(
  reports.map((r) => r.due.length),
  [0, 1, 0, 1],
)
assert.equal(reports[0].series[12].minutes, 29 / 60)
for (const r of reports) {
  const p = publicSummary(r)
  assert.equal(p.breathing, 5)
  assert.equal(p.count, 1)
  assert.equal(JSON.stringify(p).includes('private'), false)
}
assert.equal(publicSummary(reports[2]).last, '2024-02-29')
assert.equal(publicSummary(period(db, '2023-12-31', 1)).last, '2023-12-31')
console.log('Period boundaries, seconds, leap years and private fields verified')

const continuous = period(db, '2024-02-29', 1, true)
assert.equal(continuous.start, '2024-02-23')
assert.equal(continuous.end, '2024-03-01')
assert.equal(continuous.records.length, 1)
assert.equal(continuous.series[6].minutes, 29 / 60)
assert.equal(period(db, '2024-01-01', 1, true).records.length, 2)
