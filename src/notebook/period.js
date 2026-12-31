import { days, shift, monday } from '../plan-model.js'
import { minutes, tally } from '../workbook.js'

// A half-open local date interval is shared by the dashboard, print and CSV.
// Build each bucket once, including leap days and the end of an ISO week.
export function period(db, day, mode, trailing = false) {
  const start = [
    day,
    trailing ? shift(day, -6) : monday(day),
    day.slice(0, 8) + '01',
    day.slice(0, 4) + '-01-01',
  ][mode]
  const n = [1, 7, days(shift(start, 0, 1), start), 12][mode]
  const end = mode === 3 ? shift(start, 0, 12) : shift(start, n)
  const inside = (s) => s >= start && s < end
  const records = db.focus.filter((f) => inside(f.day)),
    rest = db.breaks.filter((f) => inside(f.day))
  const tasks = db.rows.filter((t) => t.kind === 'task' && !t.trash)
  const done = tasks.filter((t) => inside(t.done)),
    due = tasks.filter((t) => !t.undated && inside(t.day))
  const series = Array.from({ length: mode ? n : 24 }, (_, i) => {
    const d = mode === 3 ? shift(start, 0, i).slice(0, 7) : mode ? shift(start, i) : start
    return { x: mode === 3 ? i + 1 : mode ? +d.slice(-2) : i, minutes: 0, d }
  })
  const indices = new Map(series.map(({ d }, i) => [d, i]))
  for (const f of records) {
    const i = mode ? indices.get(f.day.slice(0, mode === 3 ? 7 : 10)) : +(f.time || '00').slice(0, 2)
    if (series[i]) series[i].minutes += minutes([f])
  }
  const total = minutes(records),
    rounds = tally(records)
  const breathing = minutes(rest) + records.reduce((v, f) => v + (f.breakMinutes || 0), 0)
  return { mode, start, end, n, series, records, rest, done, due, total, rounds, breathing }
}
// Keep this boundary free of free-form text, dates excepted. An imported
// record may include a title, private note, attached photo or custom tag.
export function publicSummary({ mode, start, end, series, done, total, rounds, breathing }) {
  return {
    mode,
    start,
    last: shift(end, -1),
    series: series.map((b) => ({ x: b.x, value: b.minutes })),
    count: done.length,
    total,
    rounds,
    breathing,
  }
}
