import { icon, btn, esc } from './ui.js'
import { ChevronLeft, ChevronRight } from 'lucide'
import { bind, route } from '../actions.js'
import { durationText } from '../workbook.js'
import { pad } from '../plan-model.js'

export function focusPlot(series, mode) {
  const peak = Math.max(...series.map((s) => s.minutes))
  const index = series.findIndex((s) => s.minutes === peak)
  const bars = series
    .map(({ x, minutes: m, d }, i) => {
      const label =
        (mode === 3 ? x + ' 月' : mode ? +d.slice(5, 7) + ' 月 ' + x + ' 日' : pad(x) + ':00') +
        '　' +
        durationText(m)
      const cmd = mode ? 'period:' + d : 'hour:' + i
      return `<span aria-hidden="true" data-period="${cmd}" data-label="${esc(label)}" class="${m ? '' : 'inactivePoint'}">
   <em style="height:${m ? Math.max(4, (m * 96) / peak) : 2}%"></em>
   <small>${series.length > 20 ? (i % 4 === 0 ? x : '') : x}</small></span>`
    })
    .join('')
  return `<div class="focusPlot"><div class="plotFields">
   <button type="button" aria-label="上一个数据点">${icon(ChevronLeft)}</button>
   ${btn('hour:0', '查看明细', 'inspectPeriod')}
   <button type="button" aria-label="下一个数据点">${icon(ChevronRight)}</button>
 </div>
 <div class="bars" style="--points:${series.length}">${bars}
 <input type="range" min="0" max="${series.length - 1}" value="${index}" aria-label="查看时段专注时长">
 </div></div>`
}
export function mountPlot(root) {
  const graph = root.querySelector('.focusPlot')
  if (!graph) return
  const steps = [...graph.querySelectorAll('[data-period]')]
  const range = graph.querySelector('input')
  const [prev, now, next] = graph.querySelectorAll('button')
  const tip = document.createElement('span')
  now.replaceChildren(tip)
  now.insertAdjacentHTML('beforeend', icon(ChevronRight))
  function select(n) {
    const point = steps[n]
    if (!point) return
    for (const b of steps) b.classList.toggle('at', b === point)
    const action = point.dataset.period
    route(now, 'book:' + action)
    now.dataset.do = action
    tip.textContent = point.dataset.label
    now.setAttribute('aria-label', tip.textContent + '，查看明细')
    range.setAttribute('aria-valuetext', tip.textContent)
    range.value = n
    prev.disabled = !n
    next.disabled = n === steps.length - 1
  }
  range.oninput = () => select(+range.value)
  bind(prev, () => select(+range.value - 1))
  bind(next, () => select(+range.value + 1))
  select(+range.value)
}
