import {
  createElement,
  NotebookPen,
  CalendarCheck,
  CalendarDays,
  Timer,
  Gamepad2,
  Sprout,
  ChevronRight,
  Plus,
  Play,
  Pause,
  Clock3,
  Heart,
  Trash2,
  Check,
  ArrowLeft,
  ArrowRight,
  Settings2,
  FolderHeart,
} from 'lucide'
import { icon, esc, btn, chip, list, select, check, sheetHost } from './notebook/ui.js'
import { formKind, pagesFor, pages, tabs } from './notebook/pages.js'
import { notebookForms } from './notebook/forms.js'
import { room } from './notebook/room.js'
import { parseQuick, scheduleDue, exportCalendar } from './agenda.js'
import { iso, shift, date, pad, draft, finish, family, valid } from './plan-model.js'
import { timelineController } from './notebook/timeline.js'
import { overlaps, hm } from './agenda.js'
import { tally, durationText } from './workbook.js'
import { format } from './timer.js'
import { command, bind, route, execute } from './actions.js'
import { download } from './notebook/ui.js'
import { logo } from './logo.js'
import style from './notebook/desk.css'
import { archive } from './notebook/backup.js'
import { filterNotes, dayMemory } from './notebook/journal.js'
import { exhibits, display } from './travels/index.js'
import { recipeBook } from './notebook/routines.js'
import { makePoster } from './notebook/poster.js'
import { mountPlot } from './notebook/plot.js'
import { period } from './notebook/period.js'
import { wardrobe } from './notebook/wardrobe.js'
const $ = (s) => document.getElementById(s)
const names = ['当天', '全部日期', '待办', '逾期', '已完成', '回收站', '下一项', '收件箱']
export function Planner(ctx) {
  const {
    book,
    timer,
    prefs,
    toys,
    stage,
    sound,
    app,
    activate,
    resetClock,
    toggle,
    editTime,
    toy,
    view,
    world,
  } = ctx
  const panel = document.createElement('aside')
  panel.id = 'planner'
  panel.setAttribute('aria-label', '计划与复盘')
  panel.innerHTML =
    '<div id="bookTop"></div><div class="pbody"><div class="pinner"></div></div><div id="bottomTools"></div>'
  document.querySelector('main').append(panel)
  const pbody = panel.querySelector('.pbody'),
    inside = panel.querySelector('.pinner')
  const peek = document.createElement('section')
  peek.id = 'peek'
  document.querySelector('main').append(peek)
  const nav = $('mainNav')
  nav.innerHTML = [
    ['planTab', '计划', CalendarCheck, 'nav:0'],
    ['calTab', '日历', CalendarDays, 'nav:1'],
    ['clockTab', '专注', Timer, 'clock'],
    ['toyTab', '解压', Gamepad2, 'toys'],
    ['meTab', '我的', Sprout, 'mine'],
  ]
    .map(([id, label, i, action]) =>
      btn(action, icon(i) + '<span>' + label + '</span>', '', label, 'id="' + id + '"'),
    )
    .join('')
  const notice = document.createElement('button')
  notice.id = 'planAlert'
  notice.hidden = true
  notice.setAttribute('role', 'status')
  document.body.append(notice)
  const badgeStrip = document.createElement('div')
  badgeStrip.id = 'badgeStrip'
  $('stats').before(badgeStrip)
  const taskBadge = document.createElement('button')
  taskBadge.id = 'taskBadge'
  const jot = document.createElement('button')
  jot.id = 'jot'
  jot.className = 'glass'
  jot.innerHTML = icon(NotebookPen)
  jot.title = '随手记 · J'
  jot.setAttribute('aria-label', '随手记')
  jot.setAttribute('aria-keyshortcuts', 'J')
  badgeStrip.append(taskBadge, jot)
  route(taskBadge, 'book:active')
  route(jot, 'book:jot')
  route($('stats'), 'book:todayStats')
  const toyBadge = document.createElement('button')
  toyBadge.id = 'toyBadge'
  $('toyHead').after(toyBadge)
  route(toyBadge, 'book:active')
  const timeKey = document.createElement('button')
  timeKey.id = 'timeKey'
  timeKey.className = 'glass'
  timeKey.title = '专注安排与正计时'
  timeKey.setAttribute('aria-label', timeKey.title)
  $('clockMenu').append(timeKey)
  route(timeKey, 'book:nav:5')
  const state = {
    page: 0,
    day: iso(),
    sub: [0, 0, 0, 0, 0, 0, 0],
    filter: 0,
    hideDone: false,
    query: '',
    tag: '',
  }
  let alarm,
    latest = '',
    drag = null,
    held = null,
    showing = false,
    pendingRerender = false,
    lastPan = '',
    capture = ''
  const row = (id) => book.db.rows.find((t) => t.id === +id)
  function notify(text, action, ms = 3800) {
    clearTimeout(alarm)
    notice.classList.toggle('actionable', !!action)
    notice.textContent = text
    notice.hidden = false
    bind(notice, () => {
      notice.hidden = true
      action?.()
    })
    alarm = setTimeout(() => (notice.hidden = true), ms)
  }
  window.PomoSaved = (ok) => notify(ok ? '文件已保存' : '未保存文件')
  const grid = timelineController(panel, {
    row,
    drop(t, change) {
      if (t !== row(t.id)) return
      const next = { ...t, ...change }
      const collisions = overlaps(next, book.db.rows)
      const apply = () => {
        book.edit(() => {
          Object.assign(t, change)
          t.alerted = false
          delete t.anchor
        })
        state.day = t.day
        render(true)
        undoHint('已移到 ' + t.time)
      }
      if (collisions.length)
        modal(
          '这个时段已有安排',
          '<p>' +
            esc(collisions.map((x) => x.title).join('、')) +
            '</p><p>仍要移动到 ' +
            esc(change.day + ' ' + change.time) +
            ' 吗？</p>',
          apply,
          '仍然移动',
        )
      else apply()
    },
  })
  function undoHint(label) {
    const snapshot = book.undoStack[book.undoStack.length - 1]
    notify(label + '　点此撤销', () => {
      if (snapshot !== book.undoStack[book.undoStack.length - 1]) {
        notify('已有其他修改，可从更多操作撤销')
        return
      }
      book.undo()
      render(true)
    })
  }
  function positionGrid(saved) {
    const frame = inside.querySelector('.hourBoard')
    if (!frame) return
    const same = saved?.id === frame.dataset.hourBoard
    frame.scrollTop = same
      ? saved.top
      : (+frame.dataset.start * frame.querySelector('.dayTrack').clientHeight) / 1440
    const selected = frame.querySelector('.dateRail .selected')
    frame.scrollLeft = same
      ? saved.left
      : Math.max(
          0,
          (selected?.offsetLeft || 0) -
            Math.max(50, (frame.clientWidth - (selected?.offsetWidth || 105)) / 2),
        )
    nowLine()
  }
  function nowLine() {
    const now = new Date()
    panel.style.setProperty('--now', (now.getHours() * 60 + now.getMinutes()) / 14.4 + '%')
  }
  const host = sheetHost({
    notify,
    changed: () => {
      render(true)
      ctx.refresh(true)
    },
  })
  const appearance = wardrobe({ book, stage, prefs, world, host, notify })
  const modal = host.show
  const files = archive({ ...ctx, host, notify })
  const forms = notebookForms({ ...ctx, state, host, notify, navigate, command, files })
  const narrow = matchMedia('(max-width: 859px), (max-height:545px)')
  function clearFilters() {
    state.filter = 0
    state.tag = state.query = ''
    state.hideDone = false
  }
  function navigate(page, mode) {
    if (!host.dismiss()) return
    if (page !== state.page) clearFilters()
    state.page = page
    if (mode != null) state.sub[page] = mode
    if (page === 5) state.sub[5] = timer.forward ? 1 : 0
    view('book')
    render(false)
  }
  function today() {
    state.day = iso()
    clearFilters()
    navigate(0)
  }
  function move(delta) {
    const unit = tabs[state.page]?.[state.sub[state.page]]
    if (unit === '月' || unit === '年' || unit === '心情')
      state.day = shift(state.day, 0, delta * (unit === '年' ? 12 : 1))
    else
      state.day = shift(state.day, delta * (unit === '周' || state.page === 0 ? 7 : unit === '三日' ? 3 : 1))
    clearFilters()
    render()
  }
  function back() {
    if (host.open) {
      host.dismiss()
      return true
    }
    if (app.dataset.view !== 'book') return false
    if (state.filter || state.query || state.tag) {
      clearFilters()
      render()
      return true
    }
    if ([2, 3, 4].includes(state.page)) {
      navigate(6)
      return true
    }
    view(ctx.playing() ? 'play' : 'home')
    return true
  }
  function updateBadge() {
    const t = book.active
    const progress = t ? tally(book.db.focus.filter((r) => r.id === t.id)) : ''
    const text = esc(t?.title || timer.s.topic || '选择专注任务')
    jot.hidden = !(timer.running || timer.progress)
    taskBadge.innerHTML =
      icon(t ? CalendarCheck : Plus) +
      '<span>' +
      text +
      '</span>' +
      (t ? '<b>' + progress + '/' + t.target + '</b>' : '') +
      icon(ChevronRight)
    toyBadge.innerHTML = icon(CalendarCheck) + '<span>' + text + '</span>' + icon(ChevronRight)
    toyBadge.hidden = !t && !timer.s.topic
    timeKey.innerHTML = icon(Clock3)
    if (!t) taskBadge.title = '选择任务或新建'
    else taskBadge.title = t.title
    $('stats').hidden = false
  }
  function updateClock() {
    const value = format(timer.remaining)
    for (const id of ['dial', 'ptimer']) {
      const b = $(id)
      if (b && b.textContent !== value) b.textContent = value
    }
    const mini = $('miniTransport')
    if (mini && mini.dataset.running !== String(timer.running)) {
      mini.innerHTML = icon(timer.running ? Pause : Play)
      mini.setAttribute('aria-label', timer.action)
      mini.dataset.running = timer.running
    }
  }
  // Keep the selected row through a timer redraw or a phone rotation.
  // Snap the index to a whole item even if the user flicks several at once.
  let peekId = 0,
    peekTarget = null
  function prepareRoll() {
    const roll = peek.querySelector('.peekRoll')
    peekTarget = null
    if (!roll) {
      peekId = 0
      return
    }
    const rows = [...roll.children],
      counter = $('peekNumber')
    function mark(index) {
      if (!rows[index]) return
      peekId = +rows[index].dataset.row
      if (counter) counter.textContent = index + 1 + ' / ' + rows.length
    }
    const start = Math.max(
      0,
      rows.findIndex((r) => +r.dataset.row === peekId),
    )
    mark(start)
    roll.scrollLeft = start * roll.clientWidth
    roll.onscroll = () => {
      if (roll.clientWidth && roll.isConnected) {
        const index = roll.scrollLeft / roll.clientWidth
        mark(Math.round(index))
        if (peekTarget != null && Math.abs(index - peekTarget) < 0.01) peekTarget = null
      }
    }
  }
  function slide(delta) {
    const roll = peek.querySelector('.peekRoll')
    if (!roll?.clientWidth) return
    const count = roll.children.length
    const current = peekTarget ?? Math.round(roll.scrollLeft / roll.clientWidth)
    peekTarget = (current + count + Number(delta)) % count
    roll.scrollTo({
      left: roll.clientWidth * peekTarget,
      behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
    })
  }
  function render(keep = false, background = false) {
    if (grid.dragging && background) return
    grid.clear()
    const prevGrid = inside.querySelector('.hourBoard')
    const savedGrid =
      keep && prevGrid
        ? { id: prevGrid.dataset.hourBoard, top: prevGrid.scrollTop, left: prevGrid.scrollLeft }
        : null
    const routeName = app.dataset.view || 'home'
    const mobile = narrow.matches
    const page = routeName === 'home' ? 0 : state.page
    panel.hidden = routeName !== 'book' && (routeName !== 'home' || mobile)
    peek.hidden = routeName !== 'home' || !mobile
    showing = routeName === 'book'
    const index =
      routeName === 'home'
        ? 2
        : routeName === 'book'
          ? page === 0
            ? 0
            : page === 1
              ? 1
              : page === 5
                ? 2
                : 4
          : 3
    appearance.sync()
    Array.from(nav.children).forEach((b, i) => {
      b.classList.toggle('on', i === index)
      b.setAttribute('aria-current', i === index ? 'page' : 'false')
    })
    updateBadge()
    const prev = $('captureText')
    if (prev) capture = prev.value
    if (panel.hidden && peek.hidden) return
    if (background && prev && document.activeElement === prev) {
      pendingRerender = true
      return
    }
    pendingRerender = false
    const y = keep && lastPan === page ? pbody.scrollTop : 0
    const selected =
      routeName === 'home'
        ? {
            ...state,
            day: iso(),
            page: 0,
            filter: 0,
            tag: '',
            query: '',
            hideDone: false,
            sub: [0, ...state.sub.slice(1)],
          }
        : state
    const components = pagesFor(selected, book, timer, toys)
    if (!peek.hidden) {
      peek.innerHTML = components.miniature()
      prepareRoll()
      inside.replaceChildren()
      $('bookTop').replaceChildren()
      $('bottomTools').replaceChildren()
      return
    }
    peek.replaceChildren()
    panel.dataset.page = page
    const secondary = [2, 3, 4].includes(page)
    $('bookTop').innerHTML =
      (mobile
        ? `<div class="miniTransport">${btn('clock', logo + '<span>' + esc(book.active?.title || timer.s.topic || timer.label) + '</span><b id="ptimer">' + format(timer.remaining) + '</b>', 'miniReturn', '返回计时器')}${btn('begin', icon(timer.running ? Pause : Play), '', timer.action, 'id="miniTransport"')}</div>`
        : '') + (secondary ? btn('mine', icon(ArrowLeft) + '我的小院', 'smallLink') : '')
    $('bottomTools').innerHTML = !mobile && (page === 0 || page === 5) ? components.playStrip() : ''
    const term = keep ? inside.querySelector('#diaryQuery')?.value : ''
    inside.innerHTML = components.html()
    if (page === 3) filterNotes(inside, book, term || '')
    if (page === 4) mountPlot(inside)
    const field = $('captureText')
    if (field) {
      field.value = capture
      field.oninput = () => {
        capture = field.value
      }
      field.onblur = () => {
        if (pendingRerender)
          setTimeout(() => {
            if (pendingRerender && !host.open && document.activeElement !== field) {
              pendingRerender = false
              render(true)
            }
          }, 150)
      }
      field.form.onsubmit = (e) => {
        e.preventDefault()
        if (!field.value.trim()) {
          field.focus()
          return
        }
        const item = parseQuick(field.value, selected.day, timer.s.dur[0])
        if (selected.filter === 7 && !item.time && item.day === selected.day && item.repeat === '不重复')
          item.undated = true
        if (!item.title) {
          forms.edit(item)
          return
        }
        field.value = capture = ''
        const t = book.edit(() => book.add(item))
        state.day = t.day
        clearFilters()
        if (t.undated) {
          navigate(0, 1)
          state.filter = 7
          render()
        } else if (t.day !== selected.day || selected.filter) navigate(0)
        else render(true)
        $('captureText')?.focus({ preventScroll: true })
        notify('已添加「' + t.title + '」　点这里编辑', () => forms.edit(t))
      }
    }
    const dayField = inside.querySelector('[aria-label="选择日期"]')
    if (dayField)
      dayField.onchange = () => {
        if (dayField.value) {
          state.day = dayField.value
          clearFilters()
          render()
        }
      }
    pbody.scrollTop = y
    positionGrid(savedGrid)
    if (!keep && lastPan !== page && !prefs.gentle)
      inside
        .querySelector('.pageHeading')
        ?.animate?.([{ opacity: 0.64 }, { opacity: 1 }], { duration: 145, easing: 'ease-out' })
    lastPan = page
    updateClock()
  }
  function menu(title, items) {
    modal(
      title,
      '<div class="menuGrid">' +
        items.map(([k, v]) => btn(k, esc(v) + icon(ChevronRight))).join('') +
        '</div>',
    )
  }
  function openNew(kind, q = 0, extra = {}) {
    const t = draft(app.dataset.view === 'home' ? iso() : state.day, kind, q, timer.s.dur[0])
    if (kind === 'task' && state.filter === 7 && state.page === 0 && app.dataset.view === 'book')
      t.undated = true
    if (kind === 'note' && state.sub[3]) t.mood = '平静'
    if (state.tag && app.dataset.view === 'book') t.tag = state.tag
    forms.edit(Object.assign(t, extra))
  }
  function editSeries(t) {
    if (t.repeat === '不重复' && !t.series) return doPlan('trash', t.id, 'one')
    const count = (s) => family(book.db, t, s).filter((r) => !r.trash).length
    menu('将哪些计划移至回收站？', [
      ['trashOne:' + t.id + ':one', '仅这一次'],
      ['trashOne:' + t.id + ':future', '这次及以后（' + count('future') + '）'],
      ['trashOne:' + t.id + ':all', '整个系列（' + count('all') + '）'],
    ])
  }
  function doPlan(action, id, arg) {
    const before = book.active
    book.plan(action, +id, arg)
    if (before && !book.active && !timer.progress && !timer.running) timer.detach()
    render(true)
    ctx.refresh(true)
    if (action === 'done' || action === 'step' || action === 'log') sound.buzz(1)
    if (action === 'trash') undoHint('已移入回收站')
    if (action === 'queue') notify(book.db.queue.includes(+id) ? '已加入专注队列' : '已移出专注队列')
  }
  function setType(forward) {
    if (!!forward === timer.forward) {
      state.sub[5] = forward ? 1 : 0
      render(true)
      return
    }
    ctx.confirmChange(() => {
      const t = book.active
      timer.bind(t?.id, t?.minutes, forward ? 'forward' : 'pomodoro')
      state.sub[5] = forward ? 1 : 0
      render(true)
      ctx.refresh(true)
    })
  }
  function showActive() {
    if (!book.active && !book.pending.length) return forms.edit(draft(iso(), 'task', 0, timer.s.dur[0]), true)
    if (book.active) return forms.edit(book.active)
    forms.selectTask()
  }
  const views = {
    ...recipeBook({ book, state, host, timer, notify, navigate }),
    skins: appearance.show,
    figures: () => {
      const current = display(book.db.settings.figure)
      modal(
        '计时摆件',
        '<div class="figureMenu">' +
          exhibits
            .map((f) =>
              btn(
                'figure:' + f.id,
                '<img alt="" src="' +
                  f.thumb +
                  '"><span><b>' +
                  f.name +
                  '</b><small>' +
                  f.text +
                  '</small></span>' +
                  icon(current === f ? Check : ChevronRight),
                'figureItem',
                '',
                'aria-pressed="' + (current === f) + '"',
              ),
            )
            .join('') +
          '</div><small class="help">切换时保留计时，拖动摆件可旋转。正计时按照预设时长循环一程。</small>',
      )
    },
    figure: (id) => {
      const actual = display(id)
      if (actual.id !== display(book.db.settings.figure).id)
        book.edit((db) => (db.settings.figure = actual.id), ['settings'])
      ctx.clock()
      notify(actual.name + '　' + (actual.create ? '拖动旋转，轻点回正' : '左右拨动表盘'))
    },
    slide,
    peekToday: today,
    nav: (id) => navigate(+id),
    mine: () => navigate(6),
    today: () => {
      state.day = iso()
      clearFilters()
      render()
    },
    mode: (id) => {
      if (state.page === 5) return setType(+id === 1)
      state.sub[state.page] = +id
      render()
    },
    prev: () => move(-1),
    next: () => move(1),
    month: (m) => {
      state.day = m + '-01'
      navigate(1, 0)
    },
    date: (id) => {
      state.day = id
      clearFilters()
      render(true)
      if (state.page === 1 && state.sub[1] === 0)
        inside.querySelector('.selectedDay')?.scrollIntoView({ block: 'nearest' })
    },
    weekBasis: (k) => {
      state.trailing = k === 'trailing'
      render(true)
    },
    scheduleView: (k) => {
      state.asList = k === 'list'
      render(true)
    },
    slot: (d, minute) => openNew('task', 1, { day: d, time: hm(+minute) }),
    queueView: () => {
      navigate(0, 1)
      state.filter = 6
      render()
    },
    up: (id) => doPlan('up', id),
    down: (id) => doPlan('down', id),
    newday: (id) => {
      state.day = id
      openNew('task')
    },
    filter: (id) => {
      state.filter = +id
      state.tag = state.query = ''
      render()
    },
    hide: () => {
      state.hideDone = !state.hideDone
      render(true)
    },
    inbox: () => {
      const back = state.filter === 7 && app.dataset.view === 'book' && state.page === 0
      if (back) return today()
      navigate(0, 1)
      clearFilters()
      state.filter = 7
      render()
    },
    assign: (id, offset) => {
      doPlan('move', id, shift(iso(), +offset || 0))
      undoHint('已安排到' + (offset ? '明天' : '今天'))
    },
    filters: () =>
      menu('筛选任务', [
        ...names.map((x, i) => ['filter:' + i, x]),
        ['hide', state.hideDone ? '显示已完成' : '隐藏已完成'],
        ['search', '搜索和分类'],
      ]),
    more: () =>
      menu('计划选项', [
        ['prev', '上一周'],
        ['next', '下一周'],
        ['today', '回到今天'],
        ['mode:0', '四象限'],
        ['mode:1', '清单'],
        ['mode:2', '时间线'],
        ['arrange', '自动排程'],
        ['bulk', '批量添加'],
        ['templates', '计划模板'],
        ['inbox', '收件箱'],
        ['undo', '撤销'],
        ['redo', '重做'],
        ['nav:2', '目标与习惯'],
        ['nav:3', '手记'],
        ['nav:4', '统计复盘'],
        ['settings', '偏好与备份'],
      ]),
    search: () =>
      modal(
        '搜索计划',
        '<label>标题、备注、分类、子任务<input name="query" type="search" autofocus value="' +
          esc(state.query) +
          '"></label>' +
          select(
            'tag',
            '分类',
            [['', '全部分类'], ...new Set(book.db.rows.filter((t) => !t.trash && t.tag).map((t) => t.tag))],
            state.tag,
          ),
        (d) => {
          state.tag = d.tag
          state.query = d.query.trim()
          state.filter = 1
          state.hideDone = false
        },
        '搜索',
      ),
    add: (id) => openNew(formKind(state.page, state.sub[state.page]), +id || 0),
    active: showActive,
    pick: forms.selectTask,
    edit: (id) => forms.edit(row(id)),
    copy: (id) =>
      forms.edit({
        ...row(id),
        id: 0,
        logs: [],
        checks: [],
        done: '',
        next: null,
        series: undefined,
        alerted: false,
        round: 0,
      }),
    trash: (id) => editSeries(row(id)),
    trashOne: (id, scope) => doPlan('trash', id, scope),
    queue: (id) => doPlan('queue', id),
    first: (id) => doPlan('first', id),
    done: (id) => doPlan('done', id),
    log: (id, date) => doPlan('done', id, date),
    step: (id, n) => doPlan('step', id, +n),
    restore: (id) => doPlan('restore', id),
    purge: (id) =>
      modal('永久删除？', '<p>仅删除回收站中的这条记录。</p>', () => doPlan('purge', id), '确认删除'),
    split: (id) => {
      const t = row(id)
      if (!t.steps.length) {
        notify('请先写下里程碑')
        return forms.edit(t)
      }
      modal(
        '将里程碑拆成任务',
        '<p>从今天起到截止日，按顺序安排未完成的步骤，已安排的步骤会跳过。</p><ol>' +
          t.steps.map((x) => '<li>' + esc(x) + '</li>').join('') +
          '</ol>',
        () => {
          doPlan('split', id)
          state.day = iso()
          state.page = 0
          clearFilters()
          state.filter = 2
          state.sub[0] = 1
        },
        '拆分到计划',
      )
    },
    undo: () => {
      notify(book.undo() ? '已撤销　点击重做' : '没有可撤销的修改', () => {
        book.undo(true)
        render(true)
      })
      render(true)
    },
    redo: () => {
      notify(book.undo(true) ? '已重做' : '没有可重做的修改')
      render(true)
    },
    todayStats: () => {
      state.day = iso()
      navigate(4, 0)
    },
    jot: forms.jot,
    bulk: forms.bulk,
    arrange: forms.schedule,
    settings: forms.settings,
    pet: forms.pet,
    ical: forms.calendar,
    ritual: forms.ritual,
    reviewDay: forms.endOfDay,
    template: () =>
      openNew('goal', 1, {
        title: '备考计划',
        steps: ['梳理考纲', '分章节练习', '限时模拟', '复盘错题'],
        day: shift(iso(), 28),
      }),
    read: () =>
      openNew('goal', 1, {
        title: '读完一本书',
        steps: ['选书并分章节', '完成精读', '写读书笔记'],
        day: shift(iso(), 14),
      }),
    templateRun: () =>
      openNew('goal', 1, {
        title: '开始跑步',
        steps: ['确定路线', '快走热身', '跑走交替', '轻松跑两公里'],
        day: shift(iso(), 14),
      }),
    challenge: () =>
      openNew('habit', 1, { title: '每天专心读书 20 分钟', minutes: 20, target: 21, day: iso() }),
    journal: () => openNew('note', 1, dayMemory(book.db, iso(), toys)),
    memory: () => openNew('note', 1, dayMemory(book.db, state.day, toys)),
    dayStats: () => navigate(4, 0),
    gratitude: () =>
      openNew('note', 1, {
        title: '三件小事',
        mood: '开心',
        body: '今天让我开心的是\n\n想感谢的人\n\n想记住的瞬间\n',
        day: iso(),
      }),
    addRecord: () => forms.record(-1),
    record: (id) => forms.record(+id),
    removeRecord: (id) =>
      modal(
        '删除专注记录？',
        '<p>只更新复盘数据和成长值。</p>',
        () => book.edit((db) => db.focus.splice(+id, 1), ['focus']),
        '删除',
      ),
    period: (d) => {
      state.day = d.length === 7 ? d + '-01' : d
      state.sub[4] = d.length === 7 ? 2 : 0
      render()
    },
    hour: (id) => {
      const a = book.db.focus.filter((f) => f.day === state.day && +(f.time || '00').slice(0, 2) === +id)
      notify(+id + ' 时　' + a.length + ' 条记录，共 ' + durationText(a))
    },
    toys: () => view('toys'),
    toy: (id) => toy(id),
    petPlay: () => room({ book, host, sound, timer, prefs }),
    clock: () => ctx.clock(),
    exit: () => view(ctx.playing() ? 'play' : 'home'),
    audio: () => world.show(1),
    system: () => ctx.settings(),
    type: (k) => setType(k === 'forward'),
    duration: () => editTime(),
    begin: () => {
      toggle()
      render(true)
    },
    finishForward: () => {
      if (!timer.finishForward()) notify('先计时一秒再记录')
      else notify('已加入专注记录')
      render(true)
      ctx.refresh(true)
    },
    play: (id) => activate(row(id)),
    quick: (n, label) => activate(null, +n, label),
    download: files.download,
    select: () => host.form?.elements.backup.select(),
    exportICS: () => download('PomoPlay-' + iso() + '.ics', exportCalendar(book.db.rows), 'text/calendar'),
    makePoster: () => makePoster(host, book.db, state),
    exportStats: () => {
      const { records, start, end } = period(book.db, state.day, state.sub[4], state.trailing)
      const values = [
        ['日期', '时间', '任务', '种类', '分钟', '休息分钟', '暂停次数'],
        ...records.map((r) => [
          r.day,
          r.time,
          row(r.id)?.title || r.title,
          r.kind === 'forward' ? '正计时' : '番茄钟',
          r.seconds ? +(r.seconds / 60).toFixed(4) : r.minutes,
          r.breakMinutes || 0,
          r.interruptions || 0,
        ]),
      ]
      download(
        'PomoPlay-' + start + '-' + shift(end, -1) + '.csv',
        '\uFEFF' +
          values
            .map((v) =>
              v
                .map(
                  (x) =>
                    '"' +
                    String(x ?? '')
                      .replace(/^\s*[=+@-]/, "'$&")
                      .replaceAll('"', '""') +
                    '"',
                )
                .join(','),
            )
            .join('\r\n'),
        'text/csv',
      )
    },
  }

  const keepSheet = new Set(['select', 'download', 'exportICS'])
  command('book', (action, ...args) => {
    if (action !== 'select' && action !== 'download') notice.hidden = true
    if (action === 'cancel') {
      host.dismiss()
      return
    }
    if (!Object.prototype.hasOwnProperty.call(views, action)) throw Error('计划指令不存在 ' + action)
    if (host.open && !keepSheet.has(action) && !host.dismiss()) return
    if (
      app.dataset.view === 'home' &&
      !['clock', 'mine', 'nav', 'toys', 'toy', 'active', 'play', 'ritual', 'begin'].includes(action)
    ) {
      if (action === 'add') {
        openNew('task', +args[0] || 0)
        return
      }
      if (
        [
          'date',
          'filters',
          'search',
          'more',
          'mode',
          'prev',
          'next',
          'reviewDay',
          'bulk',
          'arrange',
          'filter',
          'templates',
        ].includes(action)
      )
        today()
    }
    return views[action](...args)
  })
  function moveTask(t, target) {
    if (!t || !target) return
    const q = target.dataset.q,
      day = target.dataset.day
    book.edit((db) => {
      if (day && valid(day)) {
        t.day = day
        t.undated = false
        t.alerted = false
        delete t.anchor
      }
      if (q !== undefined) t.q = +q
    })
    render(true)
    undoHint('已移动')
  }
  panel.ondragstart = (e) => {
    const t = row(e.target.closest('[data-row]')?.dataset.row)
    if (!t || t.kind !== 'task' || t.trash) return
    drag = t
    e.dataTransfer.setData('text/plain', String(t.id))
    e.dataTransfer.effectAllowed = 'move'
  }
  panel.ondragover = (e) => {
    if (drag && e.target.closest('[data-q],[data-day]')) e.preventDefault()
  }
  panel.ondrop = (e) => {
    if (!drag) return
    e.preventDefault()
    moveTask(drag, e.target.closest('[data-q],[data-day]'))
    drag = null
  }
  panel.ondragend = () => (drag = null)
  let startX = 0,
    startY = 0,
    delayed
  function clearHold() {
    clearTimeout(delayed)
    held?.node.classList.remove('picked')
    held = null
    panel.querySelector('.overDrop')?.classList.remove('overDrop')
  }
  panel.addEventListener('pointerdown', (e) => {
    if (!e.isPrimary || e.pointerType === 'mouse') return
    startX = e.clientX
    startY = e.clientY
    const node = e.target.closest('.quad [draggable="true"]')
    clearHold()
    if (node && e.target.closest('.prtext'))
      delayed = setTimeout(() => {
        if (!node.isConnected) return
        held = { t: row(node.dataset.row), node }
        node.classList.add('picked')
        sound.buzz(1)
      }, 370)
  })
  panel.addEventListener(
    'touchmove',
    (e) => {
      const pt = e.touches[0]
      if (!held) {
        if (Math.hypot(pt.clientX - startX, pt.clientY - startY) > 10) clearTimeout(delayed)
        return
      }
      if (e.cancelable) e.preventDefault()
      const drop = document.elementFromPoint(pt.clientX, pt.clientY)?.closest('[data-q],[data-day]')
      held.target = drop
      panel.querySelector('.overDrop')?.classList.remove('overDrop')
      drop?.classList.add('overDrop')
    },
    { passive: false },
  )
  panel.addEventListener(
    'touchend',
    (e) => {
      if (held) {
        if (e.cancelable) e.preventDefault()
        moveTask(held.t, held.target)
      } else if (e.target.closest('.week')) {
        const pt = e.changedTouches[0],
          dx = pt.clientX - startX
        if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(pt.clientY - startY) * 1.5) {
          if (e.cancelable) e.preventDefault()
          if (app.dataset.view === 'home') today()
          move(dx > 0 ? -1 : 1)
        }
      }
      clearHold()
    },
    { passive: false },
  )
  panel.addEventListener('touchcancel', clearHold)
  panel.oncontextmenu = (e) => {
    if (e.target.closest('.quad .prtext')) e.preventDefault()
  }
  function tick() {
    updateClock()
    const now = new Date(),
      stamp = iso(now) + 'T' + pad(now.getHours()) + ':' + pad(now.getMinutes())
    if (stamp === latest) return
    if (latest && stamp.slice(0, 10) !== latest.slice(0, 10) && !host.open) {
      if (state.day === latest.slice(0, 10)) state.day = iso(now)
      render(true)
    }
    latest = stamp
    nowLine()
    const due = book.pending.filter((t) => {
      const ms = scheduleDue(t)
      return !t.alerted && ms <= now.getTime() && ms > now.getTime() - 86400000
    })
    if (!due.length) return
    due.forEach((t) => (t.alerted = true))
    book.commit('alert')
    notify(
      '到时间了　' + due.map((t) => t.title).join('、'),
      () => {
        if (!host.open) forms.edit(due[0])
      },
      15000,
    )
    if (prefs.alarm) {
      sound.play('metal', 0, 0.52, 0.8, true)
      sound.buzz(2)
    }
  }
  function sync() {
    if (book.problem) notify(book.problem, () => forms.settings(), 18000)
    appearance.sync()
    latest = ''
    if (!host.open) render(true, true)
  }
  narrow.addEventListener?.('change', () => render(true))
  book.subscribe((why, event) => {
    if (why === 'external' && event?.changed && host.open) host.changedElsewhere()
    if (why === 'timer' && !book.problem) {
      updateBadge()
      if (!panel.hidden && (state.page === 5 || book.active)) render(true, true)
    } else sync()
  })
  return {
    accepts: (key) => key === 'cancel' || Object.hasOwn(views, key),
    back,
    render,
    sync,
    tick,
    notify,
    today,
    show: () => navigate(state.page),
    navigate,
    action: (a, ...v) => execute('book', a, ...v),
    activeTitle: () => book.active?.title || timer.s.topic || '',
    canFold: () => !host.open,
    unbind: () => timer.detach(),
    complete: (event) => {
      if (event.kind === 'forward') return
      if (event.mode === 0 && event.task) {
        const t = row(event.task)
        if (t)
          notify(
            t.title +
              '　已专注 ' +
              tally(book.db.focus.filter((f) => f.id === t.id)) +
              ' / ' +
              t.target +
              ' 次',
            () => {
              if (!host.open) forms.edit(t)
            },
          )
      }
    },
    mount() {
      document.head.appendChild(document.createElement('style')).textContent = style
      render()
      if (book.problem) notify(book.problem, () => forms.settings(), 18000)
    },
    get modal() {
      return host.open
    },
    get shown() {
      return showing
    },
    get state() {
      return state
    },
  }
}
