import { glyph } from './controls.js'
import pen from '../assets/fonts/TomatoPen.woff2'
import dial from '../assets/fonts/TomatoDial.woff2'
import style from './desk.css'
import { format, phases } from './timer.js'
import { createElement, Rotate3D, ChevronLeft } from 'lucide'
const icon = (i) => createElement(i).outerHTML
export const website = 'https://chenlaoshiyf.github.io/PomoPlay/'
export const releases = 'https://github.com/ChenLaoshiYF/PomoPlay/releases/latest'
export const about = `<div class="pInfo"><strong>番茄小憩　0.6.0</strong><span>开发人员　小陈同学和小余同学</span><a target="_blank" rel="noopener" href="${website}">官方网站 ↗　chenlaoshiyf.github.io/PomoPlay/</a><a target="_blank" rel="noopener" href="${releases}">查看最新版本与更新说明 ↗</a></div>`
export function Desk({
  app,
  stage,
  timer,
  viewport,
  prefs,
  save,
  toggle,
  open,
  planner,
  resetClock,
  edit,
  close,
}) {
  document.head.appendChild(document.createElement('style')).textContent =
    `@font-face{font-family:TomatoPen;src:url("${pen}") format("woff2");font-weight:400 900;font-display:swap}@font-face{font-family:TomatoDial;src:url("${dial}") format("woff2");font-weight:400 900;font-display:swap}` +
    style
  const $ = (id) => document.getElementById(id)
  document.addEventListener('click', (e) => {
    const a = e.target.closest?.('.pInfo a')
    if (a && window.SoftideTouch?.website) {
      e.preventDefault()
      window.SoftideTouch.website(a.href === releases)
    }
  })

  const board = document.createElement('div')
  board.id = 'foldDesk'
  board.hidden = true
  board.innerHTML = `<div id="foldFace"><button id="foldBack">${icon(ChevronLeft)}返回</button><button id="foldAngle" aria-expanded="false"></button><button id="foldTime" aria-label="调整计时"></button><div id="foldTask"></div></div>
 <div id="foldModel"></div><div id="foldPad"><div id="foldKeys"><div class="fkeys"><button id="foldReset" title="重置">${glyph('reset')}</button><button id="foldToggle"></button><button id="foldNext" title="下一阶段">${glyph('skip')}</button></div>
 <div class="foldLinks"><button id="foldPlan">今日计划</button><button id="foldToys">玩具箱</button><button id="foldSound">风景与声音</button></div>
 </div></div><section id="calibrate" hidden>
 <div><strong>视点校准</strong><button id="foldDone">完成</button></div>
 <p>手机半开，正对折痕。拖动番茄调整视点，轻点隐藏或显示按键。</p>
 <label id="foldManual">模拟开合<input type="range" min="45" max="180" value="90" step="1" id="foldSlider"></label>
 <label id="foldSplit">折痕位置<input type="range" min="40" max="60" value="${prefs.split || 50}" id="splitSlider"></label>
 <label>左右视点<input type="range" min="-24" max="24" value="${prefs.eyeX || 0}" id="eyeX"></label>
 <label>视点高低<input type="range" min="-16" max="16" value="${prefs.eyeY || 0}" id="eyeY"></label>
 <button id="foldCenter">恢复居中</button></section>`
  document.body.append(board)
  $('clockMenu').insertAdjacentHTML(
    'beforeend',
    `<button class="glass" title="折叠桌钟" aria-label="折叠桌钟" id="deskEntry">${glyph('fold')}</button>`,
  )
  const turn = document.createElement('button')
  turn.id = 'turnSoft'
  turn.className = 'glass'
  turn.title = '立体旋转 90°'
  turn.hidden = true
  turn.innerHTML = icon(Rotate3D) + '90°'
  $('scene').append(turn)
  turn.onclick = (e) => {
    stage.cancel()
    stage.toy.rotate?.(e.shiftKey ? -1 : 1)
  }
  let returnToPlan = false
  let sensed = null,
    auto = false,
    quiet = false,
    waiting,
    old = ''
  function project() {
    const angle = sensed ?? +$('foldSlider').value
    const deg = Math.max(45, Math.min(180, angle))
    stage.hingeAngle = deg
    stage.fold = { angle: deg, x: +$('eyeX').value / 10, y: +$('eyeY').value / 10 }
    $('foldAngle').textContent = (sensed === null ? '模拟 ' : '铰链 ') + Math.round(angle) + '° · 校准'
    $('foldManual').hidden = sensed !== null
    board.style.setProperty('--split', (prefs.split || 50) + '%')
    board.style.setProperty('--reach', Math.min(prefs.split || 50, 100 - (prefs.split || 50)) * 0.56 + '%')
    stage.resize()
  }
  function calibrate(show) {
    $('calibrate').hidden = !show
    $('foldAngle').setAttribute('aria-expanded', String(show))
    if (show) $('foldDone').focus({ preventScroll: true })
  }
  $('foldAngle').onclick = () => calibrate($('calibrate').hidden)
  $('foldDone').onclick = () => calibrate(false)
  for (const id of ['eyeX', 'eyeY']) {
    $(id).oninput = () => {
      prefs[id] = +$(id).value
      project()
    }
    $(id).onchange = save
  }
  $('foldCenter').onclick = () => {
    for (const id of ['eyeX', 'eyeY']) $(id).value = prefs[id] = 0
    $('splitSlider').value = prefs.split = 50
    $('foldSlider').value = 90
    project()
    save()
  }
  // In desk mode a single pointer moves the viewing position. Capture before
  // Stage so calibration can never turn the dial or edit a running task.
  let pan = null,
    awake = false
  $('foldModel').addEventListener(
    'pointerdown',
    (e) => {
      e.preventDefault()
      e.stopPropagation()
      if (pan) return
      $('foldModel').setPointerCapture(e.pointerId)
      pan = { id: e.pointerId, x: e.clientX, y: e.clientY, x0: +$('eyeX').value, y0: +$('eyeY').value }
    },
    true,
  )
  $('foldModel').onpointermove = (e) => {
    if (pan?.id !== e.pointerId) return
    const dx = e.clientX - pan.x,
      dy = e.clientY - pan.y
    if (!pan.moved && Math.hypot(dx, dy) < 5) return
    pan.moved = true
    $('eyeX').value = pan.x0 + dx / 6
    $('eyeY').value = pan.y0 - dy / 6
    prefs.eyeX = +$('eyeX').value
    prefs.eyeY = +$('eyeY').value
    project()
  }
  $('foldModel').onpointerup = (e) => {
    if (pan?.id !== e.pointerId) return
    if (!pan.moved) board.classList.toggle('quietFold')
    else save()
    pan = null
  }
  $('foldModel').onlostpointercapture = () => {
    pan = null
  }
  function tick() {
    if (board.hidden) return
    if (awake !== timer.running) {
      awake = timer.running
      window.SoftideTouch?.awake?.(awake)
    }
    const value = format(timer.remaining)
    if ($('foldTime').textContent !== value) $('foldTime').textContent = value
    const text = (timer.running ? '暂停' : timer.progress ? '继续' : '开始') + phases[timer.s.mode]
    if (text !== old) {
      $('foldToggle').innerHTML = glyph(timer.running ? 'pause' : 'play') + text
      old = text
    }
    $('foldTask').textContent = planner.activeTitle() || '今日专注 ' + timer.s.total + ' 分钟'
  }
  function enter(fromSensor = false) {
    if (!board.hidden) return
    if (fromSensor && planner.canFold() && !app.classList.contains('playing')) {
      returnToPlan = true
      planner.back()
    }
    if (
      planner.shown ||
      !$('environment').hidden ||
      app.classList.contains('vista') ||
      !$('mask').hidden ||
      app.classList.contains('playing') ||
      $('environment')?.contains(document.activeElement)
    )
      return
    window.SoftideTouch?.screen?.(true)
    auto = fromSensor
    stage.cancel()
    app.inert = true
    board.hidden = false
    $('foldModel').append(viewport)
    project()
    tick()
    stage.resize()
    $('foldToggle').focus({ preventScroll: true })
  }
  function exit() {
    if (board.hidden) return false
    stage.cancel()
    document.getElementById('toyFoot').before(viewport)
    stage.hingeAngle = null
    stage.fold = null
    calibrate(false)
    app.inert = false
    board.hidden = true
    board.classList.remove('quietFold')
    window.SoftideTouch?.screen?.(app.dataset.fs === '1')
    if (awake) window.SoftideTouch?.awake?.(false)
    awake = false
    quiet = sensed !== null && sensed > 28 && sensed < 158
    stage.resize()
    $('deskEntry').focus({ preventScroll: true })
    if (returnToPlan) {
      returnToPlan = false
      planner.show()
    }
    return true
  }
  function angle(v) {
    if (!Number.isFinite(v) || v < 0 || v > 180) return
    sensed = v
    if (!board.hidden && Math.abs((stage.hingeAngle || 0) - v) >= 0.25) project()
    if (v > 158 || v < 28 || innerWidth >= innerHeight) {
      clearTimeout(waiting)
      waiting = null
      if (auto) exit()
      quiet = false
    } else if (v >= 55 && v <= 135 && !quiet && board.hidden && prefs.autoFold !== false && !waiting) {
      waiting = setTimeout(() => {
        waiting = null
        if (
          sensed >= 55 &&
          sensed <= 135 &&
          innerWidth < innerHeight &&
          !document.hidden &&
          prefs.autoFold !== false
        )
          enter(true)
      }, 420)
    }
  }
  window.PomoHinge = angle
  window.addEventListener('resize', () => {
    if (sensed !== null) angle(sensed)
  })
  const first = window.SoftideTouch?.hinge?.()
  if (first >= 0) angle(first)
  $('deskEntry').onclick = () => enter()
  $('foldBack').onclick = exit
  $('foldSlider').oninput = project
  $('splitSlider').oninput = (e) => {
    prefs.split = +e.target.value
    project()
  }
  $('splitSlider').onchange = save
  $('foldToggle').onclick = toggle
  $('foldReset').onclick = () => resetClock(timer.s.mode)
  $('foldNext').onclick = () => resetClock(timer.next)
  $('foldTime').onclick = edit
  $('foldPlan').onclick = () => {
    returnToPlan = false
    exit()
    planner.today()
  }
  $('foldToys').onclick = () => {
    returnToPlan = false
    exit()
    $('toyTab').click()
  }
  $('foldSound').onclick = () => {
    returnToPlan = false
    exit()
    $('wideMix').click()
  }
  return {
    tick,
    exit,
    enter,
    get shown() {
      return !board.hidden
    },
  }
}
