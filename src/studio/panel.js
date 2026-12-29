import {
  createElement,
  Hand,
  HandMetal,
  Pointer,
  Hammer,
  Pipette,
  PaintBucket,
  CookingPot,
  Blend,
  Asterisk,
  Tornado,
  Waves,
  Scissors,
  Move3d,
  Orbit,
  MoveHorizontal,
  Palette,
  Paintbrush,
  Save,
  CirclePlus,
  ArrowLeft,
  ArrowRight,
  ChevronRight,
  WandSparkles,
  Dice5,
  Undo2,
  Redo2,
  Grip,
  Grid3X3,
  Droplets,
  Ratio,
  Bookmark,
  BookmarkCheck,
  Camera,
  PackageOpen,
  Archive,
  Rotate3D,
  Box,
  Shovel,
  Slice,
  Utensils,
  Shrink,
  Expand,
  Wind,
  RotateCw,
  Milk,
  Snowflake,
  Shell,
  Grape,
  Cylinder,
  SlidersHorizontal,
  Disc3,
  Flower2,
  Sparkles,
  Trash2,
  Timer,
  Shapes,
  LayoutGrid,
  AudioLines,
  Volume2,
  ZoomIn,
  ZoomOut,
  PaintRoller,
  Layers3,
  SquareStack,
  Heart,
  Settings2,
  Scan,
  Fullscreen,
  Cloud,
  Rainbow,
  HandPlatter,
  HandHelping,
  SwatchBook,
  Brush,
  FlipHorizontal2,
  SprayCan,
  Eraser,
  Merge,
  MoveDown,
  Touchpad,
  Check,
  X,
  ChevronDown,
  ChevronLeft,
  ChevronUp,
  RotateCcw,
  Plus,
  Minus,
  Sun,
  HeartHandshake,
  Eye,
  EyeOff,
  Rotate3d,
  Shuffle,
} from 'lucide'
import { clamp, tau, rand } from '../common.js'
import { studio, supported, ready } from './work.js'
import { Cabinet, capture } from './cabinet.js'
import { actions } from './toolkit.js'
import {
  formula,
  recipes,
  crusts,
  crustNames,
  trims,
  trimNames,
  patterns,
  patternNames,
  scenes,
} from './formulas.js'
import { rgb, hex, tint, materials, materialNames, shapes, shapeNames } from './material.js'
import coatCss from './coat.css'
import css from './panel.css'
const $ = (id) => document.getElementById(id),
  all = (s) => Array.from(document.querySelectorAll(s))
const icon = (tag) => createElement(tag).outerHTML
const escape = (s) =>
  String(s).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;')
const choose = (a) => a[Math.floor(Math.random() * a.length)]
const tools = [
  Hand,
  Scissors,
  Hammer,
  Shrink,
  MoveHorizontal,
  HandPlatter,
  Slice,
  FlipHorizontal2,
  Tornado,
  PaintRoller,
  Utensils,
  Wind,
  Pipette,
  Droplets,
  SprayCan,
  Brush,
  Orbit,
]
const colors = [
  '#ee5746',
  '#f69c38',
  '#fada63',
  '#bace60',
  '#45bd9d',
  '#32b5db',
  '#5360ce',
  '#a66ed5',
  '#f3a8bd',
  '#8d4c31',
  '#ffeecd',
  '#f8f9ff',
  '#423638',
]
const labels = ['全部', '脆皮', '拉丝', '松软', '混色', '作品']
const tabs = ['配方', '调泥', '加料', '视听', '裹壳']
const btn = (id, im, title, label = '', cls = '') =>
  `<button id="${id}" class="${cls}" aria-label="${title}" title="${title}">${icon(im)}${label && '<span>' + label + '</span>'}</button>`
const title = (s, right = '') => `<div class="subhead"><b>${s}</b><small>${right}</small></div>`
const range = (k, name, n, min = 0, max = 100, unit = '%') =>
  `<label class="dial"><span>${name}</span><input id="w_${k}" type="range" min="${min}" max="${max}" value="${Math.round(n)}"><output>${Math.round(n)}${unit}</output></label>`
const drop = (k, label, keys, names, sel) =>
  `<label class="wDrop"><span>${label}</span><select id="w_${k}">${keys.map((s, j) => `<option value="${s}" ${sel === s ? 'selected' : ''}>${names[j]}</option>`).join('')}</select></label>`
const hero = (id, label, poster, sub) =>
  `<button class="wHero" data-recipe="${id}" title="打开${label}"><span><strong>${label}</strong><small>${sub}</small></span><img src="${poster}" alt=""/></button>`
