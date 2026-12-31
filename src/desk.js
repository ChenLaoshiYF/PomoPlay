import { bind } from './actions.js'
import { glyph } from './controls.js'
import pen from '../assets/fonts/TomatoPen.woff2'
import dial from '../assets/fonts/TomatoDial.woff2'
import style from './desk.css'
import { format, phases } from './timer.js'
import {
  createElement,
  Rotate3D,
  ChevronLeft,
  ScanEye,
  Check,
  Focus,
  CameraOff,
  SlidersHorizontal,
} from 'lucide'
const icon = (i) => createElement(i).outerHTML
export const website = 'https://chenlaoshiyf.github.io/PomoPlay/'
export const releases = 'https://github.com/ChenLaoshiYF/PomoPlay/releases/latest'
export const about = `<div class="pInfo"><strong>番茄小憩　0.7.1</strong><span>开发人员　小陈同学和小余同学</span><a target="_blank" rel="noopener" href="${website}">官方网站 ↗　chenlaoshiyf.github.io/PomoPlay/</a><a target="_blank" rel="noopener" href="${releases}">查看最新版本与更新说明 ↗</a></div>`
import { Stage } from './stage.js'
import { Clock } from './clock.js'
import { Travel, exhibits } from './travels/index.js'
import { calibrator, guideHTML, showPose } from './live-calibration.js'
import { Posture } from './posture.js'
import { trackEyes } from './eyes/view.js'
import { durationText } from './workbook.js'
import { clamp } from './common.js'
import foldStyle from './fold.css'

