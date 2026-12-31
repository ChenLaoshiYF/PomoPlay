import { themeAt } from './skins.js'
import { pin } from './enamel.js'
import { device } from './device.js'
import { hosted, installWeb } from './web-install.js'
import { Workbook, workspaceKey, durationText } from './workbook.js'
import { command, route, bind, dispatchControls, commands, execute, controlType } from './actions.js'
import {
  createElement,
  Volume2,
  VolumeX,
  Maximize,
  Minimize,
  SlidersHorizontal,
  Heart,
  Dices,
  Search,
  X,
  RotateCcw,
  ChevronLeft,
  SkipForward,
  Play,
  Pause,
  Pencil,
  Timer,
  Grid2X2,
  Scan,
  Minimize2,
  Shuffle,
  Shapes,
  ChevronDown,
} from 'lucide'
import { surface, seeded, clamp } from './common.js'
import { Environment } from './ambience/panel.js'
import { Sound } from './audio.js'
import { Stage } from './stage.js'
import { Pomodoro, format, phases } from './timer.js'
import { Workshop } from './studio/panel.js'
import { recipes } from './studio/formulas.js'
import { studio, core, ready } from './studio/work.js'
import { Clock } from './clock.js'
import { Travel, display } from './travels/index.js'
import { mountLenses } from './lens.js'
import { toys } from './catalog.js'
import notices from '../THIRD_PARTY_NOTICES.txt'
import { logo } from './logo.js'
import { drops } from './drops.js'
import { glyph } from './controls.js'
import { Desk, about, website } from './desk.js'
import { helpButton, installHelp, showHelp } from './help/index.js'
import { restContext } from './rituals.js'
import { Planner } from './planner.js'
const $ = (id) => document.getElementById(id),
  all = (s) => Array.from(document.querySelectorAll(s))
const icon = (o) => createElement(o).outerHTML
installHelp()
function ctrl(id, o, action, label = '') {
  const b = $(id)
  b.innerHTML = icon(o) + label
  bind(b, action)
  if (b.title) b.setAttribute('aria-label', b.title)
}
const storage = (() => {
  try {
    return localStorage
  } catch {
    return { getItem() {}, setItem() {} }
  }
})()
const prefs = {
  autoFold: true,
  volume: 0.62,
  effects: 1,
  vibrate: true,
  quality: 0,
  gentle: matchMedia('(prefers-reduced-motion: reduce)').matches,
  faves: [],
  types: {},
  softness: 1,
  speed: 1,
  alarm: true,
}
try {
  Object.assign(prefs, JSON.parse(storage.getItem('pomoplay.prefs')))
} catch {}
function save() {
  try {
    storage.setItem('pomoplay.prefs', JSON.stringify(prefs))
  } catch {}
}
const sound = new Sound(prefs)
const book = new Workbook(storage)
const timer = new Pomodoro(book, completed)
dispatchControls((error) => {
  console.error(error)
  toast(error?.message || '操作未完成，请重试')
})
const scene = $('scene'),
  app = $('app'),
  viewport = $('viewport'),
  stage = new Stage(viewport, sound, prefs)
let world,
  chosen = null,
  category = '全部',
  toastHandle = null,
  prevLevel = 0.62,
  returnFocus = null,
  helpBack = null,
  homeScroll = 0,
  lastDisplay = '',
  filterText = '',
  deck = [],
  lastShelf = 0
