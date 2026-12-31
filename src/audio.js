import { Foley, regions } from './foley.js'
import source from '../assets/foley.mp3'
import mic from '../assets/materials.mp3'
import crustFoley from '../assets/crust.mp3'
import { clamp, rand } from './common.js'
import { touchFeedback } from './touch.js'
const takes = {
  soft: [
    [0.17, 0.31, 2.1],
    [1.82, 0.29, 2.1],
  ],
  goo: [
    [4.04, 0.24, 1.8],
    [4.58, 0.34, 1.5],
    [5.23, 0.4, 1.1],
    [5.75, 0.37, 1.1],
  ],
  cut: [
    [7.12, 0.8, 4],
    [8.78, 0.86, 3.8],
  ],
  chip: [
    [10.5, 0.32, 1.3],
    [10.86, 0.26, 1.25],
    [11.26, 0.37, 1.6],
  ],
  peel: [
    [1.03, 0.31, 2.6],
    [2.77, 0.29, 1.9],
  ],
}
// For sustained motion, crossfade short grains picked at random from longer takes.
// The volume and stereo position track finger velocity and the contact position.
const grain = {
  rub: [0.37, 2.94, 8.7],
  flow: [4.02, 6.68, 2.66],
  sand: [15.03, 21.78, 6.2],
  spin: [0.38, 2.86, 4.3],
  pump: [0.38, 2.91, 7.6],
  rustle: [14.63, 18.46, 5.3],
}
const layers = {
  knock: [
    [0.401, 0.153, 4.41],
    [0.717, 0.17, 6.2],
    [1.665, 0.181, 4.32],
    [2.141, 0.178, 6.85],
    [2.469, 0.215, 6.35],
    [3.478, 0.166, 3.06],
  ],
  rupture: [
    [4.426, 0.661, 0.86],
    [5.932, 0.571, 0.82],
    [7.24, 0.61, 0.78],
  ],
  grit: [
    [9.39, 0.292, 1.24],
    [9.731, 0.29, 1.55],
    [10.33, 0.26, 1.62],
    [11.011, 0.32, 1.69],
    [11.498, 0.394, 1.49],
    [12.43, 0.296, 1.45],
  ],
  ooze: [
    [13.509, 0.674, 2.21],
    [14.046, 0.78, 1.32],
    [15.243, 0.764, 1.48],
    [16.433, 0.73, 1.23],
  ],
  tiny: [
    [9.209, 0.133, 1.35],
    [10.48, 0.103, 1.67],
    [11.297, 0.141, 1.77],
    [12.58, 0.162, 2.04],
    [13.56, 0.098, 1.84],
  ],
  wet: [
    [14.238, 0.245, 1.68],
    [15.415, 0.284, 1.45],
    [15.712, 0.445, 1.54],
    [16.59, 0.254, 1.1],
    [17.217, 0.265, 1.32],
  ],
}
const discrete = { key: [7.41, 8.09, 8.86, 9.89], snap: [11.078, 12.066, 12.975, 13.828] }
const dampContact = (prev, next, dt) => prev + (next - prev) * (1 - Math.exp(-19 * dt))
export class Sound {
  constructor(prefs) {
    this.prefs = prefs
    this.last = {}
    this.lastBuzz = -Infinity
    this.foley = new Foley(this)
    this.requested = new Set([0])
  }
  prime(i) {
    this.requested.add(i)
    if (this.ctx) this.foley.prepare(i)
  }
  wake() {
    if (this.ctx) {
      if (POMO_STREAM) loadWebTakes(this, source, mic, crustFoley)
      if (['suspended', 'interrupted'].includes(this.ctx.state)) this.ctx.resume().catch(() => {})
      return
    }
    if (!this.prefs.volume) return
    try {
      const a = (this.ctx = new (window.AudioContext || window.webkitAudioContext)({
        latencyHint: 'interactive',
      }))
      const g = (this.master = a.createGain()),
        comp = a.createDynamicsCompressor()
      comp.threshold.value = -12
      comp.knee.value = 12
      comp.ratio.value = 5
      comp.release.value = 0.16
      g.connect(comp).connect(a.destination)
      g.gain.value = this.prefs.volume
      const b = (this.noiseBuf = a.createBuffer(1, a.sampleRate * 2, a.sampleRate)),
        d = b.getChannelData(0)
      for (let i = 0; i < d.length; i++) d[i] = rand(-1, 1)
      if (POMO_STREAM) {
        loadWebTakes(this, source, mic, crustFoley)
        for (const i of this.requested) this.foley.prepare(i)
        return
      }
      const bytes = Uint8Array.from(atob(source.split(',')[1]), (v) => v.charCodeAt(0))
      a.decodeAudioData(
        bytes.buffer,
        (b) => (this.take = b),
        () => {},
      )
      const material = Uint8Array.from(atob(mic.split(',')[1]), (v) => v.charCodeAt(0))
      a.decodeAudioData(
        material.buffer,
        (b) => (this.mic = b),
        () => {},
      )
      const detail = Uint8Array.from(atob(crustFoley.split(',')[1]), (v) => v.charCodeAt(0))
      a.decodeAudioData(
        detail.buffer,
        (b) => (this.crust = b),
        () => {},
      )
      for (const i of this.requested) this.foley.prepare(i)
    } catch {}
  }
  setVolume(v) {
    this.prefs.volume = v
    this.wake()
    if (this.master) this.master.gain.setTargetAtTime(v, this.ctx.currentTime, 0.018)
  }
  buzz(power = 1, texture = 'key') {
    if (typeof window === 'undefined' || document.hidden) return
    return touchFeedback(this, power, texture, performance.now(), window.SoftideTouch, navigator)
  }
  outlet(level, duration, pan, rise = 0.003, delay = 0) {
    const a = this.ctx,
      t = a.currentTime + delay,
      g = a.createGain()
    const p = a.createStereoPanner?.()
    if (p) {
      p.pan.value = clamp(pan * 0.72, -1, 1)
      g.connect(p).connect(this.master)
    } else g.connect(this.master)
    g.gain.setValueAtTime(0.0001, t)
    g.gain.linearRampToValueAtTime(Math.max(level, 0.0001), t + rise)
    g.gain.exponentialRampToValueAtTime(0.0001, t + duration)
    return g
  }
  tone(f, end, d, v, x = 0, delay = 0, wave = 'sine') {
    const a = this.ctx,
      t = a.currentTime + delay,
      s = a.createOscillator()
    s.type = wave
    s.frequency.setValueAtTime(f, t)
    s.frequency.exponentialRampToValueAtTime(end, t + d * 0.78)
    s.connect(this.outlet(v, d, x, 0.002, delay))
    s.start(t)
    s.stop(t + d + 0.01)
  }
  noise(f, q, d, v, x = 0, delay = 0) {
    const a = this.ctx,
      b = a.createBufferSource(),
      filter = a.createBiquadFilter()
    filter.type = 'bandpass'
    filter.frequency.value = f
    filter.Q.value = q
    b.buffer = this.noiseBuf
    b.connect(filter).connect(this.outlet(v, d, x, 0.005, delay))
    b.start(a.currentTime + delay, Math.random())
    b.stop(a.currentTime + delay + d + 0.01)
  }
  sample(id, v, x, r) {
    const clip = layers[id] ? this.crust : this.take
    if (!clip) return
    const a = this.ctx,
      s = a.createBufferSource(),
      g = a.createGain(),
      p = a.createStereoPanner?.(),
      t = a.currentTime
    const arr = layers[id] || takes[id],
      [start, d, amp] = arr[Math.floor(Math.random() * arr.length)],
      rate = clamp(r * rand(0.92, 1.1), 0.55, 1.8)
    s.buffer = clip
    s.playbackRate.value = rate
    if (p) {
      p.pan.value = clamp(x * 0.7, -1, 1)
      s.connect(g).connect(p).connect(this.master)
    } else s.connect(g).connect(this.master)
    g.gain.setValueAtTime(0, t)
    g.gain.linearRampToValueAtTime(amp * v, t + 0.009)
    g.gain.setValueAtTime(amp * v, t + (d / rate) * 0.67)
    g.gain.linearRampToValueAtTime(0, t + d / rate)
    s.start(t, start, d)
  }
  motion(id, x, v, r) {
    if (!this.mic) return false
    const a = this.ctx,
      t = a.currentTime,
      s = a.createBufferSource(),
      g = a.createGain(),
      p = a.createStereoPanner?.()
    if (p) {
      p.pan.value = clamp(x * 0.79, -1, 1)
      g.connect(p).connect(this.master)
    } else g.connect(this.master)
    const continuous = !!grain[id]
    const rate = clamp(
      r * (id === 'pump' ? 0.47 : id === 'spin' ? 0.66 : id === 'rub' ? 0.79 : 1),
      0.45,
      1.72,
    )
    const dur = continuous ? 0.282 : 0.147 / rate
    const [lo, hi, amp] = grain[id] || [0, 0, id === 'key' ? 0.92 : 1.37]
    const start = continuous
      ? rand(lo, hi - dur * rate)
      : discrete[id][Math.floor(Math.random() * discrete[id].length)]
    s.buffer = this.mic
    s.playbackRate.value = rate
    if (continuous) {
      const f = a.createBiquadFilter()
      f.type = 'lowpass'
      f.frequency.value = clamp(
        (id === 'pump' ? 450 : id === 'rub' ? 4400 : id === 'spin' ? 2900 : 9800) * rate,
        250,
        15500,
      )
      f.Q.value = 0.46
      s.connect(f).connect(g)
    } else s.connect(g)
    g.gain.setValueAtTime(0, t)
    g.gain.linearRampToValueAtTime(v * amp, t + (continuous ? 0.084 : 0.004))
    g.gain.setValueAtTime(v * amp, t + dur * (continuous ? 0.455 : 0.64))
    g.gain.linearRampToValueAtTime(0, t + dur)
    s.start(t, start, dur * rate)
    return true
  }
  // Friction tracks movement. A held press gets quieter as the material settles.
  contact(phase, hand, material, x, force = 0.5, speed = 0, stretch = 0) {
    const wet = ['water', 'jelly', 'sticky', 'custard', 'pearl', 'slime'].includes(material)
    const airy = ['foam', 'cloud', 'snow', 'ice'].includes(material)
    const springy = ['rubber', 'mochi', 'gum'].includes(material)
    // A broad contact carries more bass. Changes of pressure displace
    // trapped air while slip energy controls the texture between impacts.
    const footprint = clamp(hand.wide || 1, 0.721, 1.443)
    const rate = (airy ? 0.823 : wet ? 1.061 : springy ? 0.986 : 0.894) / Math.sqrt(footprint)
    const v = clamp(force, 0.15, 1.25)
    const amt = clamp(speed * 0.37)
    if (phase === 'press') {
      hand.rustleAt = 0.085
      hand.prevForce = hand.lastLoad = force
      hand.distance = 0
      hand.slipSpeed = 0
      hand.contactAge = hand.age || 0
      hand.strokeAge = 0
      hand.stress = 0
      hand.thresh = rand(0.135, 0.227)
      this.play(
        airy ? 'velvet' : wet ? 'poke' : springy ? 'rubber' : 'knead',
        x,
        0.58 + v * 0.4,
        rate * (1.095 - 0.17 * v),
      )
      return
    }
    if (phase === 'release') {
      const long = stretch > 0.31
      this.play(
        airy ? 'velvet' : long && !springy ? 'release' : wet ? 'airPop' : springy ? 'velvet' : 'knead',
        x,
        (long ? 0.51 : 0.38) + 0.24 * v,
        rate * (1.13 + clamp(stretch) * 0.14),
      )
      return
    }
    const lapse = clamp((hand.age || 0) - (hand.contactAge || 0), 0, 0.074)
    hand.contactAge = hand.age || 0
    const dv = force - (hand.lastLoad ?? force)
    hand.lastLoad = force
    const slip = dampContact(hand.slipSpeed || 0, Math.min(speed, 5), lapse)
    hand.slipSpeed = slip
    hand.distance = (hand.distance || 0) + slip * lapse
    hand.stress = (hand.stress || 0) * Math.exp(-lapse * 5) + Math.abs(dv)
    const elapsed = (hand.age || 0) - (hand.strokeAge || 0)
    // Friction depends on actual travel. A motionless surface doesn't
    // generate periodic bubble pops or repeated synthetic rubbing.
    if ((hand.distance > (hand.thresh || 0.186) || hand.stress > 0.228) && elapsed > 0.078) {
      const strength = clamp((0.21 * slip + hand.stress * 0.92) * v, 0.093, 1)
      const sound = airy
        ? 'foamPress'
        : wet && hand.stress > 0.15
          ? 'airPop'
          : springy
            ? 'velvet'
            : wet
              ? 'silk'
              : 'knead'
      this.play(sound, x, 0.277 * strength, rate * (0.84 + 0.092 * slip + 0.096 * stretch))
      hand.distance = 0
      hand.thresh = rand(0.142, 0.251) * footprint
      hand.stress = 0
      hand.strokeAge = hand.age || 0
    }
    if (hand.age < (hand.rustleAt || 0)) return
    const tension = clamp(stretch * 0.99)
    const settling = Math.exp(-1.83 * hand.age)
    const weight =
      (0.78 * settling + 0.77 * amt + clamp(Math.abs(force - (hand.prevForce ?? force)) * 1.45)) *
      (0.55 + 0.58 * v)
    hand.prevForce = force
    if (weight < 0.078) return
    if (wet && stretch > 0.86 && amt > 0.67) this.play('pull', x, 0.093 * amt, 1.3)
    const rolling = stretch > 0.18 && amt > 0.12
    const key = airy
      ? 'foamPress'
      : rolling
        ? springy
          ? 'velvet'
          : 'silk'
        : springy
          ? 'rubber'
          : wet
            ? 'jelly'
            : 'knead'
    const bend = rate * (0.98 + 0.26 * amt + 0.18 * tension - 0.162 * v)
    this.play(
      key,
      x,
      clamp(weight, 0.06, 1.04) * (key === 'rubber' ? 0.58 : key === 'jelly' ? 0.81 : 1),
      bend,
    )
    if (wet && hand.age > 0.31 && amt > 0.61 && Math.random() < 0.29)
      this.play('airPop', x, 0.38 * weight, 1.15 + 0.12 * amt)
    hand.rustleAt =
      hand.age +
      (key === 'jelly' ? 0.43 : key === 'silk' || airy ? 0.127 : rand(0.19, 0.26)) * (1.21 - 0.25 * amt)
  }
  play(id, x = 0, v = 1, r = 1, alarm = false) {
    if (!this.ctx || !this.prefs.volume || this.ctx.state === 'closed') return
    const channel = regions[id]
      ? regions[id][1]
      : ['knock', 'rupture', 'chip', 'grit', 'tiny', 'snap'].includes(id)
        ? 'crackle'
        : ['wet', 'peel', 'goo', 'soft', 'ooze', 'pop'].includes(id)
          ? 'putty'
          : ['flow', 'water'].includes(id)
            ? 'water'
            : ['rub', 'sand', 'spin', 'cut', 'rustle', 'pump'].includes(id)
              ? 'friction'
              : 'impact'
    if (!alarm) v *= (this.prefs.mix?.[channel] ?? 1) * (this.prefs.effects ?? 1)
    if (v <= 0.005) return
    if (regions[id]) {
      const [index, category] = regions[id]
      // Decoding of the local takes is asynchronous on the first gesture.
      // A short, pressure-weighted transient covers that contact as well.
      if (!this.foley.cache[index] && this.noiseBuf) {
        const now = performance.now()
        if (now - (this.last[id] ?? -1e4) > 52) {
          const center =
            category === 'crackle' ? 2880 : category === 'putty' ? 438 : category === 'impact' ? 1024 : 1480
          this.noise(center * r, 0.77, 0.071, 0.166 * clamp(v), x)
        }
      }
      this.foley.play(id, x, v, r)
      return
    }
    const now = performance.now()
    if (
      now - (this.last[id] || -1e5) <
      ({
        knock: 57,
        rupture: 224,
        grit: 97,
        ooze: 331,
        tiny: 53,
        wet: 119,
        rub: 92,
        flow: 106,
        sand: 103,
        spin: 109,
        rustle: 105,
        pump: 103,
        water: 120,
        cut: 150,
        chip: 70,
        metal: 30,
        goo: 164,
        soft: 65,
        peel: 80,
      }[id] || 19)
    )
      return
    this.last[id] = now
    v = clamp(v, 0, 1.3)
    r *= rand(0.94, 1.055)
    const t = (f, e, d, a, b = 0, w) => this.tone(f * r, e * r, d, v * a, x, b, w),
      n = (f, q, d, a, b = 0) => this.noise(f * r, q, d, v * a, x, b)
    if (takes[id] || layers[id]) this.sample(id, v, x, r)
    if (grain[id] && this.motion(id, x, v, r)) return
    if (discrete[id] && this.motion(id, x, v, r)) v *= 0.55
    switch (id) {
      case 'knock':
        t(682, 527, 0.124, 0.088)
        t(1547, 1544, 0.054, 0.036)
        n(2980, 1.5, 0.049, 0.096)
        break
      case 'rupture':
        t(250, 92, 0.106, 0.116)
        n(2907, 1.44, 0.084, 0.083)
        break
      case 'wet':
      case 'ooze':
        n(471, 0.85, 0.4, 0.059)
        break
      case 'soft':
        t(178, 49, 0.19, 0.23)
        n(420, 1, 0.25, 0.16)
        break
      case 'peel':
        t(195, 325, 0.084, 0.09)
        break
      case 'goo':
        t(215, 530, 0.14, 0.13)
        n(720, 0.5, 0.1, 0.085)
        break
      case 'flow':
      case 'rustle':
      case 'rub':
        n(490, 1.4, 0.2, 0.09)
        n(1330, 1, 0.17, 0.035)
        break
      case 'pop':
        t(520, 128, 0.092, 0.29)
        t(160, 82, 0.112, 0.22)
        n(2360, 0.48, 0.042, 0.16)
        break
      case 'snap':
        n(3600, 0.6, 0.062, 0.32)
        t(1480, 230, 0.061, 0.19)
        n(1200, 0.9, 0.06, 0.12, 0.021)
        break
      case 'key':
        n(2400, 1.6, 0.06, 0.23)
        t(340, 226, 0.09, 0.16)
        t(1560, 1504, 0.042, 0.044, 0.011)
        break
      case 'click':
        n(1200, 0.5, 0.04, 0.19)
        t(485, 401, 0.079, 0.23)
        break
      case 'clack':
        t(850, 829, 0.102, 0.19)
        t(2240, 2190, 0.042, 0.08)
        n(3550, 1.7, 0.04, 0.19)
        break
      case 'metal':
        t(1560, 1490, 0.26, 0.094)
        t(2848, 2700, 0.16, 0.051)
        n(3000, 2, 0.08, 0.15)
        break
      case 'cut':
        n(2450, 1.3, 0.35, 0.084)
        break
      case 'chip':
        n(2420, 0.4, 0.14, 0.19)
        t(951, 560, 0.07, 0.14)
        break
      case 'sand':
        n(2270, 0.7, 0.18, 0.093)
        n(1040, 1, 0.23, 0.06)
        break
      case 'water':
        this.motion('flow', x, v, r)
        t(225, 565, 0.17, 0.091)
        t(487, 829, 0.106, 0.051, 0.052)
        n(890, 1.1, 0.22, 0.055)
        break
      case 'spin':
        n(450, 1, 0.13, 0.11)
        n(1450, 2, 0.086, 0.05)
        break
      case 'pump':
        n(170, 0.9, 0.22, 0.19)
        t(89, 78, 0.18, 0.089)
        break
      case 'thud':
        t(129, 39, 0.29, 0.38)
        n(242, 1, 0.24, 0.18)
        break
    }
  }
}
