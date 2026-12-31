import { seeded, clamp } from '../common.js'
import { festival } from './festivals.js'
import { views } from './library.js'

// Local photo slot. Never serialize a picture into settings or a shareable mix.
function photoSlot(mode, file) {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('pomoplay.scenes', 1)
    request.onupgradeneeded = () => request.result.createObjectStore('photos')
    request.onerror = () => reject(request.error)
    request.onsuccess = () => {
      const db = request.result
      const tx = db.transaction('photos', mode === 'read' ? 'readonly' : 'readwrite')
      const store = tx.objectStore('photos')
      const op =
        mode === 'read'
          ? store.get('backdrop')
          : mode === 'remove'
            ? store.delete('backdrop')
            : store.put(file, 'backdrop')
      tx.oncomplete = () => {
        db.close()
        resolve(op.result)
      }
      tx.onabort = () => {
        db.close()
        reject(tx.error)
      }
    }
  })
}
export async function setPhoto(file, notify) {
  if (!file) {
    try {
      await photoSlot('remove')
    } catch {
      notify('本机照片缓存暂时不可用')
    }
    return
  }
  if (
    !['image/jpeg', 'image/webp', 'image/png', 'image/avif'].includes(file.type) ||
    file.size > 16 * 1048576
  )
    throw Error('请选择 16 MB 内的 JPG、PNG、WebP 或 AVIF 照片')
  const url = URL.createObjectURL(file)
  try {
    const image = new Image()
    image.src = url
    await image.decode()
    if (image.naturalWidth * image.naturalHeight > 40000000) throw Error()
  } catch {
    URL.revokeObjectURL(url)
    throw Error('照片打不开或尺寸过大，请换一张试试')
  }
  try {
    await photoSlot('write', { contents: await file.arrayBuffer(), type: file.type })
  } catch {
    notify('此设备无法保存照片，本次仍可使用')
  }
  return photo(url)
}
function photo(src) {
  return { id: 'local', src, name: '我的照片', x: 50 }
}
export async function getPhoto() {
  try {
    const file = await photoSlot('read')
    if (file instanceof Blob) return photo(URL.createObjectURL(file))
    if (
      file?.contents instanceof ArrayBuffer &&
      ['image/jpeg', 'image/png', 'image/webp', 'image/avif'].includes(file.type)
    )
      return photo(URL.createObjectURL(new Blob([file.contents], { type: file.type })))
  } catch {}
}

const random = seeded(5331)
const points = Array.from({ length: 278 }, () => [random(), random(), random(), random(), random() * 6.2832])
function weather(ctx, mode, w, h, t) {
  ctx.clearRect(0, 0, w, h)
  if (!mode) return
  const rain = mode === 'rain',
    snow = mode === 'snow',
    night = mode === 'stars',
    breeze = mode === 'breeze',
    petal = mode === 'petals'
  if (mode === 'mist') {
    for (let i = 0; i < 5; i++) {
      const x = w * (0.12 + i * 0.17 + 0.14 * Math.sin(t * 0.076 + i * 2)),
        y = h * (0.58 + i * 0.046 + 0.031 * Math.sin(i + t * 0.2))
      ctx.save()
      ctx.translate(x, y)
      ctx.scale(w * 0.4, h * 0.148)
      const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, 1)
      grad.addColorStop(0, 'rgba(255,249,240,.156)')
      grad.addColorStop(1, 'rgba(255,249,240,0)')
      ctx.fillStyle = grad
      ctx.fillRect(-1, -1, 2, 2)
      ctx.restore()
    }
    return
  }
  const n = Math.floor(
    clamp((w * h) / 272000, 0.47, 1) * (rain ? 278 : snow ? 155 : night ? 102 : breeze ? 68 : 24),
  )
  const scale = clamp(Math.min(w, h) / 429, 0.68, 1.56)
  for (let j = 0; j < n; j++) {
    const [a, b, z, s, f] = points[j]
    if (night || breeze) {
      const sun = night ? 0 : 0.62
      const y = h * (b * (night ? 0.51 : 0.31) + sun),
        x = w * a
      const shine = 0.5 + 0.5 * Math.cos(t * (1.41 + s * 2.1) + f)
      ctx.fillStyle = 'rgba(255,249,221,' + (0.08 + shine * 0.64 * z) + ')'
      ctx.beginPath()
      ctx.ellipse(
        x,
        y,
        (night ? 0.6 + z : 0.82 + z * 4) * scale,
        (0.41 + 0.71 * z) * scale,
        0,
        0,
        Math.PI * 2,
      )
      ctx.fill()
      if (night && z > 0.86 && shine > 0.78) {
        ctx.fillRect(x - 0.38, y - 3, 0.76, 6)
        ctx.fillRect(x - 3, y - 0.38, 6, 0.76)
      }
      continue
    }
    if (rain) {
      const y = ((b + t * (0.72 + z * 1.01)) % 1) * 1.09 - 0.06
      const x = ((a + 0.061 - y * 0.064) % 1) * w
      ctx.strokeStyle = 'rgba(238,249,255,' + (0.13 + 0.32 * z * z) + ')'
      ctx.lineWidth = (0.63 + z * 0.82) * scale
      ctx.beginPath()
      ctx.moveTo(x, y * h)
      ctx.lineTo(x - 1.8 * z * scale, y * h + scale * (8 + 19 * z))
      ctx.stroke()
      continue
    }
    const y = (((b + t * (0.04 + z * 0.079)) % 1) * 1.16 - 0.08) * h
    const x =
      (((a + t * (petal ? 0.074 : 0.015)) % 1) * 1.12 - 0.06) * w +
      Math.sin(f + t * (0.42 + 0.86 * s)) * scale * 17
    ctx.fillStyle = petal
      ? j % 2
        ? '#ffeedcb8'
        : '#ffb59fce'
      : 'rgba(255,252,244,' + (0.35 + 0.58 * s) + ')'
    const r = scale * (0.59 + 1.86 * z) * (petal ? 2.36 : 1)
    ctx.beginPath()
    ctx.ellipse(
      x,
      y,
      r,
      petal ? r * (0.15 + Math.abs(Math.cos(f + t)) * 0.34) : r,
      petal ? f + t * 0.62 : 0,
      0,
      Math.PI * 2,
    )
    ctx.fill()
  }
}

