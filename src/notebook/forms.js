import { moods } from './journal.js'
import {
  icon,
  esc,
  btn,
  chip,
  list,
  quad,
  kindNames,
  options,
  select,
  input,
  area,
  check,
  download,
} from './ui.js'
import { iso, shift, pad, date, draft, repeats, valid, timeValid, family } from '../plan-model.js'
import { at, parseQuick, arrange, overlaps, exportCalendar, importCalendar } from '../agenda.js'
import { themeAt } from '../skins.js'
import { about } from '../desk.js'
import { locations, readyMixes } from '../ambience/library.js'
import { bind } from '../actions.js'
import { durationText, minutes } from '../workbook.js'
import { shoeNames } from './shoes.js'
import { garden } from './garden.js'
import {
  Trash2,
  Copy,
  ChevronRight,
  Check,
  Plus,
  Download,
  Upload,
  ScanLine,
  BookMarked,
  ArrowRight,
  CalendarClock,
} from 'lucide'
const pair = (...s) => '<div class="pair">' + s.join('') + '</div>'
const group = (label, contents, open = false) =>
  `<details ${open ? 'open' : ''}><summary>${label}</summary>${contents}</details>`
const int = (name, label, v, max = 120, min = 1) =>
  input(name, label, v, 'number', `required inputmode="numeric" min="${min}" max="${max}"`)
const toyOptions = (toys) => [['', '跟随小憩偏好'], ['random', '随机玩'], ...toys.map((t) => [t.id, t.name])]
const soundOptions = [['', '保持当前'], ['off', '关闭环境音'], ...readyMixes.map((r) => [r.name, r.name])]
const sceneOptions = [['', '保持当前'], ...locations.map((r) => [r.id, r.name])]
const required = 'required min="1900-01-01" max="9999-12-31"'
const lines = (s) =>
  s
    .split(/\r?\n/)
    .map((s) => s.trim())
    .filter(Boolean)
