import { clamp } from './common.js'
export const phases = ['专注', '短休', '长休']
export function format(ms) {
  const s = Math.ceil(Math.max(ms, 0) / 1000)
  return String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0')
}
function day(t) {
  const d = new Date(t)
  return [d.getFullYear(), d.getMonth() + 1, d.getDate()].join('-')
}
export class Pomodoro {
  constructor(store, emit = () => {}, clock = () => Date.now()) {
    this.store = store
    this.emit = emit
    this.clock = clock
    let saved
    try {
      saved = JSON.parse(store.getItem('pomoplay.timer1'))
    } catch {}
    this.s = {
      dur: [25, 5, 15],
      mode: 0,
      left: 1500000,
      until: 0,
      rounds: 0,
      day: day(clock()),
      cycle: 0,
      total: 0,
      pending: null,
      ...saved,
    }
    if (
      !Array.isArray(this.s.dur) ||
      this.s.dur.length !== 3 ||
      this.s.dur.some((d) => !(d >= 1 && d <= 120)) ||
      !phases[this.s.mode]
    ) {
      this.s.dur = [25, 5, 15]
      this.s.mode = 0
      this.s.until = 0
      this.s.left = 1500000
    }
  }
  save() {
    try {
      this.store.setItem('pomoplay.timer1', JSON.stringify(this.s))
    } catch {}
  }
  get length() {
    return this.s.dur[this.s.mode] * 60000
  }
  get remaining() {
    return this.s.until ? clamp(this.s.until - this.clock(), 0, this.length) : this.s.left
  }
  get running() {
    return !!this.s.until
  }
  get progress() {
    return 1 - this.remaining / this.length
  }
  get next() {
    return this.s.mode === 0 ? (this.s.cycle === 3 ? 2 : 1) : 0
  }
  tick() {
    const s = this.s,
      now = this.clock()
    if (s.until && now >= s.until) {
      const endDay = day(s.until),
        mode = s.mode,
        next = this.next
      if (endDay !== s.day) {
        s.day = endDay
        s.rounds = 0
        s.total = 0
      }
      if (mode === 0) {
        s.rounds++
        s.cycle = (s.cycle + 1) % 4
        s.total += s.dur[0]
      }
      s.pending = { mode, next, at: s.until }
      s.mode = next
      s.left = this.length
      s.until = 0
      this.save()
      this.emit(s.pending)
    }
    if (s.day !== day(now)) {
      s.day = day(now)
      s.rounds = 0
      s.total = 0
      this.save()
    }
  }
  toggle() {
    this.tick()
    this.s.pending = null
    if (this.s.until) {
      this.s.left = this.remaining
      this.s.until = 0
    } else this.s.until = this.clock() + this.s.left
    this.save()
  }
  reset(mode = this.s.mode) {
    this.s.pending = null
    this.s.mode = mode
    this.s.left = this.length
    this.s.until = 0
    this.save()
  }
  set(minutes, mode = this.s.mode) {
    this.s.dur[mode] = clamp(Math.round(Number(minutes) || 1), 1, 120)
    if (this.s.mode === mode) this.reset()
    else this.save()
  }
}
