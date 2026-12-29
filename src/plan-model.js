export const pad = (n) => String(n).padStart(2, '0')
export const iso = (d = new Date()) => [d.getFullYear(), pad(d.getMonth() + 1), pad(d.getDate())].join('-')
export const date = (s) => new Date(s + 'T12:00:00')
export function shift(s, n, months = 0) {
  const d = date(s),
    day = d.getDate()
  if (months) {
    d.setDate(1)
    d.setMonth(d.getMonth() + months)
    d.setDate(Math.min(day, new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate()))
  }
  d.setDate(d.getDate() + n)
  return iso(d)
}
export const monday = (s) => shift(s, -((date(s).getDay() + 6) % 7))
export const days = (a, b) => Math.round((date(a) - date(b)) / 86400000)
// Days between successive reviews, measured from each scheduled date.
export const reviews = [1, 2, 4, 7, 15, 30]
export function nextDate(t) {
  if (t.repeat === '间隔复习') return shift(t.day, reviews[t.round || 0])
  let s = shift(t.day, t.repeat === '每周' ? 7 : 1)
  if (t.repeat === '工作日') while ([0, 6].includes(date(s).getDay())) s = shift(s, 1)
  if (t.repeat === '每月' || t.repeat === '每年') {
    s = shift(t.day, 0, t.repeat === '每年' ? 12 : 1)
    s =
      s.slice(0, 8) +
      pad(Math.min(t.anchor || +t.day.slice(-2), new Date(+s.slice(0, 4), +s.slice(5, 7), 0).getDate()))
  }
  return s
}
export function finish(db, t, now = iso()) {
  t.done = t.done ? '' : now
  if (!t.done || !t.repeat || t.repeat === '不重复' || t.next) return
  if (t.repeat === '间隔复习' && t.round >= reviews.length) return
  const copy = {
    ...t,
    id: ++db.seq,
    day: nextDate(t),
    done: '',
    checks: [],
    alerted: false,
    anchor: t.anchor || +t.day.slice(-2),
  }
  if (t.repeat === '间隔复习') copy.round = (t.round || 0) + 1
  t.next = copy.id
  db.rows.push(copy)
}
export function streak(row, day = iso()) {
  const set = new Set(row.logs)
  let d = set.has(day) ? day : shift(day, -1),
    n = 0
  while (set.has(d)) {
    n++
    d = shift(d, -1)
  }
  return n
}
export function readPlan(text) {
  const db = JSON.parse(text)
  if (
    !db ||
    !Number.isSafeInteger(db.seq) ||
    db.seq < 0 ||
    !Array.isArray(db.rows) ||
    !Array.isArray(db.focus)
  )
    throw Error()
  const ids = new Set()
  for (const t of db.rows) {
    if (
      !t ||
      !Number.isSafeInteger(t.id) ||
      t.id <= 0 ||
      t.id > db.seq ||
      ids.has(t.id) ||
      !['task', 'goal', 'habit', 'note', 'count'].includes(t.kind) ||
      typeof t.title !== 'string' ||
      !valid(t.day) ||
      ![0, 1, 2, 3].includes(t.q) ||
      !Array.isArray(t.logs) ||
      !Array.isArray(t.checks) ||
      !Array.isArray(t.steps) ||
      !t.steps.every((s) => typeof s === 'string') ||
      !t.logs.every(valid) ||
      !Number.isInteger(t.minutes) ||
      t.minutes < 1 ||
      t.minutes > 120 ||
      !Number.isInteger(t.target) ||
      t.target < 1 ||
      t.target > 9999
    )
      throw Error()
    for (const k of ['tag', 'body', 'time', 'end', 'mood', 'repeat', 'done'])
      if (typeof t[k] !== 'string') throw Error()
    if (t.anchor !== undefined && (!Number.isInteger(t.anchor) || t.anchor < 1 || t.anchor > 31))
      throw Error()
    if (t.round !== undefined && (!Number.isInteger(t.round) || t.round < 0 || t.round > reviews.length))
      throw Error()
    ids.add(t.id)
  }
  for (const f of db.focus)
    if (
      !valid(f.day) ||
      !Number.isInteger(f.minutes) ||
      f.minutes < 1 ||
      f.minutes > 120 ||
      !Number.isInteger(f.id)
    )
      throw Error()
  if (![0, 1, 2].includes(db.skin)) db.skin = 0
  return db
}
function valid(s) {
  return typeof s === 'string' && /^\d{4}-\d\d-\d\d$/.test(s) && iso(date(s)) === s
}