function toast(t) {
  clearTimeout(toastHandle)
  $('msg').textContent = t
  $('msg').classList.add('show')
  toastHandle = setTimeout(() => $('msg').classList.remove('show'), 2150)
}
stage.notify = toast
stage.hint = (t) => {
  $('hint').textContent = t
}
function refresh(reset = false) {
  if (reset) world?.tick()
  const s = timer.s
  const v = format(timer.remaining)
  if (reset || lastDisplay !== v) {
    $('time').textContent = v
    $('toClock').innerHTML = icon(Timer) + v
    document.title = (timer.running ? v + ' · ' : '') + '番茄小憩 · PomoPlay'
    lastDisplay = v
    if (!chosen) stage.draw(0.15)
  }
  if (!reset) return
  app.classList.toggle('forward', timer.forward)
  $('modes').style.setProperty('--phase', s.mode)
  all('#modes button').forEach((b, i) => {
    b.textContent = timer.forward && i === 0 ? '正计时' : phases[i]
    b.title = b.textContent + ' · ' + (i === 0 && s.custom ? s.custom : s.dur[i]) + ' 分钟'
    b.setAttribute('aria-label', b.title)
    b.classList.toggle('on', s.mode === i)
    b.setAttribute('aria-pressed', s.mode === i)
  })
  $('play').innerHTML = glyph(timer.running ? 'pause' : 'play') + timer.action
  $('miniPlay').innerHTML = icon(timer.running ? Pause : Play)
  $('miniPlay').title = timer.running ? '暂停计时' : '开始计时'
  $('miniPlay').setAttribute('aria-label', $('miniPlay').title)
  $('stats').innerHTML = logo + '今日专注 <b>' + s.rounds + '</b> 次　·　<b>' + durationText(s.total) + '</b>'
  $('skip').title = timer.forward ? '结束正计时并记录' : '跳到' + phases[timer.next]
  $('skip').setAttribute('aria-label', $('skip').title)
  $('finish').hidden = !s.pending || app.inert
  $('finishToy').hidden = !s.mode
  const queued = s.pending && !s.mode ? nextQueued() : null
  $('finishNext').hidden = !queued
  if (queued) {
    $('finishNext').title = '开始队列下一项，' + queued.title
    $('finishNext').setAttribute('aria-label', $('finishNext').title)
  }
  if (s.pending) {
    $('finishText').textContent = phases[s.pending.mode] + '结束'
    $('proceed').textContent = '开始' + phases[s.mode]
  }
}
function completed(event) {
  planner.complete(event)
  if (event.kind === 'forward') {
    refresh(true)
    return
  }
  if (event.auto && timer.s.until > Date.now()) startPhase()
  if (event.mode) endBreak()
  if (Date.now() - event.at < 90000 && prefs.alarm) {
    sound.wake()
    sound.play('metal', 0, 0.65, 0.84, true)
    setTimeout(() => sound.play('metal', 0, 0.52, 0.84, true), 225)
    sound.buzz(3)
  }
  refresh(true)
  stage.draw(0.8)
}
function toggle() {
  sound.wake()
  const first = !timer.running && !timer.progress
  const before = timer.s.mode
  timer.toggle()
  if (first && timer.running && timer.s.mode === before) startPhase()
  refresh(true)
  desk?.tick()
  sound.play('key', 0, 0.6)
  sound.buzz(1)
}
function confirmChange(fn) {
  if (!(timer.running || timer.progress > 0)) {
    fn()
    return
  }
  dialog(
    '重新计时？',
    '<p>当前这一段还没有完成。继续会清空本段进度，今日已完成的专注次数会保留。</p><button class="primary" id="accept">重新计时</button>',
  )
  bind($('accept'), () => {
    close()
    fn()
  })
}

function startPhase(forceToy = false) {
  const t = book.active,
    p = book.db.settings,
    rest = timer.s.mode > 0
  const scene = rest ? p.breakScene : t?.scene,
    audio = rest ? p.breakSound : t?.sound
  if (rest) context.begin()
  if (scene) world.scene(scene)
  if (audio) world.preset(audio)
  if (
    rest &&
    (forceToy || p.launch) &&
    !desk.shown &&
    !planner.modal &&
    $('mask').hidden &&
    !world.opened &&
    !bench.is() &&
    !document.hidden
  ) {
    const id = t?.toy || p.breakToy || 'cat'
    if (id === 'random') random()
    else open(toys.find((x) => x.id === id) || toys[0])
  }
  if (rest && chosen && chosen !== bench.entry && app.dataset.view === 'play') timer.noteToy(chosen.id)
}
function endBreak() {
  const cfg = book.db.settings
  context.finish(cfg.restoreSound !== false)
  if (cfg.back && chosen && !bench.is() && !world.opened && !planner.modal && !desk.shown && $('mask').hidden)
    open(null)
}
const resetClock = (mode, kind = 'pomodoro') =>
  confirmChange(() => {
    if (timer.s.mode) endBreak()
    if (!mode && book.active?.done) timer.detach()
    timer.reset(mode, kind)
    refresh(true)
    stage.draw(0.6)
    desk.tick()
  })