const help = (t) => '<small class="help">' + t + '</small>'
async function smallPhoto(file) {
  if (!file || !/^image\/(jpeg|png|webp|avif)$/.test(file.type) || file.size > 16 * 1024 * 1024)
    throw Error('请选择小于 16 MB 的本机照片')
  const img = new Image(),
    url = URL.createObjectURL(file)
  try {
    img.src = url
    await img.decode()
    const w = img.naturalWidth,
      h = img.naturalHeight
    if (!w || !h) throw Error('无法打开图片')
    const ratio = Math.min(1, 840 / Math.max(w, h))
    const c = document.createElement('canvas')
    c.width = Math.max(1, Math.round(w * ratio))
    c.height = Math.max(1, Math.round(h * ratio))
    const g = c.getContext('2d')
    g.fillStyle = '#fff'
    g.fillRect(0, 0, c.width, c.height)
    g.drawImage(img, 0, 0, c.width, c.height)
    return c.toDataURL('image/jpeg', 0.82)
  } finally {
    URL.revokeObjectURL(url)
  }
}
export function notebookForms({
  files,
  book,
  timer,
  toys,
  state,
  host,
  notify,
  navigate,
  activate,
  command,
}) {
  const modal = host.show
  function edit(source, linkOnSave = false) {
    const t = { ...source },
      db = book.db,
      epoch = book.externalEpoch
    if (t.trash) return
    const task = t.kind === 'task',
      goal = t.kind === 'goal',
      note = t.kind === 'note',
      habit = t.kind === 'habit'
    const linked = task && t.id && book.active?.id === t.id
    const focus = db.focus.filter((f) => f.id === t.id)
    const actions = t.id
      ? `<div class="taskMenu">${task && !t.done ? btn('play:' + t.id, linked ? timer.action : '开始专注', 'hot') + btn('queue:' + t.id, db.queue.includes(t.id) ? '移出队列' : '加入队列') : ''}${goal ? btn('split:' + t.id, '拆成任务') : ''}${btn('copy:' + t.id, icon(Copy) + '复制') + btn('trash:' + t.id, icon(Trash2) + '移到回收站', 'danger')}</div>`
      : ''
    const repeat = task
      ? group(
          '重复与提醒',
          select('repeat', '完成后重复', repeats, t.repeat) +
            '<div class="repeatDetail">' +
            pair(
              int('interval', '每隔（对应单位）', t.interval || 1, 365),
              input('until', '重复截止', t.until, 'date'),
            ) +
            '<div class="pickWeek">' +
            [...'一二三四五六日']
              .map(
                (d, i) =>
                  `<label><input type="checkbox" name="weekdays" value="${i}" ${t.weekdays?.includes(i) ? 'checked' : ''}><span>${d}</span></label>`,
              )
              .join('') +
            '</div></div>' +
            '<small class="reviewHint">复习间隔依次为 1、2、4、7、15、30 天</small>' +
            check('rem', '提醒我', t.rem) +
            select(
              'lead',
              '提前提醒',
              [...new Set([0, 5, 10, 15, 30, 60, 1440, t.lead || 0])]
                .sort((a, b) => a - b)
                .map((n) => [
                  n,
                  !n
                    ? '准时'
                    : n % 1440 === 0
                      ? n / 1440 + ' 天'
                      : n % 60 === 0
                        ? n / 60 + ' 小时'
                        : n + ' 分钟',
                ]),
              t.lead || 0,
            ) +
            help('应用内会显示提醒。安卓后台通知需在软件设置中授权。'),
          !!(t.rem || t.repeat !== '不重复'),
        )
      : ''
    const linkedFields = task
      ? group(
          '专注与小憩',
          pair(int('minutes', '专注分钟', t.minutes), int('target', '预计番茄数', t.target, 9999)) +
            pair(
              select('toy', '休息玩具', toyOptions(toys), t.toy),
              select('scene', '专注风景', sceneOptions, t.scene),
            ) +
            select('sound', '专注声音', soundOptions, t.sound) +
            select(
              'goal',
              '关联目标',
              [
                [0, '暂不关联'],
                ...db.rows.filter((r) => !r.trash && r.kind === 'goal').map((r) => [r.id, r.title]),
              ],
              t.goal || 0,
            ) +
            (focus.length
              ? '<div class="recordStrip">已记录 ' +
                focus.length +
                ' 次，累计 ' +
                durationText(focus) +
                '</div>'
              : '') +
            (linked ? help('本轮计时不变。新时长在下一轮专注生效。') : ''),
          !!(t.toy || focus.length),
        )
      : ''
    const form = modal(
      (t.id ? '编辑' : '新建') + kindNames[t.kind],
      (t.title.includes('\n')
        ? area('title', '标题', t.title, 2, 'required maxlength="160" autofocus')
        : input(
            'title',
            '标题',
            t.title,
            'text',
            'required maxlength="160" autofocus placeholder="写下这件事…"',
          )) +
        (task ? check('undated', '暂不定日期，放入收件箱', t.undated) : '') +
        pair(
          input('day', goal ? '截止日期' : habit ? '开始日期' : '日期', t.day, 'date', required),
          input('tag', '分类', t.tag, 'text', 'maxlength="40" placeholder="学习、生活…"'),
        ) +
        (task
          ? select(
              'q',
              '优先级',
              quad.map((v, i) => [i, v]),
              t.q,
            ) +
            pair(
              input('time', '开始时间', t.time, 'time'),
              input('end', '结束时间', t.end === '24:00' ? '' : t.end, 'time'),
            ) +
            check('midnight', '持续到当天 24:00', t.end === '24:00') +
            '<small class="conflicts" hidden></small>'
          : '') +
        (note
          ? select('mood', '心情', ['', ...moods], t.mood) +
            area('body', '正文', t.body, 6, 'maxlength="20000"') +
            '<label>本机照片<input name="photo" type="file" accept="image/jpeg,image/png,image/webp,image/avif"></label>' +
            (t.photo
              ? '<img class="photoPreview" src="' +
                esc(t.photo) +
                '" alt="手记照片">' +
                check('removePhoto', '移除原照片', false)
              : '')
          : '') +
        (habit ? int('target', '挑战天数', t.target, 9999) : '') +
        (task || goal
          ? area(
              'steps',
              goal ? '里程碑，每行一项' : '子任务，每行一项',
              t.steps.join('\n'),
              2,
              'maxlength="8000"',
            )
          : '') +
        repeat +
        linkedFields +
        (!note ? area('body', '备注', t.body, 2, 'maxlength="20000"') : '') +
        actions,
      async (d, f) => {
        if (!d.title.trim()) throw Error('请写下标题')
        if (task && d.undated) {
          d.day = t.day || iso()
          d.time = d.end = d.until = ''
          d.repeat = '不重复'
          d.rem = false
          d.lead = 0
          d.interval = 1
        }
        if (task && d.midnight && !d.undated) d.end = '24:00'
        if (d.end && (!d.time || d.end <= d.time)) throw Error('结束时间要晚于开始时间')
        if (d.rem && !d.time) throw Error('请先设置开始时间')
        if (task && d.until && d.until < d.day && d.repeat !== '不重复')
          throw Error('重复截止日期不能早于计划日期')
        const steps = lines(d.steps || '')
        const row = {
          ...t,
          title: d.title.trim(),
          day: d.day,
          tag: d.tag.trim(),
          body: d.body.trim(),
          steps,
          checks: steps.flatMap((v, i) => (t.steps[i] === v && t.checks.includes(i) ? [i] : [])),
          target: +d.target || t.target,
          minutes: +d.minutes || t.minutes,
          mood: d.mood || '',
        }
        if (note) {
          if (d.removePhoto) delete row.photo
          if (d.photo?.size) row.photo = await smallPhoto(d.photo)
          if (host.form !== f || f.dataset.stale) return false
          const bytes =
            JSON.stringify(row).length +
            book.db.rows.reduce((n, r) => n + (r.id !== row.id && r.photo ? r.photo.length : 0), 0)
          if (bytes > 1750000) throw Error('手记图片较多，请先备份并精简旧照片')
        }
        if (task) {
          Object.assign(row, {
            undated: !!d.undated,
            q: +d.q,
            time: d.time,
            end: d.end,
            repeat: d.repeat,
            lead: +d.lead,
            rem: !!d.rem,
            goal: +d.goal,
            interval: +d.interval || 1,
            until: d.repeat === '不重复' ? '' : d.until,
            weekdays: d.repeat === '每周' ? new FormData(f).getAll('weekdays').map(Number) : [],
            alerted: !!t.alerted && t.day === d.day && t.time === d.time && t.lead === +d.lead && !!d.rem,
            toy: d.toy,
            sound: d.sound,
            scene: d.scene,
          })
          if (row.goal !== t.goal) delete row.milestone
          if (t.day !== d.day || d.undated) delete row.anchor
          if (t.repeat !== d.repeat) {
            row.round = 0
          }
        }
        if (epoch !== book.externalEpoch) throw Error('另一窗口已修改计划，请重新打开')
        const selected = book.edit(() => {
          if (t.id) {
            if (!book.db.rows.includes(source)) throw Error('计划已更新，请重新打开')
            // A timer may finish or a reminder may fire while typing.
            row.done = source.done
            if (source.next) row.next = source.next
            if (source.series) row.series = source.series
            if (t.time === row.time && t.day === row.day && t.lead === row.lead && t.rem === row.rem)
              row.alerted = source.alerted
            return Object.assign(source, row)
          }
          return book.add(row)
        })
        state.day = row.day
        state.filter = row.undated ? 7 : 0
        state.query = state.tag = ''
        state.hideDone = false
        if (row.undated) {
          state.page = 0
          state.sub[0] = 1
          if (document.getElementById('app').dataset.view !== 'book') setTimeout(() => navigate(0, 1), 0)
        }
        if (
          task &&
          (linkOnSave || (state.page === 5 && !timer.running && !timer.progress)) &&
          !selected.done
        ) {
          if (timer.running || timer.progress || timer.s.mode) {
            timer.s.task = selected.id
            timer.s.topic = ''
            timer.save()
          } else timer.bind(selected.id, selected.minutes, timer.s.kind)
        }
      },
    )
    if (!form || !task) return
    const fields = form.elements
    function update() {
      const noDate = fields.undated.checked
      const repeatBox = fields.repeat.closest('details')
      repeatBox.hidden = noDate
      fields.time.closest('.pair').hidden = noDate
      for (const input of [
        fields.day,
        fields.time,
        fields.end,
        ...repeatBox.querySelectorAll('input,select'),
      ])
        input.disabled = noDate
      fields.midnight.disabled = noDate || !fields.time.value
      fields.midnight.parentElement.hidden = fields.midnight.disabled
      fields.end.disabled = noDate || (!fields.midnight.disabled && fields.midnight.checked)
      fields.day.parentElement.hidden = noDate
      const r = fields.repeat.value
      form.querySelector('.repeatDetail').hidden = r === '不重复' || r === '间隔复习'
      form.querySelector('.pickWeek').hidden = r !== '每周'
      form.querySelector('.reviewHint').hidden = r !== '间隔复习'
      fields.lead.parentElement.hidden = !fields.rem.checked
      const current = {
        id: t.id,
        day: fields.day.value,
        time: fields.time.value,
        end: fields.midnight.checked ? '24:00' : fields.end.value,
        minutes: +fields.minutes.value,
        target: +fields.target.value,
      }
      const hit = noDate ? [] : overlaps(current, db.rows),
        info = form.querySelector('.conflicts')
      info.hidden = !hit.length
      info.textContent = '时间重叠　' + hit.map((x) => x.title).join('、')
    }
    form.addEventListener('input', update)
    update()
  }
  function bulk() {
    const f = modal(
      '批量添加',
      btn('templates', icon(BookMarked) + '选择计划模板', 'subtle') +
        area(
          'lines',
          '一行一项，可写日期、时段、分类与番茄数',
          '',
          5,
          'autofocus required maxlength="10000" placeholder="明天 09:00 阅读 #学习 25分钟 x2 !1&#10;周五 15:30 整理书桌 提醒"',
        ) +
        '<div class="quickPreview"></div>' +
        help('!1 至 !4 表示四个象限。省略日期默认用选中日，写「待定」送到收件箱。'),
      (d) => {
        const rows = parse(d.lines)
        if (!rows.length || rows.some((r) => !r.title)) throw Error('请给每项计划补上标题')
        book.edit(() => rows.forEach((r) => book.add(r)))
        state.filter = 0
        state.query = state.tag = ''
        state.day = rows[0].day
        if (rows.every((t) => t.undated)) {
          state.filter = 7
          state.sub[0] = 1
        }
        notify('已添加 ' + rows.length + ' 项计划')
      },
      '全部添加',
    )
    const parse = (s) => lines(s).map((v) => parseQuick(v, state.day, timer.s.dur[0]))
    f.elements.lines.oninput = (e) =>
      (f.querySelector('.quickPreview').innerHTML = parse(e.target.value)
        .map(
          (t) =>
            `<p>${esc(t.title || '标题为空')}<small>${t.undated ? '无日期' : t.day}　${t.time}　${t.minutes} 分钟 × ${t.target}　${esc(t.tag)}</small></p>`,
        )
        .join(''))
  }
  function schedule() {
    const when = state.day
    const f = modal(
      '自动排程',
      help(when + '　优先安排队列中的任务，已定时的任务保留原位。') +
        pair(
          input('from', '开始', '09:00', 'time', 'required'),
          input('to', '结束', '18:00', 'time', 'required'),
        ) +
        int('rest', '任务间隔（分钟）', timer.s.dur[1], 120, 0) +
        '<div class="schedulePreview"></div>',
      () => {
        const { plan } = preview()
        if (!plan.length) throw Error('当前时段没有能安排的任务')
        book.edit((db) =>
          plan.forEach((p) => {
            Object.assign(
              db.rows.find((t) => t.id === p.id),
              { time: p.time, end: p.end, alerted: false },
            )
          }),
        )
        state.page = 0
        state.sub[0] = 2
        state.filter = 0
      },
      '应用排程',
      { transient: true },
    )
    function preview() {
      const { from, to, rest } = Object.fromEntries(new FormData(f))
      const info = f.querySelector('.schedulePreview')
      try {
        const data = arrange(book.db.rows, when, from, to, +rest, book.db.queue)
        info.innerHTML =
          data.plan.map((t) => `<div><b>${t.time} – ${t.end}</b> ${esc(t.title)}</div>`).join('') +
          (data.waiting.length
            ? help('时段不足，暂不排入　' + esc(data.waiting.map((t) => t.title).join('、')))
            : '') +
          (!data.plan.length && !data.waiting.length ? help('当天没有待排程的任务。') : '')
        return data
      } catch (e) {
        info.textContent = e.message
        return { plan: [] }
      }
    }
    f.addEventListener('input', preview)
    preview()
  }

  function record(i) {
    const now = new Date(),
      old = book.db.focus[i]
    const row = old || {
      day: state.day,
      time: pad(now.getHours()) + ':' + pad(now.getMinutes()),
      minutes: timer.s.dur[0],
      kind: 'pomodoro',
      count: 1,
    }
    const items = book.db.rows.filter((t) => t.kind === 'task' && (!t.trash || t.id === row.id))
    const form = modal(
      old ? '编辑专注记录' : '补记专注',
      select(
        'task',
        '关联任务',
        [[0, '自由专注'], ...items.map((t) => [t.id, t.title + '　' + (t.undated ? '无日期' : t.day)])],
        row.id,
      ) +
        select(
          'kind',
          '种类',
          [
            ['pomodoro', '番茄钟'],
            ['forward', '正计时'],
          ],
          row.kind || 'pomodoro',
        ) +
        pair(input('day', '日期', row.day, 'date', required), input('time', '开始时间', row.time, 'time')) +
        pair(
          int(
            'min',
            '专注分',
            row.seconds ? Math.floor(row.seconds / 60) : row.minutes,
            Math.max(1440, row.minutes),
            0,
          ),
          int('seconds', '专注秒', row.seconds ? row.seconds % 60 : 0, 59, 0),
        ) +
        pair(
          int('breakMinutes', '休息分钟', row.breakMinutes || 0, 120, 0),
          int('count', '番茄次数', row.count || 1, 99),
        ) +
        input(
          'freeTitle',
          '自由专注的名称',
          !row.id ? row.title || '' : '',
          'text',
          'maxlength="160" placeholder="可不填"',
        ) +
        help('用于复盘，补记不会改变正在运行的时钟和长休顺序。') +
        (old ? btn('removeRecord:' + i, '删除这条记录', 'danger') : ''),
      (d) => {
        const id = +d.task,
          title = items.find((t) => t.id === id)?.title || d.freeTitle.trim()
        const seconds = +d.min * 60 + +d.seconds
        if (!seconds) throw Error('至少需要一秒专注记录')
        if (seconds > 60000000 || (d.kind !== 'forward' && seconds > 86400))
          throw Error('请缩短这一条记录的时长')
        const item = {
          ...row,
          title,
          id,
          day: d.day,
          time: d.time,
          minutes: Math.max(1, Math.round(seconds / 60)),
          kind: d.kind,
          count: d.kind === 'forward' ? 1 : +d.count,
          breakMinutes: +d.breakMinutes,
          seconds,
        }
        book.edit(
          (db) => {
            if (old) db.focus[i] = item
            else db.focus.push(item)
          },
          ['focus'],
        )
        state.day = d.day
      },
    )
    const update = () => {
      form.elements.count.parentElement.hidden = form.elements.kind.value === 'forward'
      form.elements.freeTitle.parentElement.hidden = form.elements.task.value !== '0'
    }
    form.elements.task.onchange = form.elements.kind.onchange = update
    update()
  }
  function ritual() {
    const s = book.db.settings
    modal(
      '小憩偏好',
      check('launch', '休息开始时自动打开玩具', s.launch) +
        select(
          'breakToy',
          '休息玩具',
          [['random', '每次随机'], ...toys.map((t) => [t.id, t.name])],
          s.breakToy || 'cat',
        ) +
        select('breakScene', '休息风景', sceneOptions, s.breakScene) +
        select('breakSound', '休息声音', soundOptions, s.breakSound) +
        check('back', '休息结束后回到番茄钟', s.back) +
        check('finishTarget', '达到预计番茄数后自动完成任务', s.finishTarget) +
        check('restoreSound', '专注时恢复原来的风景和声音', s.restoreSound !== false) +
        help('任务里的单独设置优先。折叠桌钟、打开的编辑器和正在做的捏泥作品会留在原处。'),
      (d) => {
        book.edit(
          (db) =>
            Object.assign(db.settings, {
              breakToy: d.breakToy,
              breakSound: d.breakSound,
              breakScene: d.breakScene,
              launch: !!d.launch,
              back: !!d.back,
              finishTarget: !!d.finishTarget,
              restoreSound: !!d.restoreSound,
            }),
          ['settings'],
        )
      },
    )
  }
  function pet() {
    const rank = Math.min(4, Math.floor(book.growth / 8))
    const f = modal(
      '我的番茄伙伴',
      '<div class="petPreview">' +
        garden(rank, book.db.pet.hat, book.db.pet.shoes) +
        '</div>' +
        input('name', '伙伴的名字', book.db.pet.name, 'text', 'maxlength="16" required') +
        select(
          'hat',
          '头饰',
          ['自然', '小绒帽', '蝴蝶结', '草木礼帽', '小王冠', '兔耳朵'].map((s, i) => [i, s]),
          book.db.pet.hat,
        ) +
        select(
          'shoes',
          '鞋柜',
          shoeNames.map((s, i) => [i, s]),
          book.db.pet.shoes,
        ) +
        help('完成任务、打卡习惯、记录专注都能积累成长点。每 8 点长大一次，共五个阶段。') +
        btn('petPlay', '去小院陪它玩', 'subtle'),
      (d) => {
        if (!d.name.trim()) throw Error('请输一个名字')
        book.edit(
          (db) => {
            db.pet = { ...db.pet, name: d.name.trim(), hat: +d.hat, shoes: +d.shoes }
          },
          ['pet'],
        )
      },
    )
    f.elements.shoes.onchange = f.elements.hat.onchange = () => {
      f.querySelector('.petPreview').innerHTML = garden(rank, +f.elements.hat.value, +f.elements.shoes.value)
    }
  }
  function endOfDay() {
    const today = iso(),
      tomorrow = shift(today, 1),
      unfinished = book.pending.filter((t) => !t.undated && t.day <= today)
    const done = book.db.rows.filter((t) => !t.trash && t.done === today)
    const total = Math.round(minutes(book.db.focus.filter((f) => f.day === today)) * 10) / 10
    modal(
      '今日收尾',
      `<h3>${today}　完成 ${done.length} 项，专注 ${total} 分钟</h3>` +
        (unfinished.length
          ? select(
              'date',
              '把勾选的任务移至',
              [
                [today, '今天'],
                [tomorrow, '明天'],
                [shift(today, 2), '后天'],
              ],
              tomorrow,
            ) +
            '<div class="dayChecks">' +
            unfinished.map((t) => check('id' + t.id, t.day + '　' + t.title, false)).join('') +
            '</div>'
          : help('没有逾期或未完成的任务。')) +
        area('body', '今天记住了什么？', '', 3, 'placeholder="留一句给明天的自己…" maxlength="12000"') +
        select('mood', '今天的心情', ['', '开心', '平静', '期待', '疲惫', '焦虑', '难过'], ''),
      (d) => {
        book.edit(() => {
          for (const t of unfinished)
            if (d['id' + t.id]) {
              t.day = d.date
              t.alerted = false
              delete t.anchor
            }
          if (d.body.trim() || d.mood)
            book.add({ kind: 'note', title: '今日回顾', day: today, mood: d.mood, body: d.body.trim() })
        })
        notify('已整理今天的计划')
      },
      '收好今天',
    )
  }
  function calendar() {
    const f = modal(
      '导入与导出日历',
      btn('exportICS', icon(Download) + '导出当前任务 .ics', 'subtle') +
        help('单次日程会按本机时区导入。同名同时间的任务自动跳过。导出只含已生成的任务。') +
        check('expand', '按日期展开重复日程', true) +
        pair(
          input('from', '展开开始', state.day, 'date', required),
          input('through', '展开截止', shift(state.day, 89), 'date', required),
        ) +
        help('支持按天、按周、每月同日或第几个星期几、每年同日。最多展开一年。取消勾选只导入单次事件。') +
        '<label>打开日历文件<input type="file" name="calendar" accept=".ics,text/calendar"></label>' +
        area('ics', '也可以粘贴 iCalendar 原文', '', 4) +
        '<div class="schedulePreview"></div>',
      (d) => {
        const parsed = parse()
        if (!parsed.add.length) throw Error('没有可添加的事件')
        book.edit(() => parsed.add.forEach((x) => book.add(x)))
        state.day = parsed.add[0].day
        state.page = 1
        state.sub[1] = 0
        notify('已添加 ' + parsed.add.length + ' 个日历事件')
      },
      '导入预览中的事件',
    )
    function parse() {
      const fields = f.elements
      return importCalendar(
        fields.ics.value,
        book.db.rows,
        timer.s.dur[0],
        fields.expand.checked ? { start: fields.from.value, end: fields.through.value } : null,
      )
    }
    function preview() {
      const info = f.querySelector('.schedulePreview')
      f.elements.from.disabled = f.elements.through.disabled = !f.elements.expand.checked
      f.elements.from.closest('.pair').hidden = !f.elements.expand.checked
      if (!f.elements.ics.value.trim()) {
        info.textContent = ''
        return
      }
      try {
        const { add, skipped, reasons, withZone, repeated, omittedAlarms } = parse()
        const details = Object.entries(reasons).map(([k, n]) => k + ' ' + n)
        if (omittedAlarms) details.push('未带入的提醒 ' + omittedAlarms)
        info.innerHTML =
          help(
            '将添加 ' +
              add.length +
              ' 项，跳过 ' +
              skipped +
              ' 项。时区转换 ' +
              withZone +
              ' 项，展开重复 ' +
              repeated +
              ' 项。',
          ) +
          (details.length ? help(details.join('　')) : '') +
          add
            .slice(0, 12)
            .map(
              (x) =>
                '<div>' +
                x.day +
                '　' +
                x.time +
                '　' +
                esc(x.title) +
                (x.rem ? '　已设提醒' : '') +
                '</div>',
            )
            .join('') +
          (add.length > 12 ? help('仅预览前 12 项') : '')
      } catch (e) {
        info.textContent = e.message
      }
    }
    for (const k of ['ics', 'expand', 'from', 'through']) f.elements[k].oninput = preview
    f.elements.calendar.onchange = async () => {
      const file = f.elements.calendar.files[0]
      if (!file) return
      const target = f.elements.ics
      target.value = ''
      preview()
      if (file.size > 2e6) return notify('文件太大，请分批导入')
      try {
        const text = await file.text()
        if (host.form !== f || f.elements.calendar.files[0] !== file || target.value) return
        target.value = text
        preview()
      } catch {
        if (host.form === f) notify('读取日历失败，请重新选择文件')
      }
    }
  }
  function settings() {
    const f = modal(
      '偏好与备份',
      btn('skins', '外观与皮肤　' + themeAt(book.db.skin).name + icon(ChevronRight), 'subtle') +
        btn('ritual', '休息玩具与场景' + icon(ChevronRight), 'subtle') +
        btn('ical', '导入与导出日历' + icon(ChevronRight), 'subtle') +
        help(
          '明文备份含计划、历史、计时、装扮、手记照片、玩具收藏与自存搭配。请妥善保管。工坊作品和背景照片只留在原设备。',
        ) +
        pair(btn('download', icon(Download) + '导出备份'), btn('select', '全选文本')) +
        '<label>读取备份文件<input name="file" type="file" accept=".json,application/json,text/plain"></label>' +
        area('backup', '跨端备份文本', files.serialize(), 3) +
        '<div class="backupDiff" role="status"></div><button type="button" class="subtle" id="previousBackup" hidden>载入上次替换前的快照（本次打开有效）</button>' +
        check('withLibrary', '一并替换玩具收藏、款式和自存搭配', true) +
        check('restore', '用上方数据替换本机记录并暂停计时', false) +
        about,
      (d) => {
        if (d.restore) {
          files.recover(d)
          state.day = iso()
          state.filter = 0
          state.tag = state.query = ''
          notify('已从备份恢复，本地计时已暂停')
        }
      },
    )
    files.wire(f)
  }
  function jot() {
    const now = new Date(),
      day = iso(now)
    const when = pad(now.getHours()) + ':' + pad(now.getMinutes())
    const title = book.active?.title || timer.s.topic || timer.label
    modal(
      '随手记',
      help(esc(when + '　' + title) + (timer.running ? '，计时继续。' : '')) +
        area(
          'thought',
          '想到什么就先写下来',
          '',
          4,
          'autofocus required maxlength="3000" placeholder="第一行是标题，换行补充细节…"',
        ) +
        select(
          'where',
          '存放到',
          [
            ['inbox', '收件箱，稍后安排'],
            ['today', '今天的计划'],
            ['journal', '今天的手记'],
          ],
          'inbox',
        ),
      (d) => {
        const content = d.thought.trim()
        if (!content) throw Error('请先写点内容')
        const note = d.where === 'journal',
          task = draft(day, note ? 'note' : 'task', 1, timer.s.dur[0])
        task.title = Array.from(content.split('\n')[0]).slice(0, 80).join('')
        task.body = content.slice(task.title.length).trim()
        task.undated = d.where === 'inbox'
        task.tag = '随手记'
        if (note) {
          task.body = (task.body ? task.body + '\n\n' : '') + when + '　' + title
        }
        book.edit(() => book.add(task))
        notify('已记到' + (note ? '手记' : task.undated ? '收件箱' : '今日计划'))
      },
      '记下',
    )
  }
  function selectTask() {
    const choices = book.pending
    modal(
      '选择专注任务',
      select(
        'task',
        '计时结束后记到这项任务',
        [[0, '自由专注'], ...choices.map((t) => [t.id, t.title + ' · ' + t.minutes + ' 分钟'])],
        book.clock.task,
      ) +
        help(
          timer.running || timer.progress
            ? '本段时长和已有进度不变，下一轮使用任务的时长。'
            : '当前处于待机，选择任务后会带入它的时长。',
        ),
      (d) => {
        const t = choices.find((t) => t.id === +d.task)
        if (timer.running || timer.progress || timer.s.mode) {
          timer.s.task = t?.id || 0
          timer.s.topic = ''
          timer.save()
        } else timer.bind(t?.id, t?.minutes, timer.s.kind)
      },
      '选择',
    )
  }
  return { jot, edit, bulk, schedule, record, ritual, pet, endOfDay, calendar, settings, selectTask }
}
