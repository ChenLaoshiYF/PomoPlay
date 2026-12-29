import { glyph } from './controls.js'
import { about } from './desk.js'
import notebookCss from './notebook.css'
import { band, rings, windowArt, study } from './plan-art.js'
import {
  Headphones,
  CircleEllipsis,
  Eye,
  EyeOff,
  Inbox,
  PanelsTopLeft,
  Hourglass,
  UserRound,
  CalendarRange,
} from 'lucide'
import css from './planner.css'
import { iso, pad, shift, date, monday, days, finish, streak, readPlan } from './plan-model.js'
import {
  createElement,
  CalendarDays,
  CalendarCheck,
  LayoutGrid,
  Target,
  NotebookPen,
  ChartColumn,
  ChevronLeft,
  ChevronRight,
  Plus,
  Play,
  Check,
  Trash2,
  Search,
  X,
  Timer,
  Sun,
  Sunset,
  Coffee,
  Leaf,
  RotateCcw,
  ArrowUpRight,
  Settings2,
} from 'lucide'
import { format, phases } from './timer.js'
const icon = (i) => createElement(i).outerHTML
const esc = (v) =>
  String(v ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
const btn = (a, label, cls = '', tip = '') =>
  `<button type="button" data-do="${a}" class="${cls}" ${tip ? 'title="' + tip + '" aria-label="' + tip + '"' : ''}>${label}</button>`
const list = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join('')
const quad = ['重要且紧急', '重要不紧急', '紧急不重要', '不重要不紧急']
const names = { task: '任务', goal: '目标', habit: '习惯', note: '笔记', count: '倒数日' }
const nav = ['今日计划', '日程', '目标', '手记', '统计', '专注']
const modes = [
  ['四象限', '清单', '时间线'],
  ['月', '周', '三日', '年'],
  ['目标', '习惯', '倒数日'],
  ['笔记', '心情'],
  ['日', '周', '月', '年'],
  ['番茄钟', '正计时'],
]
const kinds = ['task', 'task', 'goal', 'note', 'task']
const key = 'pomoplay.plans1'
export function Planner({ storage, timer, logo, open, toggle, confirmChange, sound, prefs, refresh }) {
  document.head.appendChild(document.createElement('style')).textContent = css + notebookCss
  const panel = document.createElement('div')
  panel.id = 'planner'
  panel.hidden = true
  panel.setAttribute('role', 'dialog')
  panel.setAttribute('aria-label', '番茄小憩计划')
  document.body.append(panel)
  const find = (s) => panel.querySelector(s)
  const entry = document.createElement('button')
  entry.id = 'planTab'
  entry.innerHTML = icon(CalendarCheck) + '计划'
  document.getElementById('mainNav').prepend(entry)
  const lane = document.createElement('button')
  lane.id = 'todayLane'
  document.getElementById('catalog').prepend(lane)
  const stats = document.getElementById('stats')
  const badge = document.createElement('button')
  badge.id = 'taskBadge'
  badge.hidden = true
  stats.after(badge)
  const notice = document.createElement('button')
  notice.id = 'planAlert'
  notice.hidden = true
  document.body.append(notice)
  let db = { seq: 0, rows: [], focus: [], skin: 0 },
    blocked = false
  try {
    const data = storage.getItem(key)
    if (data) db = readPlan(data)
  } catch {
    blocked = true
  }
  let page = 0,
    sub = [0, 0, 0, 0, 0, 0],
    day = iso(),
    filter = '当天',
    query = '',
    tag = '',
    sheet = null,
    lastMinute = '',
    alarm,
    previous,
    drag,
    hideDone = false
  const by = (id) => db.rows.find((r) => r.id === id)
  const live = () => db.rows.filter((r) => !r.trash)
  const tasks = () => live().filter((r) => r.kind === 'task')
  const active = () => by(timer.s.task)
  const current = () => (page === 2 ? ['goal', 'habit', 'count'][sub[2]] : kinds[page] || 'task')
  function message(text, action, ms = 4500) {
    clearTimeout(alarm)
    notice.textContent = text
    notice.hidden = false
    notice.onclick = () => {
      notice.hidden = true
      action?.()
    }
    alarm = setTimeout(() => (notice.hidden = true), ms)
  }
  function today() {
    page = 0
    day = iso()
    filter = '当天'
    query = tag = ''
    hideDone = false
    if (panel.hidden) show()
    else render()
  }
  lane.onclick = today
  function sync() {
    const rows = tasks().filter((t) => t.day === iso())
    const next = rows
      .filter((t) => !t.done)
      .sort((a, b) => a.q - b.q || (a.time || 'zz').localeCompare(b.time || 'zz'))[0]
    lane.innerHTML = `${band}<span><strong>今日计划　${rows.filter((t) => t.done).length}/${rows.length}</strong><small>${next ? esc([next.time, next.title].filter(Boolean).join('  ')) : rows.length ? '今天的计划都完成啦' : '写下今天的第一件事'}</small></span>${icon(ChevronRight)}`
    document.documentElement.dataset.pomoSkin = db.skin

    const t = active()
    stats.hidden = !!t
    badge.hidden = !t
    badge.textContent = t ? '◷  ' + t.title + '  ·  查看计划' : ''
  }
  function save() {
    try {
      if (blocked) throw Error()
      storage.setItem(key, JSON.stringify(db))
      if (!storage.getItem(key)) throw Error()
    } catch {
      message('未能写入本机，请立即从计划设置复制备份', null, 12000)
    }
    sync()
  }
  function show() {
    if (!panel.hidden) return
    previous = document.activeElement
    panel.hidden = false
    if (!prefs.gentle)
      panel.animate?.(
        [
          { opacity: 0, transform: 'translateY(9px)' },
          { opacity: 1, transform: 'none' },
        ],
        { duration: 185, easing: 'ease-out' },
      )
    document.getElementById('app').inert = true
    render()
    ;(find('.pcoverline .avatar') || find('[data-do="exit"]')).focus()
    if (blocked) message('本机计划数据无法读取，已停止覆盖。请先备份。')
  }
  const clock = document.getElementById('viewport')
  function restoreClock() {
    if (panel.contains(clock)) document.getElementById('toyFoot').before(clock)
  }
  function close() {
    restoreClock()
    sheet = null
    panel.hidden = true
    document.getElementById('app').inert = false
    if (!prefs.gentle)
      document.getElementById('app').animate?.(
        [
          { opacity: 0.55, transform: 'scale(.992)' },
          { opacity: 1, transform: 'none' },
        ],
        { duration: 160, easing: 'ease-out' },
      )
    previous?.focus({ preventScroll: true })
  }
  function back() {
    if (panel.hidden) return false
    if (sheet) dismiss()
    else close()
    return true
  }
  function locate(t) {
    day = t.day
    page = { task: 0, habit: 2, count: 2, goal: 2, note: 3 }[t.kind]
    if (page === 2) sub[2] = ['goal', 'habit', 'count'].indexOf(t.kind)
    if (page === 3) sub[3] = 0
    filter = '当天'
    tag = query = ''
    hideDone = false
    show()
    render()
  }
  entry.onclick = show
  badge.onclick = () => {
    if (active()) locate(active())
  }
  function jump(n) {
    day = shift(day, n)
    filter = '当天'
    render()
  }
  function move(n) {
    const unit = modes[page][sub[page]]
    if (unit === '月' || unit === '年') day = shift(day, 0, n * (unit === '年' ? 12 : 1))
    else day = shift(day, n * (unit === '三日' ? 3 : unit === '周' || page === 0 ? 7 : 1))
    render()
  }
  function add(q = 0) {
    edit({
      id: 0,
      kind: current(),
      q,
      day,
      title: '',
      body: '',
      time: '',
      end: '',
      repeat: '不重复',
      tag,
      logs: [],
      steps: [],
      checks: [],
      mood: page === 3 && sub[3] ? '平静' : '',
      done: '',
      target: current() === 'habit' ? 21 : 1,
      minutes: timer.s.dur[0],
    })
  }
  const chip = (a, label, on) => btn(a, label, on ? 'selected' : '')
  const count = (t) => db.focus.filter((f) => f.id === t.id).length
  function row(t, full = false) {
    const task = t.kind === 'task',
      habit = t.kind === 'habit',
      goal = t.kind === 'goal',
      left = days(t.day, iso()),
      done = habit ? t.logs.includes(iso()) : !!t.done
    const meta = [
      full && t.day,
      t.time + (t.end ? '–' + t.end : ''),
      t.tag && '#' + t.tag,
      t.mood,
      t.repeat !== '不重复' && t.repeat,
      task && (count(t) || t.target > 1) && '◷ ' + count(t) + '/' + t.target,
      habit && `连续 ${streak(t)} 天 · ${t.logs.length}/${t.target}`,
      t.steps.length && `步骤 ${t.checks.length}/${t.steps.length}`,
    ]
      .filter(Boolean)
      .join('  ·  ')
    return `<div class="pr q${t.q} ${done ? 'checked' : ''}" data-row="${t.id}" draggable="${task && !t.trash}">
 ${!t.trash && (task || goal || habit) ? btn('done:' + t.id, done ? icon(Check) : '', 'box', done ? '取消完成' : '完成') + '' : ''}
 ${btn('edit:' + t.id, `<span>${esc(t.title)}</span>${meta ? '<small>' + esc(meta) + '</small>' : ''}${t.kind === 'note' ? '<small>' + esc(t.body.slice(0, 100)) + '</small>' : ''}`, 'prtext')}
 ${t.trash ? btn('restore:' + t.id, icon(RotateCcw), '', '恢复') + btn('purge:' + t.id, icon(Trash2), '', '永久删除') : task && !done ? btn('play:' + t.id, icon(Play), 'go', '开始专注') : t.kind === 'count' ? `<b>${left === 0 ? '今天' : (left > 0 ? '还有' : '已过') + Math.abs(left) + ' 天'}</b>` : ''}
 </div>${!t.trash && t.steps.length ? `<div class="steps">${t.steps.map((s, i) => btn('step:' + t.id + ':' + i, (t.checks.includes(i) ? '☑ ' : '☐ ') + esc(s))).join('')}</div>` : ''}`
  }
  function empty(label = '添加' + names[current()], q = 0, i = 0) {
    return btn('add:' + q, icon([Sun, Leaf, Sunset, Coffee][i]) + '<span>＋ ' + label + '</span>', 'empty')
  }
  function dayStrip(start, n = 7) {
    return `<div class="pweek" style="--cols:${n}">${list(n, (i) => {
      const s = shift(start, i),
        a = tasks().filter((t) => t.day === s && !t.done)
      return btn(
        'date:' + s,
        `<small>周${'日一二三四五六'[date(s).getDay()]}</small><b>${+s.slice(-2)}</b><span>${a
          .slice(0, 4)
          .map((t) => ' <i class="q' + t.q + '"></i>')
          .join('')}</span>`,
        s === day ? 'selected' : s === iso() ? 'now' : '',
      )
    })}</div>`
  }
  function board() {
    let rows =
      filter === '回收站'
        ? db.rows.filter((t) => t.trash)
        : tasks().filter((t) =>
            filter === '当天'
              ? t.day === day
              : filter === '逾期'
                ? t.day < iso() && !t.done
                : filter === '已完成'
                  ? t.done
                  : filter === '待办'
                    ? !t.done
                    : true,
          )
    rows = rows.filter(
      (t) =>
        (!tag || t.tag === tag) &&
        [t.title, t.tag, t.body, ...t.steps].join(' ').toLowerCase().includes(query.toLowerCase()),
    )
    const done = rows.filter((t) => t.done).length
    if (hideDone && !['回收站', '已完成'].includes(filter)) rows = rows.filter((t) => !t.done)
    const all = filter !== '当天'
    rows.sort(
      (a, b) =>
        Number(!!a.done) - Number(!!b.done) ||
        (a.day + (a.time || 'zz')).localeCompare(b.day + (b.time || 'zz')),
    )
    const header =
      (all ? '' : dayStrip(monday(day))) +
      `<div class="ribbon">${btn('filters', esc(tag || query || (filter === '当天' ? '全部' : filter)) + icon(LayoutGrid), 'flag') + btn('hide', icon(hideDone ? EyeOff : Eye) + (hideDone ? '已隐藏' : '显示已完成'))}</div>`
    if (!sub[0] && filter !== '回收站')
      return (
        header +
        `<div class="pgrid">${[2, 0, 3, 1]
          .map((q) => {
            const name = quad[q]
            const a = rows.filter((t) => t.q === q)
            return `<div class="quad q${q}" data-q="${q}"><div class="bind">${rings}</div>${btn('add:' + q, '<i></i>' + name + '<i></i>', 'qtitle', '添加' + name + '任务')}${a.length ? a.map((t) => row(t, all)).join('') : btn('add:' + q, icon([Sun, Leaf, Sunset, Coffee][q]) + ' 添加任务', 'blank')}</div>`
          })
          .join('')}</div>`
      )
    return (
      header +
      (rows.length
        ? rows
            .map(
              (t) =>
                (sub[0] === 2
                  ? `<div class="ptime">${all ? t.day + ' ' : ''}${esc(t.time || '全天')}</div>`
                  : '') + row(t, all),
            )
            .join('')
        : all
          ? '<p>没有匹配的记录</p>'
          : empty())
    )
  }
  function calendar() {
    const mode = sub[1],
      prefix = day.slice(0, 7),
      all = live().filter((t) => t.kind !== 'habit'),
      start = mode === 1 ? monday(day) : day
    if (mode === 3)
      return `<div class="pyear">${list(12, (i) => {
        const m = day.slice(0, 5) + pad(i + 1)
        return btn(
          'month:' + m,
          `<strong>${i + 1} 月</strong><small>${all.filter((t) => t.day.startsWith(m)).length} 项</small><span>${list(
            31,
            (j) => {
              const d = m + '-' + pad(j + 1)
              return iso(date(d)) === d
                ? '<em class="' + (all.some((t) => t.day === d) ? 'marked' : '') + '">' + (j + 1) + '</em>'
                : ''
            },
          )}</span>`,
          m === prefix ? 'selected' : '',
        )
      })}</div>`
    if (mode)
      return (
        dayStrip(start, mode === 1 ? 7 : 3) +
        list(mode === 1 ? 7 : 3, (i) => {
          const s = shift(start, i)
          return `<div class="pday" data-day="${s}">${btn('newday:' + s, s + '　＋')}${all
            .filter((t) => t.day === s)
            .sort((a, b) => a.time.localeCompare(b.time))
            .map((t) => row(t))
            .join('')}</div>`
        })
      )
    return (
      `<div class="pmonth">${[...'一二三四五六日'].map((x) => '<small>' + x + '</small>').join('')}${list(
        42,
        (i) => {
          const s = shift(monday(prefix + '-01'), i),
            a = all.filter((t) => t.day === s)
          return btn(
            'date:' + s,
            `<b>${+s.slice(-2)}</b>${
              a
                .slice(0, 4)
                .map((t) => '<em class="q' + t.q + '">' + esc(t.title) + '</em>')
                .join('') + (a.length > 4 ? '<small>+' + (a.length - 4) + '</small>' : '')
            }`,
            s === day ? 'selected' : s === iso() ? 'now' : !s.startsWith(prefix) ? 'dim' : '',
          )
        },
      )}</div><div class="qhead">${day}${btn('add', icon(Plus), '', '新增任务')}</div>` +
      (all
        .filter((t) => t.day === day)
        .map((t) => row(t))
        .join('') || empty())
    )
  }
  function journal() {
    const a = live()
      .filter((t) => t.kind === current() && !(page === 3 && sub[3] && !t.mood))
      .sort((a, b) => (page === 3 ? -1 : 1) * a.day.localeCompare(b.day))
    return (
      `<div class="pbar">${btn('add', '＋ 新建' + names[current()], 'selected')}${page === 2 && !sub[2] ? btn('template', '备考模板') + btn('read', '阅读模板') : ''}${current() === 'habit' ? '<small>勾选今日打卡</small>' : ''}</div>` +
      (a.map((t) => row(t, true)).join('') || empty())
    )
  }

  function review() {
    const mode = sub[4],
      start = [day, monday(day), day.slice(0, 8) + '01', day.slice(0, 5) + '01-01'][mode],
      n = [1, 7, days(shift(start, 0, 1), start), 12][mode]
    const end = mode === 3 ? shift(start, 0, 12) : shift(start, n)
    const inside = (s) => s >= start && s < end
    const a = db.focus.filter((f) => inside(f.day)),
      done = tasks().filter((t) => inside(t.done)),
      total = (fs) => fs.reduce((v, x) => v + x.minutes, 0)
    const series = Array.from({ length: n }, (_, i) => {
      const d = mode === 3 ? shift(start, 0, i).slice(0, 7) : shift(start, i)
      return total(a.filter((f) => f.day.startsWith(d)))
    })
    return `<div class="metrics"><div>专注分钟<b>${total(a)}</b></div><div>番茄次数<b>${a.length}</b></div><div>完成任务<b>${done.length}</b></div></div><h3>${start} 至 ${shift(end, -1)}</h3><div class="bars">${series.map((v, i) => `<div><small>${v || ''}</small><span style="height:${(v * 120) / Math.max(...series, 1) + 2}px"></span>${mode === 3 ? i + 1 : +shift(start, i).slice(-2)}</div>`).join('')}</div><h3>专注记录</h3>${
      a
        .reverse()
        .map((f) =>
          btn(
            'record:' + db.focus.indexOf(f),
            esc(f.day + '　' + (by(f.id)?.title || '自由专注') + '　' + f.minutes + ' 分钟　✎'),
            'record',
          ),
        )
        .join('') || '<p>完成一次番茄钟后，记录会出现在这里。</p>'
    }${done.map((t) => row(t, true)).join('')}`
  }
  let picked = 0,
    elapsed = 0,
    since = 0
  function focusPage() {
    return `<div class="pstart"><div class="focushead">${btn('nav:4', icon(NotebookPen), '', '专注记录')}${chip('mode:0', '番茄钟', !sub[5])}${chip('mode:1', '正计时', sub[5])}${btn('audio', icon(Headphones), '', '白噪音')}${btn('duration', icon(Settings2), '', '调整时长')}</div>
 ${sub[5] ? btn('zero', '重置秒表', 'pick') : btn('pick', esc(active()?.title || by(picked)?.title || '选择专注计划') + '　✎', 'pick')}
 ${btn('duration', '<b id="dial"></b>', 'dial', '设置时长')}
 ${btn('begin', sub[5] ? (since ? '暂停' : '开始计时') : timer.running ? '暂停' : timer.progress ? '继续' : timer.s.mode && !picked ? '开始' + phases[timer.s.mode] : '开始专注', 'begin')}
 ${study}<div class="suggest"><strong>常用专注</strong>${btn('exit', '去小憩 ↗')}</div><div class="presets">${['阅读 30', '学习 45', '工作 25', '写作 40', '冥想 10', '运动 20', '练琴 30', '整理 15', '复习 50'].map((x) => btn('quick:' + x.split(' ')[1], x + ' 分钟')).join('')}</div></div>`
  }
  function notebook() {
    return `<div class="pcover">${band}<div class="pcoverline">${btn('exit', logo, 'avatar', '返回番茄小憩')}<label>${day.slice(0, 4)}.<br>${day.slice(5, 7)}月${day.slice(-2)}日<input type="date" aria-label="日期" value="${day}"></label>${btn('inbox', icon(Inbox), 'round', '全部待办') + btn('more', icon(CircleEllipsis), 'round', '更多操作')}</div></div>`
  }
  function render(keep = false) {
    restoreClock()
    const top = keep ? find('.pbody')?.scrollTop || 0 : 0
    const score = live().reduce((n, t) => n + Number(!!t.done) + t.logs.length, 0) + db.focus.length
    panel.dataset.skin = db.skin
    panel.classList.toggle('book', page === 0)
    panel.classList.toggle('calbook', page === 1)
    panel.classList.toggle('focusbook', page === 5)

    panel.innerHTML = `<div class="pside"><div class="pbrand">${logo}番茄小憩</div>${nav.map((s, i) => chip('nav:' + i, icon([LayoutGrid, CalendarDays, Target, NotebookPen, ChartColumn, Hourglass][i]) + s, page === i)).join('')}
 <div class="pet">${logo}<b>${['小番茄', '番茄苗', '番茄花', '丰收番茄'][Math.min(3, Math.floor(score / 10))]}</b><small>${score} 点成长 · 完成、打卡或专注 +1</small><progress value="${score % 10}" max="10"></progress></div>
 ${btn('settings', icon(Settings2) + '偏好与备份', 'pconfig')}</div>
 <div class="pcontent"><div class="ptop">${btn('exit', icon(ChevronLeft) + '小憩', '', '返回番茄小憩')}<strong>${nav[page]}</strong>${btn('settings', icon(Settings2), 'mobile', '偏好与备份')}${btn('clock', icon(Timer) + '<span id="ptimer"></span>', 'pclock')}</div>
 <div class="pbody"><div class="pinner">${page === 0 ? notebook() : page === 1 ? '<div class="calart">' + windowArt + '</div>' : ''}<div class="ptools"><div class="pdate">${btn('prev', icon(ChevronLeft), '', '上一段')}<label>${+day.slice(0, 4)} 年 ${+day.slice(5, 7)} 月<input type="date" value="${day}" aria-label="日期"></label>${btn('next', icon(ChevronRight), '', '下一段')}${btn('today', '今天', 'today')}</div>
 <div class="pswitch">${modes[page].map((s, i) => chip('mode:' + i, s, sub[page] === i)).join('')}</div></div>
 ${[board, calendar, journal, journal, review, focusPage][page]()}</div></div>
 ${page === 4 ? '' : btn('add', icon(Plus), 'padd', '新建' + names[current()])}</div>`
    if (page === 5 && !sub[5] && !document.getElementById('app').classList.contains('playing')) {
      const dial = find('.dial'),
        wrap = document.createElement('div')
      wrap.className = 'dial liveDial'
      dial.replaceWith(wrap)
      dial.className = 'timeLabel'
      wrap.append(clock, dial)
    }
    find('.pbody').scrollTop = top
    for (const el of panel.querySelectorAll('input[type=date]'))
      el.onchange = (e) => {
        if (e.target.value) {
          day = e.target.value
          filter = '当天'
          render()
        }
      }
    find('.pside').insertAdjacentHTML(
      'beforeend',
      `<div class="pnav">${btn('nav:0', glyph('plans') + '做计划', page === 0 ? 'here' : '') + btn('nav:1', glyph('calendar') + '视图', page === 1 ? 'here' : '') + btn('add', glyph('add'), 'blackplus', '添加') + btn('nav:5', glyph('timer') + '专注', page === 5 ? 'here' : '') + btn('mine', glyph('account') + '我的', page >= 2 && page < 5 ? 'here' : '')}</div>`,
    )
    const week = find('.pweek')
    if (week) {
      let start
      week.ontouchstart = (e) => (start = e.touches[0].clientX)
      week.ontouchend = (e) => {
        const dx = e.changedTouches[0].clientX - start
        if (Math.abs(dx) > 45) move(dx > 0 ? -1 : 1)
      }
    }

    updateClock()
  }
  function dismiss() {
    sheet?.remove()
    sheet = null
    find('.pcontent').inert = find('.pside').inert = false
  }
  function modal(title, html, fn, ok = '保存') {
    if (sheet) dismiss()
    sheet = document.createElement('div')
    sheet.className = 'psheet'
    sheet.innerHTML = `<form><div class="qhead">${title}${btn('cancel', icon(X), '', '关闭')}</div>${html}<div class="foot">${btn('cancel', '取消')}<button class="selected">${ok}</button></div></form>`
    panel.append(sheet)
    find('.pcontent').inert = find('.pside').inert = true
    const f = find('form')
    f.onsubmit = (e) => {
      e.preventDefault()
      if (fn(Object.fromEntries(new FormData(f)), f) === false) return
      dismiss()
      save()
      render(true)
    }
    f.querySelector('input,textarea,select,.foot button')?.focus()
    return f
  }
  function edit(t) {
    if (t.trash) return
    const task = t.kind === 'task',
      goal = t.kind === 'goal',
      habit = t.kind === 'habit',
      note = t.kind === 'note'
    const input = (name, label, type = 'text', more = '') =>
      `<label>${label}<input name="${name}" type="${type}" value="${esc(t[name])}" ${more}></label>`
    const select = (name, label, options) =>
      `<label>${label}<select name="${name}">${options.map((s, i) => `<option value="${name === 'q' ? i : s}" ${(name === 'q' ? i : s) === t[name] ? 'selected' : ''}>${s || '未选择'}</option>`).join('')}</select></label>`
    const form = modal(
      (t.id ? '编辑' : '新建') + names[t.kind],
      input('title', '标题', 'text', 'required maxlength="160" placeholder="写下这件事…"') +
        '<div class="pair">' +
        input('day', goal ? '截止日期' : '日期', 'date', 'required') +
        input('tag', '分类', 'text', 'maxlength="40" placeholder="学习、生活…"') +
        '</div>' +
        (task
          ? `<div class="pair">${select('q', '优先级', quad)}${select('repeat', '重复 · 完成后生成', ['不重复', '每天', '工作日', '每周', '每月', '每年', '间隔复习'])}${input('time', '开始时间', 'time') + input('end', '结束时间', 'time') + input('minutes', '每次专注（分钟）', 'number', 'min="1" max="120" required') + input('target', '预计番茄数', 'number', 'min="1" max="9999" required')}</div><label class="rem"><input type="checkbox" name="rem" ${t.rem ? 'checked' : ''}> 开始时提醒（应用运行时有效）</label>`
          : '') +
        (habit ? input('target', '挑战天数', 'number', 'min="1" max="9999" required') : '') +
        (note ? select('mood', '心情', ['', '开心', '平静', '期待', '疲惫', '焦虑', '难过']) : '') +
        (task || goal
          ? `<label>${goal ? '里程碑' : '子任务'} · 每行一项<textarea name="steps" rows="3">${esc(t.steps.join('\n'))}</textarea></label>`
          : '') +
        `<label>${note ? '正文' : '备注'}<textarea rows="${note ? 8 : 2}" name="body">${esc(t.body)}</textarea></label>${t.id ? btn('trash:' + t.id, icon(Trash2) + '移到回收站') + btn('copy:' + t.id, '复制为新项') : ''}`,
      (d, f) => {
        if (!d.title.trim()) {
          f.elements.title.focus()
          return false
        }
        if (d.end && d.time && d.end <= d.time) {
          message('结束时间要晚于开始时间')
          return false
        }
        if (d.rem && !d.time) {
          message('请先设置开始时间')
          return false
        }
        const steps = (d.steps || '')
          .split('\n')
          .map((s) => s.trim())
          .filter(Boolean)
        if (d.day !== t.day || d.time !== t.time || !!d.rem !== t.rem) t.alerted = false
        if (d.day !== t.day) delete t.anchor
        if (d.repeat !== t.repeat) t.round = 0
        Object.assign(t, d, {
          title: d.title.trim(),
          tag: d.tag.trim(),
          steps,
          checks: steps.flatMap((s, i) => (s === t.steps[i] && t.checks.includes(i) ? [i] : [])),
          q: Number(d.q || 0),
          minutes: Number(d.minutes || t.minutes),
          target: Number(d.target || 1),
          rem: !!d.rem,
        })
        if (!t.id) {
          t.id = ++db.seq
          db.rows.push(t)
        }
        if (task) {
          if (page === 5 && !timer.running && !timer.progress) {
            picked = t.id
            timer.reset(0)
            timer.set(t.minutes, 0)
            refresh(true)
          }
          day = t.day
          filter = '当天'
          query = tag = ''
          hideDone = false
        }
        lastMinute = ''
      },
    )
    const repeat = form.elements.repeat
    if (repeat) {
      const tip = document.createElement('small')
      tip.textContent = '逐次间隔 1、2、4、7、15、30 天'
      repeat.after(tip)
      repeat.onchange = () => (tip.hidden = repeat.value !== '间隔复习')
      repeat.onchange()
    }
  }
  function settings() {
    const score = live().reduce((n, t) => n + Number(!!t.done) + t.logs.length, 0) + db.focus.length
    modal(
      '偏好与备份',
      about +
        `<div class="pbrand">${logo}番茄成长值　${score}</div><label>主题<select name="skin">${['番茄奶油', '青柠薄荷', '蓝莓牛乳'].map((x, i) => `<option value="${i}" ${db.skin === i ? 'selected' : ''}>${x}</option>`).join('')}</select></label><p>数据只保存在本机。跨端迁移时，请先复制下方全部文本并妥善保存。在另一台设备粘贴并勾选恢复，将替换该设备的计划和专注记录。</p><textarea name="backup" rows="5">${esc(blocked ? storage.getItem(key) : JSON.stringify(db))}</textarea>${btn('select', '全选备份文本')}<label class="rem"><input type="checkbox" name="restore"> 用以上备份替换本机计划</label>`,
      (d) => {
        if (d.restore) {
          try {
            db = readPlan(d.backup)
            blocked = false
            unbind()
            lastMinute = ''
          } catch {
            message('备份无效，未替换数据')
            return false
          }
        } else db.skin = +d.skin
      },
    )
  }
  function unbind() {
    delete timer.s.task
    timer.save()
    sync()
  }
  function act(a, id, arg) {
    if (sheet && !['cancel', 'trash', 'copy', 'select'].includes(a)) dismiss()
    if (a === 'mine' || a === 'more' || a === 'filters') {
      const links =
        a === 'mine'
          ? ['nav:2', 'nav:3', 'nav:4', 'settings', 'exit']
          : a === 'filters'
            ? ['filter:0', 'filter:1', 'filter:2', 'filter:3', 'filter:4', 'filter:5', 'search']
            : [
                'today',
                'prev',
                'next',
                'mode:0',
                'mode:1',
                'mode:2',
                'search',
                'nav:2',
                'nav:3',
                'nav:4',
                'settings',
                'exit',
              ]
      const labels =
        a === 'mine'
          ? ['目标与打卡', '笔记与心情', '统计复盘', '偏好与备份', '返回小憩']
          : a === 'filters'
            ? ['当天', '全部日期', '待办', '逾期', '已完成', '回收站', '搜索和分类']
            : [
                '回到今天',
                '上一周',
                '下一周',
                '四象限',
                '清单',
                '时间线',
                '搜索和分类',
                '目标',
                '手记',
                '统计',
                '设置',
                '返回小憩',
              ]
      modal(
        a === 'mine' ? '我的番茄' : a === 'filters' ? '计划筛选' : '计划选项',
        '<div class="pair">' + links.map((x, i) => btn(x, labels[i])).join('') + '</div>',
        () => {},
        '关闭',
      )
        .querySelector('.foot')
        .remove()
      return
    }
    if (a === 'inbox') {
      filter = '待办'
      tag = query = ''
      render()
      return
    }
    const t = by(+id)
    if (a === 'exit') {
      close()
      return
    }
    if (a === 'audio') {
      close()
      open(null)
      document.getElementById('wideMix')?.click()
      return
    }
    if (a === 'pick') {
      modal(
        '选择专注计划',
        '<select name="task"><option value="0">自由专注</option>' +
          tasks()
            .filter((t) => !t.done)
            .map(
              (t) =>
                `<option value="${t.id}" ${picked === t.id ? 'selected' : ''}>${esc(t.title)} · ${t.minutes} 分钟</option>`,
            )
            .join('') +
          '</select>',
        (d) => {
          if (timer.running || timer.progress) {
            message('请先结束当前计时')
            return false
          }
          picked = +d.task
          if (picked) {
            timer.reset(0)
            timer.set(by(picked).minutes, 0)
            refresh(true)
          }
        },
        '选择',
      )
      return
    }
    if (a === 'zero') {
      elapsed = since = 0
      render()
      return
    }
    if (a === 'duration') {
      if (sub[5]) return
      const mode = timer.s.mode
      modal(
        phases[mode] + '时长',
        '<label>' +
          phases[mode] +
          '（分钟）<input type="number" name="minutes" min="1" max="120" required value="' +
          timer.s.dur[mode] +
          '"></label>',
        (d) => {
          if (timer.running || timer.progress || timer.s.mode !== mode) {
            message('请先结束当前计时')
            return false
          }
          picked = 0
          timer.set(+d.minutes, mode)
          refresh(true)
        },
      )
      return
    }
    if (a === 'quick') {
      close()
      open(null)
      confirmChange(() => {
        unbind()
        timer.reset(0)
        timer.set(+id, 0)
        toggle()
      })
      return
    }
    if (a === 'begin') {
      if (sub[5]) {
        if (since) {
          elapsed += Date.now() - since
          since = 0
        } else since = Date.now()
        render()
        return
      }
      if (picked && !timer.s.mode && !timer.running && !timer.progress && by(picked))
        return act('play', picked, 'current')
      toggle()
      render()
      return
    }

    if (a === 'clock') {
      close()
      open(null)
      return
    }
    if (a === 'record') {
      const record = db.focus[+id]
      const choices = db.rows.filter((t) => t.kind === 'task' && (!t.trash || t.id === record.id))
      modal(
        '编辑专注记录',
        `<label>关联任务<select name="task"><option value="0">自由专注</option>${choices.map((t) => `<option value="${t.id}" ${record.id === t.id ? 'selected' : ''}>${esc(t.title)} · ${t.day}</option>`).join('')}</select></label><label>日期<input name="day" type="date" required value="${record.day}"></label><label>时长（分钟）<input name="min" type="number" min="1" max="120" value="${record.minutes}" required></label><small>仅修订计划统计，首页计时器保留实际完成量。</small>`,
        (d) => {
          record.day = d.day
          record.minutes = +d.min
          record.id = +d.task
        },
      )
      return
    }
    if (a === 'settings') {
      settings()
      return
    }
    if (a === 'select') {
      find('[name=backup]').select()
      return
    }
    if (a === 'cancel') {
      dismiss()
      return
    }
    if (a === 'add') {
      if (page === 4) {
        page = 0
        render()
      }
      add(+id || 0)
      return
    }
    if (a === 'newday') {
      day = id
      render()
      add()
      return
    }
    if (a === 'edit') {
      edit(t)
      return
    }
    if (a === 'copy') {
      edit({ ...t, id: 0, done: '', logs: [], checks: [], next: null, alerted: false })
      return
    }
    if (a === 'search') {
      modal(
        '搜索和分类',
        `<label>标题、备注、子任务<input name="query" value="${esc(query)}"></label><label>分类<select name="tag"><option value="">全部分类</option>${[
          ...new Set(
            live()
              .map((t) => t.tag)
              .filter(Boolean),
          ),
        ]
          .map((x) => `<option ${tag === x ? 'selected' : ''}>${esc(x)}</option>`)
          .join('')}</select></label>`,
        (d) => {
          query = d.query.trim()
          tag = d.tag
          filter = '全部'
          hideDone = false
        },
        '搜索',
      )
      return
    }
    if (a === 'play') {
      close()
      open(null)
      confirmChange(() => {
        timer.reset(0)
        timer.set(arg === 'current' ? timer.s.dur[0] : t.minutes, 0)
        timer.s.task = t.id
        toggle()
        sync()
      })
      return
    }
    if (a === 'prev' || a === 'next') {
      move(a === 'prev' ? -1 : 1)
      return
    }
    if (a === 'template' || a === 'read') {
      add()
      find('[name=title]').value = a === 'read' ? '读完一本书' : '备考计划'
      find('[name=steps]').value =
        a === 'read' ? '选书并分章节\n完成精读\n写读书笔记' : '梳理考纲\n分章节练习\n限时模拟\n复盘错题'
      return
    }
    if (a === 'purge') {
      modal(
        '永久删除？',
        '<p>删除后无法恢复。</p>',
        () => {
          db.rows = db.rows.filter((x) => x !== t)
        },
        '永久删除',
      )
      return
    }
    if (a === 'trash') {
      if (picked === t.id) picked = 0
      dismiss()
      t.trash = true
      if (t === active()) unbind()
      message('已移到回收站 · 点击撤销', () => {
        t.trash = false
        save()
        render()
      })
    }
    if (a === 'restore') t.trash = false
    if (a === 'step') {
      const i = +arg
      t.checks = t.checks.includes(i) ? t.checks.filter((x) => x !== i) : [...t.checks, i]
    }
    if (a === 'done') {
      if (t.kind === 'habit') {
        const d = iso()
        t.logs = t.logs.includes(d) ? t.logs.filter((s) => s !== d) : [...t.logs, d]
        if (t.logs.length === t.target) message('挑战达成！')
      } else finish(db, t)
      sound.buzz(1)
    }
    if (a === 'nav') {
      page = +id
      filter = '当天'
      tag = query = ''
    }
    if (a === 'date' || a === 'today') {
      day = id || iso()
      filter = '当天'
      tag = query = ''
      if (page === 1 && !sub[1]) {
        render()
        find('.pinner .qhead')?.scrollIntoView({ block: 'nearest' })
        return
      }
    }
    if (a === 'month') {
      day = id + '-01'
      sub[1] = 0
    }
    if (a === 'mode') sub[page] = +id
    if (a === 'filter') {
      filter = ['当天', '全部', '待办', '逾期', '已完成', '回收站'][+id]
      tag = query = ''
    }
    if (a === 'hide') hideDone = !hideDone
    if (['done', 'trash', 'restore', 'step'].includes(a)) {
      save()
      render(true)
    } else render()
  }
  panel.onclick = (e) => {
    const b = e.target.closest('[data-do]')
    if (b) act(...b.dataset.do.split(':'))
    else if (e.target === sheet) dismiss()
  }
  panel.onkeydown = (e) => {
    if (e.key === 'Escape') {
      e.preventDefault()
      back()
    }
  }
  panel.ondragstart = (e) => {
    drag = by(+e.target.closest('[data-row]')?.dataset.row)
  }
  panel.ondragover = (e) => {
    if (drag && e.target.closest('[data-q],[data-day]')) e.preventDefault()
  }
  panel.ondrop = (e) => {
    const z = e.target.closest('[data-q],[data-day]')
    if (!z || !drag) return
    e.preventDefault()
    if (z.dataset.day) {
      drag.day = z.dataset.day
      drag.alerted = false
      lastMinute = ''
      delete drag.anchor
    } else drag.q = +z.dataset.q
    const before = by(+e.target.closest('[data-row]')?.dataset.row)
    if (before && drag !== before) {
      db.rows.splice(db.rows.indexOf(drag), 1)
      db.rows.splice(db.rows.indexOf(before), 0, drag)
    }
    drag = null
    save()
    render(true)
  }
  panel.ondragend = () => (drag = null)
  function updateClock() {
    const dial = find('#dial')
    if (dial) {
      const v = sub[5] ? format(elapsed + (since ? Date.now() - since : 0)) : format(timer.remaining)
      if (dial.textContent !== v) dial.textContent = v
    }
    const el = find('#ptimer')
    if (el) {
      const v = phases[timer.s.mode] + ' ' + format(timer.remaining)
      if (el.textContent !== v) el.textContent = v
    }
  }
  function tick() {
    if (!panel.hidden) updateClock()
    const now = new Date(),
      stamp = iso(now) + 'T' + pad(now.getHours()) + ':' + pad(now.getMinutes())
    if (lastMinute === stamp) return
    if (lastMinute && lastMinute.slice(0, 10) !== iso(now) && day === lastMinute.slice(0, 10) && !sheet) {
      day = iso(now)
      if (!panel.hidden) render()
    }
    if (lastMinute.slice(0, 10) !== stamp.slice(0, 10)) sync()
    lastMinute = stamp
    const due = tasks().filter(
      (t) => !t.done && t.time && t.rem && !t.alerted && t.day === iso(now) && t.day + 'T' + t.time <= stamp,
    )
    if (!due.length) return
    due.forEach((t) => (t.alerted = true))
    save()
    message(
      '到时间了 · ' + due.map((t) => t.title).join('、'),
      () => {
        if (!sheet) locate(due[0])
      },
      15000,
    )
    if (prefs.alarm) {
      sound.play('metal', 0, 0.6, 0.84, true)
      sound.buzz(2)
    }
  }
  sync()
  return {
    show,
    canFold: () => !panel.hidden && !sheet && page === 5 && !sub[5] && !picked,
    today,
    activeTitle: () => active()?.title || '',
    tick,
    back,
    unbind,
    get shown() {
      return !panel.hidden
    },
    complete(e) {
      if (e.mode !== 0) return
      const t = active()
      db.focus.push({ id: t?.id || 0, day: iso(new Date(e.at)), minutes: timer.s.dur[0] })
      unbind()
      save()
      picked = 0
      if (!panel.hidden && !sheet) render(true)
      if (t)
        message(t.title + ' · 已专注 ' + count(t) + '/' + t.target + ' 次', () => {
          if (!sheet) locate(t)
        })
    },
  }
}
