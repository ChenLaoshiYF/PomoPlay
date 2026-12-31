import { bind } from '../actions.js'
import {
  createElement,
  Sunset,
  Maximize2,
  Minimize2,
  Play,
  Pause,
  Headphones,
  X,
  Check,
  ImagePlus,
  Images,
  AudioLines,
  Trash2,
  Bookmark,
  ChevronRight,
  Timer,
  RotateCcw,
  Wind,
  CloudRain,
  Waves,
  Droplets,
  Bird,
  Bug,
  Flame,
  TrainFront,
  Keyboard,
  Coffee,
  Radio,
  Fan,
  Volume2,
  Settings2,
  Moon,
  Save,
  ArrowLeft,
  Flower2,
} from 'lucide'
import { makeCode, readCode } from './code.js'
import { format } from '../timer.js'
import { locations, swatches, tracks, byId, readyMixes } from './library.js'
import { Landscape, setPhoto, getPhoto } from './scenery.js'
import { Mixer, cleanLevels } from './mixer.js'
import style from './panel.css'
const $ = (id) => document.getElementById(id)
const icon = (o) => createElement(o).outerHTML
const iconset = [
  CloudRain,
  Waves,
  Droplets,
  Wind,
  Bird,
  Bug,
  Flame,
  TrainFront,
  Keyboard,
  Coffee,
  Radio,
  Radio,
  Radio,
  Radio,
  Fan,
  Wind,
]
const button = (id, i, label, text = '') =>
  `<button id="${id}" title="${label}" aria-label="${label}">${icon(i)}${text}</button>`
const dial = (id, label, value, max = 100) =>
  `<label class="skyDial"><span>${label}</span><input aria-label="${label}" type="range" id="${id}" min="0" max="${max}" value="${Math.round(value * 100)}"><output>${Math.round(value * 100)}%</output></label>`
const flag = (id, label, value) =>
  `<label class="skyCheck"><span>${label}</span><input id="${id}" type="checkbox" ${value ? 'checked' : ''}></label>`
const sub = (name, extra = '') => `<div class="skyLabel"><b>${name}</b>${extra}</div>`
const presets = [
  ['crackle', '敲击与脆裂', 'cacao'],
  ['putty', '揉捏与回弹', 'poke'],
  ['friction', '摩擦与切割', 'rub'],
  ['water', '水声与流动', 'water'],
  ['impact', '机械与碰撞', 'metal'],
]
const groupName = (levels) =>
  Object.keys(levels)
    .map((i) => byId[i].name)
    .join(' · ') || '尚未选声音'
const image = (view) =>
  `<img draggable="false" alt="" src="${view.src}" style="object-position:${view.x}% 10%">`
const phone = () => matchMedia('(max-width:859px),(max-height:545px)').matches

