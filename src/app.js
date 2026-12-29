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
import { mountLenses } from './lens.js'
import { toys } from './catalog.js'
import notices from '../THIRD_PARTY_NOTICES.txt'
import { logo } from './logo.js'
import { drops } from './drops.js'
import { glyph } from './controls.js'
import { Desk, about } from './desk.js'
import { Planner } from './planner.js'
const $ = (id) => document.getElementById(id),
  all = (s) => Array.from(document.querySelectorAll(s))
const icon = (o) => createElement(o).outerHTML
function ctrl(id, o, action, label = '') {
  const b = $(id)
  b.innerHTML = icon(o) + label
  b.onclick = action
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
const timer = new Pomodoro(storage, completed)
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
  $('modes').style.setProperty('--phase', s.mode)
  all('#modes button').forEach((b, i) => {
    b.title = phases[i] + ' · ' + s.dur[i] + ' 分钟'
    b.setAttribute('aria-label', b.title)
    b.classList.toggle('on', s.mode === i)
    b.setAttribute('aria-pressed', s.mode === i)
  })
  $('play').innerHTML =
    glyph(timer.running ? 'pause' : 'play') +
    (timer.running ? '暂停' : timer.progress > 0.00001 ? '继续' : '开始' + phases[s.mode])
  $('miniPlay').innerHTML = icon(timer.running ? Pause : Play)
  $('miniPlay').title = timer.running ? '暂停计时' : '开始计时'
  $('miniPlay').setAttribute('aria-label', $('miniPlay').title)
  $('stats').innerHTML = logo + '今日专注 <b>' + s.rounds + '</b> 次　·　<b>' + s.total + '</b> 分钟'
  $('finish').hidden = !s.pending
  if (s.pending) {
    $('finishText').textContent = phases[s.pending.mode] + '结束'
    $('proceed').textContent = '开始' + phases[s.mode]
  }
}
function completed(event) {
  planner.complete(event)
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
  timer.toggle()
  refresh(true)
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
  $('accept').onclick = () => {
    close()
    fn()
  }
}
const resetClock = (mode) =>
  confirmChange(() => {
    planner.unbind()
    timer.reset(mode)
    refresh(true)
    stage.draw(0.6)
  })
