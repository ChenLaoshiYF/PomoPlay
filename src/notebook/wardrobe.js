import { Check, RotateCcw, Eye, SunMoon, Image, Palette } from 'lucide'
import { bind } from '../actions.js'
import { themeAt, themeFor, skins } from '../skins.js'
import { pin } from '../enamel.js'
import { icon, check, esc } from './ui.js'
import style from './wardrobe.css'

export function wardrobe({ book, stage, prefs, world, host, notify }) {
  const root = document.documentElement
  const system = matchMedia('(prefers-color-scheme:dark)')
  let preview = null,
    prior = -1,
    previewScene = null,
    previewMotion = null,
    peekTimer = 0
  document.head.appendChild(document.createElement('style')).textContent = style
  function paint(id) {
    const t = themeAt(id)
    if (t.id === prior) return
    prior = t.id
    root.dataset.pomoSkin = t.id
    root.dataset.night = t.dark ? 'yes' : 'no'
    root.style.colorScheme = t.dark ? 'dark' : 'light'
    const props = {
      ink: t.ink,
      paperhome: t.paper,
      bg: t.paper,
      soft: t.soft,
      jam: t.jam,
      jamwash: t.wash,
      accent: t.jam,
      ring: t.ink + '24',
      line: t.ink + (t.dark ? '32' : '22'),
      mute: t.ink + 'bb',
      muted: t.ink + 'bf',
      pale: t.ink + 'c0',
      card: t.dark ? t.soft : '#fffefa',
      tint: t.upper,
      glaze: t.glaze,
      metal: t.rim,
      hotBase: t.base,
      skinShadow: t.dark ? '#0000003d' : t.base + '18',
      sticky: t.dark ? t.soft : t.wash,
    }
    Object.entries(props).forEach(([key, v]) => root.style.setProperty('--' + key, v))
    root.style.setProperty(
      '--stamp',
      'url("data:image/svg+xml,' +
        encodeURIComponent(pin(t).replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" ')) +
        '")',
    )
    document.querySelector('meta[name=theme-color]').content = t.paper
    stage.skin = t.id
    stage.draw(0.48)
    const logo = document.getElementById('logo')
    if (logo) {
      logo.querySelector('.skinPin')?.remove()
      if (t.id) logo.insertAdjacentHTML('beforeend', pin(t))
    }
  }
  function sync() {
    const t = themeAt(preview ?? themeFor(book.db, system.matches))
    paint(t.id)
    const motif = t.limited && (previewMotion ?? book.db.ornaments) !== false ? t.motif : ''
    const land = world.land
    if (land.preview !== previewScene || stage.festival !== motif) {
      stage.festival = motif
      land.preview = previewScene
      land.refresh()
      world.sync()
    }
  }
  system.addEventListener?.('change', () => {
    const last = themeAt(prior)
    sync()
    if (
      preview == null &&
      book.db.matchScene &&
      book.db.night &&
      world.land.options.id === last.scene &&
      prior !== last.id
    )
      world.scene(themeAt(prior).scene)
  })
  book.subscribe(sync)
  sync()
  function show() {
    const db = book.db
    let choice = db.skin
    const card = (
      t,
    ) => `<button type="button" class="skinTile" data-skin="${t.id}" style="--p:${t.paper};--fg:${t.ink};--s:${t.soft};--c:${t.upper};--g:${t.glaze};--b:${t.base};--r:${t.rim};--inkpin:${t.print}" aria-pressed="${choice === t.id}" aria-label="${t.name}，${t.story}">
    <span class="pinCase">${pin(t)}<i></i><i></i></span><span class="skinCaption"><b>${t.name}</b><i></i></span>
    <span class="skinCheck">${icon(Check)}</span>
  </button>`
    const form = host.show(
      '外观与皮肤',
      `<div class="themePreview"><div id="sampleName" aria-live="polite"></div>
     <button type="button" id="peekSkin">${icon(Eye)}按住预览</button></div>
     <div class="themeOptions">${check('withScene', '搭配风景', db.matchScene !== false)}${check('ornaments', '限定动效', db.ornaments !== false)}${check('night', '跟随系统深色', !!db.night)}</div>
     <div class="skinTabs"><button type="button" data-skins="all">全部 18</button><button type="button" data-skins="classic">常驻 8</button><button type="button" data-skins="limited">限定 10</button></div>
     <div class="swatchGrid">${skins.map(card).join('')}</div>
     <button type="button" id="defaultSkin">${icon(RotateCcw)}恢复番茄奶油</button>
     <small class="help">浅色皮肤可跟随系统切到「深夜航线」。限定款全年可选，关闭风景动态效果或开启减缓动态后，限定动效也会暂停。</small>`,
      (d) => {
        const actual = themeFor({ skin: choice, night: !!d.night }, system.matches)
        preview = previewScene = previewMotion = null
        book.edit(
          (saved) => {
            saved.skin = choice
            saved.night = !!d.night
            saved.matchScene = !!d.withScene
            saved.ornaments = !!d.ornaments
          },
          ['skin', 'night', 'matchScene', 'ornaments'],
        )
        if (d.withScene) world.scene(themeAt(actual).scene)
        sync()
        notify('已换成「' + themeAt(actual).name + '」')
      },
      '用这套',
      {
        cls: 'wardrobe',
        transient: true,
        cleanup() {
          clearTimeout(peekTimer)
          preview = previewScene = previewMotion = null
          sync()
          root.classList.remove('skinPeeking')
        },
      },
    )
    if (!form) return
    const picker = form.querySelector('.fields'),
      tabs = [...form.querySelectorAll('[data-skins]')],
      cards = [...form.querySelectorAll('[data-skin]')]
    function choose(id) {
      choice = id
      preview = themeFor({ skin: choice, night: form.elements.night.checked }, system.matches)
      const t = themeAt(preview)
      previewScene = form.elements.withScene.checked ? t.scene : null
      previewMotion = form.elements.ornaments.checked
      for (const b of cards) b.setAttribute('aria-pressed', String(+b.dataset.skin === id))
      const name = form.querySelector('#sampleName')
      name.innerHTML =
        '<b>' +
        esc(themeAt(choice).name) +
        '</b><small>' +
        (preview === choice ? esc(t.story) : '系统深色 · 预览深夜航线') +
        '</small>'
      sync()
    }
    function filter(key) {
      for (const b of tabs) b.setAttribute('aria-pressed', String(b.dataset.skins === key))
      for (const c of cards)
        c.hidden = key !== 'all' && themeAt(+c.dataset.skin).limited !== (key === 'limited')
      picker.scrollTop = 0
    }
    const peek = form.querySelector('#peekSkin')
    for (const c of cards) bind(c, () => choose(+c.dataset.skin))
    for (const k of ['night', 'withScene', 'ornaments']) form.elements[k].onchange = () => choose(choice)
    for (const b of tabs) bind(b, () => filter(b.dataset.skins))
    bind(form.querySelector('#defaultSkin'), () => {
      form.elements.night.checked = false
      form.elements.withScene.checked = true
      form.elements.ornaments.checked = true
      choose(0)
      filter('all')
    })
    let heldAt = 0,
      suppress = false
    const lift = () => {
      clearTimeout(peekTimer)
      root.classList.remove('skinPeeking')
    }
    const hold = () => {
      lift()
      heldAt = performance.now()
      suppress = false
      root.classList.add('skinPeeking')
    }
    const release = () => {
      if (!heldAt) return
      suppress = performance.now() - heldAt > 240
      heldAt = 0
      lift()
    }
    peek.onpointerdown = (e) => {
      if (e.isPrimary && e.button === 0) {
        peek.setPointerCapture(e.pointerId)
        hold()
      }
    }
    peek.onpointerup = release
    peek.onlostpointercapture = () => {
      if (heldAt) release()
    }
    peek.onpointercancel = peek.onblur = () => {
      heldAt = 0
      lift()
    }
    peek.onkeydown = (e) => {
      if (!e.repeat && (e.code === 'Space' || e.key === 'Enter')) {
        e.preventDefault()
        hold()
      }
    }
    peek.onkeyup = (e) => {
      if (e.code === 'Space' || e.key === 'Enter') {
        e.preventDefault()
        release()
        if (!suppress) peek.click()
      }
    }
    bind(
      peek,
      () => {
        if (suppress) {
          suppress = false
          return
        }
        if (root.classList.contains('skinPeeking')) {
          lift()
          return
        }
        root.classList.add('skinPeeking')
        peekTimer = setTimeout(lift, 1650)
      },
      '按住预览，轻点可预览片刻',
    )
    filter('all')
    choose(choice)
  }
  return { show, sync }
}
