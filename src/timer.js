import { clamp } from './common.js'
import { iso } from './plan-model.js'

export const phases = ['专注', '短休', '长休']
export const minutesIn = (n) => Number.isInteger(n) && n >= 1 && n <= 120
const minute = 60000
const finiteTime = (x) => Number.isFinite(x) && x >= 0 && x <= 8640000000000000
const validInt = (x, max = 1e9) => Number.isInteger(x) && x >= 0 && x <= max
export function format(ms) {
  const s = Math.ceil(Math.max(ms, 0) / 1000)
  const pad = (v) => String(v).padStart(2, '0')
  return (
    (s > 7200 ? pad(Math.floor(s / 3600)) + ':' : '') +
    pad(s > 7200 ? Math.floor(s / 60) % 60 : Math.floor(s / 60)) +
    ':' +
    pad(s % 60)
  )
}
export function initialClock(t) {
  return {
    dur: [25, 5, 15],
    mode: 0,
    kind: 'pomodoro',
    left: 25 * minute,
    until: 0,
    started: 0,
    rounds: 0,
    total: 0,
    cycle: 0,
    every: 4,
    pending: null,
    task: 0,
    custom: 0,
    day: iso(new Date(t)),
    breakAuto: false,
    token: 0,
    topic: '',
    breakToy: '',
    runAt: 0,
    paused: 0,
    interruptions: 0,
    elapsed: 0,
    since: 0,
  }
}
export function restoreClock(raw, t) {
  const s = initialClock(t)
  if (!raw) return s
  const d = raw.dur
  if (!Array.isArray(d) || d.length !== 3 || !d.every(minutesIn) || !validInt(raw.mode, 2))
    throw Error('无效的时钟设置')
  for (const k of ['until', 'runAt', 'started', 'since', 'left', 'paused', 'elapsed'])
    if (raw[k] != null && !finiteTime(raw[k])) throw Error('无效的计时时间')
  Object.assign(s, { dur: [...d], mode: raw.mode })
  for (const k of [
    'until',
    'started',
    'runAt',
    'since',
    'paused',
    'elapsed',
    'token',
    'rounds',
    'cycle',
    'task',
    'interruptions',
  ])
    if (validInt(raw[k], Number.MAX_SAFE_INTEGER)) s[k] = raw[k]
  if (Number.isFinite(raw.total) && raw.total >= 0) s.total = raw.total
  if (typeof raw.day === 'string' && /^\d{4}-\d{1,2}-\d{1,2}$/.test(raw.day))
    s.day = raw.day
      .split('-')
      .map((n) => n.padStart(2, '0'))
      .join('-')
  if (s.mode && typeof raw.breakToy === 'string' && /^[a-zA-Z0-9_-]{1,48}$/.test(raw.breakToy))
    s.breakToy = raw.breakToy
  if (!s.task && !s.mode && typeof raw.topic === 'string') s.topic = raw.topic.trim().slice(0, 48)
  if (minutesIn(raw.custom)) s.custom = raw.custom
  if (Number.isInteger(raw.every) && raw.every > 0 && raw.every <= 12) s.every = raw.every
  s.cycle %= s.every
  s.breakAuto = raw.breakAuto === true
  if (raw.kind === 'forward' && s.mode === 0) {
    s.kind = 'forward'
    s.until = 0
  } else {
    s.since = 0
    s.elapsed = 0
  }
  const length = duration(s)
  s.left = finiteTime(raw.left) && raw.left > 0 ? clamp(raw.left, 1, length) : length
  // Version 0.6 persisted paused timers as just a remaining duration.
  // Mark that state before the task list reconciles its per-task default.
  if (!s.until && !s.since && !s.paused && s.left < length && s.kind === 'pomodoro') {
    s.paused = t
    if (s.task && !s.mode && !s.custom) s.custom = s.dur[0]
  }
  if (s.until && s.until > t + length) s.until = t + length
  if (s.since > t) s.since = t
  if (
    raw.pending &&
    validInt(raw.pending.mode, 2) &&
    raw.pending.next === s.mode &&
    finiteTime(raw.pending.at) &&
    !s.until &&
    !s.since
  ) {
    s.pending = {
      mode: raw.pending.mode,
      next: s.mode,
      at: raw.pending.at,
      task: validInt(raw.pending.task) ? raw.pending.task : 0,
      minutes: minutesIn(raw.pending.minutes) ? raw.pending.minutes : d[raw.pending.mode],
    }
  }
  return s
}
const duration = (s) => (s.mode === 0 && s.custom ? s.custom : s.dur[s.mode]) * minute

