// RFC 5545 import for a local, minute-resolution task list. Only read data
// properties. Never fetch a calendar URL, attachment, participant or alarm.
import { draft, iso, valid, pad, date, shift, days, timeValid } from './plan-model.js'

const week = ['MO', 'TU', 'WE', 'TH', 'FR', 'SA', 'SU']
const clean = (s) => String(s || '').replace(/\\([\\nN,;])/g, (_, c) => (c.toLowerCase() === 'n' ? '\n' : c))
const local = (a) => ({ day: iso(a), time: pad(a.getHours()) + ':' + pad(a.getMinutes()), ms: a.getTime() })
function fields(text) {
  const lines = text
    .replace(/^\uFEFF/, '')
    .replace(/\r\n?/g, '\n')
    .replace(/\n[ \t]/g, '')
    .split('\n')
  if (!lines.some((l) => /^BEGIN:VCALENDAR$/i.test(l)) || !lines.some((l) => /^END:VCALENDAR$/i.test(l)))
    throw Error('需要完整的 iCalendar 文件')
  const events = []
  let event,
    alarm,
    cancel = false,
    level = 0
  for (const line of lines) {
    if (/^METHOD:CANCEL$/i.test(line) && !event) cancel = true
    if (/^BEGIN:VEVENT$/i.test(line)) {
      event = { fields: new Map(), except: [], alarms: [] }
      alarm = null
      level = 0
      continue
    }
    if (!event) continue
    if (/^END:VEVENT$/i.test(line)) {
      events.push(event)
      event = null
      if (events.length > 2500) throw Error('事件超过 2500 个，请按月份分批导入')
      continue
    }
    if (/^BEGIN:VALARM$/i.test(line)) {
      alarm = new Map()
      continue
    }
    if (/^END:VALARM$/i.test(line)) {
      if (alarm) event.alarms.push(alarm)
      alarm = null
      continue
    }
    if (/^BEGIN:/i.test(line)) {
      level++
      continue
    }
    if (/^END:/i.test(line)) {
      level = Math.max(0, level - 1)
      continue
    }
    if (level) continue
    const i = line.indexOf(':')
    if (i < 1) continue
    const head = line.slice(0, i),
      value = line.slice(i + 1)
    const name = head.split(';')[0].toUpperCase()
    const zone = head.match(/;TZID=(?:"([^"]+)"|([^;]+))/i)
    const prop = { value, zone: zone?.[1] || zone?.[2] || '', head }
    if (name === 'EXDATE') {
      event.except.push(prop)
      continue
    }
    if (name === 'RRULE' && event.fields.has(name)) event.invalid = true
    ;(alarm || event.fields).set(name, prop)
  }
  if (event) throw Error('日历中有未结束的事件')
  if (cancel) throw Error('这是取消日程的通知，没有导入任务')
  return events
}
function localParts(property) {
  if (!property) return
  const m = property.value.match(/^(\d{4})(\d\d)(\d\d)(?:T(\d\d)(\d\d)(?:([0-5]\d))?(Z)?)?$/i)
  if (!m) return
  const day = m[1] + '-' + m[2] + '-' + m[3],
    time = m[4] ? m[4] + ':' + m[5] : ''
  if (!valid(day) || day < '1900-01-01' || (time && !timeValid(time)) || (m[7] && property.zone)) return
  return { day, time, zone: m[7] ? 'UTC' : property.zone || '' }
}
// Use the OS time-zone database. Check the neighbouring offsets around a
// transition, choose the first occurrence of an ambiguous wall-clock minute,
// and flag a missing local minute instead of shifting the appointment.
function convertTime() {
  const zones = new Map()
  return ({ day, time, zone }) => {
    if (!time) return { day, time: '', ms: date(day).getTime() }
    const text = day + 'T' + time
    if (!zone) {
      const result = local(new Date(text))
      if (result.time !== time || result.day !== day) return
      return result
    }
    const target = Date.parse(text + 'Z')
    if (zone === 'UTC') return local(new Date(target))
    let fmt = zones.get(zone)
    if (fmt === false) return
    if (!fmt)
      try {
        if (zones.size >= 80 || zone.length > 120) return
        fmt = new Intl.DateTimeFormat('en-GB', {
          timeZone: zone,
          year: 'numeric',
          month: '2-digit',
          day: '2-digit',
          hour: '2-digit',
          minute: '2-digit',
          hourCycle: 'h23',
        })
        zones.set(zone, fmt)
      } catch {
        zones.set(zone, false)
        return
      }
    function wall(ms) {
      const pieces = {}
      for (const p of fmt.formatToParts(ms)) if (p.type !== 'literal') pieces[p.type] = Number(p.value)
      return Date.UTC(pieces.year, pieces.month - 1, pieces.day, pieces.hour % 24, pieces.minute)
    }
    const candidates = new Set()
    for (const delta of [-86400000, 0, 86400000]) {
      const probe = target + delta
      candidates.add(target + probe - wall(probe))
    }
    for (const ms of [...candidates].sort((a, b) => a - b))
      if (wall(ms) === target) return local(new Date(ms))
  }
}
function duration(value) {
  const match = value?.match(
    /^P(?:(\d{1,3})W|(?:(\d{1,4})D)?(?:T(?:(\d{1,4})H)?(?:(\d{1,6})M)?(?:(\d{1,4})S)?)?)$/i,
  )
  if (!match || !match.slice(1).some((x) => x !== undefined)) return
  return (
    (+match[1] || 0) * 10080 +
    (+match[2] || 0) * 1440 +
    (+match[3] || 0) * 60 +
    (+match[4] || 0) +
    Math.ceil((+match[5] || 0) / 60)
  )
}
function reminder(alarms) {
  for (const a of alarms) {
    const t = a.get('TRIGGER')
    if (a.get('ACTION')?.value.toUpperCase() !== 'DISPLAY' || !t || /;RELATED=END/i.test(t.head)) continue
    const minutes = duration(t.value.replace(/^-/, ''))
    if (minutes >= 0 && minutes <= 10080 && (!minutes || t.value.startsWith('-'))) return minutes
  }
}
// Materialise only the selected local interval. No infinite rule is stored
// as a "repeat on completion" task. Unsupported rules are counted explicitly.
// Compile a calendar rule once. COUNT applies before EXDATE. Derive the
// ordinal arithmetically for frequent rules, cache it by month otherwise.
function recurrence(text, start) {
  const rule = Object.create(null),
    known = ['FREQ', 'INTERVAL', 'BYDAY', 'BYMONTHDAY', 'COUNT', 'UNTIL', 'WKST', 'BYMONTH']
  for (const part of text.toUpperCase().split(';')) {
    const [key, value, ...extra] = part.split('=')
    if (extra.length || !known.includes(key) || !value || rule[key]) return null
    rule[key] = value
  }
  const {
    FREQ: f,
    INTERVAL: g = '1',
    BYDAY: list,
    COUNT: c,
    UNTIL: last,
    WKST: ws = 'MO',
    BYMONTHDAY: md,
    BYMONTH: mon,
  } = rule
  if (
    !['DAILY', 'WEEKLY', 'MONTHLY', 'YEARLY'].includes(f) ||
    !/^[1-9]\d{0,3}$/.test(g) ||
    !week.includes(ws) ||
    (last && c) ||
    (c && !/^[1-9]\d{0,5}$/.test(c))
  )
    return null
  const until = last && localParts({ value: last, zone: last.endsWith('Z') ? '' : start.zone })
  if ((last && !until) || (list && md)) return null
  const first = date(start.day),
    interval = +g,
    limit = c ? +c : Infinity
  const wd = (first.getDay() + 6) % 7
  if (f === 'DAILY' || f === 'WEEKLY') {
    if (md || mon || list?.length > 30) return null
    const selected = new Set(
      list?.split(',').map((d) => week.indexOf(d)) || (f === 'DAILY' ? [0, 1, 2, 3, 4, 5, 6] : [wd]),
    )
    if (!selected.has(wd) || selected.has(-1)) return null
    // Seven selected intervals always bring a daily series to the same
    // weekday. With a Sunday week start the first partial week changes.
    const offset = (wd - week.indexOf(ws) + 7) % 7
    const unit = f === 'DAILY' ? interval : 7 * interval
    const allowed = Array.from({ length: 7 }, (_, i) => i).filter((i) =>
      selected.has((wd + (f === 'DAILY' ? i * interval : i - offset) + 7) % 7),
    )
    const skip = f === 'DAILY' ? 0 : allowed.filter((i) => i < offset).length
    return {
      until,
      occurs(day) {
        if (day < start.day) return false
        const d = days(day, start.day)
        const n = f === 'DAILY' ? d / interval : d + offset
        if (!Number.isInteger(n)) return false
        const cycle = f === 'DAILY' ? 7 : unit
        const which = allowed.indexOf(n % cycle)
        return which !== -1 && Math.floor(n / cycle) * allowed.length + which - skip < limit
      },
    }
  }
  // Monthly dates (including the last day), ordinal weekdays, and annual
  // dates in the start month. Refuse a combination we cannot reproduce.
  if (mon && (f !== 'YEARLY' || !/^(?:[1-9]|1[012])$/.test(mon) || +mon !== first.getMonth() + 1)) return null
  if ((f === 'YEARLY' && !mon && (list || md)) || (md && (!/^-?[1-9]\d?$/.test(md) || Math.abs(+md) > 31)))
    return null
  const weekday = list && list.match(/^([+-]?[1-5])(MO|TU|WE|TH|FR|SA|SU)$/)
  if (list && !weekday) return null
  const step = (f === 'YEARLY' ? 12 : 1) * interval
  const startMonth = first.getFullYear() * 12 + first.getMonth()
  function match(m) {
    const y = Math.floor(m / 12),
      month = m % 12
    const last = new Date(y, month + 1, 0).getDate()
    let n = md ? +md : first.getDate()
    if (weekday) {
      const ordinal = +weekday[1],
        target = week.indexOf(weekday[2])
      const ref = ordinal > 0 ? 1 : last
      const diff = target - ((new Date(y, month, ref).getDay() + 6) % 7)
      n = ref + (ordinal > 0 ? ((diff + 7) % 7) + 7 * (ordinal - 1) : ((diff - 7) % 7) + 7 * (ordinal + 1))
    } else if (n < 0) n = last + 1 + n
    return n >= 1 && n <= last ? n : 0
  }
  if (match(startMonth) !== first.getDate()) return null
  let month = startMonth,
    count = 0
  return {
    until,
    occurs(day) {
      if (day < start.day) return false
      const m = +day.slice(0, 4) * 12 + +day.slice(5, 7) - 1
      if ((m - startMonth) % step || +day.slice(-2) !== match(m)) return false
      if (c) {
        while (month < m && count < limit) {
          if (match(month)) count++
          month += step
        }
      }
      return count < limit
    },
  }
}

