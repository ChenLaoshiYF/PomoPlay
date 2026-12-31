import { NotebookPen, ChartColumn, Plus, Search } from 'lucide'
import { date, iso, shift, pad } from '../plan-model.js'
import { durationText } from '../workbook.js'
import { icon, btn, esc, list } from './ui.js'

// The month shows the last explicitly selected mood for each date. Earlier
// moods and notes without a mood are retained in the day's list below.
const inks = [
  ['开心', '#ffb05d', 'M9 16 Q15 24 21 16Z', 'M7 13q2-5 5 0m6 0q2-5 5 0'],
  ['平静', '#72c7a0', 'M12 18q3 2 6 0', 'M7 13q2 2 5 0m6 0q2 2 5 0'],
  ['期待', '#f1d265', 'M13 18q2-3 4 0q-2 3-4 0', 'M9 10v5m-2.5-2.5h5M21 10v5m-2.5-2.5h5'],
  ['疲惫', '#b8a4dc', 'M12 19h6', 'M6.5 13h5m7 0h5'],
  ['焦虑', '#ef938d', 'M10 19l2-1 2 1 2-1 2 1 2-1', 'M7 10l5 2m6 0 5-2M10 14v1m10-1v1'],
  ['难过', '#8cbbec', 'M11 20q4-4 8 0', 'M7 13l4-2m8 0 4 2M10 14v1m10-1v1'],
]
export const moods = inks.map((q) => q[0])
export function stamp(mood) {
  const id = moods.indexOf(mood)
  if (id < 0) return ''
  const [, fill, lip, eyes] = inks[id]
  return `<svg class="moodSeal" aria-hidden="true" viewBox="0 0 30 28" fill="none">
  <path d="M15 5C6 1 1 8 2 16c1 8 8 10 13 10s12-2 13-10C29 8 24 1 15 5" fill="${fill}" stroke="#3c2925" stroke-width="1.15"/>
  <path d="M14 6Q12 1 8 2q2 5 7 5Q20 7 22 2q-6-1-7 4L16 1" fill="#629055" stroke="#395336" stroke-linecap="round"/>
  <path d="M4.6 12q0-3 3-4" stroke="#fff9" stroke-width="2" stroke-linecap="round"/>
  <path d="M6 17h3m12 0h3" stroke="#eb6b5c" stroke-width="2.2" stroke-linecap="round" opacity=".65"/>
  <path d="${eyes} ${lip}" stroke="#422e29" fill="${id === 0 ? '#713d35' : 'none'}" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/>
  ${id === 5 ? '<path d="M9 15q-4 6 0 6t0-6" fill="#d4f4ff"/>' : ''}</svg>`
}
export function monthDiary({ db, day, notes, row, dateBar, toys }) {
  const prefix = day.slice(0, 7)
  const first = prefix + '-01'
  const weekday = (date(first).getDay() + 6) % 7
  const length = date(shift(shift(first, 0, 1), -1)).getDate()
  const today = iso(),
    groups = new Map(),
    hits = [0, 0, 0, 0, 0, 0]
  for (const n of notes) {
    if (!n.day.startsWith(prefix)) continue
    if (!groups.has(n.day)) groups.set(n.day, [])
    groups.get(n.day).push(n)
  }
  const cells = list(length, (i) => {
    const key = prefix + '-' + pad(i + 1)
    const stack = groups.get(key) || []
    const mood = stack.find((n) => moods.includes(n.mood))?.mood
    if (mood) hits[moods.indexOf(mood)]++
    const label = key + ' ' + (mood || '') + ' ' + stack.length + ' 篇手记'
    return btn(
      'date:' + key,
      '<b>' +
        (i + 1) +
        '</b>' +
        (mood ? stamp(mood) : stack.length ? icon(NotebookPen) : '<i></i>') +
        (stack.length > 1 ? '<small>' + stack.length + '</small>' : ''),
      (day === key ? 'chosen ' : '') + (key === today ? 'now' : ''),
      label,
      'aria-pressed="' + (day === key) + '"',
    )
  })
  const listForDay = groups.get(day) || []
  const focus = db.focus.filter((f) => f.day === day),
    breaks = db.breaks.filter((f) => f.day === day)
  const names = new Set(breaks.map((b) => toys.find((t) => t.id === b.toy)?.name).filter(Boolean))
  const chart = hits
    .map((n, i) => (n ? '<span>' + stamp(moods[i]) + moods[i] + ' ' + n + '</span>' : ''))
    .join('')
  return `<div class="moodPage">
  ${dateBar()}
  <div class="moodMonth">${[...'一二三四五六日'].map((d) => '<span>' + d + '</span>').join('')}${'<i></i>'.repeat(weekday)}${cells}</div>
  <div class="moodKeys">${chart || '给手记选个心情，月历里会多一枚番茄印章。'}</div>
  ${chart ? '<small>每一天取最后添加的有心情的手记，按天计数。</small>' : ''}
  <div class="between moodTitle"><strong>${+day.slice(5, 7)} 月 ${+day.slice(-2)} 日</strong><div class="tight">${btn('memory', icon(NotebookPen) + '写回顾', 'subtle') + btn('dayStats', icon(ChartColumn) + '复盘', 'subtle')}</div></div>
  <p class="dayString">专注 ${durationText(focus)}　小憩 ${durationText(breaks)}${names.size ? ' · ' + esc([...names].join('、')) : ''}</p>
  ${listForDay.map((n) => row(n, false)).join('') || btn('add', icon(Plus) + '记下这一天', 'blankRow')}
 </div>`
}

export function dayMemory(db, day, toys) {
  const focus = db.focus.filter((r) => r.day === day),
    rests = db.breaks.filter((r) => r.day === day)
  const done = db.rows.filter((t) => t.kind === 'task' && t.done === day && !t.trash)
  const games = [...new Set(rests.map((r) => toys.find((t) => t.id === r.toy)?.name).filter(Boolean))]
  const lines = ['专注 ' + durationText(focus) + '，小憩 ' + durationText(rests) + '。']
  if (games.length) lines.push('休息时玩了' + games.join('、') + '。')
  if (done.length)
    lines.push('', '做完了 ' + done.length + ' 件事', ...done.slice(0, 20).map((t) => '· ' + t.title))
  lines.push('', '今天值得记下的一个瞬间', '', '下一次想试试')
  return {
    day,
    title: day === iso() ? '今日回顾' : +day.slice(5, 7) + ' 月 ' + +day.slice(-2) + ' 日回顾',
    body: lines.join('\n'),
    mood: '',
  }
}
export const diarySearch = () =>
  `<label class="diarySearch">${icon(Search)}<input type="search" placeholder="查找手记、心情或日期" aria-label="搜索手记" id="diaryQuery" maxlength="100"><span aria-live="polite"></span></label>`
export function filterNotes(el, book, term) {
  const field = el.querySelector('#diaryQuery')
  if (!field) return
  const targets = new Map(
    book.db.rows
      .filter((t) => t.kind === 'note' && !t.trash)
      .map((t) => [t.id, [t.title, t.tag, t.body, t.mood, t.day].join(' ').toLowerCase()]),
  )
  const articles = [...el.querySelectorAll('.taskRow')]
  field.value = term
  field.oninput = () => {
    const query = field.value.trim().toLowerCase()
    let count = 0
    for (const el of articles) {
      el.hidden = !targets.get(+el.dataset.row)?.includes(query)
      if (!el.hidden) count++
    }
    field.nextElementSibling.textContent = count + ' 篇'
  }
  field.oninput()
}
