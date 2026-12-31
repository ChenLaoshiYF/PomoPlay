// Injected only when building the isolated Android probe package.
;(() => {
  const log = (data) => console.info('PomoCheck ' + JSON.stringify(data))
  const tick = () => new Promise((r) => requestAnimationFrame(r))
  const box = (id) => {
    let r = document.getElementById(id).getBoundingClientRect()
    return [r.left, r.top, r.width, r.height]
  }
  const geometry = () => {
    const d = lab.desk,
      e = d.stage
    if (!e || !d.shown) return
    const gl = e.renderer?.getContext()
    log({
      win: [innerWidth, innerHeight, devicePixelRatio],
      screen: [screen.width, screen.height],
      view: box('foldViewport'),
      model: box('foldModel'),
      board: box('foldDesk'),
      layout: d.layout,
      native: SoftideTouch.layout(),
      gl: gl && [gl.drawingBufferWidth, gl.drawingBufferHeight],
      render: [e.w, e.h, e.u, e.dpr, e.gpu.width, e.gpu.height],
      eye: e.fold,
    })
    if (!gl) return
    const w = gl.drawingBufferWidth,
      h = gl.drawingBufferHeight,
      data = new Uint8Array(h * 4)
    const sample = () => {
      const [vx, vy, rw, rh] = gl.getParameter(gl.VIEWPORT)
      gl.readPixels(Math.floor(w / 2), 0, 1, h, gl.RGBA, gl.UNSIGNED_BYTE, data)
      return [
        Array.from({ length: 16 }, (_, i) => data[Math.floor((h * (i + 0.5)) / 16) * 4 + 3]),
        Array.from(gl.getParameter(gl.VIEWPORT)),
        Array.from(gl.getParameter(gl.SCISSOR_BOX)),
        gl.getError(),
      ]
    }
    const fn = e.renderer.render.bind(e.renderer),
      samples = []
    e.renderer.render = (scene, cam) => {
      fn(scene, cam)
      if (cam.isPerspectiveCamera) samples.push(sample())
    }
    e.render(1 / 60)
    e.renderer.render = fn
    log({
      pixels: samples,
      final: sample(),
      enabled: gl.isEnabled(gl.SCISSOR_TEST),
      depth: gl.getParameter(gl.DEPTH_WRITEMASK),
    })
    e.draw(0.3)
  }
  let last = ''
  setInterval(() => {
    if (!window.lab) return
    const d = lab.desk
    const str = d.shown ? JSON.stringify(d.layout) : 'home'
    if (last === str) return
    last = str
    log({ status: str })
    if (d.shown) setTimeout(geometry, 900)
  }, 800)
  log({ ready: true })
})()
