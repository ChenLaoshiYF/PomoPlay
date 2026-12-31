import { bind } from './actions.js'
import { iso, shift } from './plan-model.js'
import { themeFor, themeAt } from './skins.js'
import { format, phases } from './timer.js'
import { scheduleDue } from './agenda.js'

// A widget gets counts and timings. Task titles only leave the workbook when
// this device has enabled its system reminders and a task requests an alert.
export function summary(db, timer, enabled, now = Date.now(), night = false, showTitles = false) {
  const { s } = timer,
    today = iso(new Date(now))
  const events = []
  const after =
    s.until && !s.mode && s.breakAuto
      ? { label: phases[timer.next], until: s.until + s.dur[timer.next] * 60000 }
      : null
  const upcoming = Object.fromEntries(Array.from({ length: 8 }, (_, i) => [shift(today, i), [0, 0]]))
  if (enabled && s.until > now) {
    events.push({
      at: s.until,
      id: 0,
      label: phases[s.mode] + '结束',
      body: s.mode ? '准备开始下一轮专注' : '放松一下，给自己一点时间',
    })
    if (!s.mode && s.breakAuto) {
      const next = timer.next
      events.push({
        at: s.until + s.dur[next] * 60000,
        id: 0,
        label: phases[next] + '结束',
        body: '准备开始下一轮专注',
      })
    }
  }
  let done = 0,
    count = 0
  for (const t of db.rows) {
    if (t.kind !== 'task' || t.trash || t.undated) continue
    if (t.day === today) {
      count++
      if (t.done) done++
    }
    const totals = upcoming[t.day]
    if (totals) {
      totals[0]++
      if (t.done) totals[1]++
    }
    if (!enabled || t.alerted) continue
    const at = scheduleDue(t)
    if (Number.isFinite(at) && at > now)
      events.push({
        at,
        id: t.id,
        wall: t.day + 'T' + t.time,
        lead: t.lead || 0,
        label: '计划提醒 · ' + t.time,
        body: showTitles ? t.title.slice(0, 140) : '点按查看这项计划',
      })
  }
  events.sort((a, b) => a.at - b.at)
  const days = Array.from({ length: 7 }, (_, i) => shift(today, i - 6)),
    week = Array(7).fill(0)
  for (const f of db.focus) {
    const i = days.indexOf(f.day)
    if (i >= 0) week[i] += f.seconds || f.minutes * 60
  }
  if (db.legacyTotals?.day === today) week[6] += Math.round(db.legacyTotals.total * 60)
  const { paper, soft, ink, jam, wash, upper } = themeAt(themeFor(db, night))
  return {
    enabled,
    day: today,
    count,
    done,
    label: timer.label,
    time: format(timer.remaining),
    week,
    after,
    upcoming,
    credit: s.until && !s.mode ? timer.length / 1000 : 0,
    colors: { paper, soft, ink, jam, wash, upper },
    until: s.until || 0,
    since: s.since || 0,
    elapsed: s.elapsed || 0,
    events,
  }
}

export function device({ planner, book, timer, prefs, save, desk, world, view, home, ready }) {
  const api = window.SoftideTouch
  if (!api?.schedule) return { settings: '', attach() {} }
  const $ = (id) => document.getElementById(id)
  let allowed = false,
    precise = false,
    shortcut = null,
    posted = false
  const dark = matchMedia('(prefers-color-scheme:dark)')
  dark.addEventListener?.('change', sync)
  function sync() {
    if (document.hidden) return
    api.schedule(
      JSON.stringify(
        summary(
          book.db,
          timer,
          allowed && !!prefs.notifications,
          Date.now(),
          dark.matches,
          !!prefs.notifyTitles,
        ),
      ),
    )
  }
  function access() {
    allowed = api.allowed()
    precise = api.precise()
    if ($('phoneNotify')) {
      $('phoneNotify').checked = !!prefs.notifications && allowed
      $('notifyTitle').checked = !!prefs.notifyTitles
      $('notifyTitle').disabled = !prefs.notifications || !allowed
      $('notifyFine').hidden = !allowed || !prefs.notifications || precise
      $('notifyStatus').textContent = !prefs.notifications
        ? '仅在软件内提醒。'
        : !allowed
          ? '安卓尚未允许通知，打开上方开关授权。'
          : precise
            ? '已启用系统提醒和精确定时。'
            : '已启用系统提醒。省电策略可能导致延迟。'
    }
    sync()
  }
  function navigate() {
    posted = false
    if (!shortcut || !ready() || document.hidden) return
    const [page, id] = shortcut
    shortcut = null
    desk.exit()
    world.close()
    if (page === 1 || page === 2) {
      planner.today()
      if (page === 2) planner.action('add', 0)
      else if (id && book.db.rows.some((t) => t.id === id && !t.trash)) planner.action('edit', id)
      else if (id) planner.notify('这项计划已移除')
    } else if (page === 3) view('toys')
    else if (page === 4) {
      planner.state.day = iso()
      planner.state.trailing = true
      planner.navigate(4, 1)
    } else if (page === 5) desk.enter()
    else if (page === 6) planner.action('jot')
    else home()
  }
  window.PomoShortcut = () => {
    try {
      const value = JSON.parse(api.shortcut())
      if (value) shortcut = value
    } catch {}
    if (!posted) {
      posted = true
      setTimeout(navigate, 0)
    }
  }
  window.PomoAccess = access
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) {
      access()
      window.PomoShortcut()
    }
  })
  book.subscribe(sync)
  access()
  window.PomoShortcut()
  return {
    settings:
      '<label class="row">安卓后台提醒<input id="phoneNotify" type="checkbox"></label><label class="row">系统通知显示任务名<input id="notifyTitle" type="checkbox"></label><p id="notifyStatus"></p><button id="requestWidget" class="quiet">将计时小组件添加到桌面</button><button id="notifyFine" class="quiet" hidden>允许精确定时 ↗</button>',
    tick() {
      if (shortcut && !posted) navigate()
    },
    attach() {
      access()
      $('phoneNotify').onchange = (e) => {
        prefs.notifications = e.target.checked
        save()
        if (prefs.notifications && !allowed) api.access(false)
        access()
      }
      $('notifyTitle').onchange = (e) => {
        prefs.notifyTitles = e.target.checked
        save()
        sync()
      }
      $('requestWidget').hidden = !api.widget
      bind($('requestWidget'), () => {
        $('done').click()
        api.widget()
      })
      bind($('notifyFine'), () => api.access(true))
    },
  }
}