function nextPhase() {
  if (timer.forward) {
    if (!timer.finishForward()) planner.notify('先计时一秒再记录')
    else planner.notify('已记入专注历史')
    refresh(true)
    return
  }
  resetClock(timer.next)
}
function activate(t, minutes = 0, topic = '') {
  if (t && timer.s.task === t.id && !timer.s.mode) {
    if (!timer.running && !timer.progress) {
      timer.bind(t.id, t.minutes, timer.s.kind)
    }
    toggle()
    return
  }
  confirmChange(() => {
    if (timer.s.mode) endBreak()
    timer.bind(t?.id, t?.minutes || minutes, timer.forward && t ? 'forward' : 'pomodoro', false, topic)
    if (!chosen || bench.is()) open(null)
    else view('play')
    toggle()
  })
}
function dialog(title, html) {
  helpBack = null
  returnFocus = document.activeElement
  $('mask').hidden = false
  $('finish').hidden = true
  app.inert = true
  $('foldDesk').inert = true
  $('panelTitle').textContent = title
  $('content').innerHTML = html
  $('panel').scrollTop = 0
  $('close').focus()
}
function close() {
  helpBack = null
  if ($('panel').contains(window.getSelection()?.anchorNode)) window.getSelection()?.removeAllRanges()
  $('mask').hidden = true
  app.inert = desk.shown || planner.modal
  $('foldDesk').inert = false
  refresh(true)
  returnFocus?.focus?.({ preventScroll: true })
}
function edit() {
  const s = timer.s
  dialog(
    '计时设置',
    phases
      .map(
        (label, i) =>
          `<label class="row">${label}（分钟）<input inputmode="numeric" type="number" id="dur${i}" min="1" max="120" value="${s.dur[i]}"></label>`,
      )
      .join('') +
      (s.task || s.custom
        ? `<label class="row">${s.task ? '本任务' : '本轮'}专注（分钟）<input id="sessionLength" type="number" inputmode="numeric" min="1" max="120" value="${s.custom || s.dur[0]}"></label>`
        : '') +
      `<label class="row">长休间隔（轮）<input inputmode="numeric" type="number" id="roundCount" min="1" max="12" value="${s.every}"></label>
  <label class="row">专注结束自动休息<input id="autoBreak" type="checkbox" ${s.breakAuto ? 'checked' : ''}></label>
  <p>默认时长用于自由专注。任务有单独的时长。已完成 ${s.cycle} 轮，长休后重计。</p>
  <button class="quiet" id="toForward">${timer.forward ? '切回番茄钟' : '使用正计时'}</button>
  <button class="primary" id="applyTime">保存时长</button>`,
  )
  bind($('toForward'), () => {
    close()
    resetClock(0, timer.forward ? 'pomodoro' : 'forward')
  })
  bind($('applyTime'), () => {
    for (const input of $('content').querySelectorAll('input[type=number]'))
      if (!input.value || !input.checkValidity()) {
        input.focus()
        input.select()
        return
      }
    const dur = phases.map((_, i) => +$('dur' + i).value),
      every = +$('roundCount').value,
      auto = $('autoBreak').checked
    const custom = $('sessionLength') ? +$('sessionLength').value : s.custom
    const changesCurrent =
      !timer.forward && timer.length !== (s.mode ? dur[s.mode] : custom || dur[0]) * 60000
    close()
    function apply() {
      if (s.task && book.active) book.active.minutes = custom
      if (s.task || s.custom) s.custom = custom
      if (changesCurrent) timer.resetSegment(s.mode, s.kind)
      timer.configure(dur, every, auto)
      refresh(true)
      planner.render(true)
      stage.draw(0.75)
    }
    if (changesCurrent) confirmChange(apply)
    else apply()
  })
}
function updateSound() {
  world?.sync()
  const off = prefs.volume === 0
  $('volume').innerHTML = icon(off ? VolumeX : Volume2)
  $('volume').title = off ? '开启声音' : '静音'
  $('volume').setAttribute('aria-label', $('volume').title)
}
function helpRoutes() {
  return {
    home: () => view('home'),
    time: edit,
    skins: () => planner.action('skins'),
    pet: () => planner.action('pet'),
    figures: () => planner.action('figures'),
    cat: () => {
      if (chosen?.id !== 'cat') open(toys.find((t) => t.id === 'cat'))
      else view('play')
    },
    coat: () => bench.showCoat(),
    audio: () => world.show(1),
    ritual: () => planner.action('ritual'),
    today: () => planner.today(),
    jot: () => planner.action('jot'),
    stats: () => planner.navigate(4, 1),
    desk: () => desk.enter(),
    eye: () => {
      desk.enter()
      if (desk.shown && $('calibrate').hidden) $('foldAngle').click()
    },
    device: settings,
    settings: () => planner.action('settings'),
    cache: () => {
      settings()
      const target = $('webCache') || $('panel').querySelector('.pInfo')
      target?.scrollIntoView({ block: 'center' })
    },
    return: () => {},
  }
}
function help(fromSettings = false, initial) {
  const routes = helpRoutes()
  helpBack = showHelp({
    initial,
    dialog,
    close,
    website,
    go: (id) => routes[id](),
    back: fromSettings ? settings : null,
  })
}
function settings() {
  const range = (k, text, min, max) =>
    '<label class="row">' +
    text +
    '<input type="range" id="' +
    k +
    '" min="' +
    min +
    '" max="' +
    max +
    '" value="' +
    Math.round((k === 'level' ? prefs.volume : prefs[k]) * 100) +
    '"></label>'
  const check = (k, text) =>
    '<label class="row">' +
    text +
    '<input type="checkbox" id="' +
    k +
    '" ' +
    (prefs[k] ? 'checked' : '') +
    '></label>'
  dialog(
    '偏好设置',
    '<button id="skinSettings">' +
      pin(themeAt(book.db.skin)) +
      '<span><strong>外观与皮肤</strong><small>' +
      themeAt(book.db.skin).name +
      ' · 18 套可选</small></span>›</button><div id="quickSettings"><button id="figureSettings" class="quiet"><span>' +
      icon(Timer) +
      '计时摆件</span><small>' +
      display(book.db.settings.figure).name +
      '</small></button>' +
      helpButton() +
      '</div>' +
      about +
      '<div id="screenSettings"><button id="deskSettings" class="quiet">打开折叠桌钟 ↗</button><button id="fullSettings" class="quiet">切换全屏 ↗</button></div>' +
      check('autoFold', '半折时自动进入桌钟') +
      native.settings +
      web.settings +
      range('level', '音量', 0, 100) +
      check('alarm', '计时结束响铃') +
      check('vibrate', '触觉反馈') +
      check('gentle', '减缓动态效果') +
      '<label class="row">画面精度<select id="quality"><option value="0">自动</option><option value="1">省电</option><option value="2">高清</option></select></label>' +
      range('softness', '揉捏深度', 65, 135) +
      range('speed', '恢复速度', 60, 150) +
      '<p>轻点番茄钟的时间可以改分钟数。键盘空格控制计时，J 随手记，R 重玩，F 进入沉浸，Esc 返回。按问号查玩法与按钮。手机振动取决于系统和硬件。</p><p>当前渲染方式为' +
      (stage.renderer ? 'WebGL 3D' : '软件渲染，画质简化') +
      '。偏好和进度仅保存在本机。应用关闭或被系统挂起时，返回后会校正计时，期间可能听不到提示音。</p><details><summary>番茄小憩 0.7.1 · 第三方许可</summary><pre id="credits"></pre></details><button class="primary" id="done">完成</button>',
  )
  bind($('helpSettings'), () => {
    close()
    help(true)
  })
  bind($('skinSettings'), () => {
    close()
    planner.action('skins')
  })
  bind($('figureSettings'), () => {
    close()
    planner.action('figures')
  })
  bind($('fullSettings'), () => {
    close()
    $('fullscreen').click()
  })
  bind($('deskSettings'), () => {
    close()
    desk.enter()
  })
  native.attach()
  web.attach()
  $('credits').textContent = notices
  $('level').value = prefs.volume * 100
  $('quality').value = prefs.quality
  $('level').oninput = (e) => {
    sound.setVolume(+e.target.value * 0.01)
    updateSound()
    save()
  }
  $('level').onchange = () => sound.play('pop', 0, 0.64)
  for (const k of ['autoFold', 'alarm', 'vibrate', 'gentle', 'quality', 'softness', 'speed'])
    $(k).onchange = (e) => {
      const i = e.target
      prefs[k] = i.type === 'checkbox' ? i.checked : +i.value / (k === 'quality' ? 1 : 100)
      if (k === 'vibrate') sound.buzz(2)
      if (k === 'quality') stage.resize()
      if (k === 'gentle' || k === 'quality') {
        updateLenses()
        world.land.refresh()
      }
      save()
    }
  bind($('done'), close)
}
function syncLike() {
  const on = prefs.faves.includes(chosen?.id)
  $('like').classList.toggle('on', on)
  $('like').setAttribute('aria-pressed', on)
  $('like').title = on ? '取消收藏' : '收藏'
  $('like').setAttribute('aria-label', $('like').title)
}
function cards(reset = false) {
  const active = toys.filter(
    (t) =>
      (category === '全部' || (category === '收藏' ? prefs.faves.includes(t.id) : t.cat === category)) &&
      (!filterText ||
        (t.name + t.id + t.cat + t.hint + (t.variants || []).join('')).toLowerCase().includes(filterText)),
  )
  const saved = $('cards').scrollTop
  $('cards').innerHTML = ''
  for (const t of active) {
    const b = document.createElement('button')
    b.className = 'card' + (chosen === t ? ' on' : '')
    b.dataset.toy = t.id
    b.style.setProperty('--tint', t.tint)
    const img = window.thumbnails[t.id]
    b.innerHTML =
      '<span class="tile">' +
      (img
        ? (POMO_STREAM
            ? '<img loading="lazy" decoding="async" alt="" draggable="false" src="'
            : '<img alt="" draggable="false" src="') +
          img +
          '">'
        : '<span class="stub">' + icon(Shapes) + '</span>') +
      (prefs.faves.includes(t.id) ? '<span class="pin">' + icon(Heart) + '</span>' : '') +
      '</span><b>' +
      t.name +
      '</b>'
    bind(b, () => open(t))
    $('cards').appendChild(b)
  }
  $('amount').textContent = toys.length
  if (!active.length)
    $('cards').innerHTML =
      '<div class="empty">' +
      (filterText
        ? '没有找到符合的玩具'
        : category === '收藏'
          ? '还没有收藏<br>点玩具名称旁的爱心就能收藏'
          : '正在整理玩具箱') +
      '</div>'
  $('cards').scrollTop = reset ? 0 : saved
}
function filter() {
  $('filter').innerHTML = ''
  for (const cat of [
    '全部',
    '收藏',
    '揉捏',
    '碾切',
    '按压',
    '机械',
    '自然',
    '清洁',
    '手作',
    '整理',
    '益智',
    '光影',
  ]) {
    const b = document.createElement('button')
    b.className = category === cat ? 'on' : ''
    b.setAttribute('aria-pressed', category === cat)
    b.innerHTML = (cat === '收藏' ? icon(Heart) : '') + cat
    bind(b, () => {
      category = cat
      expandCategories(false)
      filter()
      cards(true)
    })
    $('filter').appendChild(b)
  }
  balanceCategories()
}
function balanceCategories() {
  const rail = $('filter')
  if (!rail.clientWidth) return
  const expanded = $('categoryBar').classList.contains('expanded')
  const buttons = Array.from(rail.children)
  const limit = Math.max(3, Math.floor((rail.clientWidth - 20) / 62))
  const selected = buttons.findIndex((b) => b.classList.contains('on'))
  buttons.forEach((el, i) => {
    el.hidden = !expanded && i >= limit - (selected >= limit ? 1 : 0) && i !== selected
  })
}
new ResizeObserver(balanceCategories).observe($('filter'))
function shelf(v) {
  if (!v) lastShelf = $('catalog').scrollTop
  app.classList.toggle('shelf', v)
  if (v) $('catalog').scrollTop = lastShelf
  stage.paused = v
  if (v) stage.cancel()
  else stage.draw(0.5)
}
function focus(v) {
  const active = !!chosen && v
  const changed = app.classList.contains('focus') !== active
  app.classList.toggle('focus', active)
  stage.resize()
  // A rapid toy switch can return to exactly the previous viewport size.
  // ResizeObserver then coalesces the intermediate change into no notification.
  if (changed) world?.land.resize()
}
function open(t, recipeId, opts, bodyData) {
  world?.close()
  if (app.classList.contains('vista')) world.vista(false)
  const prev = chosen
  if (bench.is() && t !== bench.entry) bench.leave()
  if (prev && prev !== bench.entry && t && t !== prev) recent(prev.id)
  app.classList.remove('tempRack')
  bench.cancelPending()
  if (!t && chosen && app.classList.contains('shelf')) shelf(false)
  expandCategories(false)
  const main = document.querySelector('main')
  if (!chosen && t) homeScroll = main.scrollTop
  if (app.classList.contains('shelf')) shelf(false)
  $('turnSoft').hidden = true
  chosen = t
  if (t && t !== bench.entry) {
    recent(t.id)
    timer.noteToy(t.id)
  }
  focus(false)
  scene.classList.toggle('night', !!t?.dark)
  app.classList.toggle('playing', !!t)
  app.dataset.view = !t ? 'home' : t === bench.entry ? 'craft' : 'play'
  stage.paused = false
  planner?.render()
  if (!t) {
    scene.style.background = ''
    scene.style.color = ''
    const fig = display(book.db.settings.figure)
    stage.start((e) =>
      fig.create
        ? Travel(e, timer, fig)
        : Clock(e, timer, (min) => {
            if (book.active && !timer.s.mode) book.active.minutes = min
            timer.set(min)
            refresh(true)
          }),
    )
    main.scrollTop = homeScroll
    viewport.setAttribute(
      'aria-label',
      fig.create ? fig.name + '，左右转动，上下调节视角，轻点回正' : '左右拖动番茄调整时间',
    )
    scene.dataset.figure = fig.id
  } else {
    main.scrollTop = 0
    $('name').textContent = t.name
    syncLike()
    if (t === bench.entry) {
      scene.style.background = '#d8e1d3'
      scene.style.color = '#352f27'
      bench.enter(recipeId, opts, bodyData)
      world?.land.refresh()
      refresh(true)
      return
    }
    const bg = t.tint
    scene.style.background = t.dark
      ? bg
      : 'radial-gradient(ellipse at 44% 34%,#ffffff9e,transparent 78%),' + bg
    scene.style.color = t.dark ? '#fffefa' : '#382f2a'
    viewport.setAttribute('aria-label', t.name + '，' + t.hint)
    $('variants').innerHTML = ''
    $('variants').hidden = !t.variants
    for (const [i, label] of (t.variants || []).entries()) {
      const b = document.createElement('button')
      b.textContent = label
      bind(b, () => {
        prefs.types[t.id] = i
        save()
        startToy()
      })
      $('variants').appendChild(b)
    }
    startToy()
  }
  world?.land.refresh()
  cards()
  refresh(true)
}
function startToy() {
  if (!chosen) return
  if (chosen === bench.entry) {
    bench.remake()
    return
  }
  const idx = clamp(prefs.types[chosen.id] || 0, 0, Math.max((chosen.variants || []).length - 1, 0))
  $('hint').textContent = chosen.hint
  all('#variants button').forEach((b, i) => {
    b.classList.toggle('on', idx === i)
    b.setAttribute('aria-pressed', idx === i)
    if (idx === i) $('variants').scrollLeft = b.offsetLeft - $('variants').offsetLeft - 20
  })
  stage.start(chosen.make, idx)
  $('turnSoft').hidden = !stage.toy.rotate
  world?.land.refresh()
}
function random() {
  if (!toys.length) return
  if (!deck.length) deck = toys.slice()
  if (deck.length === 1 && deck[0] === chosen) deck = toys.filter((t) => t !== chosen)
  const choices = deck.filter((t) => t !== chosen)
  const t = choices[Math.floor(Math.random() * choices.length)] || toys[0]
  deck = deck.filter((o) => o !== t)
  open(t)
}
function query(v) {
  $('query').hidden = !v
  $('openDesk').hidden = v
  if (v) {
    category = '全部'
    filter()
    cards(true)
    $('query').querySelector('input').focus()
  } else {
    filterText = ''
    $('query').querySelector('input').value = ''
    cards(true)
  }
}
function view(name) {
  world?.close()
  if (bench.is() && name !== 'craft') open(null)
  if (app.classList.contains('vista')) world.vista(false)
  if (app.classList.contains('focus')) focus(false)
  const compact = innerWidth < 860 || innerHeight <= 545
  if (name === 'toys' && !compact && !chosen) return open(toys.find((t) => t.id === prefs.lastToy) || toys[0])
  if (name === 'home' && chosen) return open(null)
  if (name === 'play' && !chosen) name = 'home'
  if (name === 'toys' && compact) shelf(true)
  else if (app.classList.contains('shelf')) shelf(false)
  app.dataset.view = name
  if (name === 'home') {
    planner.state.day = new Date().toLocaleDateString('sv-SE')
  }
  stage.paused = compact && (name === 'book' || name === 'toys')
  if (stage.paused) stage.cancel()
  planner.render()
  stage.resize()
  world.land.resize()
  document.querySelector('main').scrollTop = 0
}
function goBack() {
  if (!$('mask').hidden && helpBack) return helpBack()
  if (!$('mask').hidden) close()
  else if (desk.back()) return true
  else if (world?.back()) return true
  else if (planner.back()) return true
  else if (bench.back()) return true
  else if (app.classList.contains('shelf')) view(chosen ? 'play' : 'home')
  else if (app.classList.contains('focus')) focus(false)
  else if (!$('query').hidden) query(false)
  else if (chosen) open(null)
  else return false
  return true
}
const recent = (id) => {
  if (id && id !== 'workshop') {
    prefs.lastToy = id
    save()
  }
}
const bench = Workshop({
  stage,
  app,
  prefs,
  save,
  sound,
  toast,
  dialog,
  close,
  launch: open,
  clock: () => open(null),
  library: () => {
    if (innerWidth < 860 || innerHeight <= 545) {
      shelf(true)
      return
    }
    if (bench.is() || !chosen) open(toys.find((t) => t.id === prefs.lastToy) || toys[0])
    $('catalog').scrollTop = 0
    expandCategories(true)
  },
  focus,
})
world = Environment({ prefs, stage, scene, app, sound, timer, save, toast, bench, toggle, focus, shelf })
const updateLenses = mountLenses(scene, stage, prefs)
drops(prefs)
document.addEventListener('pointerdown', () => sound.wake(), { capture: true, passive: true })
document.addEventListener(
  'touchend',
  () => {
    if (sound.ctx?.state !== 'running') sound.wake()
  },
  { capture: true, passive: true },
)
window.syncPomoVolume = updateSound
window.PomoBack = goBack
$('logo').innerHTML = logo
bind($('home'), () => open(null))
bind($('edit'), edit)
$('editIcon').innerHTML = icon(Pencil)
all('#modes button').forEach((b, i) =>
  bind(b, () => {
    if (i !== timer.s.mode || timer.forward) resetClock(i)
  }),
)
for (const id of ['play', 'miniPlay', 'proceed']) bind($(id), toggle)
bind($('dismiss'), () => {
  timer.dismiss()
  refresh(true)
})
bind($('toClock'), () => open(null))
ctrl('restart', RotateCcw, () => resetClock(timer.s.mode, timer.s.kind))
ctrl('skip', SkipForward, nextPhase)
$('skip').innerHTML = glyph('skip')
$('restart').innerHTML = glyph('reset')
ctrl('back', ChevronLeft, () => open(null))
ctrl('reset', RotateCcw, () => {
  startToy()
  sound.play('click', 0, 0.4)
})
ctrl('like', Heart, () => {
  if (!chosen) return
  const id = chosen.id
  if (prefs.faves.includes(id)) prefs.faves = prefs.faves.filter((i) => i !== id)
  else prefs.faves.push(id)
  save()
  syncLike()
  cards()
  sound.buzz(1)
})
ctrl('random', Dices, random, '随机玩')
ctrl('more', Shuffle, random)
ctrl('immersive', Scan, () => focus(true))
ctrl('restore', Minimize2, () => focus(false))
ctrl('mobileShelf', Grid2X2, () => view('toys'))
ctrl('allCats', ChevronDown, () => expandCategories(!$('categoryBar').classList.contains('expanded')))
function expandCategories(on) {
  $('categoryBar').classList.toggle('expanded', on)
  $('allCats').setAttribute('aria-expanded', String(on))
  balanceCategories()
  $('allCats').title = on ? '收起分类' : '展开分类'
  $('allCats').setAttribute('aria-label', $('allCats').title)
}
ctrl('library', Grid2X2, () => view('toys'))
ctrl('closeShelf', X, () => view(chosen ? 'play' : 'home'))
ctrl('search', Search, () => query($('query').hidden))
ctrl('endSearch', X, () => query(false))
$('query').querySelector('input').oninput = (e) => {
  filterText = e.target.value.trim().toLowerCase()
  cards(true)
}
ctrl('settings', SlidersHorizontal, settings)
ctrl('close', X, close)
bind($('mask'), (e) => {
  if (e.target === $('mask')) close()
})
ctrl('volume', Volume2, () => {
  if (prefs.volume) prevLevel = prefs.volume
  sound.setVolume(prefs.volume ? 0 : prevLevel)
  save()
  updateSound()
  if (prefs.volume) sound.play('pop', 0, 0.55)
})
ctrl('fullscreen', Maximize, async () => {
  try {
    if (window.SoftideTouch?.screen) {
      const on = app.dataset.fs !== '1'
      window.SoftideTouch.screen(on)
      app.dataset.fs = on ? '1' : '0'
      $('fullscreen').innerHTML = icon(on ? Minimize : Maximize)
    } else if (document.fullscreenElement) await document.exitFullscreen()
    else if (document.documentElement.requestFullscreen) await document.documentElement.requestFullscreen()
    else if (chosen) focus(true)
    else toast('当前已使用应用窗口')
  } catch {
    toast('当前窗口不支持全屏')
  }
})
document.addEventListener('fullscreenchange', () => {
  $('fullscreen').innerHTML = icon(document.fullscreenElement ? Minimize : Maximize)
})
$('filter').addEventListener(
  'wheel',
  (e) => {
    if (Math.abs(e.deltaY) > Math.abs(e.deltaX) && $('filter').scrollWidth > $('filter').clientWidth) {
      $('filter').scrollLeft += e.deltaY
      e.preventDefault()
    }
  },
  { passive: false },
)
document.addEventListener('keydown', (e) => {
  if (e.defaultPrevented || e.isComposing || planner.modal) return
  if (e.key === 'Escape') {
    goBack()
    return
  }
  if (!$('mask').hidden) {
    if (e.key === 'Tab') {
      const list = Array.from($('panel').querySelectorAll('button,input,select,textarea,a[href],summary')).filter(el=>!el.disabled && el.getClientRects().length && el.tabIndex>=0),
        i = list.indexOf(document.activeElement)
      if ((e.shiftKey && i <= 0) || (!e.shiftKey && i === list.length - 1)) {
        e.preventDefault()
        list[e.shiftKey ? list.length - 1 : 0].focus()
      }
    }
    return
  }
  if (desk.shown) {
    if (
      e.code === 'Space' &&
      !e.defaultPrevented &&
      !e.repeat &&
      $('calibrate').hidden &&
      $('fineTune').hidden &&
      !e.target.closest('button,input,select,summary')
    ) {
      e.preventDefault()
      toggle()
    }
    return
  }
  if (world.opened && document.getElementById('environment').contains(e.target)) return
  if (
    e.isComposing ||
    e.target.isContentEditable ||
    e.target.matches('input,select,textarea') ||
    e.ctrlKey ||
    e.metaKey ||
    e.altKey ||
    e.repeat
  )
    return
  if (e.code === 'Space' && !(e.target.matches('button') && e.target.matches(':focus-visible'))) {
    e.preventDefault()
    toggle()
  }
  if ((e.key === '?' || e.key === '？') && !world.opened) {
    e.preventDefault()
    help()
    return
  }
  if (e.code === 'KeyJ' && !world.opened && !bench.is()) planner.action('jot')
  if (e.code === 'KeyR') startToy()
  if (e.code === 'KeyF')
    chosen ? focus(!app.classList.contains('focus')) : world.vista(!app.classList.contains('vista'))
  if (e.code === 'KeyN') bench.is() ? bench.random() : random()
})
const context = restContext(storage, timer, world)
const planner = Planner({
  applyLibrary(list) {
    Object.assign(prefs, list)
    save()
    syncLike()
    cards(true)
  },
  book,
  timer,
  app,
  stage,
  toys,
  toggle,
  confirmChange,
  sound,
  prefs,
  refresh,
  activate,
  resetClock,
  editTime: edit,
  world,
  settings,
  toy: (id) => open(toys.find((t) => t.id === id) || toys[0]),
  view,
  playing: () => !!chosen,
  clock: () => open(null),
})
function nextQueued() {
  if (!book.db.queue.length) return
  return book.next.find((t) => book.db.queue.includes(t.id) && t.id !== timer.s.task)
}
bind($('finishNext'), () => {
  const next = nextQueued()
  if (next && !timer.s.mode && timer.s.pending) activate(next)
  else refresh(true)
})
bind($('finishToy'), () => {
  if (!timer.s.mode) return
  if (!timer.running) {
    timer.toggle()
    startPhase(true)
    refresh(true)
  } else startPhase(true)
})
window.addEventListener('storage', (e) => {
  if (e.key === workspaceKey) book.acceptExternal(e.newValue)
})
book.subscribe((type) => {
  context.change(type, book.db.settings.restoreSound !== false)
  if (type === 'external' || type === 'restore') {
    if (type === 'external' && !$('mask').hidden && ($('applyTime') || $('accept'))) {
      close()
      planner.notify('另一窗口更新了计时，请重新核对时长')
    }
    refresh(true)
    stage.draw(0.6)
    if (
      !chosen &&
      app.dataset.view === 'home' &&
      scene.dataset.figure !== display(book.db.settings.figure).id
    )
      open(null)
  }
})

