import { clamp } from '../common.js'
import { byId, locations, tracks } from './library.js'
import { noiseSamples, seam } from './noise.js'

export function cleanLevels(values) {
  const obj = {}
  for (const { id } of tracks)
    if (Number.isFinite(values?.[id]) && values[id] > 0) obj[id] = Math.min(1, values[id])
  return obj
}
function set(gain, value, at, tc = 0.09) {
  gain.cancelScheduledValues(at)
  gain.setTargetAtTime(value, at, tc)
}
export function encodedBytes(data) {
  const s = atob(data.slice(data.indexOf(',') + 1)),
    view = new Uint8Array(s.length)
  for (let i = 0; i < s.length; i++) view[i] = s.charCodeAt(i)
  return view.buffer
}
export async function buildLoop(a, id) {
  const { src } = byId[id]
  const channels = []
  let rate = 32000
  if (src) {
    const decoded = POMO_STREAM
      ? await decodeWebSample(a, src)
      : await new Promise((ok, bad) => a.decodeAudioData(encodedBytes(src), ok, bad))
    rate = decoded.sampleRate
    for (let i = 0; i < decoded.numberOfChannels; i++) {
      // Allow for encoder padding on older WebKit and Android decoders.
      const pad = Math.round(rate * 0.085)
      channels.push(decoded.getChannelData(i).subarray(pad, decoded.length - pad))
    }
  } else
    channels.push(
      noiseSamples(
        id,
        rate,
        12 + tracks.findIndex((t) => t.id === id) * 0.103,
        4927 + tracks.findIndex((t) => t.id === id) * 3929,
      ),
    )
  const overlap = Math.round(rate * (src ? 1.42 : 0.52))
  const loop = a.createBuffer(channels.length, channels[0].length - overlap, rate)
  channels.forEach((c, i) => loop.getChannelData(i).set(seam(c, overlap)))
  return loop
}

