// Relative, mirrored viewer coordinates. No iris or gaze classification.
// Re-zero from any comfortable seating position. Span is a scale reference,
// never an identity feature. Values last for one opt-in viewing session.
const clamp = (v, a, b) => Math.max(a, Math.min(b, v))
export class Viewpoint {
  constructor() {
    this.reset()
  }
  reset() {
    this.base = null
    this.last = null
    this.misses = 0
    this.value = { x: 0, y: 0, z: 10 }
    this.jump = null
    return this.value
  }
  center() {
    const last = this.last
    this.reset()
    if (last) this.base = this.last = last
    return this.value
  }
  observe(p, slow = false) {
    if (p.status !== 'ready' || ![p.x, p.y, p.span].every(Number.isFinite) || p.span < 6) {
      this.jump = null
      if (++this.misses >= 3) {
        this.last = null
        this.step({ x: 0, y: 0, z: 10 }, 0.32)
      }
      if (this.misses > 18) this.base = null
      return this.value
    }
    if (this.last && Math.hypot(p.x - this.last.x, p.y - this.last.y) > this.last.span * 1.45) {
      const previous = this.jump
      this.jump = p
      if (!previous || Math.hypot(previous.x - p.x, previous.y - p.y) > p.span * 0.48) return this.value
    }
    this.jump = null
    this.misses = 0
    this.last = p
    if (!this.base) this.base = p
    const b = this.base
    const depth = clamp((10 * b.span) / p.span, 7.7, 16)
    const target = {
      x: clamp(((b.x - p.x) * 2.1) / p.span, -2.35, 2.35),
      y: clamp(((b.y - p.y) * 2.1) / p.span, -1.55, 1.55),
      z: depth,
    }
    this.step(target, slow ? 0.2 : 0.51)
    return this.value
  }
  step(target, k) {
    const v = this.value
    for (const axis of ['x', 'y', 'z']) {
      const d = target[axis] - v[axis]
      if (Math.abs(d) < (axis === 'z' ? 0.058 : 0.023)) continue
      v[axis] += d * k
    }
  }
}