export function Desk({
  app,
  stage,
  timer,
  prefs,
  save,
  toggle,
  planner,
  resetClock,
  edit,
  nextPhase,
  refresh,
  toys,
  current,
  model: currentModel,
}) {
  const $ = (id) => document.getElementById(id)
  document.head.appendChild(document.createElement('style')).textContent =
    `@font-face{font-family:TomatoPen;src:url("${pen}") format("woff2");font-weight:400 900;font-display:swap}@font-face{font-family:TomatoDial;src:url("${dial}") format("woff2");font-weight:400 900;font-display:swap}` +
    style +
    foldStyle
  document.addEventListener('click', (e) => {
    const a = e.target.closest?.('.pInfo a')
    if (a && window.SoftideTouch?.website) {
      e.preventDefault()
      window.SoftideTouch.website(a.href === releases)
    }
  })
  const posture = new Posture()
  const board = document.createElement('section')
  board.id = 'foldDesk'
  board.hidden = true
  board.setAttribute('aria-label', '折叠桌钟')
  board.innerHTML = `<div id="foldHUD">
   <button id="foldBack">${icon(ChevronLeft)}返回</button><button id="eyeLight" hidden></button>
   <button id="foldTurn" hidden aria-label="立体旋转 90°" title="旋转 90°，按住 Shift 反转">${icon(Rotate3D)}<span>90°</span></button>
   <button id="foldAngle" aria-expanded="false" aria-controls="calibrate"></button>
 </div>
 <div id="foldFace">
   <div id="foldPhase"></div>
   <button id="foldTime" aria-label="调整计时"></button>
   <div id="foldTask"></div>
 </div>
 <div id="foldModel"><div id="foldViewport"></div><i id="foldGap" hidden></i></div>
 <div id="foldPad">
  <div id="foldKeys">
   <div class="fkeys"><button id="foldReset" title="重置" aria-label="重置本段计时">${glyph('reset')}</button><button id="foldToggle"></button><button id="foldNext" title="下一阶段">${glyph('skip')}</button></div>
   <div class="foldLinks"><button id="foldPlan">计划</button><button id="foldShape">换摆件</button><button id="foldSound">声音</button><button id="foldToys">解压</button></div>
  </div>
 </div>
 ${guideHTML}
 <section id="calibrate" role="dialog" aria-label="视点和折痕校准" hidden>
  <div class="calHead"><strong>折痕与视点</strong><button id="foldDone">完成 ${icon(Check)}</button></div>
  <div id="foldSource"></div>
  <button id="fineStart">${icon(Focus)} 边看边调 · 对齐折痕</button>
  <div class="eyeInfo">
   <div><span>${icon(ScanEye)}双眼跟随</span><button id="eyeStart" aria-pressed="false">开启前摄</button></div>
   <p id="eyeTip">只在本机估算双眼位置和远近，不录像、不上传。退出桌钟或切到后台即关闭。</p>
   <div id="eyeTrace" hidden><div class="eyeGrid" aria-hidden="true"><i></i></div><small id="eyeBearing"></small></div>
   <div id="eyeTools" hidden><small id="eyeState" aria-live="polite"></small><button id="eyeCenter">以现在为中心</button></div>
  </div>
  <label id="foldOverride" hidden>手动模拟<input id="foldSim" type="checkbox"></label>
  <label id="foldManual">开合角度<input type="range" min="45" max="180" value="90" step="1" id="foldSlider"><output id="foldDegrees"></output></label>
  <div id="foldAxis"><span>开合方向</span><button data-axis="y">上下折</button><button data-axis="x">左右折</button></div>
  <label id="foldSplit">折痕位置<input type="range" min="32" max="68" value="50" step=".25" id="splitSlider"><output id="splitPercent"></output></label>
  <label>左右视点<input type="range" min="-24" max="24" value="0" id="eyeX"></label>
  <label>视点高低<input type="range" min="-16" max="16" value="0" id="eyeY"></label>
  <label>悬浮高度<input type="range" min="90" max="168" value="138" id="modelLift"></label>
  <label>摆件大小<input type="range" min="65" max="120" value="100" id="modelSize"></label>
  <details id="foldGallery"><summary>更换摆件与玩具</summary><div></div></details>
  <button id="foldCenter">${icon(Focus)}恢复居中</button>
  <p>正对折痕，双眼跟随开启后可重新校准。轻点番茄隐藏或显示按键，拖动可微调视角。换成捏捏乐后可以直接揉捏，旅程摆件可拖动旋转。</p>
 </section>`
  document.body.append(board)
  $('clockMenu').insertAdjacentHTML(
    'beforeend',
    `<button class="glass" title="折叠桌钟" aria-label="折叠桌钟" id="deskEntry">${glyph('fold')}</button>`,
  )
  const turn = document.createElement('button')
  turn.id = 'turnSoft'
  turn.className = 'glass'
  turn.title = '立体旋转 90°，按住 Shift 反转'
  turn.setAttribute('aria-label', '立体旋转 90°')
  turn.hidden = true
  turn.innerHTML = icon(Rotate3D) + '90°'
  $('scene').append(turn)
  function quarter(stage, e) {
    if (!stage?.toy?.rotate) return
    stage.cancel()
    stage.toy.rotate(e.shiftKey ? -1 : 1)
  }
  bind(turn, (e) => quarter(stage, e))
  bind($('foldTurn'), (e) => quarter(engine, e))
  const choices = [
    { name: '番茄钟', id: 'clock', make: (e) => Clock(e, timer, () => {}) },
    ...['cat', 'paw', 'pudding', 'toast', 'slime'].map((id) => toys.find((t) => t.id === id)).filter(Boolean),
    ...exhibits.slice(1).map((design) => ({ ...design, make: (e) => Travel(e, timer, design) })),
  ]
  let engine,
    auto = false,
    surface = 0,
    lastFocus,
    pose = { x: 0, y: 0, z: 10 },
    awake = false,
    descriptor = null,
    lastStatus = '',
    raf = 0,
    pan = null
  const config = { eyeX: 0, eyeY: 0, modelLift: 138, modelSize: 100, splitSlider: 50, foldSlider: 90 }
  for (const [id, value] of Object.entries(config)) {
    const key = id === 'splitSlider' ? 'split' : id
    $(id).value = Number.isFinite(prefs[key]) ? prefs[key] : value
    $(id).oninput = () => {
      prefs[key] = +$(id).value
      project()
    }
    $(id).onchange = save
  }
  const align = calibrator(board, () => calibrate(false))
  const gallery = $('foldGallery').querySelector('div')
  for (const [i, t] of choices.entries()) {
    const b = document.createElement('button')
    b.innerHTML = `<img alt="" src="${t.thumb || window.thumbnails[t.id] || exhibits[0].thumb}"><span>${t.name}</span>`
    bind(b, () => {
      choose(i)
      calibrate(false)
    })
    gallery.append(b)
  }
  const tracking = trackEyes({
    available: () => !board.hidden,
    slow: () => prefs.gentle,
    onPose(value) {
      pose = { ...value }
      lens()
      showPose(pose)
    },
    onStatus({ name, text, on }) {
      if (lastStatus === name) return
      lastStatus = name
      $('eyeLight').hidden = !on
      $('eyeLight').innerHTML = '<i></i><span>' + text + '</span>' + icon(CameraOff)
      $('eyeLight').title = text + '，点击关闭相机'
      $('eyeLight').setAttribute('aria-label', $('eyeLight').title)
      $('eyeStart').textContent = on ? '关闭跟随' : '开启前摄'
      $('eyeStart').setAttribute('aria-pressed', String(on))
      $('eyeTools').hidden = !on && name === 'off'
      $('eyeTrace').hidden = name !== 'ready'
      if (name === 'ready') showPose(pose)
      $('eyeState').textContent = text
      $('eyeCenter').hidden = !on
      $('eyeCenter').disabled = name !== 'ready'
    },
  })
  bind($('eyeStart'), () => (tracking.on ? tracking.stop() : tracking.start()))
  bind($('eyeCenter'), () => tracking.recenter())
  bind($('eyeLight'), () => tracking.stop())
  function lens() {
    if (!engine || board.hidden || !descriptor) return
    const d = descriptor
    engine.hingeAngle = d.angle
    engine.fold = {
      axis: d.axis,
      angle: d.angle,
      z: pose.z,
      x: clamp(+$('eyeX').value / 10 + pose.x, -2.4, 2.4),
      y: clamp(+$('eyeY').value / 10 + pose.y, -1.6, 1.6),
      lift: +$('modelLift').value / 100,
      size: +$('modelSize').value / 100,
    }
    engine.draw(0.13)
  }
  function project() {
    if (board.hidden || !engine) return
    const hasDevice = posture.angle !== null || posture.feature !== null
    const override = $('foldSim').checked
    const d = posture.resolve(innerWidth, innerHeight, {
      simulated: override,
      axis:
        !posture.feature?.located || override ? prefs.foldAxis || (innerHeight < 530 ? 'x' : 'y') : 'auto',
      angle: +$('foldSlider').value,
      split: +$('splitSlider').value,
    })
    descriptor = d
    align.update(d)
    board.dataset.orientation = d.axis
    board.dataset.source = d.source
    board.classList.toggle('foldTight', d.cramped)
    board.style.setProperty('--split', d.mid + 'px')
    board.style.setProperty('--reach', d.reach + 'px')
    board.style.setProperty('--gap', d.gap + 'px')
    $('foldGap').hidden = !d.gap
    const from =
      d.source === 'sensor'
        ? '铰链 ' + Math.round(d.raw) + '°'
        : d.source === 'pose'
          ? '系统半折'
          : '模拟 ' + Math.round(d.raw) + '°'
    $('foldAngle').innerHTML = icon(SlidersHorizontal) + '<span>' + from + '</span>'
    $('foldAngle').title = from + '，校准视点和折痕'
    $('foldManual').hidden = d.source !== 'manual'
    $('foldOverride').hidden = !hasDevice
    $('foldSplit').hidden = $('foldAxis').hidden = d.located
    $('foldSource').textContent =
      from +
      ' · ' +
      (d.located ? '已定位系统折痕' : '可校准折痕位置') +
      (engine.renderer ? '' : ' · 软件绘制，立体效果简化') +
      (d.source === 'pose' ? ' · 无连续角度，按 90° 估算' : '')
    $('foldDegrees').textContent = $('foldSlider').value + '°'
    $('splitPercent').textContent = $('splitSlider').value + '%'
    for (const b of board.querySelectorAll('[data-axis]'))
      b.setAttribute('aria-pressed', String(b.dataset.axis === d.axis))
    lens()
    engine.resize()
  }
  function schedule() {
    if (board.hidden || raf) return
    raf = requestAnimationFrame(() => {
      raf = 0
      project()
    })
  }
  function calibrate(visible) {
    board.classList.remove('quietFold')
    if (visible) align.close()
    $('calibrate').hidden = !visible
    $('foldPad').inert = $('foldFace').inert = visible || align.active
    $('foldAngle').setAttribute('aria-expanded', String(visible))
    if (visible) {
      $('calibrate').scrollTop = 0
      showPose(pose)
      $('foldDone').focus({ preventScroll: true })
    } else if (!board.hidden) $('foldAngle').focus({ preventScroll: true })
  }
  bind($('foldAngle'), () => calibrate($('calibrate').hidden))
  bind($('foldDone'), () => calibrate(false))
  $('foldSim').onchange = () => {
    auto = false
    project()
  }
  for (const b of board.querySelectorAll('[data-axis]'))
    bind(b, () => {
      prefs.foldAxis = b.dataset.axis
      project()
      save()
    })
  bind($('foldCenter'), () => {
    for (const [id, v] of Object.entries(config)) $(id).value = prefs[id === 'splitSlider' ? 'split' : id] = v
    delete prefs.foldAxis
    tracking.recenter()
    project()
    save()
  })
  const model = $('foldModel')
  model.addEventListener(
    'pointerdown',
    (e) => {
      if (!$('calibrate').hidden) {
        calibrate(false)
        e.preventDefault()
        e.stopPropagation()
        return
      }
      if (surface) return
      e.preventDefault()
      e.stopPropagation()
      if (pan || e.button !== 0) return
      model.setPointerCapture(e.pointerId)
      pan = { id: e.pointerId, x: e.clientX, y: e.clientY, x0: +$('eyeX').value, y0: +$('eyeY').value }
    },
    true,
  )
  model.onpointermove = (e) => {
    if (pan?.id !== e.pointerId) return
    const dx = e.clientX - pan.x,
      dy = e.clientY - pan.y
    if (!pan.moved && Math.hypot(dx, dy) < 5) return
    pan.moved = true
    $('eyeX').value = pan.x0 + dx / 6
    $('eyeY').value = pan.y0 - dy / 6
    prefs.eyeX = +$('eyeX').value
    prefs.eyeY = +$('eyeY').value
    lens()
  }
  model.onpointerup = (e) => {
    if (pan?.id !== e.pointerId) return
    if (!pan.moved && !align.active) board.classList.toggle('quietFold')
    else save()
    pan = null
  }
  model.onlostpointercapture = () => {
    pan = null
  }
  function returnMotion() {
    if (current()?.id === choices[surface].id && stage.variant === engine.variant) {
      stage.toy?.adopt?.(engine.toy)
    }
  }
  function choose(index, opening = false) {
    if (!opening) returnMotion()
    surface = index % choices.length
    const t = choices[surface]
    for (const [i, b] of [...gallery.children].entries())
      b.setAttribute('aria-pressed', String(i === surface))
    $('foldShape').textContent = t.name + ' ›'
    $('foldShape').title = '切换到' + choices[(surface + 1) % choices.length].name
    $('foldViewport').setAttribute(
      'aria-label',
      t.name + '，' + (t.create ? '拖动转动，点按回正' : surface ? '按住揉捏' : '滑动校准，轻点切换沉浸'),
    )
    board.classList.remove('quietFold')
    board.classList.toggle('foldToy', !!surface)
    const matching = current()?.id === t.id && !!stage.toy?.rotate
    engine.start(t.make, matching ? stage.variant : 0)
    if (matching) engine.toy?.adopt?.(stage.toy)
    $('foldTurn').hidden = !engine.toy?.rotate
  }
  function updateTime() {
    if (awake !== timer.running) {
      awake = timer.running
      window.SoftideTouch?.awake?.(awake)
    }
    const value = format(timer.remaining)
    if ($('foldTime').textContent !== value) {
      $('foldTime').textContent = value
      $('foldTime').classList.toggle('long', value.length >= 7)
      engine.draw(0.13)
    }
    if ($('foldToggle').textContent !== timer.action) {
      $('foldToggle').innerHTML =
        glyph(timer.running ? 'pause' : 'play') + '<span>' + timer.action + '</span>'
    }
    const title = timer.forward ? '结束并记录' : '切换至' + phases[timer.next]
    $('foldNext').title = title
    $('foldNext').setAttribute('aria-label', title)
    $('foldPhase').textContent =
      timer.label +
      (timer.forward
        ? ''
        : timer.s.mode
          ? ' · 放松一下'
          : ' · 第 ' + (timer.s.cycle + 1) + ' / ' + timer.s.every + ' 轮')
    $('foldTask').textContent = timer.s.pending
      ? phases[timer.s.pending.mode] + '结束'
      : planner.activeTitle() || '今日专注 ' + durationText(timer.s.total)
  }
  function ready() {
    return (
      planner.canFold() &&
      !document.hidden &&
      $('environment').hidden &&
      !app.classList.contains('vista') &&
      $('mask').hidden &&
      !['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName) &&
      !stage.hands.size &&
      app.dataset.view !== 'craft'
    )
  }
  function enter(fromSensor = false) {
    if (!board.hidden || !planner.canFold() || !$('mask').hidden || !$('environment').hidden) return false
    lastFocus = document.activeElement
    auto = fromSensor
    window.SoftideTouch?.screen?.(true)
    stage.cancel()
    stage.paused = true
    app.inert = true
    $('finish').hidden = true
    board.hidden = false
    $('foldSim').checked = !auto && posture.released
    if (!engine) engine = new Stage($('foldViewport'), stage.sound, prefs)
    engine.skin = stage.skin
    engine.paused = false
    engine.checkFoldBuffer = true
    project()
    const selected = choices.findIndex((t) => t.id === (current()?.id || currentModel().id))
    choose(Math.max(0, selected), true)
    updateTime()
    $('foldToggle').focus({ preventScroll: true })
    return true
  }
  function exit(manual = true) {
    if (board.hidden) return false
    board.hidden = true
    align.close()
    tracking.stop()
    engine.cancel()
    returnMotion()
    engine.paused = true
    if (raf) {
      cancelAnimationFrame(raf)
      raf = 0
    }
    pan = null
    if (manual) posture.cancel()
    auto = false
    calibrate(false)
    app.inert = !$('mask').hidden || planner.modal
    window.SoftideTouch?.screen?.(app.dataset.fs === '1')
    if (awake) window.SoftideTouch?.awake?.(false)
    awake = false
    stage.paused = (innerWidth < 860 || innerHeight <= 545) && ['book', 'toys'].includes(app.dataset.view)
    if (!stage.paused) {
      stage.resize()
      stage.draw(0.55)
    }
    refresh(true)
    if (!app.inert)
      (lastFocus?.isConnected && lastFocus !== document.body ? lastFocus : $('deskEntry')).focus({
        preventScroll: true,
      })
    return true
  }
  function tick() {
    const action = posture.update(performance.now(), {
      visible: !board.hidden,
      automatic: auto,
      ready: board.hidden && ready(),
      enabled: prefs.autoFold !== false,
    })
    if (action === 'enter') enter(true)
    if (action === 'exit' && $('mask').hidden) exit(false)
    if (!board.hidden) updateTime()
  }
  function back() {
    if (board.hidden) return false
    if (align.close()) return true
    if (!$('calibrate').hidden) calibrate(false)
    else if (board.classList.contains('quietFold')) board.classList.remove('quietFold')
    else exit()
    return true
  }
  window.PomoHinge = (v) => {
    if (v === null) {
      posture.angle = null
      schedule()
      tick()
      return
    }
    if (posture.hinge(v)) {
      schedule()
      tick()
    }
  }
  window.PomoLayout = (v) => {
    posture.layout(v)
    schedule()
    tick()
  }
  window.addEventListener('resize', schedule)
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) {
      schedule()
      tick()
    }
  })
  const initial = window.SoftideTouch?.hinge?.()
  if (initial >= 0) posture.hinge(initial)
  try {
    posture.layout(JSON.parse(window.SoftideTouch?.layout?.() || 'null'))
  } catch {}
  bind($('deskEntry'), () => enter())
  bind($('foldBack'), back)
  bind($('foldToggle'), toggle)
  bind($('foldReset'), () => resetClock(timer.s.mode, timer.s.kind))
  bind($('foldNext'), nextPhase)
  bind($('foldTime'), edit)
  bind($('foldShape'), () => choose(surface + 1))
  bind($('foldPlan'), () => {
    exit()
    planner.today()
  })
  bind($('foldToys'), () => {
    exit()
    $('toyTab').click()
  })
  bind($('foldSound'), () => {
    exit()
    $('wideMix').click()
  })
  return {
    enter,
    exit,
    back,
    tick,
    get shown() {
      return !board.hidden
    },
    get stage() {
      return engine
    },
    get camera() {
      return tracking.on
    },
    get layout() {
      return descriptor
    },
  }
}
