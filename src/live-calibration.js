import { bind } from './actions.js'
import { clamp } from './common.js'

// Use exactly the controls in the full calibration menu as the data source.
// A narrow tool strip leaves the physical seam visible on a phone.
const settings = [
  ['splitSlider', '折痕位置', (v) => v + '%'],
  ['foldSlider', '开合角度', (v) => v + '°'],
  ['eyeX', '左右视点', (v) => (v > 0 ? '+' : '') + (v / 10).toFixed(1)],
  ['eyeY', '视点高低', (v) => (v > 0 ? '+' : '') + (v / 10).toFixed(1)],
  ['modelLift', '悬浮高度', (v) => v + '%'],
  ['modelSize', '摆件大小', (v) => v + '%'],
]
const $ = (s) => document.getElementById(s)
export const guideHTML = `
<div id="alignMarks" aria-hidden="true" hidden></div>
<section id="fineTune" aria-label="边看边调" hidden>
 <div class="fineHead"><select id="fineMode" aria-label="选择校准项"></select><output id="fineReading" for="fineValue"></output>
 <button id="fineMark" aria-pressed="true">标线</button><button id="fineDone">完成</button></div>
 <div class="fineRow"><button id="fineLess" aria-label="减小一格">−</button><input id="fineValue" type="range" aria-label="校准值"><button id="fineMore" aria-label="增加一格">+</button></div>
</section>`
export function calibrator(board, closeMenu) {
  const mode = $('fineMode'),
    range = $('fineValue'),
    panel = $('fineTune')
  const mark = $('fineMark'),
    marks = $('alignMarks')
  let key = '',
    picked,
    descriptor,
    guide = true
  function update(d) {
    descriptor = d
    if (panel.hidden || !d) return
    const valid = settings.filter(([id]) =>
      id === 'splitSlider' ? !d.located : id === 'foldSlider' ? d.source === 'manual' : true,
    )
    const menu = valid.map((x) => x[0]).join('|')
    if (menu !== key) {
      const last = mode.value
      key = menu
      mode.innerHTML = valid.map(([id, label]) => `<option value="${id}">${label}</option>`).join('')
      if (valid.some(([id]) => id === last)) mode.value = last
    }
    picked = $(mode.value)
    const item = valid.find((a) => a[0] === mode.value)
    for (const k of ['min', 'max', 'step']) range[k] = picked[k] || '1'
    range.value = picked.value
    range.setAttribute('aria-label', item[1])
    const read = item[2](+picked.value)
    $('fineReading').textContent = read
    range.setAttribute('aria-valuetext', read)
    $('fineLess').disabled = +range.value <= +range.min
    $('fineMore').disabled = +range.value >= +range.max
    const portrait = d.axis === 'y'
    // On an off-centre seam use the roomier half. Long book-style screens
    // get a vertical strip, small windows keep a single compact bottom rail.
    const right = d.mid < innerWidth * 0.5
    const compact = !portrait && Math.max(d.mid, innerWidth - d.mid) - d.reach >= 178 && innerHeight >= 340
    board.classList.toggle('fineSide', compact)
    board.classList.toggle('fineRight', right)
    board.classList.toggle(
      'fineAbove',
      portrait && d.mid > innerHeight * 0.57 && innerHeight - d.mid - d.reach < 105,
    )
    board.style.setProperty(
      '--fineWidth',
      Math.max(160, Math.min(254, Math.max(d.mid, innerWidth - d.mid) - d.reach - 16)) + 'px',
    )
    board.style.setProperty('--lineHalf', Math.max(0, d.gap / 2) + 'px')
  }
  function change(delta = 0) {
    if (!picked) return
    if (delta > 0) range.stepUp()
    if (delta < 0) range.stepDown()
    picked.value = range.value
    picked.dispatchEvent(new Event('input', { bubbles: true }))
    if (delta) picked.dispatchEvent(new Event('change', { bubbles: true }))
  }
  bind($('fineLess'), () => change(-1))
  bind($('fineMore'), () => change(1))
  range.oninput = () => change()
  range.onchange = () => picked?.dispatchEvent(new Event('change', { bubbles: true }))
  mode.onchange = () => update(descriptor)
  bind(mark, () => {
    guide = !guide
    mark.setAttribute('aria-pressed', String(guide))
    marks.hidden = !guide
  })
  function close() {
    if (panel.hidden) return false
    board.classList.remove('aligning', 'fineSide', 'fineRight', 'fineAbove')
    panel.hidden = marks.hidden = true
    $('foldPad').inert = false
    $('foldFace').inert = false
    if (!board.hidden) $('foldAngle').focus({ preventScroll: true })
    return true
  }
  function open() {
    closeMenu()
    panel.hidden = false
    marks.hidden = !guide
    board.classList.add('aligning')
    $('foldPad').inert = true
    $('foldFace').inert = true
    update(descriptor)
    mode.focus({ preventScroll: true })
  }
  bind($('fineDone'), close)
  bind($('fineStart'), open)
  return {
    update,
    close,
    get active() {
      return !panel.hidden
    },
  }
}

// No video or landmarks are painted. The two dots represent the smoothed
// projection input after recentering, separate from the manual trim.
export function showPose(value) {
  const dot = $('eyeTrace')
  if (!dot || $('calibrate').hidden || $('eyeTools').hidden) return
  dot.style.setProperty('--u', 50 + clamp(value.x / 2.4, -1, 1) * 36 + '%')
  dot.style.setProperty('--v', 50 - clamp(value.y / 1.6, -1, 1) * 29 + '%')
  dot.style.setProperty('--d', (10 / value.z).toFixed(3))
  const text =
    (value.z > 11.3 ? '稍远' : value.z < 8.9 ? '较近' : '适中') +
    ' · ' +
    (value.x > 0.34 ? '偏右' : value.x < -0.34 ? '偏左' : '居中')
  if ($('eyeBearing').textContent !== text) $('eyeBearing').textContent = text
}