const desk = Desk({
  nextPhase,
  refresh,
  toys,
  current: () => chosen,
  model: () => display(book.db.settings.figure),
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
})
planner.mount()
const tex = surface(120),
  randomSeed = seeded()
for (let i = 0; i < 10800; i++) {
  tex.fillStyle = randomSeed() > 0.45 ? '#fff' : '#56330f'
  tex.fillRect(randomSeed() * 120, randomSeed() * 120, 0.72, 0.72)
}
scene.style.setProperty('--texture', 'url(' + tex.canvas.toDataURL() + ')')
filter()
updateSound()
timer.tick()
open(null)
const native = device({
  planner,
  book,
  timer,
  prefs,
  save,
  desk,
  world,
  view,
  home: () => open(null),
  ready: () => {
    if (!$('mask').hidden && $('phoneNotify')) close()
    return !planner.modal && $('mask').hidden && !bench.is()
  },
})
const web = installWeb({ planner, desk, view })
if (POMO_STREAM && hosted) {
  // Only open a known read-only destination. Toys update recent history, so
  // leave the final tap to the visitor. Never run an arbitrary query as a command.
  const link = new URLSearchParams(location.search).get('guide')
  if (link) {
    history.replaceState(null, '', location.pathname)
    const allowed = ['time', 'pet', 'figures', 'audio', 'ritual', 'stats', 'eye', 'device', 'settings', 'cache']
    if (allowed.includes(link)) helpRoutes()[link]()
    if (link === 'cat' || link === 'coat') help(false, link)
    if (link === 'return') help()
  }
}
function tick() {
  const day = timer.s.day
  timer.tick()
  planner.tick()
  desk.tick()
  native.tick?.()
  world.tick()
  refresh(day !== timer.s.day)
}
setInterval(tick, 225)
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) tick()
})
window.addEventListener('pageshow', tick)
window.addEventListener('resize', () => {
  const narrow = innerWidth < 860 || innerHeight <= 545
  if (!narrow && app.classList.contains('shelf')) view(chosen ? 'play' : 'home')
  else if (!desk.shown && !app.classList.contains('vista')) {
    stage.paused = narrow && ['book', 'toys'].includes(app.dataset.view)
    if (!stage.paused) stage.draw(0.5)
  }
})
if (!hosted && location.hash === '#lab')
  window.lab = {
    world,
    core,
    book,
    planner,
    desk,
    view,
    execute,
    commands,
    controlType,
    ready,
    studio,
    recipes,
    bench,
    stage,
    timer,
    toys,
    open,
    refresh,
    sound,
    prefs,
    random,
    focus,
    shelf,
  }
