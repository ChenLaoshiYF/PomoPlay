// A soft selection capsule and a small satellite are composited together,
// leaving the labels and native button hit areas stationary.
export function drops(prefs) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const quiet = () => prefs.gentle || reduced.matches || prefs.quality === 1
  const rail = document.getElementById('modes')
  const water = document.createElement('span')
  water.className = 'droplet'
  water.setAttribute('aria-hidden', 'true')
  water.innerHTML = `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs><filter id="pomoLiquid" color-interpolation-filters="sRGB" x="-25%" y="-60%" width="150%" height="220%"><feGaussianBlur stdDeviation="3.1"/><feColorMatrix values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 24 -10"/></filter></defs></svg><i></i><b></b>`
  rail.append(water)
  const hit = rail.querySelectorAll('button')
  const fill = water.querySelector('i'),
    tail = water.querySelector('b')
  let x = 0,
    v = 0,
    to = 0,
    last = 0,
    frame = 0,
    drag = null,
    swallow = false
  function draw() {
    const stretch = Math.min(0.35, Math.abs(v) * 0.026)
    fill.style.transform = `translateX(${x * 100}%) scale(${1 + stretch},${1 - stretch * 0.42})`
    tail.style.transform = `translateX(${(x - Math.max(-0.56, Math.min(0.56, v * 0.056))) * 100}%) scale(.61,.8)`
  }
  function spring(now) {
    frame = 0
    const dt = Math.min(0.036, (now - last) * 0.001 || 0.016)
    last = now
    const n = Math.ceil(dt * 120)
    for (let i = 0; i < n; i++) {
      v += (((to - x) * 480 - v * 34) * dt) / n
      x += (v * dt) / n
    }
    if (Math.abs(x - to) + Math.abs(v) < 0.003 || quiet()) {
      x = to
      v = 0
    } else frame = requestAnimationFrame(spring)
    draw()
  }
  function aim(t) {
    to = t
    if (quiet()) {
      x = t
      v = 0
      draw()
      return
    }
    if (!frame) {
      last = performance.now()
      frame = requestAnimationFrame(spring)
    }
  }
  const sync = () =>
    aim(
      Math.max(
        0,
        [...hit].findIndex((el) => el.classList.contains('on')),
      ),
    )
  rail.classList.add('hasDrops')
  new MutationObserver(() => {
    if (!drag) sync()
  }).observe(rail, { attributes: true, subtree: true, attributeFilter: ['class'] })
  sync()
  rail.addEventListener('pointerdown', (e) => {
    const b = e.target.closest('button')
    if (!e.isPrimary || e.button !== 0 || !b) return
    swallow = false
    drag = { id: e.pointerId, x: e.clientX, button: b, sliding: false }
  })
  rail.addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.id) return
    if (!drag.sliding && Math.abs(e.clientX - drag.x) < 6) return
    if (!drag.sliding) {
      drag.sliding = true
      drag.button.setPointerCapture(e.pointerId)
    }
    const b = rail.getBoundingClientRect()
    aim(Math.max(0, Math.min(2, ((e.clientX - b.left - 4) / (b.width - 8)) * 3 - 0.5)))
  })
  function end(e) {
    if (!drag || drag.id !== e.pointerId) return
    const slide = drag.sliding
    drag = null
    if (slide && e.type === 'pointerup') {
      const idx = Math.round(to)
      hit[idx].click()
      swallow = true
      setTimeout(() => (swallow = false), 260)
    }
    sync()
  }
  for (const name of ['pointerup', 'pointercancel', 'lostpointercapture']) rail.addEventListener(name, end)
  rail.addEventListener(
    'click',
    (e) => {
      if (swallow && e.isTrusted && e.detail) {
        e.stopImmediatePropagation()
        swallow = false
      }
    },
    true,
  )
  window.addEventListener('blur', () => {
    drag = null
    sync()
  })
  const selector =
    '#play,#restart,#skip,#foldToggle,#foldReset,#foldNext,.hot,.roundBtn,.psheet .foot [type=submit],.skinTile,#mainNav button,.go,#deskEntry,#turnSoft'
  let lastButton = null
  function release() {
    if (!lastButton) return
    lastButton.style.removeProperty('--drift-x')
    lastButton.style.removeProperty('--drift-y')
    lastButton.classList.remove('magnetic')
    lastButton = null
  }
  function point(e) {
    const b = e.target.closest?.(selector)
    if (lastButton !== b) release()
    if (!b || quiet() || !e.isPrimary) return
    const box = b.getBoundingClientRect()
    const u = Math.min(1, Math.max(-1, ((e.clientX - box.left) / box.width) * 2 - 1))
    const w = Math.min(1, Math.max(-1, ((e.clientY - box.top) / box.height) * 2 - 1))
    b.style.setProperty('--drift-x', u * 3.2 + 'px')
    b.style.setProperty('--drift-y', w * 2.8 + 'px')
    b.classList.add('magnetic')
    lastButton = b
  }
  for (const name of ['pointerdown', 'pointermove']) document.addEventListener(name, point, { passive: true })
  for (const name of ['pointerup', 'pointercancel', 'blur', 'scroll'])
    window.addEventListener(name, release, true)
  document.addEventListener('pointerout', (e) => {
    if (lastButton && !lastButton.contains(e.relatedTarget)) release()
  })
}
