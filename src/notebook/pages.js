import { diarySearch, monthDiary, stamp } from './journal.js'
import { focusPlot } from './plot.js'
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  CircleCheck,
  Clock3,
  Check,
  Plus,
  Pause,
  Play,
  MoreHorizontal,
  NotebookPen,
  ArrowUpRight,
  LayoutGrid,
  ListChecks,
  Search,
  Star,
  Inbox,
  Circle,
  ListStart,
  Rows3,
  PencilLine,
  Leaf,
  Sun,
  Moon,
  Coffee,
  Flame,
  RefreshCcw,
  Trash2,
  Undo2,
  ArrowDownToLine,
  Timer,
  ChevronDown,
  MoveRight,
  Settings2,
  ChartColumn,
  Heart,
  BookOpen,
  Sprout,
  Target,
  Sparkles,
  Headphones,
  Flower2,
  CloudRain,
  ArrowRight,
  CheckCheck,
  ListFilter,
  ChevronUp,
  CircleHelp,
  Bookmark,
  HeartPulse,
  Gamepad2,
  CalendarClock,
} from 'lucide'
import { icon, esc, btn, chip, list, quad, kindNames } from './ui.js'
import { iso, shift, date, monday, days, pad, streak } from '../plan-model.js'
import { minutes, tally, durationText } from '../workbook.js'
import { range, hm, at, overlaps } from '../agenda.js'
import { format } from '../timer.js'
import { band, rings, study, windowArt } from '../plan-art.js'
import { sticker } from './stickers.js'
import { period } from './period.js'
import { Palette, ImageDown } from 'lucide'
import { display, exhibits } from '../travels/index.js'
import { themeAt } from '../skins.js'
import { timeGrid } from './timeline.js'
import { garden } from './garden.js'
const dayName = (s) => '周' + '日一二三四五六'[date(s).getDay()]
const dayShort = (s) => +s.slice(5, 7) + ' 月 ' + +s.slice(-2) + ' 日'
export const pages = ['今日计划', '日程', '目标与习惯', '手记', '统计复盘', '专注', '我的']
export const tabs = [
  ['四象限', '清单', '时间线'],
  ['月', '周', '三日', '年', '日'],
  ['目标', '习惯', '倒数日'],
  ['笔记', '心情'],
  ['日', '周', '月', '年'],
  ['番茄钟', '正计时'],
  [],
]
const categories = ['当天', '全部', '待办', '逾期', '已完成', '回收站', '下一项', '收件箱']
export const formKind = (page, mode) =>
  page === 2 ? ['goal', 'habit', 'count'][mode] : page === 3 ? 'note' : 'task'
