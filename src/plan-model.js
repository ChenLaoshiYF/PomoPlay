import { skins } from './skins.js'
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
export const repeats = ['不重复', '每天', '工作日', '每周', '每月', '每年', '间隔复习']
export const kinds = ['task', 'goal', 'habit', 'note', 'count']
export function draft(day = iso(), kind = 'task', q = 0, minutes = 25) {
  return {
    id: 0,
    kind,
    q,
    day,
    undated: false,
    title: '',
    body: '',
    time: '',
    end: '',
    repeat: '不重复',
    tag: '',
    logs: [],
    steps: [],
    checks: [],
    mood: '',
    done: '',
    target: kind === 'habit' ? 21 : 1,
    minutes,
    interval: 1,
    weekdays: [],
    until: '',
    lead: 0,
  }
}
export function nextDate(t) {
  const frequency = Math.max(1, Math.min(365, t.interval || 1))
  if (t.repeat === '间隔复习') return reviews[t.round || 0] ? shift(t.day, reviews[t.round || 0]) : null
  if (t.repeat === '工作日') {
    let s = t.day
    for (let n = 0; n < frequency; n++) {
      do {
        s = shift(s, 1)
      } while ([0, 6].includes(date(s).getDay()))
    }
    return s
  }
  if (t.repeat === '每周') {
    if (!t.weekdays?.length) return shift(t.day, 7 * frequency)
    const wd = (date(t.day).getDay() + 6) % 7
    const days = [...new Set(t.weekdays)].sort((a, b) => a - b)
    const next = days.find((i) => i > wd)
    return shift(t.day, (next ?? days[0] + 7 * frequency) - wd)
  }
  if (t.repeat === '每月' || t.repeat === '每年') {
    const m = shift(t.day, 0, (t.repeat === '每年' ? 12 : 1) * frequency)
    return (
      m.slice(0, 8) +
      pad(Math.min(t.anchor || +t.day.slice(-2), new Date(+m.slice(0, 4), +m.slice(5, 7), 0).getDate()))
    )
  }
  return shift(t.day, frequency)
}
export function finish(db, t, now = iso()) {
  t.done = t.done ? '' : now
  if (!t.done || t.undated || !t.repeat || t.repeat === '不重复' || t.next) return
  const next = nextDate(t)
  if (!next || !valid(next) || next <= t.day || (t.until && next > t.until)) return
  t.series = t.series || t.id
  const copy = {
    ...t,
    id: ++db.seq,
    day: next,
    done: '',
    checks: [],
    steps: [...(t.steps || [])],
    logs: [],
    alerted: false,
    anchor: t.anchor || +t.day.slice(-2),
    created: Date.now(),
  }
  if (t.repeat === '间隔复习') copy.round = (t.round || 0) + 1
  t.next = copy.id
  db.rows.push(copy)
  return copy
}
export function family(db, t, scope = 'one') {
  if (scope === 'one') return [t]
  const ids = new Set([t.id])
  const series = t.series || t.id
  // Old backups only stored a forward link. Reconstruct the connected series.
  let added = true
  while (added) {
    added = false
    for (const r of db.rows)
      if (ids.has(r.id) || ids.has(r.next) || r.series === series) {
        for (const id of [r.next, r.id])
          if (id && !ids.has(id)) {
            ids.add(id)
            added = true
          }
      }
  }
  return db.rows.filter((r) => ids.has(r.id) && (scope === 'all' || r.day >= t.day))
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
      !kinds.includes(t.kind) ||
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
    if (!repeats.includes(t.repeat) || (t.done && !valid(t.done)) || (t.until && !valid(t.until)))
      throw Error('日期或重复无效')
    if ((t.time && !timeValid(t.time)) || (t.end && t.end !== '24:00' && !timeValid(t.end)))
      throw Error('时间无效')
    if (
      t.weekdays !== undefined &&
      (!Array.isArray(t.weekdays) || !t.weekdays.every((n) => Number.isInteger(n) && n >= 0 && n < 7))
    )
      throw Error('星期无效')
    if (t.interval !== undefined && (!Number.isInteger(t.interval) || t.interval < 1 || t.interval > 365))
      throw Error('重复间隔无效')
    if (!t.checks.every((n) => Number.isInteger(n) && n >= 0 && n < t.steps.length)) throw Error('子任务无效')
    for (const k of ['series', 'goal', 'next', 'lead', 'milestone'])
      if (t[k] != null && (!Number.isSafeInteger(t[k]) || t[k] < 0)) throw Error('数值无效')
    for (const k of ['trash', 'rem', 'alerted', 'undated'])
      if (t[k] != null && typeof t[k] !== 'boolean') throw Error('任务状态无效')
    if (t.created != null && (!Number.isSafeInteger(t.created) || t.created < 0)) throw Error('创建时间无效')
    if (t.undated && (t.kind !== 'task' || t.time || t.end || t.rem || t.repeat !== '不重复'))
      throw Error('未安排日期的任务含有时段')
    if (t.lead > 10080) throw Error('提醒时间过长')
    if (t.end && (!t.time || t.end <= t.time)) throw Error('结束时间无效')
    if (
      t.photo != null &&
      (typeof t.photo !== 'string' || !/^data:image\/(jpeg|webp|png);base64,[A-Za-z0-9+/=]+$/.test(t.photo))
    )
      throw Error('图片格式无效')
    for (const k of ['toy', 'scene', 'sound', 'icon', 'createdAt', 'link'])
      if (t[k] != null && typeof t[k] !== 'string') throw Error('字段无效')
    ids.add(t.id)
  }
  for (const f of db.focus)
    if (
      !valid(f.day) ||
      !Number.isInteger(f.minutes) ||
      f.minutes < 1 ||
      (f.minutes > 1440 && f.kind !== 'forward') ||
      f.minutes > 1e6 ||
      (f.seconds != null && (!Number.isSafeInteger(f.seconds) || f.seconds < 1 || f.seconds > 60000000)) ||
      (f.time && !timeValid(f.time)) ||
      (f.kind != null && !['pomodoro', 'forward'].includes(f.kind)) ||
      (f.breakMinutes != null &&
        (!Number.isInteger(f.breakMinutes) || f.breakMinutes < 0 || f.breakMinutes > 120)) ||
      (f.count != null && (!Number.isInteger(f.count) || f.count < 1 || f.count > 99)) ||
      (f.title != null && typeof f.title !== 'string') ||
      (f.interruptions != null && (!Number.isSafeInteger(f.interruptions) || f.interruptions < 0)) ||
      !Number.isSafeInteger(f.id) ||
      f.id < 0
    )
      throw Error()
  if (db.legacyTotals != null) {
    const { day, rounds, total } = db.legacyTotals
    if (!valid(day) || !Number.isSafeInteger(rounds) || rounds < 0 || !Number.isFinite(total) || total < 0)
      throw Error('旧版专注合计无效')
  }
  if (!Number.isInteger(db.skin) || !skins[db.skin]) db.skin = 0
  return db
}
export const timeValid = (s) => typeof s === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(s)
export function valid(s) {
  return typeof s === 'string' && /^\d{4}-\d\d-\d\d$/.test(s) && iso(date(s)) === s
}
