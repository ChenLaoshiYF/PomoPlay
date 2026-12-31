import { date, iso, shift, pad, draft, monday, valid, timeValid } from './plan-model.js'
import { clamp } from './common.js'

export function at(time) {
  return timeValid(time) ? 60 * +time.slice(0, 2) + +time.slice(-2) : NaN
}
export const hm = (n) => pad(Math.floor(n / 60)) + ':' + pad(n % 60)
const words = '日一二三四五六'
export function parseQuick(line, day = iso(), minutes = 25) {
  const row = draft(day, 'task', 1, minutes)
  let s = line.trim().replaceAll('：', ':')
  function use(re, handle) {
    s = s.replace(re, (full, ...args) => (handle(...args) === false ? full : ' '))
  }
  use(
    /(?:^|\s)(今天|明天|后天|大后天|周[一二三四五六日天]|下周[一二三四五六日天]|本周[一二三四五六日天])/,
    (k) => {
      const d = iso(),
        n = ['今天', '明天', '后天', '大后天'].indexOf(k)
      if (n >= 0) row.day = shift(d, n)
      else {
        const index = (words.indexOf(k.slice(-1).replace('天', '日')) + 6) % 7
        row.day = shift(monday(d), index + (k.startsWith('下') ? 7 : 0))
        if (k.startsWith('周') && row.day < d) row.day = shift(row.day, 7)
      }
    },
  )
  use(/(?:^|\s)(\d{4})[-/](\d{1,2})[-/](\d{1,2})(?![\d/])/, (y, m, d) => {
    const ds = y + '-' + pad(m) + '-' + pad(d)
    if (!valid(ds)) return false
    row.day = ds
  })
  use(
    /(?:^|\s)(上午|下午|早上|晚上|中午)?\s*(\d{1,2})(?::(\d{2})|点(半)?)(?:\s*[-~至—]\s*(\d{1,2}):(\d{2}))?/,
    (period, h, m, half, h2, m2) => {
      const hours = (h) => +h + (['下午', '晚上', '中午'].includes(period) && +h < 12 ? 12 : 0)
      const time = pad(hours(h)) + ':' + (m || (half ? '30' : '00'))
      const end = h2 ? pad(hours(h2)) + ':' + m2 : ''
      if (!timeValid(time) || (end && end !== '24:00' && (!timeValid(end) || end <= time))) return false
      row.time = time
      row.end = end
    },
  )
  use(/(?:^|\s)#([^\s#]{1,40})/, (tag) => {
    row.tag = tag
  })
  use(/(?:^|\s)(?:!|！)([1-4])/, (n) => {
    row.q = +n - 1
  })
  use(/(?:^|\s)提前\s*(\d{1,4})\s*(分钟|天|小时|分)\s*提醒(?=\s|$)/, (n, unit) => {
    const lead = +n * (unit === '天' ? 1440 : unit === '小时' ? 60 : 1)
    if (!row.time || lead > 10080) return false
    row.rem = true
    row.lead = lead
  })
  use(/(?:^|\s)(\d{1,3})\s*(?:分钟|min\b|m\b)/i, (n) => {
    if (+n < 1 || +n > 120) return false
    row.minutes = +n
  })
  use(/(?:^|\s)(?:[xX×*])(\d{1,2})(?!\d)/, (n) => {
    if (!+n) return false
    row.target = +n
  })
  use(/(?:^|\s)每(?:隔)?(\d{1,3})(天|周|月|年)(?=\s|$)/, (i, period) => {
    if (+i < 1 || +i > 365) return false
    row.repeat = '每' + period
    row.interval = +i
  })
  use(/(?:^|\s)每周([一二三四五六日天、,，]+)(?=\s|$)/, (days) => {
    const a = Array.from(
      new Set([...days.replaceAll('天', '日')].map((d) => '一二三四五六日'.indexOf(d)).filter((i) => i >= 0)),
    ).sort()
    if (!a.length) return false
    row.repeat = '每周'
    row.weekdays = a
    const i = (date(row.day).getDay() + 6) % 7
    row.day = shift(row.day, (a.find((x) => x >= i) ?? a[0] + 7) - i)
  })
  use(/(?:^|\s)(每天|工作日|每周|每月|每年|间隔复习)(?=\s|$)/, (x) => {
    row.repeat = x
  })
  use(/(?:^|\s)提醒(?=\s|$)/, () => {
    if (!row.time) return false
    row.rem = true
  })
  use(/(?:^|\s)(待定|收件箱|无日期)(?=\s|$)/, () => {
    if (row.time || row.repeat !== '不重复') return false
    row.undated = true
  })
  row.title = s.trim().replace(/\s+/g, ' ')
  return row
}
export function range(t) {
  if (!t.time || t.undated) return null
  const start = at(t.time)
  return [start, t.end === '24:00' ? 1440 : t.end ? at(t.end) : Math.min(start + t.minutes * t.target, 1440)]
}
export function overlaps(t, rows) {
  const a = range(t)
  return !a
    ? []
    : rows.filter((o) => {
        if (o.id === t.id || o.day !== t.day || o.done || o.trash || o.undated || o.kind !== 'task')
          return false
        const b = range(o)
        return b && a[0] < b[1] && b[0] < a[1]
      })
}
// Only schedule untimed, unfinished tasks. Work in a preview so the user
// can see conflicts and the exact new intervals before committing.
export function arrange(rows, day, from = '09:00', to = '18:00', rest = 5, queue = []) {
  let start = at(from)
  const limit = at(to)
  if (!valid(day) || !(limit > start) || !Number.isInteger(rest) || rest < 0 || rest > 120)
    throw Error('检查排程时段和间隔')
  const source = rows.filter((x) => !x.trash && !x.undated && !x.done && x.day === day && x.kind === 'task')
  const fixed = source
    .filter((t) => t.time)
    .map(range)
    .sort((a, b) => a[0] - b[0])
  const order = (t) => (queue.indexOf(t.id) < 0 ? 1e8 : queue.indexOf(t.id))
  const choices = source.filter((t) => !t.time).sort((a, b) => order(a) - order(b) || a.q - b.q)
  const plan = [],
    waiting = []
  for (const t of choices) {
    const size = t.minutes * t.target + (t.target - 1) * rest
    let left = start
    for (const [a, b] of fixed) if (left + size > a && left < b) left = b + rest
    if (left + size > limit) {
      waiting.push(t)
      continue
    }
    plan.push({ id: t.id, title: t.title, time: hm(left), end: hm(left + size) })
    start = left + size + rest
  }
  return { plan, waiting }
}
export function scheduleDue(t) {
  if (t.undated || !t.time || !t.rem || t.done || t.trash) return Infinity
  return new Date(t.day + 'T' + t.time).getTime() - clamp(t.lead || 0, 0, 10080) * 60000
}
export function exportCalendar(rows, now = new Date()) {
  const clean = (s) =>
    String(s || '')
      .replaceAll('\\', '\\\\')
      .replace(/\r\n?|\n/g, '\\n')
      .replace(/[,;]/g, (c) => '\\' + c)
  const compact = (s) => s.replaceAll('-', '')
  const dt = (day, time) => compact(day) + 'T' + time.replace(':', '') + '00'
  const v = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'CALSCALE:GREGORIAN', 'PRODID:-//PomoPlay//Planner 0.7//ZH']
  const utc = now.toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z'
  for (const t of rows.filter((x) => !x.trash && !x.undated && x.kind === 'task')) {
    v.push(
      'BEGIN:VEVENT',
      'UID:pomo-' +
        t.id +
        '-' +
        (Number.isSafeInteger(t.created) ? t.created : compact(t.day)) +
        '@pomoplay.invalid',
      'DTSTAMP:' + utc,
      'SUMMARY:' + clean(t.title),
    )
    if (t.time) {
      const end = range(t)[1]
      v.push(
        'DTSTART:' + dt(t.day, t.time),
        'DTEND:' + dt(end >= 1440 ? shift(t.day, 1) : t.day, hm(end % 1440)),
      )
    } else v.push('DTSTART;VALUE=DATE:' + compact(t.day), 'DTEND;VALUE=DATE:' + compact(shift(t.day, 1)))
    if (t.body) v.push('DESCRIPTION:' + clean(t.body))
    if (t.tag) v.push('CATEGORIES:' + clean(t.tag))
    if (t.time && t.rem)
      v.push(
        'BEGIN:VALARM',
        'ACTION:DISPLAY',
        'DESCRIPTION:' + clean(t.title),
        'TRIGGER:-PT' + (t.lead || 0) + 'M',
        'END:VALARM',
      )
    v.push('END:VEVENT')
  }
  v.push('END:VCALENDAR')
  const encoder = new TextEncoder()
  return (
    v
      .map((line) => {
        let count = 0,
          out = ''
        for (const ch of line) {
          const len = encoder.encode(ch).length
          if (count + len > 75) {
            out += '\r\n '
            count = 1
          }
          count += len
          out += ch
        }
        return out
      })
      .join('\r\n') + '\r\n'
  )
}
export { importCalendar } from './calendar-import.js'