export class Landscape {
  constructor({ prefs, stage, scene, app }) {
    this.stage = stage
    this.prefs = prefs
    this.scene = scene
    this.app = app
    this.options = prefs.landscape = {
      id: 'dawn',
      toys: true,
      weather: true,
      blur: 2.6,
      dim: 0.04,
      rotate: 0,
      ...prefs.landscape,
    }
    if (!prefs.depthVersion) {
      if (this.options.blur === 0) this.options.blur = 2.6
      prefs.depthVersion = 1
    }
    const layer = (this.layer = document.createElement('div'))
    layer.id = 'backgroundView'
    layer.setAttribute('aria-hidden', 'true')
    scene.prepend(layer)
    layer.innerHTML = '<div id="viewImage"></div><canvas id="weather"></canvas><div id="viewShade"></div>'
    this.holder = layer.firstElementChild
    this.canvas = layer.children[1]
    this.ctx = this.canvas.getContext('2d')
    this.watcher = new ResizeObserver(() => this.resize())
    this.watcher.observe(scene)
    this.watcher.observe(stage.host)
    this.inSight = true
    this.reduced = matchMedia('(prefers-reduced-motion:reduce)')
    this.reduced.addEventListener?.('change', () => this.refresh())
    if (typeof IntersectionObserver !== 'undefined') {
      this.visible = new IntersectionObserver((entries) => {
        this.inSight = entries[0].isIntersecting
        this.animate()
      })
      this.visible.observe(layer)
    }
    document.addEventListener('visibilitychange', () => this.animate())
  }
  get current() {
    const id = this.preview || this.options.id
    return (id === 'local' ? this.local : views.find((i) => i.id === id)) || views[0]
  }
  assign(f) {
    if (this.local?.src) URL.revokeObjectURL(this.local.src)
    this.local = f
  }
  swap(view, enabled) {
    const old = this.photo
    const el = document.createElement('div')
    el.className = 'land'
    if (enabled && view.src) {
      for (let i = 0; i < (view.edge ? 2 : 1); i++) {
        const wrap = document.createElement('div')
        const img = new Image()
        img.alt = ''
        img.draggable = false
        img.src = view.src
        wrap.append(img)
        el.append(wrap)
      }
    } else if (enabled) el.style.background = view.fill
    this.holder.append(el)
    this.photo = el
    this.stage.sceneImage = el.querySelector('img')
    this.stage.rig?.setWindow(this.stage.sceneImage, view)
    if (!old) return
    if (!this.prefs.gentle && !this.reduced.matches && enabled && el.animate)
      el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 460, easing: 'ease-out' })
    setTimeout(() => old.remove(), 480)
  }
  refresh() {
    const v = this.current,
      o = this.options
    const display = !this.app.classList.contains('playing') || o.toys || this.stage.toy?.windowView
    const enabled = !!display
    const hasPhoto = !!(enabled && v.src)
    const visible = enabled && (v.id !== 'paper' || !this.app.classList.contains('playing'))
    this.stage.scenery = visible && v.id !== 'paper'
    this.stage.backdrop = v
    this.layer.hidden = !visible
    this.scene.classList.toggle('photoView', hasPhoto)
    this.scene.classList.toggle('lowLight', enabled && (v.dark || hasPhoto))
    this.scene.classList.toggle('scenic', this.stage.scenery)
    this.scene.classList.toggle('throughGlass', !!this.stage.toy?.windowView)
    this.scene.style.setProperty('--shade', o.dim)
    this.holder.style.filter = o.blur > 0 && hasPhoto ? 'blur(' + o.blur + 'px)' : ''
    this.holder.style.transform = o.blur > 0 && hasPhoto ? 'scale(1.07)' : ''
    const key = visible ? v.id + ':' + (v.id === 'local' ? v.src : '') : '-'
    if (key !== this.key) {
      this.key = key
      this.swap(v, visible)
    }
    const allowed =
      visible && o.weather && !this.prefs.gentle && !this.reduced.matches && !this.stage.toy?.windowView
    this.motif = (allowed && this.stage.festival) || ''
    this.animation = allowed && hasPhoto ? v.weather : null
    this.resize()
    this.stage.draw(0.34)
  }
  resize() {
    const v = this.current
    if (!this.photo || this.layer.hidden) {
      this.animate()
      return
    }
    const w = this.scene.clientWidth,
      h = this.scene.clientHeight
    const wide = matchMedia('(max-height:545px) and (orientation:landscape)').matches
    const app = this.app,
      playing = app.classList.contains('playing')
    const edge = app.classList.contains('vista')
      ? 1
      : app.classList.contains('workshop')
        ? 0.245
        : playing
          ? 0.347
          : wide
            ? 0.655
            : 0.485
    let height = h * edge
    const top = this.photo.children[0],
      bottom = this.photo.children[1]
    if (v.src && top) {
      if (!bottom || edge === 1 || this.stage.toy?.windowView) {
        top.style.cssText = 'inset:0'
        top.firstElementChild.style.cssText =
          'width:100%;height:100%;object-fit:cover;object-position:' + v.x + '% 12%'
        if (bottom) bottom.hidden = true
        height = h
      } else {
        bottom.hidden = false
        height = Math.round(height)
        const a = height / v.edge,
          b = (h - height) / (1 - v.edge)
        // The same photograph has a shared horizon. Keep that edge aligned
        // with the tabletop as the available height changes on narrow screens.
        const width = Math.max(w, a * 1.5, Math.min(h * 1.43, w * 1.92))
        const x = -(width - w) * v.x * 0.01
        const base = 'position:absolute;left:' + x + 'px;width:' + width + 'px;'
        top.style.cssText = 'left:0;right:0;top:0;height:' + height + 'px;'
        top.firstElementChild.style.cssText = base + 'top:0;height:' + a + 'px;'
        bottom.style.cssText = 'left:0;right:0;bottom:0;height:' + (h - height + 1) + 'px;'
        bottom.firstElementChild.style.cssText = base + 'bottom:0;height:' + b + 'px;'
      }
    }
    this.stage.rig?.layout()
    const scale = Math.min(1.32, devicePixelRatio || 1, 1040 / Math.max(w, height, 1))
    this.canvas.style.height = height + 'px'
    this.canvas.width = Math.max(1, Math.round(w * scale))
    this.canvas.height = Math.max(1, Math.round(height * scale))
    this.animate()
  }
  animate() {
    clearTimeout(this.next)
    cancelAnimationFrame(this.frame)
    const on = !!(
      this.ctx &&
      (this.animation || this.motif) &&
      !this.layer.hidden &&
      !document.hidden &&
      this.inSight &&
      this.canvas.width > 1
    )
    this.canvas.hidden = !on
    if (!on) return
    const draw = (now) => {
      if (!this.app.classList.contains('hideWeather')) {
        const { width: w, height: h } = this.canvas
        const mood = ['snow', 'sakura', 'lantern', 'fortune', 'pumpkin'].includes(this.motif)
          ? null
          : this.animation
        weather(this.ctx, mood, w, h, now * 0.001)
        festival(this.ctx, this.motif, w, h, now * 0.001)
      }
      this.next = setTimeout(
        () => {
          this.frame = requestAnimationFrame(draw)
        },
        this.prefs.quality === 1 ? 82 : 39,
      )
    }
    this.frame = requestAnimationFrame(draw)
  }
}