const mixing = [
  ['crackle', '敲击与脆裂', 'rupture'],
  ['putty', '黏液与回弹', 'wet'],
  ['friction', '摩擦与切割', 'rub'],
  ['water', '水声与流动', 'water'],
  ['impact', '机械与碰撞', 'metal'],
]
export function Workshop({
  stage,
  app,
  prefs,
  save,
  sound,
  toast,
  dialog,
  close,
  launch,
  clock,
  library,
  focus,
}) {
  const style = document.createElement('style')
  style.textContent = css + coatCss
  document.head.appendChild(style)
  const db = new Cabinet()
  const entry = {
    id: 'workshop',
    name: '捏泥工坊',
    cat: '揉捏',
    hint: '轻点听声，按住压陷，拖动揉开',
    tint: '#b5cec7',
  }
  const state = {
    tab: 0,
    group: 0,
    rec: prefs.lastRecipe || 'duck',
    saves: [],
    resume: null,
    ink: '#e45c49',
    part: 'rainbow',
    loaded: null,
    scroll: 0,
  }
  const live = () => (stage.toy?.studio ? stage.toy : null)
  const inject = (id, b) => $(id).insertAdjacentHTML('beforeend', b)
  const cls = () => app.classList.contains('workshop')
  let request = 0
  const open = (id, opts = {}, preserve = false) => {
    const ticket = ++request
    if (supported(stage)) return launch(entry, id, opts, preserve)
    return ready.then(() => {
      if (ticket !== request) return
      if (supported(stage)) launch(entry, id, opts, preserve)
      else toast('设备暂时无法载入 WebAssembly，普通玩具仍可使用')
    })
  }
  const nav = document.createElement('nav')
  nav.id = 'mainNav'
  nav.setAttribute('aria-label', '功能区')
  nav.innerHTML =
    btn('clockTab', Timer, '番茄钟', '番茄钟') +
    btn('workTab', Layers3, '捏泥工坊', '捏泥工坊') +
    btn('toyTab', LayoutGrid, '玩具箱', '玩具箱')
  $('bar').insertBefore(nav, $('bar').lastElementChild)
  const pro = document.createElement('button')
  pro.id = 'openDesk'
  pro.innerHTML = `<span class="proText"><strong>脆皮捏泥工坊</strong><small>28 种配方　·　自由调泥</small></span><span class="samples">${['mint', 'berry', 'duck'].map((k) => `<img src="${window.formulaPics[k] || ''}" alt="">`).join('')}</span>${icon(ChevronRight)}`
  $('catalog').insertBefore(pro, $('categoryBar'))
  const form = document.createElement('aside')
  form.id = 'workPanel'
  form.innerHTML = `<div class="workHeading"><h2>捏泥工坊</h2><span class="flexGap"></span>${btn('idea', Dice5, '随机调制新配方', '盲调', 'idea')}${btn('stash', Save, '保存当前作品', '保存', 'stash')}${btn('foldPanel', X, '收起面板')}</div>
 <div id="tabKeys">${tabs.map((t, j) => `<button data-tab="${j}">${icon([Layers3, SlidersHorizontal, Sparkles, AudioLines, PaintBucket][j])}<span>${t}</span></button>`).join('')}</div><div id="workContent"></div>`
  document.querySelector('main').appendChild(form)
  inject(
    'scene',
    `<div id="workOverlay">
   <div id="benchStats"></div><div id="quickOps">
   ${btn('wUndo', Undo2, '撤销上一步') + btn('wRedo', Redo2, '重做') + btn('wQuarter', Rotate3D, '旋转 90°') + btn('wReset', RotateCcw, '重新制作') + btn('wScan', Scan, '沉浸模式')}</div>
   <div id="rack"><div id="tipline"><span id="workTip"></span>${btn('panelMobile', Settings2, '打开配方和调泥面板', '配方')}</div>
   <div id="toolScroll">${actions.map(([id, label, hint], j) => `<button type="button" data-act="${id}" title="${hint}" aria-label="${label}">${icon(tools[j])}<span>${label}</span></button>`).join('')}
   ${btn('wGather', Merge, '把散开的泥聚回原形，保留混合后的颜色', '收团')}</div>
   <button id="toolsPrev" title="上组工具">${icon(ChevronLeft)}</button><button id="toolsNext" title="下组工具">${icon(ChevronRight)}</button></div>
   <button id="showRack" title="打开工具">${icon(Hand)}<span>手法</span></button>
 </div>`,
  )
  inject('app', '<div id="panelShade"></div>')
  const content = $('workContent')
  const sheet = (v) => {
    app.classList.toggle('workSheet', !!v)
    if (cls() && (innerWidth < 860 || innerHeight <= 545)) {
      stage.paused = !!v
      if (v) stage.cancel()
      else stage.draw(0.19)
    }
  }
  const deck = () => {
    const x = $('toolScroll'),
      available = x.scrollWidth > x.clientWidth + 10
    $('toolsPrev').hidden = !available || x.scrollLeft < 3
    $('toolsNext').hidden = !available || x.scrollLeft + x.clientWidth > x.scrollWidth - 4
  }
  const stats = () => {
    const t = live()
    if (!t) return
    $('wUndo').disabled = t.history.past.length === 0
    $('wRedo').disabled = t.history.future.length === 0
    const s = t.shell,
      units = []
    if (s?.sheets.length > 1) units.push(s.sheets.length + ' 层')
    if (s) units.push('碎壳 ' + s.broken + ' / ' + s.cells.length)
    if (t.threads.visible && t.batch.metrics[9] > 0.301)
      units.push('拉丝 ' + (t.batch.metrics[9] / t.batch.dia).toFixed(1) + ' 倍')
    if (t.filling.bursts) units.push('戳泡 ' + t.filling.bursts)
    if (!units.length) units.push(materialNames[materials.indexOf(t.c.gel)])
    if (t.count) units.push('操作 ' + t.count + ' 次')
    const v = units.join('　·　')
    if ($('benchStats').textContent !== v) $('benchStats').textContent = v
    if (state.tab === 4) glazeInfo()
    if ($('w_tilt')) setVal('tilt', (-t.hinge.rotation.x * 180) / Math.PI, '°')
    if ($('w_zoom')) setVal('zoom', t.spin.scale.x * 100)
  }
  const setVal = (k, x, unit = '%') => {
    const a = $('w_' + k)
    if (!a) return
    a.value = Math.round(x)
    a.nextElementSibling.textContent = Math.round(x) + unit
  }
  function equip(act, scroll = true) {
    const t = live()
    if (!t) return
    t.select(act)
    const a = actions.find((q) => q[0] === act)
    $('workTip').textContent = a[2]
    for (const b of all('#toolScroll [data-act]')) {
      const selected = b.dataset.act === act
      b.classList.toggle('on', selected)
      b.setAttribute('aria-pressed', selected)
      if (selected && scroll) {
        const x = $('toolScroll')
        if (
          b.offsetLeft - x.scrollLeft < 25 ||
          b.offsetLeft + b.offsetWidth > x.clientWidth + x.scrollLeft - 23
        )
          x.scrollLeft = b.offsetLeft - x.clientWidth / 2 + b.offsetWidth / 2
      }
    }
    deck()
  }
  function wireRange(k, fn, unit = '%') {
    const a = $('w_' + k)
    if (!a) return
    a.oninput = () => {
      a.nextElementSibling.textContent = a.value + unit
      fn(Number(a.value), false)
    }
    a.onchange = () => fn(+a.value, true)
  }
  function selectTab(index, reset = true) {
    if (!live()) return
    if (state.tab === 0) state.scroll = content.scrollTop
    state.tab = index
    all('#tabKeys button').forEach((a, i) => {
      a.classList.toggle('on', i === index)
      a.setAttribute('aria-pressed', i === index)
    })
    const y = content.scrollTop
    ;[gallery, tune, toppings, lighting, coating][index]()
    content.scrollTop = reset ? (index === 0 ? state.scroll : 0) : y
  }
  function refreshTiles() {
    all('.formula').forEach((a) =>
      a.classList.toggle(
        'on',
        (a.dataset.recipe === state.rec && !state.loaded) || a.dataset.uid === state.loaded,
      ),
    )
  }
  function gallery() {
    const active = state.group
    const shown =
      active === 5
        ? state.saves
        : recipes.filter(
            (q) => !active || q.group === ['', '脆皮爆浆', '透明拉丝', '松软起泡', '造型混色'][active],
          )
    let html = `<div id="groupPills">${labels.map((label, i) => `<button class="${i === active ? 'on' : ''}" data-group="${i}">${label}</button>`).join('')}</div>`
    const card = (t, index) => {
      const record = !!t.uid,
        a = record ? t.data.config : t,
        src = record ? t.cover : window.formulaPics[t.id]
      const tag = record ? 'data-uid="' + t.uid + '"' : 'data-recipe="' + t.id + '"'
      return `<div class="recipeCell"><button class="formula" ${tag} aria-label="${escape(t.name)}">
    <span class="recipeCover" style="--chip:${a.skin}">${src ? '<img alt="" draggable="false" src="' + src + '">' : ''}<em>${icon(Check)}</em></span>
    <strong>${escape(t.name)}</strong><small>${a.crust === 'none' ? patternNames[patterns.indexOf(a.pattern)] : crustNames[crusts.indexOf(a.crust)]} · ${materialNames[materials.indexOf(a.gel)]}</small>
   </button>${record ? btn('delete_' + index, Trash2, '删除这份作品', '', 'eraseWork') : ''}</div>`
    }
    if (shown.length) html += `<div class="formulas">${shown.map(card).join('')}</div>`
    else
      html += `<div class="noWorks">${icon(Archive)}<b>这里会放你做过的泥</b><p>点右上角的保存，就能留下捏过的形状、配料和碎片。</p></div>`
    content.innerHTML = html
    all('#groupPills button').forEach(
      (b, i) =>
        (b.onclick = () => {
          state.group = i
          gallery()
          content.scrollTop = 0
        }),
    )
    all('.formula').forEach(
      (a) =>
        (a.onclick = () => {
          const uid = a.dataset.uid
          if (uid) {
            const item = state.saves.find((k) => k.uid === uid)
            if (!item) return
            create(item.data.config.id, item.data.config, item.data)
            state.loaded = uid
            $('name').textContent = item.name
            refreshTiles()
          } else create(a.dataset.recipe)
          sheet(false)
        }),
    )
    all('.eraseWork').forEach(
      (b, i) =>
        (b.onclick = () => {
          const work = shown[i]
          dialog(
            '删除作品？',
            `<p>将从本机移除「${escape(work.name)}」。当前工作台上的泥会保留。</p><button id="deleteWork" class="primary">确认删除</button>`,
          )
          $('deleteWork').onclick = async () => {
            try {
              await db.remove(work)
              state.saves = state.saves.filter((a) => a.uid !== work.uid)
              gallery()
              close()
            } catch {
              toast('暂时无法删除')
            }
          }
        }),
    )
    refreshTiles()
  }
  function tune() {
    const t = live(),
      c = t.c
    content.innerHTML =
      title('泥底与造型', '换模会重新成型') +
      '<div class="twocol">' +
      drop('gel', '泥底', materials, materialNames, c.gel) +
      drop('shape', '造型', Object.keys(shapes), shapeNames, c.shape) +
      drop('crust', '外壳', crusts, crustNames, c.crust) +
      drop('pattern', '花纹', patterns, patternNames, c.pattern) +
      '</div>' +
      title('材料颜色', '轻点色块换色') +
      '<div class="paletteRow">' +
      ['skin', 'base', 'second', 'heart']
        .map(
          (k, i) =>
            `<label><input type="color" id="w_${k}" aria-label="${['外壳', '主色', '辅色', '夹心'][i]}" value="${c[k]}"><span>${['外壳', '主色', '辅色', '夹心'][i]}</span></label>`,
        )
        .join('') +
      '</div>' +
      title('夹心与脆壳', '调整后重新成型') +
      range('core', '夹心大小', c.core * 100, 0, 83) +
      range('thickness', '壳厚', c.thickness * 100) +
      range('brittle', '易碎度', c.brittle * 100) +
      '<div class="paired">' +
      btn('peelAll', Shell, '依次震落外壳', '剥一层') +
      btn('restartBase', RotateCcw, '按选定的结构重做', '重新成型') +
      '</div>' +
      title('动态手感', '修改即生效') +
      [
        ['firm', '韧度'],
        ['visc', '黏度'],
        ['tack', '拉丝'],
        ['memory', '回弹'],
        ['gravity', '重力'],
        ['mix', '混色速率'],
        ['air', '含气量'],
        ['scoop', '工具尺寸'],
      ]
        .map(([k, l]) => range(k, l, c[k] * 100, k === 'gravity' ? 5 : 0, k === 'gravity' ? 165 : 100))
        .join('')
    const remake = (change = {}) => create(c.id, { ...c, ...change }, null, true)
    for (const k of ['shape', 'crust']) $('w_' + k).onchange = (e) => remake({ [k]: e.target.value })
    $('w_gel').onchange = (e) => {
      t.history.mark()
      c.gel = e.target.value
      t.batch.setParams(c)
      t.look.remap(c, t.batch.cfg)
      t.wake()
      stats()
    }
    $('w_pattern').onchange = (e) => {
      t.history.mark()
      c.pattern = e.target.value
      t.recolor('base', c.base)
      t.wake(0.32)
    }
    for (const k of ['skin', 'base', 'second', 'heart']) {
      const input = $('w_' + k)
      input.onpointerdown = () => t.history.mark()
      input.oninput = () => {
        t.recolor(k, input.value)
        t.wake(0.31)
      }
    }
    for (const k of ['core', 'thickness', 'brittle'])
      wireRange(k, (v, commit) => {
        if (commit) remake({ [k]: v * 0.01 })
      })
    for (const k of ['firm', 'visc', 'tack', 'memory', 'gravity', 'mix', 'air', 'scoop'])
      wireRange(k, (v) => {
        c[k] = v * 0.01
        t.batch.setParams(c)
        t.wake(0.39)
      })
    $('peelAll').disabled = !t.shell
    $('peelAll').onclick = () => {
      sheet(false)
      t.crumble()
    }
    $('restartBase').onclick = () => {
      remake()
      sheet(false)
    }
  }
  function toppings() {
    const t = live(),
      c = t.c
    content.innerHTML =
      title('调色滴管', '选好颜色后在泥上拖动') +
      `<div class="dyes">${colors.map((x) => `<button aria-label="染料 ${x}" style="--pigment:${x}" data-pigment="${x}"></button>`).join('')}<input aria-label="自选染料" type="color" id="inkMix" value="${t.ink}"></div>` +
      '<div class="paired">' +
      btn('useDye', Droplets, '染料上色', '滴色') +
      btn('useInject', Pipette, '添加彩色流心', '注心') +
      '</div>' +
      title('撒料盒', '选择一种，再按住桌面撒料') +
      `<div id="decorList">${trims
        .slice(1)
        .map(
          (k, i) =>
            `<button aria-label="${trimNames[i + 1]}" data-ingredient="${k}"><i class="look_${k}"></i><span>${trimNames[i + 1]}</span></button>`,
        )
        .join('')}</div>` +
      '<div class="paired">' +
      btn('shakeIn', Sparkles, '向中间撒一把', '撒一把') +
      btn('cleanIn', Eraser, '移走所有配料与气泡', '清掉配料') +
      '</div>' +
      title('加点空气') +
      range('air', '起泡量', c.air * 100) +
      '<div class="paired">' +
      btn('airTool', Wind, '手动吹泡', '吹泡') +
      btn('airIn', Blend, '把空气拌入', '拌入空气') +
      '</div>'
    const dye = (k, act = true) => {
      t.ink = state.ink = k
      $('inkMix').value = k
      all('.dyes button').forEach((b) => b.classList.toggle('active', b.dataset.pigment === k))
      if (act) {
        equip('paint')
        sheet(false)
      }
    }
    dye(state.ink, false)
    for (const b of all('.dyes button')) b.onclick = () => dye(b.dataset.pigment)
    $('inkMix').onchange = (e) => dye(e.target.value)
    $('useDye').onclick = () => {
      equip('paint')
      sheet(false)
    }
    $('useInject').onclick = () => {
      equip('inject')
      sheet(false)
    }
    for (const b of all('#decorList button')) {
      b.classList.toggle('active', b.dataset.ingredient === t.topping)
      b.onclick = () => {
        t.topping = state.part = b.dataset.ingredient
        all('#decorList button').forEach((a) => a.classList.toggle('active', b === a))
        equip('sprinkle')
        sheet(false)
      }
    }
    $('shakeIn').onclick = () => {
      t.history.mark()
      t.filling.sprinkle({ x: 0, y: 0, z: 1.57 }, t.topping, 32)
      t.wake(0.45)
      sheet(false)
    }
    $('cleanIn').onclick = () => {
      t.history.mark()
      t.filling.clear()
      t.wake(0.22)
    }
    $('airTool').onclick = () => {
      equip('air')
      sheet(false)
    }
    wireRange('air', (v) => {
      c.air = v * 0.01
    })
    $('airIn').onclick = () => {
      t.history.mark()
      t.aerate()
      t.wake(0.68)
      t.sound.play('ooze', 0, 0.61)
      equip('fold')
      sheet(false)
    }
  }
  const dipPalette = ['#bcd5c5', '#ffc875', '#f33d5c', '#613726', '#9ad9ef', '#cd8c58', '#f5f3ed']
  const dip = { crust: 'chocolate', skin: dipPalette[3], thickness: 0.46, brittle: 0.52 }
  function sliceInfo(t) {
    const stack = t.shell?.sheets || []
    const rows = stack
      .map((s, i) => [
        s.c.skin,
        crustNames[crusts.indexOf(s.c.crust)],
        s.broken ? '破损 ' + Math.round(100 * s.percent) + '%' : '完整',
      ])
      .reverse()
    rows.push([t.c.base, materialNames[materials.indexOf(t.c.gel)], '泥底'])
    if (t.c.core > 0.01) rows.push([t.c.heart, '流心', Math.round(t.c.core * 100) + '%'])
    const sample = rows.reduceRight(
      (inside, [color, , label]) => '<div style="--tone:' + color + '">' + inside + '</div>',
      '',
    )
    const seen = rows
      .map(
        ([color, name, desc]) =>
          `<span><i style="background:${color}"></i><strong>${name}</strong><small>${desc}</small></span>`,
      )
      .join('')
    return `<div class="sectionSample" aria-hidden="true">${sample}</div><div class="sliceList">${seen}</div>`
  }
  function glazeInfo() {
    const t = live(),
      root = $('glazeInfo')
    if (!t || !root) return
    const n = t.shell?.sheets.length || 0,
      k = t.shell?.broken || 0
    const stamp = [n, k, t.c.gel, t.c.base, t.c.heart].join('|')
    if (root.dataset.key === stamp) return
    root.dataset.key = stamp
    root.innerHTML = sliceInfo(t)
    $('glazePeel').disabled = !t.shell?.unpeeled()
    const full = n >= 3 && !k
    $('glazeNow').disabled = full
    $('glazeNote').textContent = full
      ? '已裹满三层，换剥壳或敲碎试试。'
      : k
        ? '再浇会清掉旧壳碎片，保留泥、混色和配料。'
        : '沿当前的形状浇壳，最多能裹三层。可逐层揭开，也可以直接敲穿。'
    $('glazeNow').querySelector('span').textContent = full
      ? '已经满层'
      : k
        ? '重新裹壳'
        : n
          ? '再裹一层'
          : '浇第一层'
  }
  function coating() {
    const t = live()
    content.innerHTML =
      title('内外层次', '配方剖面示意') +
      '<div id="glazeInfo"></div>' +
      title('裹壳材料', '每层单独调节') +
      '<div id="glazeMaterials">' +
      crusts
        .slice(0, -1)
        .map(
          (c, j) =>
            `<button data-coating="${c}"><i style="--tone:${dipPalette[j]}"></i><span>${crustNames[j]}</span></button>`,
        )
        .join('') +
      '</div>' +
      title('选颜色', '右下圆钮自选') +
      '<div class="dyes">' +
      colors
        .map((x) => `<button aria-label="壳色 ${x}" style="--pigment:${x}" data-coatpaint="${x}"></button>`)
        .join('') +
      '<input aria-label="自选壳色" type="color" id="dipColor"></div>' +
      range('dipper', '外壳厚度', dip.thickness * 100) +
      range('snap', '易碎度', dip.brittle * 100) +
      '<div class="paired glazeButtons">' +
      btn('glazeNow', PaintBucket, '沿当前形状浇一层新壳', '浇一层') +
      btn('glazePeel', Shell, '剥掉最外面的一层', '剥去外层') +
      '</div><p id="glazeNote"></p>'
    const refresh = () => {
      $('dipColor').value = dip.skin
      for (const b of all('[data-coating]')) b.classList.toggle('on', b.dataset.coating === dip.crust)
      for (const b of all('[data-coatpaint]')) b.classList.toggle('active', b.dataset.coatpaint === dip.skin)
    }
    for (const b of all('[data-coating]'))
      b.onclick = () => {
        dip.crust = b.dataset.coating
        dip.skin = dipPalette[crusts.indexOf(dip.crust)]
        refresh()
        sound.wake()
        sound.play('knock', 0, 0.5, [1.21, 0.87, 1.39, 0.68, 1.36, 0.94, 0.72][crusts.indexOf(dip.crust)])
      }
    for (const b of all('[data-coatpaint]'))
      b.onclick = () => {
        dip.skin = b.dataset.coatpaint
        refresh()
      }
    $('dipColor').oninput = (e) => {
      dip.skin = e.target.value
      refresh()
    }
    wireRange('dipper', (v) => (dip.thickness = v / 100))
    wireRange('snap', (v) => (dip.brittle = v / 100))
    $('glazeNow').onclick = () => {
      sound.wake()
      try {
        if (t.coat(dip)) {
          equip('peel')
          glazeInfo()
          sheet(false)
          t.wake(2.02)
        }
      } catch (err) {
        toast('这团泥太碎了，请先收团再试')
        console.error(err)
      }
    }
    $('glazePeel').onclick = () => {
      t.crumble()
      sheet(false)
    }
    refresh()
    glazeInfo()
  }
  function lighting() {
    const t = live(),
      c = t.c
    if (!prefs.mix) prefs.mix = {}
    content.innerHTML =
      title('镜头与工作台') +
      range('zoom', '缩放', t.spin.scale.x * 100, 69, 168) +
      range('tilt', '俯角', (-t.hinge.rotation.x * 180) / Math.PI, 2, 66, '°') +
      range('glow', '光泽', c.glow * 100) +
      '<div class="twocol">' +
      drop(
        'table',
        '台面',
        scenes.map((_, j) => j),
        scenes,
        c.table,
      ) +
      drop('light', '灯光', [0, 1, 2, 3], ['柔光', '右侧窗', '低侧光', '正面光'], c.light) +
      '</div>' +
      '<div class="paired">' +
      btn('chooseView', Orbit, '拖动转台', '自由转台') +
      btn('resetView', RotateCcw, '恢复视角', '恢复视角') +
      '</div>' +
      `<label class="row smallRow">显示操作工具<input id="showTools" type="checkbox" ${t.toolVisible ? 'checked' : ''}></label>` +
      '<div class="paired">' +
      btn('benchSky', AudioLines, '打开风景与声音', '风景与白噪音') +
      '</div>' +
      title('声音混合', '拖动后试听') +
      range('volume', '总音量', prefs.volume * 100) +
      mixing.map(([k, l]) => range(k, l, (prefs.mix[k] ?? 1) * 100, 0, 150)).join('') +
      `<label class="row smallRow">触觉反馈<input id="vibeBench" type="checkbox" ${prefs.vibrate ? 'checked' : ''}></label>`
    $('benchSky').onclick = () => {
      sheet(false)
      $('skyOpen').click()
    }
    wireRange('zoom', (v) => t.zoom(v / 100))
    wireRange(
      'tilt',
      (v) => {
        t.hinge.rotation.x = (-v * Math.PI) / 180
        stage.draw(0.13)
      },
      '°',
    )
    wireRange('glow', (v) => {
      c.glow = v * 0.01
      t.look.remap(c, t.batch.cfg)
      stage.draw(0.16)
    })
    for (const id of ['table', 'light'])
      $('w_' + id).onchange = (e) => {
        c[id] = +e.target.value
        t.look.remap(c, t.batch.cfg)
        stage.draw(0.18)
      }
    $('chooseView').onclick = () => {
      equip('view')
      sheet(false)
    }
    $('resetView').onclick = () => {
      t.zoom(1)
      t.spin.rotation.z = 0
      t.hinge.rotation.x = -0.512
      stats()
    }
    $('showTools').onchange = (e) => {
      prefs.showTools = t.toolVisible = e.target.checked
      save()
    }
    $('vibeBench').onchange = (e) => {
      prefs.vibrate = e.target.checked
      sound.buzz(2)
      save()
    }
    wireRange('volume', (v, end) => {
      sound.setVolume(v * 0.01)
      save()
      if (end) sound.play('pop', 0.1, 0.82)
      window.syncPomoVolume?.()
    })
    for (const [k, l, play] of mixing)
      wireRange(k, (v, end) => {
        prefs.mix[k] = v * 0.01
        save()
        if (end) {
          sound.wake()
          sound.play(play, 0, 0.63)
        }
      })
  }
  function create(id, opts = {}, restore = null, keep = false) {
    const last = live(),
      previous = last?.act || 'auto'
    let back = null
    if (keep && last) {
      last.history.mark()
      back = last.history.past
    }
    const c = formula(id, opts)
    state.loaded = null
    state.rec = c.id
    prefs.lastRecipe = c.id
    save()
    try {
      stage.start(studio(c.id, c))
    } catch (err) {
      console.error('Workshop error', String(err))
      clock()
      toast('工作台启动失败，已返回番茄钟')
      return
    }
    const t = live()
    if (restore) t.load(restore)
    if (back) {
      t.history.past = back
      t.history.future = []
    }
    t.ink = state.ink
    if (keep) t.topping = state.part
    else state.part = t.topping
    t.toolVisible = prefs.showTools !== false
    t.notify = stats
    $('name').textContent = c.name
    $('viewport').setAttribute('aria-label', '捏泥工坊，' + c.name)
    equip(keep ? previous : 'auto', keep)
    stats()
    if (!keep) $('workTip').textContent = c.hint
    if (state.tab === 0) refreshTiles()
    else selectTab(state.tab, false)
    if (keep && state.tab !== 1) toast('已重新成型')
  }
  function chooseRecipe() {
    const t = live(),
      base = choose(recipes),
      hue = choose(colors),
      secondary = choose(colors)
    const id = base.id,
      conf = {
        ...base,
        name: '随心调泥',
        shape: choose(Object.keys(shapes)),
        crust: choose(crusts),
        gel: choose(materials),
        pattern: choose(patterns),
        base: hue,
        second: secondary,
        skin: hex(tint(rgb(hue), rgb(secondary), 0.372)),
        heart: choose(colors),
        trim: choose(trims),
        seed: (Math.random() * 1e8) | 0,
        table: (Math.random() * scenes.length) | 0,
        core: rand(0.16, 0.71),
        thickness: rand(0.15, 0.95),
        brittle: rand(0.12, 0.91),
        memory: rand(0.12, 0.91),
        tack: rand(0.12, 0.9),
        hint: '试试这次的材质，喜欢就把它保存到作品里',
      }
    if (t) {
      create(id, conf)
      sheet(false)
    } else open(id, conf)
  }
  function keep() {
    const t = live()
    if (!t) return
    const name = t.c.name
    dialog(
      '保存作品',
      `<label class="workName">取个名字<input maxlength="22" id="workName" value="${escape(name)}"></label><p>保存当前形状、配色和碎片位置。作品留在本机，可从配方里的「作品」继续玩。</p><button id="saveWork" class="primary">保存到作品</button>`,
    )
    $('workName').focus()
    $('workName').select()
    $('workName').onkeydown = (e) => {
      if (e.key === 'Enter') $('saveWork').click()
    }
    $('saveWork').onclick = async () => {
      const name = $('workName').value.trim() || t.c.name
      $('saveWork').disabled = true
      const at = Date.now(),
        entry = { uid: 'w' + at, at, name, data: t.save(), cover: capture(stage) }
      entry.data.config.name = name
      const ok = await db.add(entry)
      state.saves.unshift(entry)
      state.loaded = entry.uid
      state.group = 5
      close()
      selectTab(0)
      content.scrollTop = 0
      toast(ok ? '作品已保存在本机' : '本机存储不可用，本次打开期间可恢复')
    }
  }
  $('wQuarter').onclick = () => {
    stage.cancel()
    const t = live()
    if (t) {
      t.quarter = Math.PI / 2
      stage.draw(0.5)
    }
  }
  $('workTab').onclick = () => {
    if (!cls()) open()
    else {
      selectTab(0)
      sheet(true)
    }
  }
  pro.onclick = () => open()
  $('clockTab').onclick = clock
  $('toyTab').onclick = library
  $('idea').onclick = chooseRecipe
  $('stash').onclick = keep
  $('foldPanel').onclick = () => sheet(false)
  $('panelShade').onclick = () => sheet(false)
  $('panelMobile').onclick = () => sheet(true)
  $('wUndo').onclick = () => {
    const t = live()
    if (t.history.visit()) {
      if (state.tab !== 0) selectTab(state.tab, false)
      stats()
    }
  }
  $('wRedo').onclick = () => {
    const t = live()
    if (t.history.visit(false)) {
      if (state.tab !== 0) selectTab(state.tab, false)
      stats()
    }
  }
  $('wGather').onclick = () => {
    live()?.compact()
  }
  $('wReset').onclick = () => {
    const t = live()
    if (t) create(t.c.id, { ...t.c }, null, true)
  }
  $('wScan').onclick = () => focus(true)
  $('showRack').onclick = () => {
    app.classList.toggle('tempRack')
    requestAnimationFrame(deck)
  }
  for (const a of all('#toolScroll button[data-act]'))
    a.onclick = () => {
      equip(a.dataset.act)
      sound.wake()
      sound.play('key', 0, 0.32)
    }
  for (const a of all('#tabKeys button')) a.onclick = () => selectTab(+a.dataset.tab)
  const rack = $('toolScroll')
  rack.onscroll = deck
  $('toolsPrev').onclick = () =>
    rack.scrollBy({ left: -Math.max(200, rack.clientWidth * 0.81), behavior: 'smooth' })
  $('toolsNext').onclick = () =>
    rack.scrollBy({ left: Math.max(200, rack.clientWidth * 0.81), behavior: 'smooth' })
  $('viewport').addEventListener(
    'wheel',
    (e) => {
      const t = live()
      if (!t) return
      e.preventDefault()
      t.zoom(t.spin.scale.x * Math.exp(-e.deltaY * 0.001))
      stats()
    },
    { passive: false },
  )
  window.addEventListener('resize', () => {
    if (cls()) {
      if (innerWidth >= 860 && innerHeight > 545) {
        sheet(false)
        stage.paused = false
        stage.draw(0.2)
      }
      requestAnimationFrame(deck)
    }
  })
  document.addEventListener('keydown', (e) => {
    if (!live() || !$('mask').hidden || e.target.matches('input,select') || e.repeat) return
    if ((e.ctrlKey || e.metaKey) && ['KeyZ', 'KeyY'].includes(e.code)) {
      e.preventDefault()
      ;(e.code === 'KeyY' || e.shiftKey ? $('wRedo') : $('wUndo')).click()
    }
    if (e.ctrlKey || e.metaKey || e.altKey) return
    if (/^Digit[1-9]$/.test(e.code)) equip(actions[+e.code.slice(-1) - 1][0])
  })
  db.all().then((x) => {
    state.saves = x
    if (cls() && state.group === 5 && state.tab === 0) gallery()
  })
  return {
    entry,
    open,
    random: chooseRecipe,
    stats,
    selectTab,
    select: equip,
    is: cls,
    keep,
    enter(id, opts = {}, restore = null) {
      app.classList.add('workshop')
      const current = state.resume
      state.resume = null
      const resume = !id && current
      create(id || state.rec, resume ? current.config : opts, restore || resume)
      if (!live()) return
      selectTab(0)
      requestAnimationFrame(deck)
    },
    leave() {
      const t = live()
      if (t) state.resume = t.save()
      sheet(false)
      stage.paused = false
      app.classList.remove('workshop', 'workSheet', 'tempRack')
    },
    back() {
      if (app.classList.contains('workSheet')) {
        sheet(false)
        return true
      }
      if (app.classList.contains('tempRack')) {
        app.classList.remove('tempRack')
        return true
      }
      return false
    },
    remake() {
      if (live()) $('wReset').click()
    },
    sync(w) {
      request++
      $('clockTab').classList.toggle('on', !w)
      $('workTab').classList.toggle('on', w === entry)
      $('toyTab').classList.toggle('on', !!w && w !== entry)
    },
  }
}
