// This preview has no persistence, hardware permissions, audio or tracking.
// Its stage, elastic lattice, dials and perspective shadows come from the app.
import { Stage } from './stage.js'
import { Clock } from './clock.js'
import { soft } from './soft.js'
import { Travel, display } from './travels/index.js'
const $ = (id) => document.getElementById(id)
const reduce = matchMedia('(prefers-reduced-motion: reduce)')
const host = $('stage')
const sound = { wake() {}, play() {}, buzz() {}, contact() {}, prime() {} }
let minutes = 25
const timer = {
  get remaining() {
    return minutes * 60000
  },
  get length() {
    return minutes * 60000
  },
  s: { mode: 0, dur: [25, 5, 15] },
  progress: 0,
  running: false,
}
const oneTrip = {
  get progress() {
    return reduce.matches ? 0.32 : (performance.now() / 44000 + 0.32) % 1
  },
  running: true,
  get remaining() {
    return 1020000
  },
  length: 1500000,
  s: { mode: 0 },
}
const prefs = { gentle: reduce.matches, softness: 1, speed: 1, quality: 0 }
const animate = (el, from) => {
  if (!prefs.gentle)
    el.animate?.([from, { opacity: 1, transform: 'none' }], {
      duration: 355,
      easing: 'cubic-bezier(.18,.8,.2,1)',
    })
}
reduce.addEventListener?.('change', () => {
  prefs.gentle = reduce.matches
})
function change(n) {
  minutes = Math.min(120, Math.max(1, n))
  timer.s.dur[0] = minutes
  $('dialValue').textContent = String(minutes).padStart(2, '0') + ':00'
}
const tips = [
  ['左右转动表盘，试试回弹', '番茄钟，拖动或用左右方向键调节演示分钟数'],
  ['按住小猫，往两边轻轻拉', '麻薯小猫，拖动揉捏或按空格转动 90 度'],
  ['拖一拖，看看鎏金小兔', '玉兔望月，拖动或用左右方向键调节演示分钟数'],
  ['拨一下雪景，让火车转起来', '林间小火车，可左右拨动或按空格旋转'],
]
function setup() {
  const stage = new Stage(host, sound, prefs)
  const buttons = [...document.querySelectorAll('[data-piece]')]
  let shown = 0
  function choose(index) {
    shown = index
    stage.skin = index === 2 ? 14 : 0
    stage.start(
      index === 1
        ? soft('cat')
        : index === 3
          ? (e) => Travel(e, oneTrip, display('train'))
          : (e) => Clock(e, timer, change),
    )
    $('preview').dataset.chosen = String(index)
    $('dialValue').hidden = index % 2 === 1
    $('tryHint').textContent = tips[index][0]
    host.setAttribute('aria-label', tips[index][1])
    buttons.forEach((b, i) => b.setAttribute('aria-pressed', String(i === index)))
    animate(stage.canvas, { transform: 'translateY(12px) scale(.94)', opacity: 0.53 })
  }
  host.onkeydown = (e) => {
    if ((shown === 0 || shown === 2) && ['ArrowLeft', 'ArrowRight', 'Home'].includes(e.key)) {
      e.preventDefault()
      change(e.key === 'Home' ? 25 : minutes + (e.key === 'ArrowLeft' ? -1 : 1))
      stage.draw(0.8)
    } else if (e.code === 'Space' && shown % 2 === 1) {
      e.preventDefault()
      if (e.repeat) return
      if (shown === 1) stage.toy.rotate(1)
      else {
        const p = { id: 0, x: 0, y: 0, ox: 0, oy: 0 }
        stage.toy.down(p)
        stage.toy.up(p, false)
      }
    }
  }
  buttons.forEach((b, i) => (b.onclick = () => choose(i)))
  choose(0)
  $('stagePlaceholder').hidden = true
  $('pieceBar').hidden = false
  $('hintBar').hidden = false
  host.tabIndex = 0
  if ('IntersectionObserver' in window)
    new IntersectionObserver(([entry]) => {
      stage.paused = !entry.isIntersecting
      if (stage.paused) stage.cancel()
      else stage.draw(0.7)
    }).observe(host)
}
try {
  setup()
} catch (err) {
  host.hidden = true
  $('stagePlaceholder').hidden = false
  console.warn('Preview unavailable', err.name)
}

// Re-render the two off-axis views on the real panel rectangles. The
// projection point used by the CSS perspective and the renderer is shared.
function foldedDisplay(phone) {
  const surface = document.createElement('div')
  surface.className = 'probe'
  phone.append(surface)
  const stage = new Stage(surface, sound, { ...prefs, quality: 1.5 })
  stage.paused = true
  stage.fold = { axis: 'y', angle: 110, z: 10, x: 0, y: 0, lift: 1.38, size: 1.02 }
  stage.skin = 0
  stage.start((e) =>
    Clock(e, { ...timer, length: 1500000, remaining: 1500000, s: { mode: 0, dur: [25, 5, 15] } }, () => {}),
  )
  const parts = ['.upper', '.lower'].map((k) => {
    const canvas = document.createElement('canvas')
    phone.querySelector(k).append(canvas)
    return canvas
  })
  let requested = false
  function paint() {
    requested = false
    stage.hingeAngle = stage.fold.angle = Number($('tilt').value)
    stage.size(surface.clientWidth, surface.clientHeight)
    stage.render(1 / 60)
    const src = stage.canvas,
      w = src.width,
      h = Math.floor(src.height / 2)
    phone.style.setProperty('--look', (stage.fold.z + stage.fold.lift) * stage.u + 'px')
    for (const [i, target] of parts.entries()) {
      if (target.width !== w || target.height !== h) {
        target.width = w
        target.height = h
      }
      const ctx = target.getContext('2d')
      ctx.clearRect(0, 0, w, h)
      ctx.drawImage(src, 0, h * i, w, h, 0, 0, w, h)
    }
    phone.classList.add('live')
  }
  function schedule() {
    if (requested) return
    requested = true
    requestAnimationFrame(paint)
  }
  $('tilt').addEventListener('input', schedule)
  new ResizeObserver(schedule).observe(surface)
  schedule()
}
const phone = document.querySelector('.paperPhone')
if ('IntersectionObserver' in window) {
  const look = new IntersectionObserver(
    ([entry]) => {
      if (!entry.isIntersecting) return
      look.disconnect()
      try {
        foldedDisplay(phone)
      } catch (err) {
        console.warn('Showing the static folding example', err.name)
      }
    },
    { rootMargin: '300px' },
  )
  look.observe(phone)
}