export function importCalendar(text, rows, minutes = 25, span = null) {
  if (typeof text !== 'string' || text.length > 2e6) throw Error('日历过大，请分批导入')
  if (
    span &&
    (span.start < '1900-01-01' ||
      span.end > '9999-12-30' ||
      !valid(span.start) ||
      !valid(span.end) ||
      span.end < span.start ||
      days(span.end, span.start) > 366)
  )
    throw Error('重复日程的展开范围应在一年以内')
  const events = fields(text)
  const convert = convertTime()
  const add = [],
    seen = new Set(
      rows
        .filter((x) => x.kind === 'task' && !x.trash && !x.undated)
        .map((x) => x.day + ' ' + x.time + ' ' + x.title),
    )
  const reasons = {},
    overrides = new Map()
  let repeated = 0,
    withZone = 0,
    skipped = 0,
    omittedAlarms = 0,
    work = 0,
    chars = 0
  function skip(reason) {
    reasons[reason] = (reasons[reason] || 0) + 1
    skipped++
  }
  for (const event of events) {
    const id = event.fields.get('UID')?.value
    const r = localParts(event.fields.get('RECURRENCE-ID'))
    if (id && r) {
      if (!overrides.has(id)) overrides.set(id, new Set())
      overrides.get(id).add(r.day)
    }
  }
  for (const event of events) {
    const f = event.fields
    const value = (k) => f.get(k)?.value || ''
    if (value('STATUS').toUpperCase() === 'CANCELLED') {
      skip('已取消')
      continue
    }
    const start = localParts(f.get('DTSTART'))
    const end = localParts(f.get('DTEND'))
    const title = clean(value('SUMMARY')).trim()
    const body = clean(value('DESCRIPTION')),
      tag = clean(value('CATEGORIES')) || '日历'
    if (title.length > 160 || tag.length > 40 || body.length > 20000) {
      skip('文字过长')
      continue
    }
    if (
      !title ||
      !start ||
      (f.has('DTEND') && !end) ||
      (f.has('DTEND') && f.has('DURATION')) ||
      (end && !!start.time !== !!end.time)
    ) {
      skip('信息不全')
      continue
    }
    const lead = reminder(event.alarms),
      d0 = convert(start),
      e0 = end && convert(end)
    if (!d0 || (end && !e0)) {
      skip('时区或本地时间无效')
      continue
    }
    const length = end
      ? start.time
        ? (e0.ms - d0.ms) / 60000
        : days(end.day, start.day) * 1440
      : duration(value('DURATION'))
    if ((end || f.has('DURATION')) && !(length > 0)) {
      skip('时长无效')
      continue
    }
    if ((!start.time && length && length !== 1440) || (start.time && length > 1440)) {
      skip('跨日')
      continue
    }
    const repeat = value('RRULE')
    if (
      (f.has('RRULE') && !repeat) ||
      event.invalid ||
      f.has('RDATE') ||
      f.has('EXRULE') ||
      (repeat && !span)
    ) {
      skip('未展开的重复日程')
      continue
    }
    const { occurs, until } = (repeat && recurrence(repeat, start)) || {}
    const untilInstant = until?.time ? convert(until) : null
    if (repeat && (!occurs || (until?.time && !untilInstant))) {
      skip('不支持的重复规则')
      continue
    }
    const except = new Set(repeat ? overrides.get(value('UID')) : [])
    for (const x of event.except) {
      for (const v of x.value.split(',')) {
        const d = localParts({ value: v, zone: x.zone })
        if (d) {
          if (d.zone === start.zone || !d.time) except.add(d.day)
          else except.add(convert(d)?.ms)
        }
      }
    }
    if (f.has('RECURRENCE-ID') && (!span || d0.day < span.start || d0.day > span.end)) {
      skip('区间外的重复变更')
      continue
    }
    const first = repeat ? shift(span.start, -1) : start.day,
      last = repeat ? shift(span.end, 1) : start.day
    let matched = false
    for (let day = first; day.length === 10 && day <= last; day = shift(day, 1)) {
      if (++work > 150000) throw Error('重复日程太多，请缩短展开范围')
      if ((repeat && !occurs(day)) || except.has(day)) continue
      const d = day === start.day ? d0 : convert({ ...start, day })
      if (!d) {
        skip('本地时间不存在')
        continue
      }
      if (
        except.has(d.ms) ||
        (repeat && (d.day < span.start || d.day > span.end)) ||
        (until && (untilInstant ? d.ms > untilInstant.ms : day > until.day))
      )
        continue
      matched = true
      const key = d.day + ' ' + d.time + ' ' + title
      if (seen.has(key)) {
        skip('重复')
        continue
      }
      const e = length && d.time ? local(new Date(d.ms + length * 60000)) : null
      const midnight = !!e && e.time === '00:00' && e.day === shift(d.day, 1)
      if (e && !midnight && (e.day !== d.day || e.time <= d.time)) {
        skip('跨日或时区切换')
        continue
      }
      if (add.length >= 1500) throw Error('超过 1500 项，请缩短展开范围或分批导入')
      chars += title.length + tag.length + body.length
      if (chars > 1500000) throw Error('展开后的日历内容过多，请缩短范围')
      if (event.alarms.length && (!d.time || lead == null)) omittedAlarms++
      seen.add(key)
      add.push({
        ...draft(d.day, 'task', 1, minutes),
        time: d.time,
        title,
        tag,
        body,
        end: midnight ? '24:00' : e?.time || '',
        rem: !!d.time && lead != null,
        lead: d.time ? lead || 0 : 0,
      })
      if (repeat) repeated++
      if (start.zone) withZone++
    }
    if (repeat && !matched) skip('区间外或例外日期')
  }
  return { add, skipped, reasons, withZone, repeated, omittedAlarms }
}
