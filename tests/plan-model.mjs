import assert from 'node:assert/strict'
import { nextDate, streak, shift, finish, readPlan, days, monday } from '../src/plan-model.js'
const t = { day: '2028-01-31', repeat: '每月' }
const db = { seq: 1, rows: [t] }
finish(db, t)
assert.equal(db.rows[1].day, '2028-02-29')
assert.equal(nextDate(db.rows[1]), '2028-03-31')
finish(db, t)
finish(db, t)
assert.equal(db.rows.length, 2)
assert.equal(shift('2027-12-31', 1), '2028-01-01')
assert.equal(nextDate({ day: '2026-12-25', repeat: '工作日' }), '2026-12-28')
assert.equal(monday('2027-01-03'), '2026-12-28')
assert.equal(days('2027-01-03', '2026-12-28'), 6)
assert.equal(streak({ logs: ['2026-12-31', '2027-01-01'] }, '2027-01-02'), 2)
assert.throws(() => readPlan('{"rows":[{}]}'))
assert.equal(nextDate({ day: '2028-02-29', repeat: '每年' }), '2029-02-28')
const review = { seq: 1, rows: [{ id: 1, day: '2026-12-30', repeat: '间隔复习' }] }
for (let i = 0; i < 7; i++) finish(review, review.rows[i])
assert.equal(review.rows.length, 7)
assert.equal(review.rows[2].day, '2027-01-02')