// One independently faded looping source per enabled track. Loading an old
// mix can finish after a scene change. The current selection always wins.
export class Mixer {
  constructor({ sound, timer, prefs, toast }) {
    this.sound = sound
    this.timer = timer
    this.toast = toast
    const state =
      (this.state =
      prefs.ambient =
        {
          level: 0.64,
          link: true,
          duck: true,
          follow: false,
          levels: { ...locations[0].mix },
          ...prefs.ambient,
        })
    state.levels = cleanLevels(state.levels)
    this.active = new Map()
    this.cache = new Map()
    this.loading = new Set()
    this.failed = new Set()
    this.offsets = {}
    this.playing = false
    this.ducked = false
    this.until = 0
    this.running = timer.running
    this.onchange = () => {}
  }
  get end() {
    if (!this.playing) return 0
    const t = this.state.follow && this.timer.running ? this.timer.s.until : 0
    return this.until && t ? Math.min(this.until, t) : this.until || t
  }
  get levels() {
    return this.state.levels
  }
  start() {
    if (!Object.keys(this.levels).length) this.state.levels = { rain: 0.64 }
    this.sound.wake()
    const a = this.sound.ctx
    if (!a || !this.sound.master) {
      this.toast(!this.sound.prefs.volume ? '请先开启右上角的声音' : '设备暂时无法播放声音')
      return false
    }
    if (!this.bus) {
      this.bus = a.createGain()
      this.attenuate = a.createGain()
      this.fade = a.createGain()
      this.bus.gain.value = 0
      this.bus.connect(this.attenuate).connect(this.fade).connect(this.sound.master)
    }
    this.failed.clear()
    this.playing = true
    this.setFade()
    this.duck(this.ducked)
    this.sync()
    return true
  }
  stop() {
    this.playing = false
    this.until = 0
    this.sync()
  }
  select(levels, play = false) {
    this.state.levels = cleanLevels(levels)
    this.failed.clear()
    if (!Object.keys(this.levels).length) this.stop()
    else if (play) this.start()
    else this.sync()
  }
  sleep(minutes) {
    if (minutes > 0 && !this.playing && !this.start()) return
    this.until = minutes > 0 ? Date.now() + 60000 * minutes : 0
    this.setFade()
    this.onchange()
  }
  setFade() {
    if (!this.fade) return
    const time = this.sound.ctx.currentTime,
      g = this.fade.gain
    const left = (this.end - Date.now()) * 0.001
    g.cancelScheduledValues(time)
    const value = this.end ? clamp(left / 6, 0, 1) : 1
    g.setValueAtTime(g.value, time)
    g.linearRampToValueAtTime(value, time + 0.05)
    if (this.end) {
      g.setValueAtTime(value, time + Math.max(0.051, left - 6))
      g.linearRampToValueAtTime(0, time + Math.max(0.055, left))
    }
    this.fadeEnd = this.end
    this.audioEnd = time + left
  }
  tick() {
    if (this.running !== this.timer.running) {
      this.running = this.timer.running
      if (this.state.follow) {
        if (this.running) this.start()
        else this.stop()
      }
    }
    if (!this.playing) return
    if (this.until && Date.now() >= this.until) {
      this.stop()
      this.toast('环境音已定时关闭')
      return
    }
    // Realign the hardware audio envelope if the device slept.
    if (
      this.fadeEnd !== this.end ||
      (this.end &&
        Math.abs(this.audioEnd - this.sound.ctx.currentTime - (this.end - Date.now()) * 0.001) > 0.75)
    )
      this.setFade()
  }
  duck(on) {
    this.ducked = on
    if (this.attenuate)
      set(
        this.attenuate.gain,
        this.state.duck && on ? 0.55 : 1,
        this.sound.ctx.currentTime,
        on ? 0.045 : 0.29,
      )
  }
  async load(id) {
    this.loading.add(id)
    try {
      const buffer = await buildLoop(this.sound.ctx, id)
      this.cache.set(id, buffer)
    } catch {
      this.failed.add(id)
      if (this.playing && this.levels[id]) this.toast(byId[id].name + '暂时无法播放')
    } finally {
      this.loading.delete(id)
      this.sync()
    }
  }
  sync() {
    const a = this.sound.ctx,
      t = a?.currentTime || 0,
      requested = this.playing ? this.levels : {}
    let power = 0
    for (const [id, slot] of this.active) {
      if (requested[id]) continue
      set(slot.channel.gain, 0, t, 0.105)
      slot.node.stop(t + 0.68)
      this.offsets[id] = (t - slot.start + slot.offset) % slot.node.buffer.duration
      this.active.delete(id)
    }
    for (const [id, amount] of Object.entries(requested)) {
      power += amount * amount
      let slot = this.active.get(id)
      if (!slot) {
        const buffer = this.cache.get(id)
        if (!buffer) {
          if (!this.loading.has(id) && !this.failed.has(id) && this.loading.size < 3) this.load(id)
          continue
        }
        const node = a.createBufferSource(),
          channel = a.createGain(),
          offset = this.offsets[id] ?? Math.random() * buffer.duration * 0.65
        channel.gain.value = 0
        node.buffer = buffer
        node.loop = true
        node.connect(channel).connect(this.bus)
        node.onended = () => {
          node.disconnect()
          channel.disconnect()
        }
        node.start(t, offset)
        slot = { node, channel, start: t, offset }
        this.active.set(id, slot)
      }
      if (slot.amount !== amount) set(slot.channel.gain, amount, t, slot.amount ? 0.06 : 0.21)
      slot.amount = amount
    }
    if (this.bus) set(this.bus.gain, (1.36 * this.state.level) / Math.sqrt(Math.max(1, power)), t, 0.105)
    // Retain a small number of idle loops. Evict the oldest first.
    for (const id of this.cache.keys()) {
      if (this.cache.size <= this.active.size + 3) break
      if (!this.active.has(id)) this.cache.delete(id)
    }
    this.onchange()
  }
}
