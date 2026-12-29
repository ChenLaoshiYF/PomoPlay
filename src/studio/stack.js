import { Shell } from './crust.js'
import { freezeSkin } from './deposit.js'
import { clamp } from '../common.js'
// Stresses are applied at the layer actually struck by the ray. A broken
// outer layer can expose an undamaged inner one. A particle stays constrained
// while any covering still supports its anchor.
export class Stack {
  constructor(st, layers) {
    this.st = st
    this.b = st.batch
    this.sheets = []
    this.cells = []
    this.items = []
    this.animation = null
    for (const layer of layers) this.append(layer)
  }
  append(layer) {
    const { e, mat, look, batch } = this.st
    const skin = layer.skin
    const conf = skin ? { ...layer.c } : this.st.c
    const s = new Shell(e, mat, look, conf, batch, layer)
    if (!skin && layer.anchors) {
      const n = layer.anchors.length / 2
      s.lock = layer.anchors.slice(n)
      s.assignment = new Uint16Array(layer.anchors.slice(0, n))
    } else if (!skin) {
      const n = s.assignment.length
      layer.anchors = new Float32Array(2 * n)
      layer.anchors.set(s.assignment)
      layer.anchors.set(s.lock, n)
    }
    if (this.outer) this.outer.covering = true
    this.sheets.push(s)
    s.crumb = (pos, q) => this.crumb?.(pos, q)
    for (const q of s.cells) {
      q.gid = this.cells.length
      q.sheet = s
      this.cells.push(q)
    }
    this.items.push(s.geometry.o)
    this.outer = s
    this.geometry = s.geometry
    this.info = s.info
    return s
  }
  get broken() {
    let n = 0
    for (const s of this.sheets) n += s.broken
    return n
  }
  get percent() {
    return this.broken / this.cells.length
  }
  get openings() {
    return this.sheets.find((s) => s.openings.length)?.openings || []
  }
  save() {
    return this.sheets.map((s) => ({ ...s.layer, c: { ...s.c } }))
  }
  animate() {
    this.animation = { age: 0, s: this.outer }
    for (const q of this.outer.cells) {
      q.cover = 0.0001
      q.change = true
    }
    this.st.sound.play('flow', 0, 0.63, 0.831)
    this.st.wake(1.6)
  }
  finish() {
    if (!this.animation) return
    const s = this.animation.s
    for (const q of s.cells) {
      q.cover = 1
      q.change = true
    }
    s.geometry.flush()
    this.animation = null
  }
  dispose() {
    for (const s of this.sheets) s.dispose()
    this.items = []
    this.cells = []
    this.sheets = []
  }
  find(p, range) {
    let candidate,
      d = range
    for (const s of this.sheets) {
      const q = s.find(p, d)
      if (q) {
        d = q.pos.distanceTo(p)
        candidate = q
      }
    }
    return candidate
  }
  snap(q, hit, kind) {
    if (q?.sheet) q.sheet.snap(q, hit, kind)
  }
  strike(at, r, f, kind, hand) {
    let q = hand?.work?.chip
    if (!q || q.pos.distanceTo(at) > r * 1.62 || q.state === 4) q = this.find(at, r * 1.34)
    let s = q?.sheet || this.outer
    if (!q || q.state) {
      const outer = this.unpeeled()
      if (!q || q.state === 4) s = outer || s
    }
    if (!s) return
    s.strike(at, r, f, kind, hand)
    if (kind === 'hammer' || kind === 'squeeze' || kind === 'palm') {
      const i = this.sheets.indexOf(s)
      if (i > 0) this.sheets[i - 1].strike(at, r * 1.11, f * (kind === 'hammer' ? 0.17 : 0.106), kind, hand)
    }
  }
  unpeeled() {
    for (let i = this.sheets.length - 1; i >= 0; i--)
      if (this.sheets[i].percent < 0.99999) return this.sheets[i]
    return null
  }
  tick(dt) {
    let moving = false,
      dirty = false
    if (this.animation) {
      const a = this.animation
      a.age += dt
      moving = true
      for (const q of a.s.cells) {
        const z = clamp((q.center.z - 0.04) / (a.s.info.center.z * 2 + 0.02))
        const rate = clamp((a.age - (1 - z) * 0.67) * 3.97)
        q.cover = 0.0001 + 0.9999 * rate * rate * (3 - 2 * rate)
        q.change = true
      }
      if (a.age > 0.96) {
        this.finish()
        this.st.sound.play('tiny', 0, 0.38, 1.25)
      }
    }
    for (const s of this.sheets) {
      const before = s.broken
      dirty = dirty || s.dirty
      if (s.tick(dt)) moving = true
      if (before !== s.broken) dirty = true
    }
    if (dirty) this.release()
    return moving
  }
  release() {
    const a = this.b.p
    for (let i = 0; i < this.b.n; i++) a[20 * i + 14] = 0
    for (const s of this.sheets) s.release()
  }
  runoff(dt) {
    for (const s of this.sheets) s.runoff(dt)
  }
  force(slot, dt) {
    for (const s of this.sheets) slot = s.force(slot, dt)
    return slot
  }
}
export function restoreStack(st, layers) {
  const old = st.shell
  const ok =
    layers &&
    old &&
    old.sheets.length === layers.length &&
    old.sheets.every((s, i) => s.layer.skin === layers[i].skin && s.layer.anchors === layers[i].anchors)
  if (ok) {
    old.finish()
    for (let j = 0; j < old.sheets.length; j++) Object.assign(old.sheets[j].c, layers[j].c)
    return
  }
  old?.dispose()
  const build = layers || (st.c.crust !== 'none' ? [{ c: st.c }] : [])
  st.shell = build.length ? new Stack(st, build) : null
  st.filling.shell = st.shell
  if (st.shell) st.shell.crumb = (p, q) => st.filling.breakup(p, q)
  st.unveil = 0
}
export function glaze(st, parameters) {
  const b = st.batch
  st.e.cancel()
  const before = st.shell
  if (before && !before.broken && before.sheets.length >= 3) return false
  const skin = freezeSkin(st, parameters)
  const layer = { skin, c: { ...st.c, ...parameters, seed: (Math.random() * 1e8) | 0 } }
  st.history.mark()
  if (before?.broken) {
    for (const q of st.filling.items)
      if (q.a) {
        q.a = null
        q.i = -1
        q.static = false
        q.free = true
        q.fall = 0
      }
    restoreStack(st, [])
  }
  if (st.shell) st.shell.append(layer)
  else restoreStack(st, [layer])
  for (let i = 0; i < b.n; i++) {
    const k = 20 * i
    b.p[k + 6] = b.p[k]
    b.p[k + 7] = b.p[k + 1]
    b.p[k + 8] = b.p[k + 2]
    b.p[k + 3] = b.p[k + 4] = b.p[k + 5] = 0
  }
  st.gather = st.unveil = 0
  st.shell.release()
  st.shell.animate()
  st.count++
  st.notify?.()
  st.signal?.('wrap', { steps: 1, kind: parameters.crust })
  return true
}