export function Environment(ctx) {
  const { prefs, stage, scene, app, sound, timer, save, toast, bench } = ctx
  const styles = document.createElement('style')
  styles.textContent = style
  document.head.append(styles)
  const land = new Landscape(ctx),
    o = land.options,
    mix = new Mixer(ctx),
    state = mix.state
  if (!Array.isArray(prefs.combos)) prefs.combos = []
  prefs.mix = prefs.mix || {}
  let tab = 0,
    open = false,
    last = '',
    rotationAt = Date.now(),
    previous,
    wasFocus = false
  const drawer = document.createElement('aside')
  drawer.id = 'environment'
  drawer.setAttribute('aria-label', '风景与声音')
  drawer.hidden = true
  drawer.innerHTML = `<div class="skyHead"><h2>风景与声音</h2>${button('skyDone', X, '收起风景与声音')}</div>
 <div class="skyTabs">${['背景', '白噪音', '音效', '搭配'].map((n, i) => `<button data-sky="${i}">${icon([Images, Headphones, AudioLines, Bookmark][i])}${n}</button>`).join('')}</div>
 <div id="skyBody"></div>
 <div id="skyPlayer">${button('skyPlay', Play, '播放环境音')}<button id="skyTrack"><b></b><small></small></button>${button('goSleep', Moon, '定时关闭环境音')}</div><div id="skyNotice" role="status" hidden></div>`
  $('catalog').after(drawer)
  document.body.insertAdjacentHTML('beforeend', '<div id="skyMask" hidden></div>')
  document
    .querySelector('.tools')
    .insertAdjacentHTML(
      'afterbegin',
      button('skyOpen', Sunset, '风景与声音', '<span>风景与声音</span><i></i>'),
    )
  scene.insertAdjacentHTML(
    'beforeend',
    `<div id="skyQuick">${button('landOnly', Maximize2, '沉浸赏景', '<span></span>')}${button('landPlay', Headphones, '播放环境音', '<span>聆听</span>')}</div>
 <div id="viewTools">${button('leaveVista', Minimize2, '退出赏景')}${button('vistaTime', Timer, '开始或暂停番茄钟', '<span></span>')}${button('vistaPlay', Play, '播放环境音')}${button('vistaTune', Settings2, '调节风景与声音')}</div>`,
  )
  $('toyHead')
    .querySelector('.pocket')
    .insertAdjacentHTML('beforeend', button('wideMix', Headphones, '风景与声音'))
  bind($('wideMix'), () => show(1))
  const body = $('skyBody')
  const setTitle = (el, label) => {
    el.title = label
    el.setAttribute('aria-label', label)
  }
  let fadeMsg
  function note(text) {
    if (!open || !phone()) return toast(text)
    $('skyNotice').textContent = text
    $('skyNotice').hidden = false
    clearTimeout(fadeMsg)
    fadeMsg = setTimeout(() => ($('skyNotice').hidden = true), 2200)
  }
  mix.toast = note
  function quietTip() {
    if (!prefs.volume) note('当前为静音，可在「音效」里提高总音量')
    else if (!state.level) note('环境音量为零，可在「白噪音」里调高')
  }
  function sync() {
    const playing = mix.playing,
      time = mix.end ? format(mix.end - Date.now()) : ''
    const levelKeys = Object.keys(mix.levels)
    const loading = playing && levelKeys.some((k) => mix.loading.has(k))
    const group = groupName(mix.levels)
    const label = playing ? '暂停环境音' : '播放环境音'
    const token = [
      playing,
      time,
      group,
      loading,
      prefs.volume,
      state.level,
      mix.until,
      land.current.id,
      open,
    ].join('|')
    if (token !== last) {
      last = token
      const phase = playing
        ? loading
          ? '正在载入'
          : !prefs.volume || !state.level
            ? '已静音'
            : '正在播放'
        : '已暂停'
      const text = levelKeys.length ? group : '点击选择环境音'
      $('skyTrack').firstElementChild.textContent = text
      $('skyTrack').title = group
      $('skyTrack').lastElementChild.textContent =
        phase + (time ? ' · ' + time + ' 后关闭' : ' · ' + levelKeys.length + ' 条声轨')
      $('skyOpen').classList.toggle('live', playing)
      $('goSleep').classList.toggle('set', !!mix.end)
      $('landOnly').lastElementChild.textContent = land.current.name
      for (const id of ['landPlay', 'skyPlay', 'vistaPlay']) {
        const el = $(id)
        setTitle(el, label)
        el.setAttribute('aria-pressed', playing)
        el.classList.toggle('live', playing)
        el.innerHTML =
          icon(playing ? Pause : id === 'landPlay' ? Headphones : Play) +
          (id === 'landPlay' ? (playing ? '<span>暂停</span>' : '<span>聆听</span>') : '')
      }
      if ($('sleepLabel'))
        $('sleepLabel').textContent = mix.until ? format(mix.until - Date.now()) + ' 后关闭' : '定时关闭'
      if (!mix.until && $('sleepBed')) $('sleepBed').value = 0
    }
    if (!open) return
    for (const b of body.querySelectorAll('[data-layer]')) {
      const k = b.dataset.layer
      const v = Math.round((mix.levels[k] || 0) * 100)
      b.classList.toggle('on', !!v)
      b.querySelector('button').setAttribute('aria-pressed', !!v)
      b.querySelector('input').value = v
      b.querySelector('output').textContent = v ? v + '%' : '关'
    }
    if ($('masterLevel')) write($('masterLevel'), prefs.volume)
    if ($('bedLevel')) write($('bedLevel'), state.level)
  }
  mix.onchange = sync
  stage.landscapes = locations
  stage.onContact = (v) => mix.duck(v)
  const apply = () => {
    land.refresh()
    sync()
    save()
  }
  function choose(id, link = true) {
    o.id = id
    rotationAt = Date.now()
    if (link && state.link && land.current.mix) mix.select(land.current.mix)
    apply()
    for (const b of body.querySelectorAll('[data-view]')) {
      b.classList.toggle('on', b.dataset.view === id)
      b.setAttribute('aria-pressed', b.dataset.view === id)
    }
  }
  function write(el, v) {
    el.value = Math.round(v * 100)
    el.nextElementSibling.textContent = Math.round(v * 100) + '%'
  }
  function range(id, fn, preview) {
    const el = $(id)
    el.oninput = () => {
      const v = Number(el.value) * 0.01
      write(el, v)
      fn(v)
      save()
    }
    if (preview)
      el.onchange = () => {
        sound.wake()
        sound.play(preview, 0, 0.7)
      }
  }
  function check(id, object, k, update) {
    $(id).onchange = (e) => {
      object[k] = e.target.checked
      update?.()
      save()
    }
  }
  function viewTab() {
    const custom = land.local
    body.innerHTML = `<div class="landGrid">${locations.map((v) => `<button data-view="${v.id}">${image(v)}<b>${v.name}</b><i>${icon(Check)}</i></button>`).join('')}</div>
    <div id="photoRow">${custom ? `<button data-view="local">${image(custom)}我的照片${icon(Check)}</button>` : ''}
    <input type="file" id="photoFile" accept="image/jpeg,image/png,image/webp,image/avif" hidden>
    ${button('pickPhoto', ImagePlus, '选择本机照片', custom ? '换一张' : '使用本机照片')}${custom ? button('erasePhoto', Trash2, '移除照片') : ''}</div>
    ${sub('纯色背景')}<div class="landColors">${swatches.map((v) => `<button data-view="${v.id}" title="${v.name}"><i style="background:${v.fill}">${icon(Check)}</i><small>${v.name}</small></button>`).join('')}</div>
    ${sub('画面')}
    ${dial('skyDim', '压暗背景', o.dim, 76)}${dial('skyBlur', '背景虚化', o.blur / 12)}
    ${flag('skyLink', '换风景时匹配环境音', state.link)}
    ${flag('skyWeather', '雨雪、花瓣等动态效果', o.weather)}
    ${flag('skyToys', '在玩具和捏泥工坊中显示', o.toys)}
    <label class="skyCheck">自动换景<select id="skyCycle">${[0, 1, 5, 10, 15, 30].map((i) => `<option value="${i}">${i ? i + ' 分钟' : '关闭'}</option>`).join('')}</select></label>
    <p class="skyHelp">选中风景后，点底部播放键开始聆听。照片只保存在这台设备上。</p>`
    for (const b of body.querySelectorAll('[data-view]')) {
      const k = b.dataset.view
      b.classList.toggle('on', land.current.id === k)
      b.setAttribute('aria-pressed', land.current.id === k)
      bind(b, () => choose(k))
    }
    bind($('pickPhoto'), () => $('photoFile').click())
    $('photoFile').onchange = async (e) => {
      const file = e.target.files[0]
      if (!file) return
      try {
        const local = await setPhoto(file, note)
        land.assign(local)
        choose('local')
        if (open && tab === 0) viewTab()
      } catch (err) {
        note(err.message)
        e.target.value = ''
      }
    }
    if (custom)
      bind($('erasePhoto'), async () => {
        await setPhoto(null, note)
        if (o.id === 'local') choose('dawn', false)
        land.assign(null)
        if (open && tab === 0) viewTab()
      })
    range('skyDim', (v) => {
      o.dim = v
      scene.style.setProperty('--shade', v)
    })
    range('skyBlur', (v) => {
      o.blur = v * 12
      land.refresh()
    })
    check('skyToys', o, 'toys', () => land.refresh())
    check('skyLink', state, 'link', () => {
      if (state.link && land.current.mix) mix.select(land.current.mix)
    })
    check('skyWeather', o, 'weather', () => {
      if (o.weather && prefs.gentle) note('关闭偏好设置中的「减缓动态效果」后生效')
      land.refresh()
    })
    $('skyCycle').value = o.rotate
    $('skyCycle').onchange = (e) => {
      o.rotate = +e.target.value
      rotationAt = Date.now()
      save()
    }
  }
  const lastLevels = {}
  function audioTab() {
    const layer = (t) =>
      `<div data-layer="${t.id}"><button title="开关${t.name}">${icon(iconset[tracks.indexOf(t)])}<b>${t.name}</b></button><input type="range" min="0" max="100" aria-label="${t.name}音量"><output></output></div>`
    body.innerHTML = `${dial('bedLevel', '环境音量', state.level)}
  <label class="skyCheck" id="sleepRow"><span id="sleepLabel">定时关闭</span><select id="sleepBed" aria-label="定时关闭环境音">${[0, 1, 5, 10, 15, 20, 25, 30, 45, 60, 90, 120].map((i) => `<option value="${i}">${i ? i + ' 分钟' : '不定时'}</option>`).join('')}</select></label>
  ${flag('skyFollow', '跟随番茄钟播放和暂停', state.follow)}
  ${flag('skyDuck', '互动时自动压低环境音', state.duck)}
  ${sub('白噪音与其他底噪', '<button id="emptyBed">全部关闭</button>')}
  ${tracks.slice(10).map(layer).join('')}
  ${sub('自然与生活声')}
  ${tracks.slice(0, 10).map(layer).join('')}

  <p class="skyHelp">点声音名称叠加或关闭，拖动滑杆调音量。定时最后 6 秒会淡出。设备锁屏或系统挂起时可能暂停播放。</p>`
    range('bedLevel', (v) => {
      state.level = v
      mix.sync()
    })
    check('skyDuck', state, 'duck', () => mix.duck(mix.ducked))
    check('skyFollow', state, 'follow', () => {
      if (state.follow && timer.running) mix.start()
      else mix.setFade()
      sync()
    })
    bind($('emptyBed'), () => {
      mix.select({})
      save()
    })
    if (mix.until) $('sleepBed').value = mix.sleepLength
    $('sleepBed').onchange = (e) => {
      mix.sleepLength = +e.target.value
      mix.sleep(mix.sleepLength)
    }
    for (const b of body.querySelectorAll('[data-layer]')) {
      const k = b.dataset.layer
      const adjust = (v) => {
        const next = { ...mix.levels }
        if (v) next[k] = lastLevels[k] = v
        else {
          lastLevels[k] = next[k] || lastLevels[k]
          delete next[k]
        }
        mix.select(next, !!v && !mix.playing)
        if (v) quietTip()
        save()
      }
      bind(b.querySelector('button'), () => adjust(mix.levels[k] ? 0 : lastLevels[k] || 0.55))
      b.querySelector('input').oninput = (e) => adjust(+e.target.value * 0.01)
    }
  }
  function fxTab() {
    body.innerHTML = `${dial('masterLevel', '总音量', prefs.volume)}
   ${dial('bedLevel', '环境音量', state.level)}
   ${dial('fxLevel', '互动音效', prefs.effects ?? 1)}
   ${sub('按材质调节', '<button id="undoFx">恢复默认</button>')}
   ${presets.map(([k, label]) => dial('fx_' + k, label, prefs.mix[k] ?? 1, 150)).join('')}
   ${flag('skyBuzz', '触觉反馈', prefs.vibrate)}
   ${flag('skyBell', '计时结束响铃', prefs.alarm)}
   ${sub('试试手感')}
   <div class="testSound">${[
     ['velvet', '慢回弹'],
     ['poke', '戳泥'],
     ['knead', '揉捏'],
     ['silk', '拉伸'],
     ['airPop', '破泡'],
     ['cacao', '碎脆皮'],
   ]
     .map(([id, n]) => `<button data-try="${id}">${icon(Volume2)}${n}</button>`)
     .join('')}</div>
   <p class="skyHelp">捏合、拖动和回弹会触发不同的声音。耳机可以听出指尖位置的左右变化。</p>`
    sound.prime(3)
    sound.prime(4)
    range(
      'masterLevel',
      (v) => {
        sound.setVolume(v)
        window.syncPomoVolume?.()
      },
      'click',
    )
    range('bedLevel', (v) => {
      state.level = v
      mix.sync()
    })
    range('fxLevel', (v) => (prefs.effects = v), 'poke')
    for (const [k, , preview] of presets) range('fx_' + k, (v) => (prefs.mix[k] = v), preview)
    check('skyBuzz', prefs, 'vibrate', () => sound.buzz(2))
    check('skyBell', prefs, 'alarm', () => {
      if (prefs.alarm) sound.play('metal', 0, 0.55, 0.86, true)
    })
    bind($('undoFx'), () => {
      prefs.mix = {}
      prefs.effects = 1
      save()
      fxTab()
    })
    for (const b of body.querySelectorAll('[data-try]'))
      bind(b, () => {
        sound.wake()
        sound.play(b.dataset.try, 0, 0.89)
        sound.buzz(1)
      })
  }
  function combosTab() {
    const mine = prefs.combos
    body.innerHTML = `${sub('保存当前风景与声音')}<form id="newCombo"><input placeholder="给搭配取个名字" aria-label="搭配名称" maxlength="24">${button('newComboBtn', Save, '保存搭配', '保存')}</form>
   <div id="myCombos"></div>
 <details id="shareSettings"><summary>在另一台设备上用这套搭配</summary>
 <p class="skyHelp">在原设备点「复制当前」，到另一台的同一位置粘贴搭配码。搭配码只含声音、音量和背景设置，不带照片或名称。</p>
 <input id="comboText" spellcheck="false" placeholder="PP3-…" aria-label="搭配码" maxlength="56">
 <div><button id="copyCombo">复制当前</button><button id="importCombo">应用搭配码</button></div></details>
   ${sub('推荐搭配')}
   <div class="mixPresets">${readyMixes.map((m, i) => `<button data-preset="${i}">${image(locations.find((v) => v.id === m.scene))}<b>${m.name}</b><small>${groupName(m.levels)}</small>${icon(Play)}</button>`).join('')}</div>`
    function load(m) {
      if (m.scene === 'local' && !land.local) {
        note('请先在背景中添加本机照片')
        return
      }
      if (m.visual) Object.assign(o, { blur: m.visual.blur, dim: m.visual.dim, weather: m.visual.weather })
      if (m.level != null) state.level = m.level
      choose(m.scene, false)
      mix.select(cleanLevels(m.levels), true)
      save()
      if (Object.keys(mix.levels).length) quietTip()
      for (const b of body.querySelectorAll('[data-preset]'))
        b.classList.toggle('on', readyMixes[+b.dataset.preset] === m)
    }
    const code = $('comboText')
    bind($('copyCombo'), async () => {
      code.value = makeCode({ scene: land.current.id, levels: mix.levels, level: state.level, visual: o })
      code.focus()
      code.select()
      try {
        await navigator.clipboard.writeText(code.value)
        note('搭配码已复制')
      } catch {
        try {
          if (document.execCommand('copy')) {
            note('搭配码已复制')
            return
          }
        } catch {}
        note('已选中搭配码，可以手动复制')
      }
    })
    bind($('importCombo'), () => {
      const m = readCode(code.value, land.current.id)
      if (!m) {
        note('搭配码不完整或格式不正确')
        code.focus()
        return
      }
      load(m)
      note('已应用搭配，可在上方保存')
    })
    for (const b of body.querySelectorAll('[data-preset]')) bind(b, () => load(readyMixes[+b.dataset.preset]))
    for (const [i, m] of mine.entries()) {
      const row = document.createElement('div')
      row.innerHTML = `<button class="recall">${icon(Play)}<span><b></b><small></small></span></button>${button('delCombo' + i, Trash2, '删除搭配')}`
      row.querySelector('b').textContent = m.name
      row.querySelector('small').textContent = groupName(cleanLevels(m.levels))
      bind(row.firstElementChild, () => load(m))
      bind(row.lastElementChild, () => {
        if (!row.dataset.confirm) {
          row.dataset.confirm = 'yes'
          row.lastElementChild.textContent = '确认删除'
          setTimeout(() => {
            delete row.dataset.confirm
            row.lastElementChild.innerHTML = icon(Trash2)
          }, 3400)
          return
        }
        mine.splice(i, 1)
        save()
        combosTab()
      })
      $('myCombos').append(row)
    }
    $('newCombo').onsubmit = (e) => {
      e.preventDefault()
      if (mine.length >= 30) {
        note('最多保存 30 组搭配，请先移除一组')
        return
      }
      const name = e.target.firstElementChild.value.trim() || land.current.name + ' ' + (mine.length + 1)
      mine.unshift({
        name,
        scene: land.current.id,
        levels: { ...mix.levels },
        level: state.level,
        visual: { dim: o.dim, blur: o.blur, weather: o.weather },
      })
      save()
      combosTab()
      note('已保存「' + name + '」')
    }
  }
  function select(i) {
    tab = i
    for (const b of drawer.querySelectorAll('[data-sky]')) {
      b.classList.toggle('on', tab === +b.dataset.sky)
      b.setAttribute('aria-pressed', tab === +b.dataset.sky)
    }
    ;[viewTab, audioTab, fxTab, combosTab][i]()
    body.scrollTop = 0
    last = ''
    sync()
  }
  function adapt() {
    const modal = open && phone()
    $('skyMask').hidden = !modal
    drawer.setAttribute('role', modal ? 'dialog' : 'complementary')
    if (modal) drawer.setAttribute('aria-modal', 'true')
    else drawer.removeAttribute('aria-modal')
    if (!app.classList.contains('shelf') && !app.classList.contains('workSheet'))
      stage.paused =
        modal || app.classList.contains('vista') || (phone() && ['book', 'toys'].includes(app.dataset.view))
    if (modal) stage.cancel()
    $('bar').inert = modal
    scene.inert = modal
    for (const id of ['planner', 'peek', 'catalog', 'workPanel']) {
      const node = $(id)
      if (node) node.inert = modal
    }
    if (!stage.paused) stage.draw(0.45)
  }
  function show(i = 0) {
    if (!open) {
      previous = document.activeElement
      if (app.classList.contains('workSheet')) bench.back()
      if (app.classList.contains('shelf')) ctx.shelf(false)
      wasFocus = app.classList.contains('focus')
      if (wasFocus) ctx.focus(false)
    }
    open = true
    drawer.hidden = false
    app.classList.add('skyMode')
    $('skyOpen').setAttribute('aria-expanded', 'true')
    adapt()
    select(i)
    $('skyDone').focus({ preventScroll: true })
  }
  function close() {
    if (!open) return false
    open = false
    drawer.hidden = true
    app.classList.remove('skyMode')
    $('skyOpen').setAttribute('aria-expanded', 'false')
    body.replaceChildren()
    if (bench.is() && document.querySelector('#tabKeys button.on')?.dataset.tab === '3')
      bench.selectTab(3, false)
    adapt()
    if (wasFocus) ctx.focus(true)
    previous?.focus?.({ preventScroll: true })
    return true
  }
  function vista(on) {
    close()
    app.classList.toggle('vista', on)
    if (on) stage.cancel()
    stage.paused = on
    if (!on) stage.draw(1)
    stage.resize()
    land.resize()
    if (on) $('leaveVista').focus({ preventScroll: true })
  }
  function tick() {
    mix.tick()
    if (open && mix.end) sync()
    if (app.classList.contains('vista')) {
      const clock = $('vistaTime')
      const text = format(timer.remaining)
      if (clock.lastElementChild.textContent !== text || clock.dataset.running !== String(timer.running)) {
        clock.dataset.running = timer.running
        clock.innerHTML = icon(timer.running ? Pause : Play) + '<span>' + text + '</span>'
      }
    }
    if (!land.preview && !document.hidden && o.rotate > 0 && Date.now() - rotationAt >= o.rotate * 60000) {
      choose(locations[(locations.indexOf(land.current) + 1) % locations.length].id)
    }
  }
  bind($('skyOpen'), () => (open ? close() : show()))
  for (const id of ['skyMask', 'skyDone']) bind($(id), close)
  bind($('skyTrack'), () => select(1))
  bind($('goSleep'), () => {
    select(1)
    $('sleepBed').focus()
  })
  for (const b of drawer.querySelectorAll('[data-sky]')) bind(b, () => select(+b.dataset.sky))
  for (const id of ['landPlay', 'vistaPlay', 'skyPlay'])
    bind($(id), () => {
      if (mix.playing) mix.stop()
      else {
        mix.start()
        quietTip()
      }
      save()
    })
  bind($('landOnly'), () => {
    vista(true)
    tick()
  })
  bind($('vistaTune'), () => show(0))
  bind($('vistaTime'), () => {
    ctx.toggle()
    tick()
  })
  bind($('leaveVista'), () => vista(false))
  $('bar').addEventListener(
    'click',
    (e) => {
      if (e.target.closest('#mainNav,#home')) {
        close()
        if (app.classList.contains('vista')) vista(false)
      }
    },
    true,
  )
  window.addEventListener('resize', () => {
    if (open) adapt()
  })
  document.addEventListener('keydown', (e) => {
    if (!open || !phone() || e.key !== 'Tab' || !$('mask').hidden) return
    const items = [...drawer.querySelectorAll('button,select,input')].filter(
      (q) => q.offsetWidth && !q.disabled,
    )
    const i = items.indexOf(document.activeElement)
    if ((e.shiftKey && i <= 0) || (!e.shiftKey && i === items.length - 1)) {
      items[e.shiftKey ? items.length - 1 : 0].focus()
      e.preventDefault()
    }
  })
  getPhoto().then((v) => {
    if (land.local || !v) return
    land.assign(v)
    land.refresh()
    sync()
    if (open && tab === 0) viewTab()
  })
  return {
    land,
    mix,
    scene(id) {
      if (
        locations.some((x) => x.id === id) ||
        swatches.some((x) => x.id === id) ||
        (id === 'local' && land.local)
      )
        choose(id, false)
    },
    preset(name) {
      if (name === 'off') mix.stop()
      else {
        const m = readyMixes.find((r) => r.name === name)
        if (m) mix.select(m.levels, true)
      }
      sync()
      save()
    },
    show,
    close,
    tick,
    sync,
    apply,
    vista,
    get opened() {
      return open
    },
    back() {
      if (close()) return true
      if (app.classList.contains('vista')) {
        vista(false)
        return true
      }
      return false
    },
  }
}
