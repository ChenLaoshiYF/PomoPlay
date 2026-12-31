import { iso, pad, shift, readPlan, draft, finish, family, valid } from './plan-model.js'
import { initialClock, restoreClock } from './timer.js'

export const workspaceKey = 'pomoplay.workspace2'
const firstPlan = 'pomoplay.plans1',
  firstTimer = 'pomoplay.timer1'
const clone = (v) => JSON.parse(JSON.stringify(v))
const fresh = () => ({
  seq: 0,
  rows: [],
  focus: [],
  skin: 0,
  night: false,
  matchScene: true,
  ornaments: true,
  breaks: [],
  settings: {},
  queue: [],
  pet: { name: '小茄', hat: 0, shoes: 0, light: 'auto', care: {} },
  routines: [],
})
export const oneDecimal = (n) => Math.round(n * 10) / 10
export const durationText = (records) => {
  const seconds = Math.round((typeof records === 'number' ? records : minutes(records)) * 60)
  return seconds > 0 && seconds < 60 ? seconds + ' 秒' : oneDecimal(seconds / 60) + ' 分钟'
}
const merge = (a, b) => {
  for (const k in a) delete a[k]
  Object.assign(a, b)
}
const shortTime = (date) => pad(date.getHours()) + ':' + pad(date.getMinutes())
export function normalize(raw) {
  const db = readPlan(typeof raw === 'string' ? raw : JSON.stringify(raw))
  const blank = fresh()
  db.night = db.night === true
  db.matchScene = db.matchScene !== false
  db.ornaments = db.ornaments !== false
  for (const k of ['breaks', 'routines', 'queue']) {
    if (db[k] == null) db[k] = []
    if (!Array.isArray(db[k])) throw Error('无效的列表')
  }
  if (!db.queue.every(Number.isSafeInteger)) throw Error('队列无效')
  db.queue = Array.from(new Set(db.queue))
  if (db.settings != null && (typeof db.settings !== 'object' || Array.isArray(db.settings)))
    throw Error('无效的偏好')
  db.settings = { ...blank.settings, ...db.settings }
  for (const key of ['back', 'launch', 'finishTarget', 'restoreSound'])
    if (db.settings[key] != null && typeof db.settings[key] !== 'boolean') throw Error('无效的开关')
  db.pet = { ...blank.pet, ...db.pet }
  if (
    typeof db.pet.name !== 'string' ||
    !Number.isInteger(db.pet.hat) ||
    db.pet.hat < 0 ||
    db.pet.hat > 5 ||
    !Number.isInteger(db.pet.shoes) ||
    db.pet.shoes < 0 ||
    db.pet.shoes > 9
  )
    throw Error('无效的装扮')
  if (
    !['auto', 'day', 'night'].includes(db.pet.light) ||
    !db.pet.care ||
    typeof db.pet.care !== 'object' ||
    Array.isArray(db.pet.care) ||
    Object.entries(db.pet.care).some(([k, v]) => !valid(k) || !Number.isInteger(v) || v < 1 || v > 7)
  )
    throw Error('无效的小院记录')
  if (
    !db.breaks.every(
      (b) =>
        b &&
        valid(b.day) &&
        Number.isInteger(b.minutes) &&
        b.minutes > 0 &&
        b.minutes <= 120 &&
        (!b.seconds || (Number.isSafeInteger(b.seconds) && b.seconds > 0)) &&
        [1, 2].includes(b.mode),
    )
  )
    throw Error('无效的休息记录')
  for (const k of ['breakToy', 'sessionToy', 'breakScene', 'breakSound', 'figure'])
    if (db.settings[k] != null && typeof db.settings[k] !== 'string') throw Error('无效的偏好')
  for (const t of db.routines)
    if (
      !t ||
      typeof t.title !== 'string' ||
      !Array.isArray(t.steps) ||
      !t.steps.every((x) => typeof x === 'string')
    )
      throw Error('无效的模板')
  return db
}
export function decodeSnapshot(text, t) {
  const snap = JSON.parse(text)
  if (snap?.schema !== 2 || !Number.isSafeInteger(snap.revision) || !snap.db || !snap.clock)
    throw Error('备份版本不匹配')
  return { db: normalize(snap.db), clock: restoreClock(snap.clock, t), revision: snap.revision }
}
export const tally = (rows) => rows.reduce((v, r) => v + (r.kind === 'forward' ? 0 : r.count || 1), 0)
export const minutes = (rows) => rows.reduce((v, r) => v + (r.seconds || r.minutes * 60), 0) / 60
export class Workbook {
  constructor(storage, now = () => Date.now()) {
    this.storage = storage
    this.now = now
    this.revision = 0
    this.db = fresh()
    this.clock = initialClock(now())
    this.listeners = new Set()
    this.undoStack = []
    this.redoStack = []
    this.problem = ''
    this.last = null
    this.externalEpoch = 0
    try {
      const text = storage.getItem(workspaceKey)
      if (text) {
        const doc = decodeSnapshot(text, now())
        this.db = doc.db
        this.clock = doc.clock
        this.revision = doc.revision
        this.last = text
      } else {
        const a = storage.getItem(firstPlan),
          b = storage.getItem(firstTimer)
        if (a) this.db = normalize(a)
        if (b) this.clock = restoreClock(JSON.parse(b), now())
        this.migrated = !!(a || b)
        if (b) {
          const entries = this.db.focus.filter((f) => f.day === this.clock.day)
          const total = Math.max(0, this.clock.total - minutes(entries))
          const rounds = Math.max(0, this.clock.rounds - tally(entries))
          if (total || rounds) this.db.legacyTotals = { day: this.clock.day, total, rounds }
        }
      }
      this.reconcile()
    } catch {
      this.problem = '原数据无法读取，已停止覆盖。请在备份中导出原文。'
      this.blocked = true
    }
  }
  get active() {
    return this.db.rows.find((t) => t.kind === 'task' && !t.trash && t.id === this.clock.task)
  }
  get pending() {
    return this.db.rows.filter((t) => !t.trash && t.kind === 'task' && !t.done)
  }
  get next() {
    const q = this.db.queue
    return this.pending
      .filter((t) => q.includes(t.id) || (!t.undated && t.day <= iso(new Date(this.now()))))
      .sort(
        (a, b) =>
          (q.includes(a.id) ? q.indexOf(a.id) : 1e9) - (q.includes(b.id) ? q.indexOf(b.id) : 1e9) ||
          a.q - b.q ||
          (a.day + (a.time || 'z')).localeCompare(b.day + (b.time || 'z')),
      )
  }
  recount() {
    const s = this.clock,
      legacy = this.db.legacyTotals
    const records = this.db.focus.filter((r) => r.day === s.day)
    s.rounds =
      tally(records) +
      (legacy?.day === s.day && Number.isSafeInteger(legacy.rounds) ? Math.max(0, legacy.rounds) : 0)
    s.total =
      minutes(records) +
      (legacy?.day === s.day && Number.isFinite(legacy.total) ? Math.max(0, legacy.total) : 0)
  }
  get growth() {
    return this.score + Object.keys(this.db.pet.care).length
  }
  get score() {
    return (
      this.db.rows.filter((x) => !x.trash).reduce((n, t) => n + Number(!!t.done) + t.logs.length, 0) +
      this.db.focus.length
    )
  }
  attachClock(s) {
    this.clock = s
  }
  onClockError() {
    this.blocked = true
    this.problem = '计时记录异常，已保护原数据'
  }
  subscribe(fn) {
    this.listeners.add(fn)
    return () => this.listeners.delete(fn)
  }
  notify(type, event) {
    for (const cb of this.listeners) cb(type, event)
  }
  reconcile() {
    const s = this.clock
    const idle = !s.until && !s.since && !s.elapsed && !s.started && !s.paused
    const t = this.active
    if (!t && s.task) {
      s.task = 0
      if (idle || s.mode) {
        s.custom = 0
        if (!s.mode) s.left = s.dur[0] * 60000
      }
    } else if (t && (idle || s.mode) && s.custom !== t.minutes) {
      s.custom = t.minutes
      if (idle && !s.mode) s.left = t.minutes * 60000
    }
    this.recount()
    const pending = new Set(this.pending.map((t) => t.id))
    this.db.queue = this.db.queue.filter((id) => pending.has(id))
  }
  commitClock(s, event) {
    this.clock = s
    if (event) {
      const date = new Date(event.at),
        t = this.active,
        db = this.db
      const record = {
        day: iso(date),
        at: event.at,
        id: event.task || 0,
        title: t?.title || event.topic || '',
        minutes: event.minutes,
        seconds: event.seconds,
        kind: event.kind,
        time: shortTime(new Date(event.started || event.at)),
        interruptions: event.interruptions || 0,
      }
      if (event.mode === 0) {
        db.focus.push(record)
        // Completed sessions are append-only relative to past edit snapshots.
        // A later undo may revert a user edit but must not eat this session.
        for (const entry of [...this.undoStack, ...this.redoStack]) entry.focus?.push(clone(record))
        if (
          t &&
          db.settings.finishTarget &&
          !t.done &&
          tally(db.focus.filter((f) => f.id === t.id)) >= t.target
        ) {
          const next = finish(db, t, record.day)
          for (const snap of [...this.undoStack, ...this.redoStack]) {
            const row = snap.rows?.find((x) => x.id === t.id)
            if (!row || row.done) continue
            row.done = record.day
            if (next && !row.next) {
              row.series = t.series
              row.next = next.id
              snap.rows.push(clone(next))
            }
          }
          this.reconcile()
        }
      } else {
        db.breaks.push({ ...record, mode: event.mode, toy: event.toy || '' })
        if (t?.done) {
          s.task = 0
          s.custom = 0
          s.left = s.dur[0] * 60000
        }
      }
    }
    if (event || s.day !== this.countedDay) {
      this.countedDay = s.day
      this.recount()
    }
    if (event?.mode && this.active && !this.active.done) {
      s.custom = this.active.minutes
      s.left = s.custom * 60000
    }
    this.commit(event ? 'complete' : 'timer', event)
  }
  export(live = false) {
    if (this.blocked)
      return (
        this.storage.getItem(workspaceKey) ||
        this.storage.getItem(firstPlan) ||
        this.storage.getItem(firstTimer) ||
        ''
      )
    const clock = { ...this.clock }
    if (!live) {
      const when = this.now()
      if (clock.until) {
        clock.left = Math.max(1, Math.min(clock.left, clock.until - when))
        clock.until = 0
        clock.paused = when
      }
      if (clock.since) {
        clock.elapsed += Math.max(0, when - clock.since)
        clock.since = 0
        clock.paused = when
      }
    }
    return JSON.stringify({ schema: 2, revision: this.revision, db: this.db, clock })
  }
  commit(type = 'plan', event) {
    if (!this.blocked && !this.conflict)
      try {
        const previous = this.storage.getItem(workspaceKey)
        if (previous !== this.last) {
          // Two tabs can see the same deadline before either storage event is
          // delivered. Adopt an identical commit without duplicating a session.
          if (
            previous ===
            JSON.stringify({ schema: 2, revision: this.revision + 1, db: this.db, clock: this.clock })
          ) {
            this.revision++
            this.last = previous
            this.problem = ''
          } else {
            this.conflict = true
            this.problem = '另一窗口已更新。请先导出本页备份，再重新打开。'
          }
        } else {
          this.revision++
          const text = this.export(true)
          this.storage.setItem(workspaceKey, text)
          if (this.storage.getItem(workspaceKey) !== text) throw Error('写入失败')
          this.last = text
          this.problem = ''
        }
      } catch {
        this.problem = '本机存储不足或不可用，请导出备份。当前改动仅在本窗口保留。'
      }
    this.notify(type, event)
    return !this.problem
  }
  // Do not rewind the live timer or lose a focus completion when undoing
  // a plan edit. Only capture the fields modified by that transaction.
  snapshot(keys) {
    return Object.fromEntries(keys.map((k) => [k, clone(this.db[k])]))
  }
  edit(fn, keys = ['rows', 'queue']) {
    const before = this.snapshot(keys)
    const seq = this.db.seq
    let result
    try {
      result = fn(this.db)
      this.reconcile()
    } catch (err) {
      Object.assign(this.db, before)
      this.db.seq = seq
      throw err
    }
    this.undoStack.push(before)
    if (this.undoStack.length > 12) this.undoStack.shift()
    this.redoStack = []
    this.commit('plan')
    return result
  }
  undo(redo = false) {
    const a = redo ? this.redoStack : this.undoStack,
      b = redo ? this.undoStack : this.redoStack
    if (!a.length) return false
    const snap = a.pop()
    b.push(this.snapshot(Object.keys(snap)))
    Object.assign(this.db, snap)
    this.reconcile()
    this.commit('undo')
    return true
  }
  restore(text) {
    const raw = JSON.parse(text)
    const snap =
      raw.schema === 2
        ? decodeSnapshot(text, this.now())
        : { db: normalize(raw), clock: initialClock(this.now()) }
    // Import is a recovery point, not a command to start the previous device's timer.
    const s = snap.clock
    if (s.until) {
      s.left = Math.max(1, Math.min(s.left, s.until - this.now()))
      s.until = 0
      s.paused = this.now()
    }
    if (s.since) {
      s.elapsed += Math.max(0, this.now() - s.since)
      s.since = 0
      s.paused = this.now()
    }
    s.pending = null
    const before = {
      db: this.db,
      clock: clone(this.clock),
      blocked: this.blocked,
      conflict: this.conflict,
      last: this.last,
      undo: this.undoStack,
      redo: this.redoStack,
      revision: this.revision,
    }
    this.last = this.storage.getItem(workspaceKey)
    this.db = snap.db
    merge(this.clock, s)
    this.blocked = this.conflict = false
    this.reconcile()
    this.undoStack = []
    this.redoStack = []
    if (!this.commit('restore')) {
      this.db = before.db
      this.undoStack = before.undo
      this.redoStack = before.redo
      this.revision = before.revision
      merge(this.clock, before.clock)
      this.blocked = before.blocked
      this.conflict = before.conflict
      this.last = before.last
      this.notify('restore')
      throw Error('恢复失败，请检查本机存储')
    }
  }
  acceptExternal(value) {
    if (!value || value === this.last || this.blocked || this.conflict || this.problem) return
    try {
      const doc = decodeSnapshot(value, this.now())
      if (doc.revision < this.revision) return
      const changed = JSON.stringify(doc.db) !== JSON.stringify(this.db)
      this.last = value
      this.revision = doc.revision
      if (changed) {
        this.db = doc.db
        this.undoStack = []
        this.redoStack = []
        this.externalEpoch++
      }
      merge(this.clock, doc.clock)
      this.reconcile()
      this.notify('external', { changed })
    } catch {
      this.problem = '另一窗口的数据异常，已暂停保存'
      this.conflict = true
      this.notify('problem')
    }
  }
  add(fields) {
    const t = Object.assign(draft(iso(new Date(this.now())), 'task', 0, this.clock.dur[0]), fields, {
      id: ++this.db.seq,
      created: this.now(),
    })
    this.db.rows.push(t)
    return t
  }
  plan(cmd, id, arg) {
    const db = this.db,
      t = db.rows.find((t) => t.id === id)
    if (!t) throw Error('这项计划已改变')
    return this.edit(() => {
      switch (cmd) {
        case 'done':
          if (t.kind === 'habit') {
            const d = arg || iso(new Date(this.now()))
            if (!valid(d) || d > iso(new Date(this.now()))) throw Error('不能提前打卡')
            if (d < t.day && !t.logs.includes(d)) throw Error('这天还没开始挑战')
            t.logs = t.logs.includes(d) ? t.logs.filter((x) => x !== d) : [...t.logs, d].sort()
          } else finish(db, t, iso(new Date(this.now())))
          break
        case 'step':
          if (!Number.isInteger(arg) || !t.steps[arg]) throw Error('无效的步骤')
          t.checks = t.checks.includes(arg) ? t.checks.filter((x) => x !== arg) : [...t.checks, arg]
          break
        case 'queue':
          db.queue = db.queue.includes(id) ? db.queue.filter((n) => n !== id) : [...db.queue, id]
          break
        case 'up':
        case 'down': {
          const i = db.queue.indexOf(id),
            j = i + (cmd === 'up' ? -1 : 1)
          if (i < 0 || j < 0 || j >= db.queue.length) throw Error('已经到达队列边界')
          ;[db.queue[i], db.queue[j]] = [db.queue[j], db.queue[i]]
          break
        }
        case 'first':
          db.queue = [id, ...db.queue.filter((n) => n !== id)]
          break
        case 'trash':
          for (const row of family(db, t, arg)) row.trash = true
          break
        case 'restore':
          delete t.trash
          break
        case 'move':
          if (!valid(arg)) throw Error('日期无效')
          t.day = arg
          t.undated = false
          delete t.anchor
          t.alerted = false
          break
        case 'purge':
          if (!t.trash) throw Error('请先移入回收站')
          db.rows = db.rows.filter((x) => x !== t)
          break
        case 'split': {
          const dates = Math.max(
            0,
            Math.round(
              (new Date(t.day + 'T12:00') - new Date(iso(new Date(this.now())) + 'T12:00')) / 86400000,
            ),
          )
          const today = iso(new Date(this.now()))
          t.steps.forEach((title, i) => {
            if (t.checks.includes(i) || db.rows.some((x) => x.goal === id && x.milestone === i && !x.trash))
              return
            this.add({
              title,
              goal: id,
              milestone: i,
              q: t.q,
              minutes: t.minutes,
              tag: t.tag,
              day: shift(today, Math.floor((dates * (i + 1)) / t.steps.length)),
            })
          })
          break
        }
        default:
          throw Error('无法识别这个动作')
      }
      if (t.goal && cmd === 'done') {
        const goal = db.rows.find((r) => r.id === t.goal)
        if (goal && goal.steps[t.milestone] === t.title) {
          goal.checks = goal.checks.filter((n) => n !== t.milestone)
          if (t.done) goal.checks.push(t.milestone)
        }
      }
    })
  }
}
