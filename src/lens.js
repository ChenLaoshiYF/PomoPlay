// The controls float above the scene. Only their rim follows a finger,
// so the hit boxes stay still and no part of the canvas needs to be copied.
export function mountLenses(scene, stage, prefs) {
  const controls = [...scene.querySelectorAll('#modes, .pocket, #quickOps')]
  const still = matchMedia('(prefers-reduced-motion: reduce)')
  const solid = matchMedia(
    '(prefers-reduced-transparency: reduce), (prefers-contrast: more), (forced-colors: active)',
  )
  let active,
    frame = 0,
    x,
    y,
    quiet
  function clear() {
    cancelAnimationFrame(frame)
    frame = 0
    if (!active) return
    active.style.removeProperty('--light-x')
    active.style.removeProperty('--light-y')
    active = null
  }
  function update() {
    clear()
    const flat = !stage.renderer || stage.lost || prefs.quality === 1 || solid.matches
    quiet = flat || prefs.gentle || still.matches
    for (const group of controls) {
      group.classList.add('lens')
      group.classList.toggle('solidLens', !!flat)
      group.classList.toggle('stillLens', !!quiet)
    }
  }
  function illuminate() {
    frame = 0
    const b = active.getBoundingClientRect()
    if (x < b.left || x > b.right || y < b.top || y > b.bottom || !b.width) return clear()
    active.style.setProperty('--light-x', Math.round(x - b.left) + 'px')
    active.style.setProperty('--light-y', Math.round(y - b.top) + 'px')
  }
  function point(e) {
    if (quiet || !e.isPrimary) return
    if (active !== e.currentTarget) clear()
    active = e.currentTarget
    x = e.clientX
    y = e.clientY
    if (!frame) frame = requestAnimationFrame(illuminate)
  }
  for (const c of controls) {
    for (const name of ['pointerdown', 'pointermove']) c.addEventListener(name, point, { passive: true })
    for (const name of ['pointerleave', 'pointercancel', 'lostpointercapture', 'pointerup'])
      c.addEventListener(name, (e) => {
        if (e.isPrimary && c === active) clear()
      })
  }
  for (const mq of [still, solid]) {
    if (mq.addEventListener) mq.addEventListener('change', update)
    else mq.addListener(update)
  }
  for (const name of ['webglcontextlost', 'webglcontextrestored']) stage.gpu.addEventListener(name, update)
  window.addEventListener('blur', clear)
  window.addEventListener('resize', clear)
  document.addEventListener('visibilitychange', clear)
  update()
  return update
}