// All displays observe one running session. Only a completed focus advances
// the break cycle. A task override never edits the user's three defaults.
export class Pomodoro {
  constructor(store, emit = () => {}, clock = () => Date.now()) {
    this.store = store
    this.emit = emit
    this.clock = clock
    let raw
    if (store.attachClock) raw = store.clock
    else
      try {
        raw = JSON.parse(store.getItem('pomoplay.timer1'))
      } catch {}
    try {
      this.s = restoreClock(raw, clock())
    } catch {
      this.s = initialClock(clock())
      store.onClockError?.()
    }
    store.attachClock?.(this.s)
  }
  get forward() {
    return this.s.kind === 'forward'
  }
  get label() {
    return this.forward ? '正计时' : phases[this.s.mode]
  }
  get length() {
    return duration(this.s)
  }
  get remaining() {
    const s = this.s
    if (this.forward)
      return Math.floor((s.elapsed + (s.since ? Math.max(0, this.clock() - s.since) : 0)) / 1000) * 1000
    return s.until ? clamp(s.until - this.clock(), 0, this.length) : s.left
  }
  get running() {
    return !!(this.forward ? this.s.since : this.s.until)
  }
  get progress() {
    return this.forward
      ? Math.min(1, (this.s.elapsed || this.s.since ? Math.max(this.remaining, 1) : 0) / this.length)
      : 1 - this.remaining / this.length
  }
  get next() {
    return this.s.mode === 0 ? (this.s.cycle === this.s.every - 1 ? 2 : 1) : 0
  }
  get action() {
    return this.running ? '暂停' : this.progress ? '继续' : '开始' + (this.forward ? '计时' : this.label)
  }
  save(event) {
    if (this.store.commitClock) this.store.commitClock(this.s, event)
    else
      try {
        this.store.setItem('pomoplay.timer1', JSON.stringify(this.s))
      } catch {}
  }
  resetSegment(mode, kind = 'pomodoro') {
    if (!validInt(mode, 2)) throw RangeError('计时阶段无效')
    const s = this.s
    Object.assign(s, {
      mode,
      kind: mode === 0 && kind === 'forward' ? 'forward' : 'pomodoro',
      until: 0,
      started: 0,
      runAt: 0,
      breakToy: '',
      pending: null,
      paused: 0,
      interruptions: 0,
      elapsed: 0,
      since: 0,
    })
    s.left = this.length
    s.token++
  }
  noteToy(id) {
    const s = this.s
    if (!s.started || !s.mode || !id || id === s.breakToy) return
    s.breakToy = id
    this.save()
  }
  reset(mode = this.s.mode, kind = this.s.kind) {
    if (mode && this.s.topic) {
      this.s.custom = 0
      this.s.topic = ''
    }
    this.resetSegment(mode, kind)
    this.save()
  }
  bind(id, minutes = 0, kind = 'pomodoro', start = false, topic = '') {
    if (this.running || this.progress) this.resetSegment(0)
    this.s.task = id || 0
    this.s.topic = id ? '' : topic.trim().slice(0, 48)
    this.s.custom = minutesIn(minutes) ? minutes : 0
    this.resetSegment(0, kind)
    if (start) this.toggle()
    else this.save()
  }
  detach() {
    this.s.task = 0
    this.s.topic = ''
    if (!this.running && !this.progress) {
      this.s.custom = 0
      this.s.left = this.length
    }
    this.save()
  }
  set(value, mode = this.s.mode) {
    const v = clamp(Math.round(Number(value) || 1), 1, 120)
    const s = this.s
    if (mode === 0 && (s.task || s.topic)) s.custom = v
    else {
      if (mode === 0) s.custom = 0
      s.dur[mode] = v
    }
    if (s.mode === mode) this.resetSegment(mode, s.kind)
    this.save()
  }
  configure(dur, every, breakAuto) {
    if (dur.length !== 3 || !dur.every(minutesIn) || !Number.isInteger(every) || every < 1 || every > 12)
      throw RangeError('时长或轮次无效')
    const len = this.length,
      s = this.s
    s.dur = dur.slice()
    s.every = every
    s.cycle %= every
    s.breakAuto = !!breakAuto
    if (len !== this.length && !this.forward) this.resetSegment(s.mode)
    this.save()
  }
  toggle() {
    if (this.tick()) return
    const s = this.s,
      now = this.clock()
    s.pending = null
    if (this.running) {
      if (this.forward) {
        s.elapsed += Math.max(0, now - s.since)
        s.since = 0
      } else {
        s.left = this.remaining
        s.until = 0
      }
      s.interruptions++
      s.paused = now
    } else {
      if (!s.started) s.started = now
      s.paused = 0
      s.runAt = now
      if (this.forward) s.since = now
      else s.until = now + s.left
    }
    this.save()
  }
  // Saving a stopwatch is explicit. Pausing, leaving and changing screens
  // never create a second history entry.
  finishForward() {
    if (!this.forward || this.remaining < 1000) return false
    const s = this.s,
      at = this.clock(),
      seconds = Math.floor(this.remaining / 1000)
    const event = {
      mode: 0,
      next: 0,
      kind: 'forward',
      at,
      topic: s.topic,
      task: s.task,
      seconds,
      minutes: Math.max(1, Math.round(seconds / 60)),
      started: s.started,
      token: s.token,
      interruptions: s.interruptions,
    }
    this.rollDay(at)
    s.total += event.seconds / 60
    this.resetSegment(0, 'forward')
    this.save(event)
    this.emit(event)
    return true
  }
  rollDay(t) {
    const today = iso(new Date(t)),
      s = this.s
    if (s.day === today) return false
    Object.assign(s, { day: today, total: 0, rounds: 0 })
    return true
  }
  tick() {
    const s = this.s,
      now = this.clock()
    if (!s.until || now < s.until) {
      if (this.rollDay(now)) this.save()
      return false
    }
    const mode = s.mode,
      at = s.until,
      next = this.next,
      minutes = this.length / minute
    this.rollDay(at)
    const event = {
      mode,
      next,
      kind: 'pomodoro',
      at,
      minutes,
      seconds: minutes * 60,
      task: s.task || 0,
      topic: s.topic,
      toy: s.breakToy,
      token: s.token,
      started: s.started || at - this.length,
      interruptions: s.interruptions,
    }
    if (mode === 0) {
      s.rounds++
      s.cycle = (s.cycle + 1) % s.every
      s.total += minutes
    }
    if (!s.task) {
      s.custom = 0
      s.topic = ''
    }
    this.resetSegment(next)
    if (mode === 0 && s.breakAuto) {
      s.started = s.runAt = at
      s.until = at + this.length
      event.auto = true
    } else s.pending = event
    this.rollDay(now)
    this.save(event)
    this.emit(event)
    // Only a break may be caught up after sleep, never fabricate focus.
    if (s.until && s.until <= now) this.tick()
    return true
  }
  dismiss() {
    this.s.pending = null
    this.save()
  }
}