function dialog(title, html) {
  returnFocus = document.activeElement
  $('mask').hidden = false
  $('panelTitle').textContent = title
  $('content').innerHTML = html
  $('close').focus()
}
function close() {
  $('mask').hidden = true
  returnFocus?.focus?.({ preventScroll: true })
}
function edit() {
  dialog(
    '番茄钟时长',
    phases
      .map(
        (t, i) =>
          '<label class="row">' +
          t +
          '（分钟）<input inputmode="numeric" type="number" id="dur' +
          i +
          '" min="1" max="120" value="' +
          timer.s.dur[i] +
          '"></label>',
      )
      .join('') +
      '<p>每完成 4 次专注，下一次休息自动切换成长休。调时范围为 1 到 120 分钟。待机时也可左右拖动番茄。</p><button class="primary" id="applyTime">保存时长</button>',
  )
  $('applyTime').onclick = () => {
    let ds = phases.map((_, i) => Number($('dur' + i).value))
    const bad = ds.findIndex((d) => !Number.isInteger(d) || d < 1 || d > 120)
    if (bad >= 0) {
      $('dur' + bad).focus()
      $('dur' + bad).select()
      return
    }
    close()
    const apply = () => {
      ds.forEach((v, i) => {
        if (timer.s.dur[i] !== v) timer.set(v, i)
      })
      refresh(true)
      stage.draw(0.75)
    }
    if (ds[timer.s.mode] !== timer.s.dur[timer.s.mode]) confirmChange(apply)
    else apply()
  }
}
function updateSound() {
  world?.sync()
  const off = prefs.volume === 0
  $('volume').innerHTML = icon(off ? VolumeX : Volume2)
  $('volume').title = off ? '开启声音' : '静音'
  $('volume').setAttribute('aria-label', $('volume').title)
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
    about +
      '<button id="deskSettings" class="quiet">打开折叠桌钟 ↗</button><button id="fullSettings" class="quiet">切换全屏 ↗</button>' +
      check('autoFold', '半折时自动进入桌钟') +
      range('level', '音量', 0, 100) +
      check('alarm', '计时结束响铃') +
      check('vibrate', '触觉反馈') +
      check('gentle', '减缓动态效果') +
      '<label class="row">画面精度<select id="quality"><option value="0">自动</option><option value="1">省电</option><option value="2">高清</option></select></label>' +
      range('softness', '揉捏深度', 65, 135) +
      range('speed', '恢复速度', 60, 150) +
      '<p>轻点番茄钟的时间可以改分钟数。键盘空格控制计时，R 重玩，F 进入沉浸，Esc 返回。手机振动取决于系统和硬件。</p><p>当前渲染方式为' +
      (stage.renderer ? 'WebGL 3D' : '软件渲染，画质简化') +
      '。偏好和进度仅保存在本机。应用关闭或被系统挂起时，返回后会校正计时，期间可能听不到提示音。</p><details><summary>番茄小憩 0.6.0 · 第三方许可</summary><pre id="credits"></pre></details><button class="primary" id="done">完成</button>',
  )
  $('fullSettings').onclick = () => {
    close()
    $('fullscreen').click()
  }
  $('deskSettings').onclick = () => {
    close()
    open(null)
    desk.enter()
  }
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
  $('done').onclick = close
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
        ? '<img alt="" draggable="false" src="' + img + '">'
        : '<span class="stub">' + icon(Shapes) + '</span>') +
      (prefs.faves.includes(t.id) ? '<span class="pin">' + icon(Heart) + '</span>' : '') +
      '</span><b>' +
      t.name +
      '</b>'
    b.onclick = () => open(t)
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
    b.onclick = () => {
      category = cat
      expandCategories(false)
      filter()
      cards(true)
    }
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
  bench.sync(t)
  if (!t && chosen && app.classList.contains('shelf')) shelf(false)
  expandCategories(false)
  const main = document.querySelector('main')
  if (!chosen && t) homeScroll = main.scrollTop
  if (app.classList.contains('shelf')) shelf(false)
  $('turnSoft').hidden = true
  chosen = t
  focus(false)
  scene.classList.toggle('night', !!t?.dark)
  app.classList.toggle('playing', !!t)
  if (!t) {
    scene.style.background = ''
    scene.style.color = ''
    stage.start((e) =>
      Clock(e, timer, (min) => {
        timer.set(min)
        refresh(true)
      }),
    )
    main.scrollTop = homeScroll
    viewport.setAttribute('aria-label', '左右拖动番茄调整时间')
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
      b.onclick = () => {
        prefs.types[t.id] = i
        save()
        startToy()
      }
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
function goBack() {
  if (planner.back()) return true
  if (!$('mask').hidden) close()
  else if (desk.exit()) return true
  else if (world?.back()) return true
  else if (bench.back()) return true
  else if (app.classList.contains('shelf')) shelf(false)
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
$('home').onclick = () => open(null)
$('edit').onclick = edit
$('editIcon').innerHTML = icon(Pencil)
all('#modes button').forEach(
  (b, i) =>
    (b.onclick = () => {
      if (i !== timer.s.mode) resetClock(i)
    }),
)
$('play').onclick = $('miniPlay').onclick = $('proceed').onclick = toggle
$('dismiss').onclick = () => {
  timer.s.pending = null
  timer.save()
  refresh(true)
}
$('toClock').onclick = () => open(null)
ctrl('restart', RotateCcw, () => resetClock(timer.s.mode))
ctrl('skip', SkipForward, () => resetClock(timer.next))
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
ctrl('mobileShelf', Grid2X2, () => shelf(true))
ctrl('allCats', ChevronDown, () => expandCategories(!$('categoryBar').classList.contains('expanded')))
function expandCategories(on) {
  $('categoryBar').classList.toggle('expanded', on)
  $('allCats').setAttribute('aria-expanded', String(on))
  balanceCategories()
  $('allCats').title = on ? '收起分类' : '展开分类'
  $('allCats').setAttribute('aria-label', $('allCats').title)
}
ctrl('library', Grid2X2, () => shelf(true))
ctrl('closeShelf', X, () => shelf(false))
ctrl('search', Search, () => query($('query').hidden))
ctrl('endSearch', X, () => query(false))
$('query').querySelector('input').oninput = (e) => {
  filterText = e.target.value.trim().toLowerCase()
  cards(true)
}
ctrl('settings', SlidersHorizontal, settings)
ctrl('close', X, close)
$('mask').onclick = (e) => {
  if (e.target === $('mask')) close()
}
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
  if (planner.shown || e.defaultPrevented) return
  if (e.key === 'Escape') {
    goBack()
    return
  }
  if (!$('mask').hidden) {
    if (e.key === 'Tab') {
      const list = Array.from($('panel').querySelectorAll('button,input,select')),
        i = list.indexOf(document.activeElement)
      if ((e.shiftKey && i <= 0) || (!e.shiftKey && i === list.length - 1)) {
        e.preventDefault()
        list[e.shiftKey ? list.length - 1 : 0].focus()
      }
    }
    return
  }
  if (desk.shown) {
    if (e.code === 'Space' && !e.target.closest('button,input')) {
      e.preventDefault()
      toggle()
    }
    return
  }
  if (world.opened && document.getElementById('environment').contains(e.target)) return
  if (e.target.matches('input,select') || e.ctrlKey || e.metaKey || e.altKey || e.repeat) return
  if (e.code === 'Space' && !(e.target.matches('button') && e.target.matches(':focus-visible'))) {
    e.preventDefault()
    toggle()
  }
  if (e.code === 'KeyR') startToy()
  if (e.code === 'KeyF')
    chosen ? focus(!app.classList.contains('focus')) : world.vista(!app.classList.contains('vista'))
  if (e.code === 'KeyN') bench.is() ? bench.random() : random()
})
const planner = Planner({ storage, timer, logo, open, toggle, confirmChange, sound, prefs, refresh })
const desk = Desk({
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
function tick() {
  const day = timer.s.day
  timer.tick()
  planner.tick()
  desk.tick()
  world.tick()
  refresh(day !== timer.s.day)
}
setInterval(tick, 225)
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) tick()
})
window.addEventListener('pageshow', tick)
window.addEventListener('resize', () => {
  if (innerWidth > 859 && innerHeight > 545 && app.classList.contains('shelf')) shelf(false)
})
if (location.hash === '#lab')
  window.lab = {
    world,
    core,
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