const flag = (t) => '<i class="flag q' + t.q + '"></i>'
const r1 = (v) => String(Math.round(v * 10) / 10)
const percent = (a, b) => (b ? Math.round((100 * a) / b) : 0)
const goalDate = (day) => (day === iso() ? '今天' : dayShort(day))
export function pagesFor(state, book, timer, toys) {
  const { page, day, sub, filter, hideDone, query, tag } = state
  const mode = sub[page],
    kind = formKind(page, mode),
    db = book.db
  const live = db.rows.filter((t) => !t.trash),
    tasks = live.filter((t) => t.kind === 'task'),
    today = iso()
  const focusById = new Map(),
    byDay = new Map(),
    index = new Map()
  for (const f of db.focus) {
    if (!focusById.has(f.id)) focusById.set(f.id, [])
    focusById.get(f.id).push(f)
  }
  for (const t of live) {
    index.set(t.id, t)
    if (t.kind === 'habit' || t.undated) continue
    if (!byDay.has(t.day)) byDay.set(t.day, [])
    byDay.get(t.day).push(t)
  }
  const stampCount = (t) => tally(focusById.get(t.id) || [])
  const selected = tasks.filter((t) => !t.undated && t.day === day)
  const completed = selected.filter((t) => t.done).length
  const dayTasks = (t) => byDay.get(t) || []
  const iconButton = (action, label, i) => btn(action, icon(i), 'roundBtn', label)
  const heading = (title, actions = '', eyebrow = '') =>
    `<div class="pageHeading"><div>${eyebrow ? '<small>' + eyebrow + '</small>' : ''}<h2>${title}</h2></div><div class="tight">${actions}</div></div>`
  const choice = () =>
    `<div class="tabRow">${tabs[page].map((s, i) => chip('mode:' + i, s, mode === i)).join('')}</div>`
  function dateBar() {
    const label =
      page === 0
        ? dayShort(day)
        : mode === 3
          ? day.slice(0, 4) + ' 年'
          : mode === 4 || (page === 4 && mode === 0)
            ? dayShort(day)
            : day.slice(0, 4) + ' 年 ' + +day.slice(5, 7) + ' 月'
    return `<div class="dateBar">${iconButton('prev', '上一段', ChevronLeft)}
    <label>${label}<input type="date" value="${day}" aria-label="选择日期"></label>
    ${iconButton('next', '下一段', ChevronRight)}${btn('today', '今天', 'todayBtn')}</div>`
  }
  function week(start = monday(day), n = 7) {
    return `<div class="week" style="--cols:${n}">${list(n, (i) => {
      const d = shift(start, i),
        rows = dayTasks(d).filter((t) => !t.done)
      return btn(
        'date:' + d,
        `<small>${dayName(d).slice(-1)}</small><b>${+d.slice(-2)}</b><span>${rows.slice(0, 4).map(flag).join('')}</span>`,
        d === day ? 'selected' : d === today ? 'now' : '',
        d + ' ' + dayName(d) + '，' + rows.length + ' 项',
        'data-day="' + d + '"',
      )
    })}</div>`
  }
  function row(t, full = false, compact = false, preview = false) {
    const task = t.kind === 'task',
      habit = t.kind === 'habit',
      goal = t.kind === 'goal',
      count = t.kind === 'count',
      active = book.active === t,
      done = habit ? t.logs.includes(today) : !!t.done
    const q = db.queue.indexOf(t.id),
      duration = stampCount(t),
      left = days(t.day, today),
      steps = t.steps.length
    const meta = [
      t.undated ? '无日期' : full && goalDate(t.day),
      t.time + (t.end ? '–' + t.end : ''),
      t.tag && '#' + t.tag,
      t.mood,
      t.repeat && t.repeat !== '不重复' && t.repeat,
      task && q >= 0 && '排队 ' + (q + 1),
      task && (duration || t.target > 1) && duration + '/' + t.target + ' 番茄',
      habit && '连续 ' + streak(t) + ' 天',
      steps && t.checks.length + '/' + steps + ' 步',
      t.goal && index.get(t.goal)?.title,
    ].filter(Boolean)
    const subtext = meta.map(esc).join('　')
    return `<article class="taskRow q${t.q} ${done ? 'checked' : ''} ${active ? 'isCurrent' : ''} ${compact ? 'dense' : ''}" data-row="${t.id}" draggable="${task && !t.trash}">
    <div class="rowLine">
    ${!t.trash && (task || goal || habit) ? btn('done:' + t.id, done ? icon(Check) : '', 'box', done ? '取消完成 ' + t.title : '完成 ' + t.title, 'aria-pressed="' + done + '"') : ''}
    ${btn((t.trash ? 'restore:' : 'edit:') + t.id, `<span>${t.kind === 'note' ? stamp(t.mood) : ''}${esc(t.title)}</span>${subtext ? '<small>' + subtext + '</small>' : ''}`, 'prtext')}
    ${
      t.trash
        ? iconButton('restore:' + t.id, '恢复', Undo2) + iconButton('purge:' + t.id, '永久删除', Trash2)
        : task && !done
          ? btn(
              'play:' + t.id,
              icon(active && timer.running ? Pause : Play),
              'go',
              active ? timer.action + ' ' + t.title : '专注 ' + t.title,
            )
          : count
            ? '<b class="daysLeft">' +
              (left === 0 ? '今天' : (left > 0 ? '还有 ' : '已过 ') + Math.abs(left) + ' 天') +
              '</b>'
            : goal
              ? iconButton('split:' + t.id, '把里程碑排进日历', CalendarDays)
              : ''
    }
    </div>
    ${
      preview
        ? ''
        : `${t.undated && !t.done && !t.trash ? '<div class="queueTools">' + btn('assign:' + t.id, '今天做') + btn('assign:' + t.id + ':1', '明天做') + btn('edit:' + t.id, '选日期') + '</div>' : ''}
    ${filter === 6 && !t.trash ? '<div class="queueTools">' + (q > 0 ? btn('first:' + t.id, '置顶') + btn('up:' + t.id, '前移') : '<small>队首</small>') + (q < db.queue.length - 1 ? btn('down:' + t.id, '后移') : '') + btn('queue:' + t.id, '移出队列') + '</div>' : ''}
    ${!t.trash && steps ? '<div class="steps">' + t.steps.map((s, i) => btn('step:' + t.id + ':' + i, icon(t.checks.includes(i) ? CircleCheck : Circle) + esc(s), t.checks.includes(i) ? 'struck' : '')).join('') + '</div>' : ''}
    ${
      habit && !t.trash
        ? '<div class="habit">' +
          list(7, (i) => {
            const d = shift(today, i - 6),
              has = t.logs.includes(d)
            return btn(
              'log:' + t.id + ':' + d,
              has ? icon(Check) : String(+d.slice(-2)),
              has ? 'selected' : '',
              d + (has ? ' 取消打卡' : d < t.day ? ' 还没开始' : ' 打卡'),
              d < t.day && !has ? 'disabled' : '',
            )
          }) +
          '<b>' +
          t.logs.length +
          '/' +
          t.target +
          '</b></div>'
        : ''
    }
    ${!t.trash && t.kind === 'note' ? btn('edit:' + t.id, (t.photo ? '<img alt="手记照片" src="' + esc(t.photo) + '">' : '') + esc(t.body.slice(0, 250)), 'noteBody') : ''}
    ${goal ? '<progress max="' + Math.max(1, steps) + '" value="' + (done ? Math.max(1, steps) : t.checks.length) + '"></progress>' : ''}
    `
    }
    </article>`
  }
  const newRow = (q = 0) => btn('add:' + q, icon(Plus) + '添加' + kindNames[kind], 'blankRow')
  function board() {
    let rows =
      filter === 5
        ? db.rows.filter((t) => t.trash)
        : tasks.filter(
            (t) =>
              [
                !t.undated && t.day === day,
                true,
                !t.done,
                !t.undated && t.day < today && !t.done,
                !!t.done,
                false,
                db.queue.includes(t.id),
                t.undated && !t.done,
              ][filter],
          )
    rows = rows.filter(
      (t) =>
        (!tag || tag === t.tag) &&
        [t.title, t.tag, t.body, ...t.steps].join(' ').toLowerCase().includes(query.toLowerCase()),
    )
    if (hideDone && ![4, 5].includes(filter)) rows = rows.filter((t) => !t.done)
    rows.sort((a, b) =>
      filter === 6
        ? db.queue.indexOf(a.id) - db.queue.indexOf(b.id)
        : Number(!!a.done) - Number(!!b.done) ||
          (a.day + (a.time || 'zz')).localeCompare(b.day + (b.time || 'zz')),
    )
    const title = filter ? categories[filter] : day === today ? '今日计划' : dayShort(day) + '的计划'
    const overdue = tasks.filter((t) => !t.undated && !t.done && t.day < today)
    const unsorted = tasks.filter((t) => !t.done && t.undated).length
    const controls =
      btn(
        'inbox',
        icon(Inbox) + (unsorted ? '<span>' + unsorted + '</span>' : ''),
        'roundBtn inboxBtn',
        '无日期收件箱 · ' + unsorted + ' 项',
        'aria-pressed="' + (filter === 7) + '"',
      ) +
      iconButton('search', '搜索和分类', Search) +
      iconButton('more', '更多操作', MoreHorizontal) +
      btn('add', icon(Plus) + '新计划', 'hot', '新建任务')
    const h = heading(
      title + `<span class="numMark">${filter ? rows.length : completed + ' / ' + selected.length}</span>`,
      controls,
      day.slice(0, 4) + '　' + dayName(day) + '　' + dayShort(day),
    )
    const tools = `<div class="boardTools">${choice()}<div>${btn('filters', icon(ListFilter) + esc(query || tag || categories[filter]), 'filterBtn', '筛选任务') + iconButton('undo', '撤销修改', Undo2)}</div></div>`
    const capture = `<form class="capture"><span>${icon(PencilLine)}</span><input id="captureText" maxlength="300" aria-label="快速添加任务" placeholder="${filter === 7 ? '先记下来，想好了再排日期' : '写下计划，试试 明天 9:00 阅读 #学习'}"><button aria-label="添加到计划" title="添加到计划">${icon(ArrowRight)}</button></form>`
    const pre =
      h +
      (filter === 7
        ? '<div class="between inboxHead"><span>不设日期，随时安排</span>' +
          btn('today', '回到今天') +
          '</div>'
        : '') +
      (!filter ? week() : '') +
      (filter !== 5 ? capture : '') +
      tools +
      (overdue.length && !filter && day === today
        ? btn('reviewDay', icon(CalendarClock) + overdue.length + ' 项已过期，重新安排', 'pendingNote')
        : '')
    if (!mode && ![5, 6].includes(filter))
      return (
        pre +
        `<div class="pgrid">${[2, 0, 3, 1]
          .map((q) => {
            const items = rows.filter((t) => t.q === q)
            return `<div data-q="${q}" class="quad q${q}">${btn('add:' + q, icon([Sun, Leaf, Flame, Coffee][q]) + quad[q] + '<span>' + items.length + '</span>' + icon(Plus), 'qtitle', '添加' + quad[q] + '任务')}
    <div class="qbody">${items.length ? items.map((t) => row(t, !!filter, true)).join('') : btn('add:' + q, sticker(q) + '<span>记一件事</span>', 'emptyQ', quad[q] + ' 添加任务')}</div></div>`
          })
          .join('')}</div>` +
        miniTools()
      )
    if (mode === 2 && !filter) {
      const loose = rows.filter((t) => !t.time)
      return (
        pre +
        timeGrid(day, 1, day, () => rows) +
        (loose.length ? '<h3>待安排</h3>' + loose.map((t) => row(t)).join('') : '') +
        miniTools()
      )
    }
    return (
      pre +
      '<div class="listPage">' +
      (rows
        .map((t) => {
          if (mode !== 2) return row(t, !!filter)
          return `<div class="timeBlock"><time>${esc(t.time || '全天')}<small>${esc(t.end)}</small></time><div>${row(t, !!filter)}${overlaps(t, rows).length ? '<small class="warning">与其他安排重叠</small>' : ''}</div></div>`
        })
        .join('') || '<p class="muted">这里暂时没有记录</p>') +
      '</div>' +
      miniTools()
    )
  }
  function miniTools() {
    return `<div class="planFoot">${btn('arrange', icon(CalendarClock) + '自动排程') + btn('bulk', icon(ListChecks) + '批量添加') + btn('templates', icon(NotebookPen) + '模板') + btn('reviewDay', icon(Moon) + '收尾')}</div>`
  }
  function calendar() {
    const prefix = day.slice(0, 7)
    const head =
      heading(
        '日程',
        iconButton('ical', '日历导入与导出', ArrowDownToLine) +
          iconButton('arrange', '自动排程', CalendarClock) +
          btn('add', icon(Plus) + '新计划', 'hot'),
      ) + `<div class="calTools">${dateBar()}${choice()}</div>`
    if (mode === 3)
      return (
        head +
        `<div class="yearGrid">${list(12, (i) => {
          const m = day.slice(0, 5) + pad(i + 1),
            n = new Date(+day.slice(0, 4), i + 1, 0).getDate()
          return btn(
            'month:' + m,
            `<strong>${i + 1} 月</strong><span>${list((date(m + '-01').getDay() + 6) % 7, () => '<i></i>')}${list(n, (j) => '<i class="' + (dayTasks(m + '-' + pad(j + 1)).length ? 'marked' : '') + '">' + (j + 1) + '</i>')}</span>`,
            m === prefix ? 'selected' : '',
          )
        })}</div>`
      )
    const agenda = (d) =>
      dayTasks(d)
        .slice()
        .sort((a, b) => a.time.localeCompare(b.time))
        .map((t) => row(t))
        .join('')
    if (mode) {
      const n = mode === 1 ? 7 : mode === 4 ? 1 : 3,
        start = mode === 1 ? monday(day) : day
      const toggles =
        '<div class="between timeSwitch">' +
        btn('newday:' + day, icon(Plus) + dayShort(day), 'smallLink') +
        '<div class="tabRow">' +
        chip('scheduleView:time', '时间表', !state.asList) +
        chip('scheduleView:list', '日程单', state.asList) +
        '</div></div>'
      if (!state.asList) {
        const extra = list(n, (i) =>
          dayTasks(shift(start, i))
            .filter((t) => !t.time || t.kind !== 'task')
            .map((t) => row(t, true))
            .join(''),
        )
        return (
          head + toggles + timeGrid(start, n, day, dayTasks) + (extra ? '<h3>全天与待安排</h3>' + extra : '')
        )
      }
      return (
        head +
        toggles +
        week(start, n) +
        list(n, (i) => {
          const d = shift(start, i)
          return `<div class="dayGroup" data-day="${d}">${btn('newday:' + d, dayName(d) + '　' + dayShort(d) + icon(Plus), d === day ? 'selected' : '')}${agenda(d) || '<small>空闲</small>'}</div>`
        })
      )
    }
    const start = monday(prefix + '-01')
    return (
      head +
      `<div class="monthGrid">${[...'一二三四五六日'].map((x) => '<small>' + x + '</small>').join('')}${list(
        42,
        (i) => {
          const d = shift(start, i),
            a = dayTasks(d)
          return btn(
            'date:' + d,
            `<b>${+d.slice(-2)}</b>${a
              .slice(0, 3)
              .map((t) => '<em class="q' + t.q + '">' + esc(t.title) + '</em>')
              .join('')}${a.length > 3 ? '<small>+' + (a.length - 3) + '</small>' : ''}`,
            d === day ? 'selected' : d === today ? 'now' : d.startsWith(prefix) ? '' : 'dim',
            d,
            'data-day="' + d + '"',
          )
        },
      )}</div><div class="selectedDay">${dayShort(day)}　${dayName(day)}${iconButton('add', '添加计划', Plus)}</div>${agenda(day) || newRow()}`
    )
  }
  function journal() {
    const rows = live
      .filter((t) => t.kind === kind)
      .sort((a, b) => (page === 3 ? -1 : 1) * (a.day.localeCompare(b.day) || a.id - b.id))
    const head = heading(pages[page], btn('add', icon(Plus) + '新建' + kindNames[kind], 'hot')) + choice()
    if (page === 3 && mode) return head + monthDiary({ db, day, notes: rows, row, dateBar, toys })
    let picks =
      kind === 'goal'
        ? btn('template', '备考计划') + btn('read', '读完一本书') + btn('templateRun', '跑步入门')
        : kind === 'note'
          ? btn('journal', '今日回顾') + btn('gratitude', '三件小事')
          : kind === 'habit'
            ? btn('challenge', '发起挑战')
            : ''
    return (
      head +
      `<div class="templateBar">${picks}</div>` +
      (page === 3 && rows.length ? diarySearch() : '') +
      (rows.map((t) => row(t, true)).join('') ||
        `<div class="notebookEmpty">${page === 3 ? windowArt : study}${newRow()}</div>`)
    )
  }

  function stats() {
    const { start, end, n, records, done, due, series, breathing, total, rounds } = period(
      db,
      day,
      mode,
      state.trailing,
    )
    const metric = (label, n) => `<div><b>${n}</b><span>${label}</span></div>`
    const q = quad.map((label, i) => done.filter((t) => t.q === i).length)
    const keys = [0, 1, 2, 3].filter((i) => q[i])
    let a = 0
    const pie = keys
      .map((i) => {
        const prev = a
        a += (q[i] * 100) / done.length
        return 'var(--q' + i + ') ' + prev + '% ' + a + '%'
      })
      .join(',')
    const tags = new Map()
    records.forEach((f) => {
      const tag = index.get(f.id)?.tag || '未分类'
      tags.set(tag, (tags.get(tag) || 0) + minutes([f]))
    })
    return (
      heading(
        '统计复盘',
        btn('addRecord', icon(Plus) + '补记', 'hot') +
          iconButton('makePoster', '复盘明信片', ImageDown) +
          iconButton('exportStats', '导出本期专注记录 CSV', ArrowDownToLine),
      ) +
      `<div class="calTools">${dateBar()}${choice()}</div>
    <div class="metrics">${metric('专注分钟', r1(total)) + metric('番茄次数', rounds) + metric('完成任务', done.length) + metric('休息分钟', r1(breathing))}</div>
    ${mode === 1 ? '<div class="tabRow">' + chip('weekBasis:calendar', '自然周', !state.trailing) + chip('weekBasis:trailing', '截至所选日近 7 天', state.trailing) + '</div>' : ''}
    <h3>${start} — ${shift(end, -1)}</h3>
    ${focusPlot(series, mode)}
    <div class="summaryRows"><div><b>${percent(due.filter((t) => t.done).length, due.length)}%</b><small>按计划日期完成</small></div><div><b>${durationText(records.length ? [records.reduce((a, b) => (minutes([a]) > minutes([b]) ? a : b))] : [])}</b><small>最长记录</small></div><div><b>${new Set(records.map((f) => f.day)).size} 天</b><small>有专注记录</small></div></div>
    <div class="distribution"><div class="pie" style="background:${pie ? 'conic-gradient(' + pie + ')' : 'var(--soft)'}"><b>${done.length}</b></div><div>${quad.map((label, i) => '<span>' + flag({ q: i }) + label + '　' + q[i] + '</span>').join('')}</div></div>
    ${
      tags.size
        ? '<h3>专注分类</h3>' +
          [...tags]
            .sort((a, b) => b[1] - a[1])
            .map(
              ([label, m]) =>
                `<div class="tagMeter"><span>${esc(label)}</span><progress value="${m}" max="${minutes(records)}"></progress>${r1(m)} 分钟</div>`,
            )
            .join('')
        : ''
    }
    <h3>专注记录</h3>${
      records
        .slice()
        .reverse()
        .map((f) =>
          btn(
            'record:' + db.focus.indexOf(f),
            `<time>${dayShort(f.day)} ${esc(f.time || '')}</time><span>${esc(index.get(f.id)?.title || f.title || '自由专注')}</span><b>${f.kind === 'forward' ? '正计时 ' : ''}${f.seconds && f.seconds % 60 ? format(f.seconds * 1000) : f.minutes + ' 分钟'}</b>${icon(PencilLine)}`,
            'record',
          ),
        )
        .join('') || '<p class="muted">从任务开始一次专注，结束后在这里查看。</p>'
    }
    ${done.length ? '<h3>完成任务</h3>' + done.map((t) => row(t, true)).join('') : ''}`
    )
  }
  function me() {
    const points = book.growth,
      rank = Math.min(4, Math.floor(points / 8))
    const label = ['初芽', '嫩叶', '开花', '青果', '丰收'][rank]
    const n = live.filter((t) => t.kind === 'habit' && t.logs.includes(today)).length
    const shortcut = (id, i, title, meta) =>
      btn(
        id,
        icon(i) + '<span><b>' + title + '</b><small>' + esc(meta) + '</small></span>' + icon(ChevronRight),
        'myLink',
      )
    return (
      heading('我的小院', iconButton('settings', '偏好与备份', Settings2)) +
      `<div class="terrace">${btn('petPlay', garden(rank, db.pet.hat, db.pet.shoes), 'gardenArt', '照顾番茄伙伴')}<div class="petInfo"><h3>${esc(db.pet.name)}</h3><span>${label}　${points} 点成长</span><progress max="8" value="${rank === 4 ? 8 : points % 8}"></progress>${btn('petPlay', icon(Sprout) + '进小院', 'hot') + btn('pet', icon(Sparkles) + '换装', 'subtle')}</div></div>
   <div class="summaryRows">${[
     ['今日完成', tasks.filter((t) => t.done === today).length],
     ['打卡习惯', n],
     ['专注分钟', r1(minutes(db.focus.filter((f) => f.day === today)))],
   ]
     .map(([k, v]) => '<div><b>' + v + '</b><small>' + k + '</small></div>')
     .join('')}</div>
   ${shortcut('skins', Palette, '外观与皮肤', themeAt(db.skin).name + ' · 常驻与限定系列')}
   ${shortcut('figures', Sparkles, '计时摆件', display(db.settings.figure).name + ' · 专注旅程')}
   ${shortcut('templates', NotebookPen, '计划模板', '常用安排、我的模板和按日复制')}
   ${shortcut('nav:2', Target, '目标与习惯', '里程碑、挑战、习惯和倒数日')}
   ${shortcut('nav:3', BookOpen, '手记与心情', '照片、笔记和今日回顾')}
   ${shortcut('nav:4', ChartColumn, '统计复盘', '专注历史、分类与四象限')}
   ${shortcut('ritual', Heart, '小憩偏好', '指定休息玩具、风景与白噪音')}
   ${shortcut('reviewDay', Moon, '今日收尾', '延期、复盘和明日安排')}
   ${shortcut('settings', Bookmark, '偏好与备份', '主题、日历和本机数据')}
   ${shortcut('system', Settings2, '软件设置', '声音、折叠桌钟、官网和更新')}`
    )
  }
  function sessions() {
    const t = book.active,
      other = book.next.filter((x) => t !== x)
    const completed = t && stampCount(t)
    return (
      heading(
        '专注安排',
        iconButton('nav:4', '查看记录', NotebookPen) +
          iconButton('audio', '风景与声音', Headphones) +
          iconButton('duration', '设置时长', Settings2),
      ) +
      `<div class="tabRow">${chip('type:pomodoro', '番茄钟', !timer.forward) + chip('type:forward', '正计时', timer.forward)}</div>
   <div class="sessionBox">${btn('pick', esc(t?.title || timer.s.topic || '选择专注任务') + icon(ChevronDown), 'pick')}
    <strong id="dial">${format(timer.remaining)}</strong><small>${t ? completed + ' / ' + t.target + ' 个番茄　' : ''}${timer.label}</small>
    <div class="tight">${btn('begin', icon(timer.running ? Pause : Play) + timer.action, 'hot begin') + btn(timer.forward ? 'finishForward' : 'duration', timer.forward ? '结束并记录' : '调整时长', 'subtle')}</div></div>
   ${btn('figures', '<span>' + icon(Sparkles) + '计时摆件 · ' + display(db.settings.figure).name + '</span><div>' + exhibits.map((f) => '<img class="' + (f === display(db.settings.figure) ? 'chosen' : '') + '" alt="" src="' + f.thumb + '">').join('') + '</div>' + icon(ChevronRight), 'subtle figureEntry')}
   <div class="between"><h3>接下来</h3><div class="tight">${btn('queueView', icon(ListStart) + '队列 ' + db.queue.length) + btn('add', icon(Plus) + '新任务')}</div></div>
   ${
     other
       .slice(0, 5)
       .map((x) => row(x, true))
       .join('') || '<p class="muted">待办和排队中的任务会出现在这里。</p>'
   }
   <h3>快速开始</h3><div class="presets">${['阅读 30', '学习 45', '工作 25', '写作 40', '冥想 10', '运动 20', '练琴 30', '整理 15', '复习 50'].map((x) => btn('quick:' + x.split(' ')[1] + ':' + x.split(' ')[0], x + ' 分钟')).join('')}</div>`
    )
  }
  function playStrip() {
    const toy = toys.find((t) => t.id === (book.active?.toy || db.settings.breakToy)) || toys[0]
    const chosen = [
      toy,
      ...toys.filter(
        (t) => ['koi', 'wrap', 'slime', 'sand', 'paw', 'pudding', 'ice'].includes(t.id) && t !== toy,
      ),
    ].slice(0, 3)
    return `<div class="breakStrip">${btn('ritual', '<strong>小憩时玩</strong><small>' + esc(toy.name) + ' ' + icon(ChevronDown) + '</small>', 'breakChoice')}
   ${chosen.map((t) => btn('toy:' + t.id, `<img src="${window.thumbnails[t.id] || ''}" alt="">`, 'toyPick', t.name)).join('')}
   ${btn('toys', icon(ArrowUpRight), 'roundBtn', '全部玩具')}</div>`
  }
  function miniature() {
    const a = book.next.slice(0, 12)
    const slider =
      a.length < 2
        ? ''
        : `<div class="peekSwitch">
     ${iconButton('slide:-1', '上一项待办', ChevronLeft)}
     <small id="peekNumber" aria-live="polite">1 / ${a.length}</small>
     ${iconButton('slide:1', '下一项待办', ChevronRight)}</div>`
    return `<div class="peekBody">${btn('peekToday', '<span>今日计划</span><b>' + completed + ' / ' + selected.length + '</b>' + icon(ChevronRight), 'peekTitle') + slider + iconButton('add', '添加计划', Plus)}</div>
    ${a.length ? '<div class="peekRoll" role="region" aria-label="接下来要做的事">' + a.map((t) => row(t, t.undated || t.day !== day, true, true)).join('') + '</div>' : btn('bulk', band + '写下今天的第一件事', 'friendly')}
    ${playStrip()}`
  }
  return {
    html: [board, calendar, journal, journal, stats, sessions, me][page],
    playStrip,
    miniature,
    row,
    choice,
    heading,
  }
}
