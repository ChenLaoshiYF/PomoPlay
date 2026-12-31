import { drawCrease, creaseScale, creaseContact } from './crease.js'
import { T, dispose } from './graphics.js'
import { LightRig } from './lighting.js'
import { Software } from './software.js'
import { clamp } from './common.js'
export class Stage {
  constructor(host, sound, prefs) {
    this.host = host
    this.sound = sound
    this.prefs = prefs
    this.hands = new Map()
    this.scene = new T.Scene()
    this.cam = new T.OrthographicCamera(-2, 2, 2, -2, 0.01, 40)
    this.cam.position.z = 8
    this.picker = new T.Raycaster()
    this.gpu = document.createElement('canvas')
    try {
      this.renderer = new T.WebGLRenderer({
        canvas: this.gpu,
        alpha: true,
        antialias: true,
        powerPreference: 'high-performance',
        preserveDrawingBuffer: true,
      })
      this.renderer.setClearColor(0, 0)
      this.renderer.outputColorSpace = T.SRGBColorSpace
    } catch {
      this.renderer = null
    }
    this.cpu = document.createElement('canvas')
    this.c = this.cpu.getContext('2d', { alpha: true })
    if (!this.renderer) this.software = new Software(this.c)
    else this.rig = new LightRig(this)
    host.append(this.gpu, this.cpu)
    this.gpu.addEventListener('webglcontextlost', (e) => {
      e.preventDefault()
      this.lost = true
    })
    this.gpu.addEventListener('webglcontextrestored', () => {
      this.lost = false
      this.checkFoldBuffer = true
      this.draw(2)
    })
    this.resize = () => {
      const b = host.getBoundingClientRect()
      this.size(b.width, b.height)
    }
    this.observer = new ResizeObserver(this.resize)
    this.observer.observe(host)
    this.resize()
    for (const name of ['pointerdown', 'pointermove', 'pointerup', 'pointercancel', 'lostpointercapture'])
      host.addEventListener(name, (e) => this.pointer(e))
    document.addEventListener('visibilitychange', () => {
      this.last = 0
      if (document.hidden) this.cancel()
      else this.draw(1)
    })
    window.addEventListener('blur', () => this.cancel())
    this.last = 0
    this.active = 0
    this.dt = 0
    this.frames = 0
  }
  size(w, h) {
    if (w <= 1 || h <= 1) return
    this.w = w
    this.h = h
    const scale = this.prefs.quality || Math.min(devicePixelRatio || 1, 1.95, Math.sqrt(1800000 / (w * h)))
    this.dpr = scale
    const s = this.span || 2.72
    this.u = Math.min(w, h) / s
    if (this.fold) this.u = creaseScale(w, h, this.fold)
    this.halfW = w / this.u / 2
    this.halfH = h / this.u / 2
    this.cam.left = -this.halfW
    this.cam.right = this.halfW
    this.cam.top = this.halfH
    this.cam.bottom = -this.halfH
    this.cam.updateProjectionMatrix()
    this.cam.updateMatrixWorld()
    const width = Math.round(w * scale),
      height = Math.round(h * scale)
    if (this.gpu.width !== width || this.gpu.height !== height) {
      this.renderer?.setSize(width, height, false)
      this.checkFoldBuffer = true
    }
    if (this.cpu.width !== width) this.cpu.width = width
    if (this.cpu.height !== height) this.cpu.height = height
    this.toy?.resize?.()
    this.rig?.layout()
    this.draw(0.45)
  }
  start(factory, variant = 0) {
    this.cancel()
    this.toy?.destroy?.()
    while (this.scene.children.length) dispose(this.scene.children[0])
    this.root = new T.Group()
    this.scene.add(this.root)
    this.variant = variant
    this.last = 0
    this.toy = null
    this.span = 2.72
    this.toy = factory(this, variant)
    this.span = this.toy.span || 2.72
    this.gpu.hidden = !!this.toy.paint || !this.renderer
    this.cpu.hidden = !this.gpu.hidden
    this.resize()
    this.render(1 / 60)
    this.draw(0.52)
  }
  get canvas() {
    return this.toy?.paint || !this.renderer ? this.cpu : this.gpu
  }
  hit(p, targets) {
    this.picker.setFromCamera({ x: p.x / this.halfW, y: p.y / this.halfH }, this.cam)
    this.scene.updateMatrixWorld(true)
    return this.picker.intersectObjects(targets, true)[0]
  }
  contactWidth(ev) {
    if (ev.pointerType === 'pen') return 0.74
    if (ev.pointerType !== 'touch' || !(ev.width > 2 && ev.height > 2)) return 1
    return clamp(0.75 + Math.sqrt(ev.width * ev.height) / 65, 0.82, 1.42)
  }
  contactAspect(ev) {
    if (ev.pointerType !== 'touch' || !(ev.width > 2 && ev.height > 2)) return 1
    return clamp(ev.width / ev.height, 0.64, 1 / 0.64)
  }
  pointer(e) {
    if (!this.toy || (e.button > 0 && e.type === 'pointerdown')) return
    const b = this.host.getBoundingClientRect()
    let x = (e.clientX - b.left - b.width / 2) / this.u,
      y = (b.height / 2 - e.clientY + b.top) / this.u
    if (this.fold) ({ x, y } = creaseContact(x, y, this.fold))
    let p = this.hands.get(e.pointerId)
    const now = performance.now()
    if (e.type === 'pointerdown') {
      if (this.hands.size >= 6) return
      e.preventDefault()
      this.sound.wake()
      this.host.setPointerCapture(e.pointerId)
      p = {
        id: e.pointerId,
        start: now,
        time: now,
        ox: x,
        oy: y,
        x,
        y,
        px: x,
        py: y,
        vx: 0,
        vy: 0,
        pen: e.pointerType === 'pen',
        pressure: e.pressure || 0.5,
      }
      p.contactWidth = this.contactWidth(e)
      p.contactAspect = this.contactAspect(e)
      this.hands.set(p.id, p)
      if (this.hands.size === 1) this.onContact?.(true)
      this.toy.down?.(p)
    } else if (p) {
      const dt = clamp((now - p.time) * 0.001, 0.008, 0.1)
      p.px = p.x
      p.py = p.y
      p.x = x
      p.y = y
      p.time = now
      if (e.type === 'pointermove') {
        p.contactWidth = this.contactWidth(e)
        p.contactAspect = this.contactAspect(e)
      }
      p.pressure = e.pressure || 0.5
      if (e.type === 'pointermove') {
        p.vx = clamp((x - p.px) / dt, -20, 20)
        p.vy = clamp((y - p.py) / dt, -20, 20)
        this.toy.move?.(p)
      } else {
        this.hands.delete(p.id)
        this.toy.up?.(p, e.type !== 'pointerup')
        if (!this.hands.size) this.onContact?.(false)
      }
    } else return
    this.draw(0.65)
  }
  cancel() {
    if (this.hands.size) this.onContact?.(false)
    for (const p of this.hands.values()) {
      this.hands.delete(p.id)
      this.toy?.up?.(p, true)
    }
    this.draw(0.4)
  }
  draw(seconds = 0.22) {
    this.active = Math.max(this.active || 0, seconds)
    if (!this.queued && !document.hidden) {
      this.queued = true
      requestAnimationFrame((t) => this.loop(t))
    }
  }
  loop(t) {
    this.queued = false
    if (!this.toy || document.hidden || this.lost || this.paused) {
      this.last = 0
      return
    }
    // Keep full input cadence while touching. A running miniature moves
    // slowly between touches, so cap its idle frame rate independently of
    // the timer. Ground truth for progress is the stored deadline.
    if (this.last && this.toy.design && !this.hands.size) {
      const maxFps = this.prefs.quality === 1 ? 20 : this.prefs.quality === 2 ? 60 : 30
      if (t - this.last < 1000 / maxFps - 1) {
        this.draw(0)
        return
      }
    }
    const dt = this.last ? clamp((t - this.last) / 1000, 0.001, 0.05) : 1 / 60
    this.last = t
    this.active -= dt
    this.render(this.prefs.gentle && !this.hands.size && this.toy.atmosphere ? dt * 0.58 : dt)
    if (this.hands.size || this.active > 0) this.draw(0)
    else this.last = 0
  }
  render(dt) {
    if (!this.toy || !this.w) return
    this.toy.tick?.(dt)
    if (this.toy.paint) {
      const c = this.c
      c.setTransform(1, 0, 0, 1, 0, 0)
      c.clearRect(0, 0, c.canvas.width, c.canvas.height)
      c.save()
      c.translate(c.canvas.width / 2, c.canvas.height / 2)
      c.scale(this.u * this.dpr, -this.u * this.dpr)
      this.toy.paint(c, dt)
      c.restore()
    } else if (this.renderer) {
      this.rig.update()
      if (this.fold) drawCrease(this)
      else this.renderer.render(this.scene, this.cam)
    } else this.software.draw(this.scene, this.w, this.h, this.u, this.fold)
    this.frames++
  }
}
