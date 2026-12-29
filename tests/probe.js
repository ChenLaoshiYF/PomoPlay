// Injected only by tools/android.py --probe. Press any button to authorise
// Web Audio in the isolated test app. Reports levels, never audio or input data.
;(() => {
  const log = (data) => console.info('PomoCheck ' + JSON.stringify(data))
  if (!window.lab) {
    log({ missing: true })
    return
  }
  const { world, stage, sound, timer, toys, bench } = lab
  const wait = (n) => new Promise((ok) => setTimeout(ok, n))
  async function check() {
    try {
      log({ wasm: typeof WebAssembly, core: !!lab.core() })
    } catch (e) {
      log({ coreError: String(e).slice(0, 139) })
    }
    log({ tactileBridge: typeof window.SoftideTouch?.feel === 'function' })
    const a = sound.ctx
    if (!a) {
      log({ noAudio: true })
      return
    }
    const meter = a.createAnalyser()
    meter.fftSize = 2048
    sound.master.connect(meter)
    const samples = new Float32Array(meter.fftSize)
    function peak() {
      meter.getFloatTimeDomainData(samples)
      let v = 0
      for (const q of samples) v = Math.max(v, Math.abs(q))
      return +v.toFixed(4)
    }
    sound.prime(3)
    sound.prime(4)
    world.close()
    world.mix.select({ stream: 0.54, pink: 0.26 }, true)
    timer.reset(0)
    timer.toggle()
    for (let i = 0; i < 40 && (world.mix.active.size !== 2 || !sound.foley.cache[4]); i++) await wait(260)
    await wait(980)
    const bed = peak()
    log({
      state: a.state,
      channels: world.mix.active.size,
      bed,
      toys: toys.length,
      gpu: !!stage.renderer,
      view: world.land.current.id,
      bank: !!sound.foley.cache[4],
    })
    world.mix.stop()
    await wait(900)
    const silence = peak()
    lab.open(toys.find((t) => t.id === 'slime'))
    const p = {
      id: 811,
      x: 0,
      y: 0.05,
      ox: 0,
      oy: 0.05,
      px: 0,
      py: 0.05,
      pressure: 0.53,
      vx: 0,
      vy: 0,
      pen: false,
    }
    stage.hands.set(p.id, p)
    stage.toy.down(p)
    let highest = 0
    for (let n = 1; n < 19; n++) {
      p.px = p.x
      p.x = 0.58 * Math.sin(n * 0.24)
      p.vx = 1.45
      stage.toy.move(p)
      await wait(44)
      highest = Math.max(peak(), highest)
    }
    stage.hands.delete(p.id)
    stage.toy.up(p, false)
    log({ silence, gesture: highest, clock: timer.running, touch: !!p.touch })
    if (stage.renderer) {
      await bench.open('duck')
      await wait(790)
      const toy = stage.toy
      log({ studio: !!toy.studio, particles: toy.batch?.n, shell: toy.shell?.cells.length })
      if (toy.studio) {
        const finger = {
          id: 301,
          x: 0,
          y: 0.02,
          px: 0,
          py: 0.02,
          ox: 0,
          oy: 0.02,
          vx: 0,
          vy: 0,
          start: performance.now(),
          time: performance.now(),
          pen: false,
          pressure: 0.58,
        }
        stage.hands.set(301, finger)
        toy.down(finger)
        await wait(1560)
        stage.hands.delete(301)
        toy.up(finger, false)
        log({ broken: toy.shell?.broken, clock: timer.running })
      }
    }
    timer.reset(0)
    log({ passed: bed > 0.001 && highest > 0.001 && silence < 0.0005 && !!stage.toy.studio })
  }
  log({ ready: true })
  document.addEventListener(
    'pointerdown',
    () => setTimeout(() => check().catch((e) => log({ error: String(e).slice(0, 140) })), 380),
    { once: true },
  )
})()
