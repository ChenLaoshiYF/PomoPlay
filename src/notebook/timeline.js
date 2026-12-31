import { btn, icon, esc, list } from './ui.js'
import { range, hm, at } from '../agenda.js'
import { shift, iso, pad, date } from '../plan-model.js'
import { GripVertical, Clock3, Plus, Layers3, CalendarClock, Rows3 } from 'lucide'
import { clamp } from '../common.js'

// Allocate a lane only while events overlap. A long block which overlaps
// two disjoint short ones shares its neighbour lane with both short blocks.
export function tracks(items) {
  const sorted = items
    .filter((t) => t.time && t.kind === 'task')
    .map((t) => {
      const [start, end] = range(t)
      return { item: t, start, end }
    })
    .sort((a, b) => a.start - b.start || b.end - a.end || a.item.id - b.item.id)
  let ends = [],
    maxEnd = 0,
    group = 0
  function flush(i) {
    for (let k = group; k < i; k++) sorted[k].count = ends.length
    group = i
    ends = []
  }
  sorted.forEach((row, i) => {
    if (row.start >= maxEnd) flush(i)
    let lane = ends.findIndex((end) => end <= row.start)
    if (lane === -1) lane = ends.length
    const visualEnd = Math.max(row.end, row.start + 20)
    ends[lane] = visualEnd
    row.lane = lane
    maxEnd = Math.max(maxEnd, visualEnd)
  })
  flush(sorted.length)
  return sorted
}
export function timeGrid(start, n, selected, dayTasks) {
  const days = Array.from({ length: n }, (_, i) => shift(start, i)),
    today = iso()
  const timed = days.map((d) => tracks(dayTasks(d)))
  const earliest = Math.min(9 * 60, ...timed.flat().map((e) => e.start))
  const widths = timed.map((column) => Math.max(105, ...column.map((b) => b.count * 91)))
  const layout = widths.map((w) => 'minmax(' + w + 'px,1fr)').join(' ')
  const rows = list(24, (h) => `<div>${pad(h)}:00</div>`)
  const label = (d) => '周' + '日一二三四五六'[date(d).getDay()] + ' ' + +d.slice(-2)
  const header = days
    .map((d) =>
      btn(
        'date:' + d,
        label(d),
        d === selected ? 'selected' : d === today ? 'now' : '',
        d,
        'data-day="' + d + '"',
      ),
    )
    .join('')
  const columns = days
    .map((d, index) => {
      // Hour dividers are decorative. Only offer buttons in gaps large
      // enough to hit and exclude the whole footprint of an existing event.
      const gaps = []
      const free = (from, to) => {
        for (let minute = from; minute < to; ) {
          let end = Math.min(to, 60 * (Math.floor(minute / 60) + 1))
          if (end - minute < 20 && to > end) end = Math.min(to, end + 60)
          if (to - end < 20) end = to
          if (end - minute >= 20)
            gaps.push(
              btn(
                'slot:' + d + ':' + minute,
                '',
                'hourSlot',
                d + ' ' + hm(minute) + ' 新建任务',
                'style="--begin:' + minute + ';--size:' + (end - minute) + '"',
              ),
            )
          minute = end
        }
      }
      let cursor = 0
      for (const event of timed[index]) {
        free(cursor, event.start)
        cursor = Math.max(cursor, event.end, event.start + 20)
      }
      free(cursor, 1440)
      const slots = gaps.join('')
      const blocks = timed[index]
        .map(({ item: t, start, end, lane, count }) => {
          const size = Math.max(20, end - start)
          return `<div class="block q${t.q} ${t.done ? 'settled' : ''} ${count > 1 ? 'shared' : ''}" data-block="${t.id}" data-start="${start}" data-end="${end}" style="--begin:${start};--size:${size};--lane:${lane};--lanes:${count}">
       ${btn('edit:' + t.id, '<b>' + esc(t.title) + '</b>' + (size >= 35 ? '<small>' + t.time + (n === 1 ? ' – ' + hm(end) : '') + '</small>' : ''), 'blockEdit', t.time + ' – ' + hm(end) + ' ' + t.title)}
       <i class="handle" aria-hidden="true">${icon(GripVertical)}</i>
     </div>`
        })
        .join('')
      return `<div class="dayTrack" data-day="${d}">${slots}${blocks}${d === today ? '<i class="nowMark"></i>' : ''}</div>`
    })
    .join('')
  return `<div class="hourBoard" data-hour-board="${start}-${n}" data-start="${Math.max(0, earliest - 60)}" style="--trackCols:${layout};--rail:${50 + widths.reduce((n, v) => n + v, 0)}px">
   <div class="dateRail"><div>${icon(Clock3)}</div>${header}</div>
   <div class="timeRail"><div class="timeLabels">${rows}</div>${columns}</div>
   </div><p class="timeHelp">点空格新建计划，拖动任务左侧把手改时间。点任务可编辑。</p>`
}
export function timelineController(panel, { row, drop }) {
  let grab
  function clear() {
    if (!grab) return
    grab.node.classList.remove('dragging')
    grab.node.style.transform = ''
    grab.note.remove()
    grab = null
  }
  function begin(e) {
    const grip = e.target.closest('.handle')
    if (!grip || !e.isPrimary || e.button > 0) return
    const node = grip.closest('[data-block]'),
      item = row(node.dataset.block)
    const track = node.closest('.dayTrack')
    if (!item || !track) return
    const panel = track.closest('.hourBoard')
    e.preventDefault()
    e.stopPropagation()
    clear()
    grip.setPointerCapture(e.pointerId)
    const note = document.createElement('output')
    note.className = 'slotHint'
    panel.parentElement.append(note)
    grab = {
      id: e.pointerId,
      grip,
      item,
      node,
      track,
      panel,
      note,
      tracks: [...panel.querySelectorAll('.dayTrack')],
      start: +node.dataset.start,
      end: +node.dataset.end,
      x: e.clientX,
      y: e.clientY,
      sx: panel.scrollLeft,
      sy: panel.scrollTop,
    }
    node.classList.add('dragging')
    update(e)
  }
  function update(e) {
    const a = grab
    if (!a || e.pointerId !== a.id) return
    const { track, panel, node, note } = a
    const area = panel.getBoundingClientRect()
    if (e.clientY < area.top + 65) panel.scrollTop -= 10
    if (e.clientY > area.bottom - 32) panel.scrollTop += 10
    if (e.clientX < area.left + 54) panel.scrollLeft -= 10
    if (e.clientX > area.right - 24) panel.scrollLeft += 10
    const rect = track.getBoundingClientRect()
    const dx = e.clientX - a.x + panel.scrollLeft - a.sx,
      dy = e.clientY - a.y + panel.scrollTop - a.sy
    const pos = rect.left + rect.width / 2 + dx
    let col = a.tracks.findIndex((n) => n.getBoundingClientRect().right > pos)
    if (col < 0) col = a.tracks.length - 1
    const dest = a.tracks[col].getBoundingClientRect()
    const offset = dest.left - rect.left + (dest.width - rect.width) / 2
    const len = a.end - a.start
    const start = clamp(a.start + Math.round((dy * 1440) / rect.height / 5) * 5, 0, Math.max(0, 1440 - len))
    const end = start + len
    a.change = { day: a.tracks[col].dataset.day, time: hm(start), end: a.item.end ? hm(end) : '' }
    node.style.transform = `translate(${offset}px,${((start - a.start) * rect.height) / 1440}px)`
    note.textContent = a.change.day.slice(-5) + '　' + hm(start) + ' – ' + hm(end)
    note.style.top = clamp(e.clientY - 63, 4, innerHeight - 52) + 'px'
    note.style.left = clamp(e.clientX - 65, 4, innerWidth - 180) + 'px'
  }
  panel.addEventListener('pointerdown', begin, true)
  panel.addEventListener('pointermove', update, true)
  panel.addEventListener(
    'pointerup',
    (e) => {
      const a = grab
      if (!a || a.id !== e.pointerId) return
      clear()
      if (Math.hypot(e.clientX - a.x, e.clientY - a.y) < 4) {
        a.node.querySelector('.blockEdit')?.click()
        return
      }
      if (Object.keys(a.change).some((k) => a.item[k] !== a.change[k])) drop(a.item, a.change)
    },
    true,
  )
  panel.addEventListener('lostpointercapture', clear, true)
  panel.addEventListener('pointercancel', clear, true)
  return {
    clear,
    get dragging() {
      return !!grab
    },
  }
}