export function trackEyes({ onPose, onStatus, available, slow }) {
  let session = null,
    counter = 0
  const view = new Viewpoint()
  const labels = {
    asking: '等待相机授权',
    boot: '正在本机准备',
    online: '请正对前置镜头',
    ready: '双眼跟随中',
    lost: '未看清双眼',
    many: '多人入镜，已暂停',
    denied: '相机未授权',
    error: '无法使用相机',
    unsupported: '此环境不支持相机跟随',
    off: '相机已关闭',
    timeout: '已自动关闭相机',
  }
  function status(name) {
    onStatus({ name, text: labels[name], on: !!session })
  }
  function stop(reason = 'off') {
    const s = session
    session = null
    if (s) {
      clearTimeout(s.next)
      clearTimeout(s.limit)
      if (s.authorize) {
        s.authorize(false)
        s.authorize = null
      }
      window.SoftideTouch?.camera?.(0)
      for (const t of s.stream?.getTracks() || []) t.stop()
      if (s.video) {
        s.video.pause()
        s.video.srcObject = null
      }
      if (s.canvas) s.canvas.width = s.canvas.height = 0
      s.worker?.terminate()
      if (s.url) URL.revokeObjectURL(s.url)
    }
    onPose(view.reset())
    status(reason)
  }
  function recenter() {
    if (!session) return
    onPose(view.center())
  }
  window.PomoCamera = (token, allowed) => {
    if (!session?.authorize || session.token !== token) return
    const cb = session.authorize
    session.authorize = null
    cb(allowed)
  }
  async function start() {
    if (session || document.hidden || !available()) return
    if (
      !navigator.mediaDevices?.getUserMedia ||
      typeof Worker === 'undefined' ||
      typeof WebAssembly === 'undefined'
    ) {
      status('unsupported')
      return
    }
    const s = { lostAt: 0, token: ++counter }
    session = s
    const valid = () => session === s && !document.hidden && available()
    const fail = (reason) => {
      if (session === s) stop(reason)
    }
    const timeout = (ms) => {
      clearTimeout(s.limit)
      s.limit = setTimeout(() => fail('timeout'), ms)
    }
    const capture = () => {
      if (!valid()) {
        fail('off')
        return
      }
      const v = s.video,
        w = v.videoWidth,
        h = v.videoHeight
      if (!w || !h || v.readyState < 2) {
        s.next = setTimeout(capture, 120)
        return
      }
      const k = 192 / Math.max(w, h)
      try {
        const c = s.context
        c.clearRect(0, 0, 192, 192)
        c.drawImage(v, (192 - w * k) * 0.5, (192 - h * k) * 0.5, w * k, h * k)
        const pixels = c.getImageData(0, 0, 192, 192).data.buffer
        c.clearRect(0, 0, 192, 192)
        s.t = performance.now()
        s.worker.postMessage(pixels, [pixels])
      } catch {
        fail('error')
      }
    }
    status('boot')
    try {
      timeout(12000)
      if (POMO_STREAM) s.worker = new Worker(POMO_EYE_WORKER)
      else {
        s.url = URL.createObjectURL(new Blob([POMO_EYE_WORKER], { type: 'text/javascript' }))
        s.worker = new Worker(s.url)
      }
      s.worker.onerror = () => fail('unsupported')
      s.worker.onmessage = async (e) => {
        if (!valid()) {
          fail('off')
          return
        }
        const frame = e.data
        if (frame.status === 'unsupported') {
          fail('unsupported')
          return
        }
        if (frame.status === 'online') {
          status('asking')
          timeout(60000)
          try {
            if (window.SoftideTouch?.camera) {
              const yes = await new Promise((resolve) => {
                s.authorize = resolve
                window.SoftideTouch.camera(s.token)
              })
              if (!yes) {
                fail('denied')
                return
              }
              if (!valid()) {
                fail('off')
                return
              }
            }
            const stream = await navigator.mediaDevices.getUserMedia({
              video: {
                facingMode: { ideal: 'user' },
                width: { ideal: 480 },
                height: { ideal: 360 },
                frameRate: { ideal: 12, max: 20 },
              },
              audio: false,
            })
            if (!valid()) {
              for (const t of stream.getTracks()) t.stop()
              fail('off')
              return
            }
            s.stream = stream
            for (const t of stream.getTracks()) t.addEventListener('ended', () => fail('off'), { once: true })
            const v = (s.video = document.createElement('video'))
            v.muted = true
            v.playsInline = true
            v.srcObject = stream
            s.canvas = document.createElement('canvas')
            s.canvas.width = s.canvas.height = 192
            s.context = s.canvas.getContext('2d', { willReadFrequently: true })
            status('online')
            timeout(15000)
            await v.play()
            capture()
          } catch (err) {
            fail(['SecurityError', 'NotAllowedError'].includes(err?.name) ? 'denied' : 'error')
          }
          return
        }
        const now = performance.now()
        if (frame.status === 'ready') s.lostAt = 0
        else if (!s.lostAt) s.lostAt = now
        if (s.lostAt && now - s.lostAt > 30000) {
          fail('timeout')
          return
        }
        onPose(view.observe(frame, slow()))
        status(frame.status)
        timeout(6000)
        const cost = now - s.t,
          delay = Math.max(32, (slow() ? 240 : 103) - cost, cost * 0.9)
        s.next = setTimeout(capture, delay)
      }
    } catch {
      fail('unsupported')
    }
  }
  const abandon = () => {
    if (session) stop()
  }
  window.PomoSuspend = abandon
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && !session?.authorize) abandon()
  })
  window.addEventListener('pagehide', abandon)
  window.addEventListener('pomo-suspend', abandon)
  return {
    start,
    stop,
    recenter,
    get on() {
      return !!session
    },
  }
}
