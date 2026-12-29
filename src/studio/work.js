import { T, V, group } from '../graphics.js'
import { clamp, rand, damp, tau } from '../common.js'
import { DrawnGel } from './threads.js'
import { Chunks } from './fillings.js'
import { Stack, glaze } from './stack.js'
import { Batch, centerZ, rgb, dye } from './material.js'
import { formula } from './formulas.js'
import { Atmos, ClaySurface } from './look.js'
import { Toolkit, actions } from './toolkit.js'
import { History, snapshot, restore } from './history.js'
import binary from '../../assets/material.wasm'
let api, loadError
// Mobile WebViews restrict synchronous Wasm compilation on the UI thread.
// Initialise in parallel with the clock, then reuse one instance for all batches.
export const ready = (async () => {
  try {
    const { instance } = await WebAssembly.instantiate(binary, {})
    api = instance.exports
    return true
  } catch (error) {
    loadError = error
    return false
  }
})()
export function core() {
  if (!api) throw loadError || new Error('Material engine is still loading')
  return api
}
export function supported(e) {
  return !!(e.renderer || e.software) && !!api
}
const ZERO = V(),
  vertical = V(0, 0, 1)
const friction = {
  ice: 1.21,
  cloud: 1.02,
  sticky: 0.78,
  water: 1.04,
  butter: 0.76,
  pearl: 0.91,
  jelly: 0.88,
  foam: 1.21,
}
class Bench {
  constructor(e, c) {
    this.e = e
    this.c = c
    this.sound = e.sound
    this.sound.prime(3)
    this.sound.prime(4)
    const low =
      !e.renderer ||
      e.prefs.quality === 1 ||
      (navigator.hardwareConcurrency || 8) < 5 ||
      (e.prefs.quality === 0 && innerWidth < 600)
    this.span = 3.02
    this.studio = true
    const b = (this.batch = new Batch(
      core(),
      c,
      low ? 64 : e.prefs.quality === 2 ? 100 : 82,
      low ? 0.133 : 0.114,
    ))
    this.hinge = group(e.root)
    this.spin = group(this.hinge)
    this.mat = group(this.spin)
    this.mat.position.z = -centerZ(c) * 0.774
    this.hinge.rotation.x = -0.512
    this.spin.rotation.z = c.turn
    this.look = new Atmos(e, this.mat, c)
    this.look.remap(c, b.cfg)
    this.body = new ClaySurface(this.mat, b, this.look, c)
    this.threads = new DrawnGel(this.mat, b, this.look, c)
    this.shell = c.crust === 'none' ? null : new Stack(this, [{ c }])
    this.filling = new Chunks(e, this.mat, c, b, this.shell)
    this.history = new History(this)
    this.kit = new Toolkit(e, this.mat)
    this.act = 'auto'
    this.ink = '#ee604f'
    this.topping = c.trim === 'none' ? 'rainbow' : c.trim
    this.count = 0
    this.gather = 0
    this.t = 0
    this.live = this.shell ? 0.065 : 1.27
    this.lastStats = -1
    this.startCount = b.n
    this.lastTick = -1
    this.lastMoves = 0
    this.toolVisible = true
    this.zoom(c.scale || 1)
  }
  wake(t = 1.63) {
    this.e.draw(0.175)
    this.live = Math.max(this.live, t)
  }
  zoom(scale) {
    this.spin.scale.setScalar(clamp(scale, 0.69, 1.68))
    this.e.draw(0.12)
  }
  select(name) {
    const a = actions.find((x) => x[0] === name)
    if (!a) return
    this.e.cancel()
    this.kit.hide()
    this.act = name
    this.e.hint(a[2])
    this.e.draw(0.1)
    this.notify?.()
  }
  pose(x, y, z) {
    const a = this.spin.rotation.z,
      b = this.hinge.rotation.x
    const xx = x / this.spin.scale.x,
      yy = (y / this.spin.scale.y + Math.sin(b) * (z + this.mat.position.z)) / Math.cos(b)
    return V(xx * Math.cos(a) + yy * Math.sin(a), yy * Math.cos(a) - xx * Math.sin(a), z)
  }
  // Pick the closest visible particle on a ray. A screen-space kernel removes
  // gaps at the silhouette. The shell is sampled separately so its holes work.
  pick(p) {
    const b = this.batch,
      d = b.p,
      m = this.mat.matrixWorld.elements,
      s = this.spin.scale.x
    let best = -99,
      index = -1,
      plate = null,
      point = null,
      front = -99
    const score = (x, y, z, r) => {
      const u = x * m[0] + y * m[4] + z * m[8] + m[12] - p.x
      const v = x * m[1] + y * m[5] + z * m[9] + m[13] - p.y
      const d = (u * u + v * v) / (r * r * s * s)
      if (d > 1) return -100
      return x * m[2] + y * m[6] + z * m[10] + m[14] - d * r * 1.18
    }
    for (let i = 0; i < b.n; i++) {
      const k = 20 * i,
        h = score(d[k], d[k + 1], d[k + 2], b.dia * 1.59)
      if (h > best) {
        best = h
        index = i
      }
    }
    if (index !== -1) point = this.pose(p.x, p.y, Math.min(2.28, d[index * 20 + 2] + 0.056))
    if (this.shell) {
      const hit = this.e.hit(p, this.shell.items)
      if (hit && hit.point.z > best - 0.025) {
        const k = hit.faceIndex * 9
        plate = hit.object.sheet.cells.find(
          (q) => q.state !== 4 && ((k >= q.start && k < q.end) || (k >= q.start2 && k < q.end2)),
        )
        if (plate) {
          point = this.mat.worldToLocal(hit.point.clone())
          front = hit.point.z
        }
      }
    }
    return { point: point || this.pose(p.x, p.y, 0.06), index, plate }
  }
  down(p) {
    this.shell?.finish()
    const hit = this.pick(p),
      a = hit.point,
      s = this.sound
    const item = (p.action = this.act)
    const w = (p.work = {
      age: 0,
      start: a.clone(),
      point: a.clone(),
      old: a.clone(),
      v: V(1, 0, 0),
      id: hit.index,
      chip: hit.plate,
      drag: 0,
      frame: 0,
      open: 0,
      trigger: 0,
      carried: null,
      originTurn: this.spin.rotation.z,
      originTilt: this.hinge.rotation.x,
      painted: 0,
      started: false,
      seq: 0,
      impulse: 0,
      roll: 0,
    })
    if (item === 'view') return
    if (this.e.hands.size === 1) this.history.mark()
    this.wake()
    const bubble = this.filling.items.find(
      (q) =>
        q.kind === 'bubble' &&
        !q.gone &&
        this.screen(q.p).distanceTo(V(p.x, p.y, 0)) < q.r * this.spin.scale.x + 0.031,
    )
    if (bubble) {
      this.filling.pop(bubble)
      w.popped = true
      if (item === 'air') return
    }
    if (item === 'peel' && w.chip) {
      const q = w.chip
      if (!q.state) this.shell.snap(q, a, 'peel')
      q.state = 3
      q.vel.set(0, 0, 0)
      w.carried = q
      w.startRot = q.quat.clone()
      s.play('tiny', p.x, 0.71)
      s.buzz(1)
    } else if (w.chip && item !== 'sprinkle' && item !== 'paint' && item !== 'air') {
      s.play('knock', p.x, 0.81, 1.26 - this.c.thickness * 0.5)
      s.buzz(1)
      this.shell.strike(a, item === 'hammer' ? 0.388 : 0.315, item === 'hammer' ? 1.297 : 0.156, item, p)
    } else if (hit.index >= 0) {
      if (['stretch', 'auto', 'fold', 'squeeze', 'whisk', 'palm', 'rolling'].includes(item)) {
        w.squish = true
        s.contact('press', w, this.c.gel, p.x, p.pressure)
      }
      s.play(
        ['water', 'jelly', 'sticky'].includes(this.c.gel) ? 'wet' : 'soft',
        p.x,
        0.69,
        friction[this.c.gel] || 0.96,
      )
      s.buzz(p.pen && p.pressure > 0.68 ? 2 : 1, 'soft')
    }
    w.freq = 0
    if (item === 'air') {
      w.bubble = this.filling.bubble(a, 0.044)
      s.play('flow', p.x, 0.42, 1.14)
    }
    if (item === 'sprinkle') this.filling.sprinkle(a, this.topping, 10)
    if (item === 'inject') this.inject(a, 7)
    if (item === 'paint') this.dyeAt(a, 0.23, 0.93)
    if (item === 'squeeze') {
      const r = 0.63
      w.fingers = [-1, 1].map((t) => {
        const x = a.x + t * r
        const k = this.batch.pick(x, a.y)
        return V(x, a.y, k >= 0 ? this.batch.p[20 * k + 2] : centerZ(this.c))
      })
    }
    if (['stretch', 'fold', 'squeeze'].includes(item)) this.sound.play('peel', p.x, 0.52)
    // A tap shorter than one animation frame still displaces material.
    if (!hit.plate && hit.index >= 0 && ['auto', 'hammer', 'palm'].includes(item)) {
      const k = hit.index * 20
      this.batch.p[k + 5] -= 1.9
      this.batch.p[k + 15] = 0.63
    }
  }
  screen(p) {
    const v = p.clone().applyMatrix4(this.mat.matrixWorld)
    v.z = 0
    return v
  }
  move(p) {
    const w = p.work
    if (!w) return
    w.drag += Math.hypot(p.x - p.px, p.y - p.py)
    const tool = p.action
    if (tool === 'view') {
      this.spin.rotation.z = w.originTurn + (p.x - p.ox) * 1.41
      this.hinge.rotation.x = clamp(w.originTilt - (p.y - p.oy) * 0.64, -1.155, -0.028)
      this.notify?.()
      return
    }
    w.impulse = Math.min(6, Math.hypot(p.vx, p.vy))
    if (tool === 'sprinkle' || tool === 'air') return
    const c = this.c
    if (w.impulse > 0.128) {
      const wet = ['water', 'sticky', 'pearl', 'jelly', 'custard'].includes(c.gel)
      const noise =
        tool === 'knife'
          ? 'cut'
          : tool === 'comb' || tool === 'sweep' || c.gel === 'ice'
            ? 'sand'
            : tool === 'rolling'
              ? 'spin'
              : c.gel === 'crunch'
                ? 'grit'
                : wet
                  ? 'wet'
                  : 'rub'
      this.sound.play(
        noise,
        p.x,
        clamp(0.19 + w.impulse * 0.105, 0.15, noise === 'cut' ? 0.36 : 0.72),
        friction[c.gel] || 0.9,
      )
    }
  }
  up(p, cancel) {
    const w = p.work
    if (!w) return
    if (w.carried) {
      const q = w.carried
      q.state = 1
      q.age = 0.081
      q.vel.set(clamp((p.vx || 0) * 0.213, -1.43, 1.43), clamp((p.vy || 0) * 0.253, -1.65, 1.65), 0.24)
      q.omega.set(1.8, -3.71, 1.3)
      this.sound.play('tiny', p.x, 0.41)
    }
    if (!cancel && p.action !== 'view') {
      if (w.squish) this.sound.contact('release', w, this.c.gel, p.x, w.lastPress || p.pressure, 0, w.drag)
      if (this.shell && p.action === 'auto' && w.chip && !w.chip.state && p.start != null) {
        const extra = clamp((performance.now() - p.start) * 0.001 - w.age, 0, 0.63)
        if (extra > 0.09) this.shell.strike(w.point, 0.392, 3.61 * extra, 'poke', p)
      }
      if (['stretch', 'auto', 'fold', 'whisk', 'squeeze'].includes(p.action) && w.drag > 0.12) {
        this.sound.play('peel', p.x, 0.46, 0.974)
        this.foam(w.point, w.drag)
      }
      if (p.action === 'knife') this.sound.play('click', p.x, 0.41, 1.1)
      this.count++
      this.wake(3.42)
      this.notify?.()
    }
    p.work = null
  }
  foam(at, drag = 1) {
    if (this.c.air <= 0.025 || (this.shell && this.shell.percent < 0.061)) return
    const b = this.batch
    const n = Math.min(25, Math.floor(this.c.air * drag * 7) + 1)
    for (let j = 0; j < n; j++) {
      const k = b.pick(at.x + rand(-0.44, 0.44), at.y + rand(-0.42, 0.41))
      if (k < 0) continue
      const pos = V().fromArray(b.p, k * 20)
      b.p[k * 20 + 16] = Math.min(1, b.p[k * 20 + 16] + 0.591)
      pos.z += 0.064
      const r = rand(0.022, 0.076)
      if (this.filling.items.every((q) => q.kind !== 'bubble' || q.p.distanceTo(pos) > r + q.r * 0.69))
        this.filling.bubble(pos, r)
    }
  }
  aerate() {
    if (this.shell && this.shell.percent < 0.061) {
      this.crumble(false)
      this.foamPending = this.t + 0.96
      return
    }
    this.c.air = Math.max(0.36, this.c.air)
    for (let i = 0; i < 6; i++) this.foam({ x: rand(-0.448, 0.448), y: rand(-0.432, 0.432) }, 2.45)
    this.wake(0.81)
  }
  inject(point, num = 5) {
    const b = this.batch
    if (b.n >= Math.min(this.startCount + 1630, b.max)) {
      this.e.notify?.('这团泥已经装满了，可以重新配一团')
      return
    }
    const points = []
    for (let i = 0; i < num; i++) {
      const a = (i * tau) / num,
        rad = Math.random() * 0.127
      points.push({
        p: [
          clamp(point.x + rad * Math.cos(a), -1.72, 1.72),
          clamp(point.y + rad * Math.sin(a), -1.72, 1.72),
          clamp(point.z - 0.089 + rand(0, 0.132), 0.127, 2.05),
        ],
        color: rgb(this.ink),
        liquid: 0.875,
        v: [rand(-0.55, 0.55), rand(-0.63, 0.69), -0.7],
      })
    }
    b.add(points)
    this.sound.play('ooze', point.x, 0.69, 1.06)
  }
  dyeAt(point, r, strength) {
    const p = this.batch.p,
      dye = rgb(this.ink)
    for (let i = 0; i < this.batch.n; i++) {
      const k = 20 * i
      const d2 = (point.x - p[k]) ** 2 + (point.y - p[k + 1]) ** 2 + (point.z - p[k + 2]) ** 2 * 0.45
      if (d2 > r * r) continue
      const f = strength * (1 - d2 / (r * r))
      for (let j = 0; j < 3; j++) p[k + 9 + j] += (dye[j] - p[k + 9 + j]) * f
      p[k + 15] = Math.max(0.5, p[k + 15])
    }
    this.batch.changed = true
    this.sound.play('water', point.x, 0.34, 0.93)
  }
  maintain(id, dt, slot) {
    const p = id,
      w = p.work,
      act = p.action
    if (!w || act === 'view' || (w.popped && act === 'air')) return slot
    const b = this.batch,
      s = this.sound,
      a = w.start,
      old = w.old
    let tip = this.pose(p.x, p.y, a.z)
    tip.x = clamp(tip.x, -1.89, 1.89)
    tip.y = clamp(tip.y, -1.89, 1.89)
    const elapsed = p.start == null ? 0 : (performance.now() - p.start) * 0.001
    const touchDt = Math.min(0.384, Math.max(dt, elapsed - w.age))
    w.age += touchDt
    w.freq -= touchDt
    w.impulse *= Math.exp(-11.4 * touchDt)
    w.wide = p.contactWidth || 1
    const age = w.age,
      move = tip.distanceTo(a)
    const press =
      (p.pen ? clamp(0.17 + p.pressure) : 0.22 + 0.78 * (1 - Math.exp(-age * 6.9))) * this.e.prefs.softness
    const size = ['auto', 'stretch', 'peel'].includes(act) ? clamp(p.contactWidth || 1, 0.728, 1.425) : 1
    const ksize = (0.642 + this.c.scoop * 0.704) * size
    const dist = Math.hypot(p.x - (w.lastX ?? p.x), p.y - (w.lastY ?? p.y)) / this.spin.scale.x
    w.lastX = p.x
    w.lastY = p.y
    const atHeight = (z) => {
      tip = this.pose(p.x, p.y, z)
      tip.x = clamp(tip.x, -1.89, 1.89)
      tip.y = clamp(tip.y, -1.89, 1.89)
    }
    let direction = V(tip.x - old.x, tip.y - old.y, 0)
    if (direction.length() > 0.006) w.v.lerp(direction.normalize(), 0.749).normalize()
    const dir = w.v,
      axis = V(-dir.y, dir.x, 0)
    let angle = Math.atan2(dir.y, dir.x),
      lean = 0,
      raise = 0,
      show = tip.clone()
    const startslot = slot
    const use = (mode, r, force, dest, from = a, normal = axis, power = 1, width = 0.32, rot = 0) => {
      if (slot >= 6) return
      b.hit(
        slot++,
        mode,
        r,
        force,
        !w.started || w.mode !== mode,
        from.toArray(),
        dest.toArray(),
        old.toArray(),
        normal.toArray(),
        power,
        width,
        rot,
        age,
      )
      w.mode = mode
    }
    if (this.shell && act !== 'peel' && act !== 'sprinkle' && act !== 'air' && act !== 'paint') {
      const r = act === 'palm' ? 0.661 : act === 'squeeze' ? 0.58 : act === 'knife' ? 0.29 : 0.388
      if (w.chip && w.chip.state === 0) tip.z = a.z
      else if (dist > 0.024 || w.frame % 4 === 0) {
        const hit = this.pick(p)
        if (hit.plate) {
          tip.copy(hit.point)
          w.chip = hit.plate
        }
      }
      if (act === 'hammer') {
        if (w.freq <= 0) {
          w.freq = 0.349
          this.shell.strike(tip, r, 1.269 * press, act, p)
          s.play('knock', p.x, 0.82, 0.82)
          s.buzz(2)
        }
      } else if (age > 0.069 || act === 'knife') {
        const stress =
          touchDt *
            press *
            (act === 'knife' ? 13.5 : act === 'squeeze' ? 6.9 : act === 'palm' ? 4.95 : 4.31) +
          Math.min(0.314, dist * 0.62)
        this.shell.strike(tip, r * ksize, stress, act, p)
      }
    }
    const front = b.pick(tip.x, tip.y)
    if (
      !w.carried &&
      (!w.chip || w.chip.state !== 0) &&
      ['stretch', 'auto', 'fold', 'squeeze', 'whisk', 'palm', 'rolling'].includes(act) &&
      (front >= 0 || w.squish)
    ) {
      if (!w.squish) {
        w.squish = true
        s.contact('press', w, this.c.gel, p.x, press)
      }
      w.lastPress = press
      s.contact(
        'hold',
        w,
        this.c.gel,
        p.x,
        press,
        w.impulse + (act === 'whisk' ? 1.6 : 0),
        move + (act === 'stretch' ? 0.32 : 0),
      )
    }
    const z = front < 0 ? 0.042 : b.p[front * 20 + 2] + 0.055
    if (w.carried) {
      const node = w.carried
      atHeight(clamp(a.z + 0.214 + 0.252 * Math.sin(Math.min(1.27, move)), 0.22, 2.15))
      node.pos.lerp(tip, 0.56)
      node.quat
        .copy(w.startRot)
        .premultiply(
          new T.Quaternion().setFromAxisAngle(
            V(0.27, 0.91, 0.19).normalize(),
            Math.min(2.21, move * 2.71 + age * 0.53),
          ),
        )
      show.copy(tip)
      angle = 0
    } else if (act === 'stretch' || (act === 'auto' && move > 0.116)) {
      const lift = act === 'stretch' ? 0.713 : 0.23
      atHeight(clamp(a.z + lift * (1 - Math.exp(-age * 8)) + move * 0.14, 0.18, 2.114))
      use(
        act === 'stretch' ? 10 : 1,
        (act === 'stretch' ? 0.231 : 0.412) * ksize,
        act === 'stretch' ? 1 : 0.86,
        tip,
      )
      show.copy(tip).addScaledVector(vertical, 0.051)
    } else if (act === 'auto' || act === 'peel') {
      atHeight(Math.max(0.148, a.z - 0.451 * press))
      use(3, 0.231 * ksize, press, tip)
      show.copy(tip)
      show = this.pose(p.x, p.y, Math.max(z, tip.z) + 0.018)
    } else if (act === 'squeeze') {
      const sep = clamp(0.69 - 0.532 * press - 0.203 * (p.y - p.oy), 0.094, 0.735)
      for (const [idx, sign] of [-1, 1].entries()) {
        const finger = w.fingers[idx],
          dest = V(tip.x + sep * sign, tip.y, Math.max(0.14, finger.z - 0.081))
        use(2, 0.641 * ksize, 0.91, dest, finger)
        if (this.shell) this.shell.strike(finger, 0.401, touchDt * 3.98 * press, act, p)
        if (this.toolVisible) this.kit.locate(startslot + idx, dest, 0, 0, 0.15)
      }
    } else if (act === 'hammer' || act === 'palm') {
      const d = act === 'hammer' ? 1 - Math.min(1, (age % 0.349) * 3.9) : 0
      const r = act === 'hammer' ? 0.21 : 0.437
      tip.z = clamp(a.z + (0.29 - 0.79 * press) + d * 0.58, r * 0.55, 2.047)
      use(4, r * ksize, press, tip)
      show.copy(tip)
      show.z = Math.max(0.078, z - 0.069, tip.z - 0.153)
      angle = 0
      if (act === 'hammer') {
        lean = (1 - d) * 0.41
        if (w.impulse < 0.138 && Math.floor(age / 0.349) > w.seq) {
          w.seq++
          s.play('thud', p.x, 0.49)
          s.buzz(2, 'soft')
        }
      }
    } else if (act === 'knife') {
      tip.z = Math.max(0.022, a.z - press * 2.1)
      const offset = Math.max(0, Math.min(0.55, dist * 0.52))
      use(5, 0.134 * ksize, 0.96, tip, a, axis, 1, 0.346 + offset)
      show.copy(tip)
      show.z = Math.max(0.047, Math.max(z, Math.min(a.z, 1.08)) - 0.135 * press)
      if (w.seq === 0 && age > 0.108) {
        s.play('cut', p.x, 0.49, 0.764)
        w.seq++
      }
    } else if (act === 'fold') {
      const rot = clamp((move + 0.21 * age) * 2.2, 0, Math.PI)
      tip.z = clamp(a.z + 0.556 * Math.sin(rot) - (0.14 * rot) / Math.PI, 0.21, 2.1)
      use(9, 0.793 * ksize, 0.95, tip, a, dir, 1, 0.62, rot)
      show.copy(tip)
      show.z = Math.max(z - 0.16, 0.076, tip.z - 0.26)
    } else if (act === 'rolling' || act === 'sweep') {
      if (act === 'rolling') axis.set(1, 0, 0)
      const height = Math.max(
        z,
        0,
        ...[-0.479, -0.225, 0.226, 0.478].map((x) => {
          const i = b.pick(tip.x + x, tip.y)
          return i < 0 ? 0 : b.p[i * 20 + 2] + 0.045
        }),
      )
      tip.z = act === 'sweep' ? 0.159 : Math.max(0.117, height + 0.148 - 0.186 * press)
      use(
        6,
        act === 'sweep' ? 0.193 : 0.253,
        0.928,
        tip,
        a,
        axis,
        1,
        (act === 'sweep' ? 0.406 : 0.604) * ksize,
      )
      show.copy(tip)
      show.z = act === 'rolling' ? Math.max(0.033, height - 0.068) : Math.max(0.03, z - 0.091)
      if (act === 'rolling') {
        angle = 0
        w.roll -= (tip.y - old.y) / 0.15
        lean = w.roll
      }
    } else if (act === 'comb') {
      tip.z = Math.max(0.154, a.z - 0.472 * press)
      for (let j = 0; j < 4; j++) {
        const q = tip.clone()
        q.x += (j - 1.5) * 0.159
        use(3, 0.088 * ksize, 0.85, q)
      }
      show.copy(tip)
      angle = 0
    } else if (act === 'whisk') {
      const rot = (p.x - p.ox < -0.08 ? -1 : 1) * (0.055 + press * 0.041)
      tip.z = Math.max(0.168, Math.min(a.z, z) - 0.34)
      use(7, 0.919 * ksize, 1, tip, a, axis, 0.43, 0.36, rot)
      angle = age * 7
      show.copy(tip)
      s.play('wet', p.x, 0.38, 0.872)
    } else if (act === 'air' && w.bubble && !w.bubble.gone) {
      const q = w.bubble
      q.r = Math.min(0.75, 0.052 + age * 0.37 * ksize)
      if (q.i >= 0) {
        q.delta.z = q.r * 0.27 + 0.053
        b.p[q.i * 20 + 16] = Math.min(1, q.r * 1.95)
      }
      if (q.r > 0.684) {
        this.filling.pop(q)
        s.play('snap', p.x, 0.91, 0.671)
      } else s.play('rub', p.x, 0.25, 0.81 + q.r * 0.66)
    } else if (act === 'inject' || act === 'paint' || act === 'sprinkle') {
      tip.z = z
      const period = act === 'sprinkle' ? 0.139 : act === 'paint' ? 0.063 : 0.09
      if (w.freq <= 0) {
        w.freq = period
        if (act === 'inject') {
          this.inject(tip, 5)
          if (this.shell) this.shell.strike(tip, 0.307, 0.857, act, p)
        }
        if (act === 'paint') {
          this.dyeAt(tip, 0.237 * ksize, 0.762)
          if (this.shell && w.chip && w.chip.state === 0) this.shell.strike(w.chip.pos, 0.21, 0.51, act, p)
        }
        if (act === 'sprinkle') this.filling.sprinkle(tip, this.topping, 6)
      }
      show.copy(tip)
      show.z += act === 'paint' ? 0.127 : -0.057
      angle = 0
    }
    if (act !== 'squeeze' && this.toolVisible) this.kit.locate(startslot, show, angle, lean, raise)
    if (!['air', 'sprinkle', 'inject', 'peel'].includes(act)) {
      const at = V(tip.x, tip.y, z)
      this.filling.touch(at, (act === 'palm' ? 0.459 : 0.24) * ksize, act, dir)
    }
    w.point.copy(tip)
    w.old.copy(tip)
    w.started = true
    w.frame++
    return slot
  }
  recolor(key, hex) {
    const c = this.c
    c[key] = hex
    if (key !== 'skin') {
      const palette = [c.base, c.second, c.heart].map(rgb)
      for (let i = 0; i < this.batch.n; i++) {
        const p = this.batch.p,
          k = i * 20
        const color = dye(c, p[k + 6], p[k + 7], p[k + 8] - centerZ(c), () => p[k + 18], p[k + 13], palette)
        p.set(color.slice(0, 3), k + 9)
      }
    }
    this.look.remap(c, this.batch.cfg)
    this.batch.changed = true
    this.e.draw(0.07)
  }
  compact() {
    this.history.mark()
    this.gather = 0.99
    this.wake(2.3)
    this.sound.play('soft', 0, 0.921, 0.872)
  }
  coat(parameters) {
    return glaze(this, parameters)
  }
  crumble(mark = true) {
    if (!this.shell) return
    const top = this.shell.unpeeled()
    if (!top) return
    if (mark) this.history.mark()
    this.peeling = top
    this.unveil = 0.01
    this.wake(3.37)
  }
  tick(dt) {
    if (this.quarter) {
      const a = Math.min(this.quarter, this.e.prefs.gentle ? Math.PI / 2 : dt * 5.25)
      this.spin.rotation.z += a
      this.quarter -= a
      this.e.draw(0.1)
    }
    this.t += dt
    if (this.foamPending && this.t >= this.foamPending) {
      this.foamPending = 0
      this.aerate()
    }
    const e = this.e,
      b = this.batch,
      s = this.shell,
      f = this.filling
    b.contacts.fill(0)
    this.kit.hide()
    this.kit.pick(this.act, this.ink)
    let slot = 0,
      touch = false
    for (const p of e.hands.values()) {
      if (!p.work) continue
      slot = this.maintain(p, dt, slot)
      if (p.action !== 'view') touch = true
    }
    if (s) {
      if (this.unveil > 0) {
        this.unveil += dt * 1.31
        for (const q of (this.peeling || s.outer).cells)
          if (!q.state && q.n.z >= 1 - this.unveil * 2.07) s.snap(q, q.sheet.info.center, 'peel')
        if (this.unveil > 1.06) {
          this.unveil = 0
          this.peeling = null
        }
      }
      if (s.tick(dt) || s.openings.length) this.live = Math.max(this.live, 0.43)
      slot = s.force(slot, dt)
    }
    if (this.gather > 0 && slot < 6) {
      const z = [0, 0, 0]
      b.hit(slot++, 11, 0.8, 1, false, z, z, z)
      this.gather -= dt
    }
    if (touch) this.live = 2.48
    if (this.live > 0) {
      this.live -= dt
      if (!s || s.broken || b.steps < 3 || b.n > this.startCount) {
        b.update(dt)
        s?.runoff(dt)
      }
      if (b.metrics[4] > 7) this.sound.play('soft', 0, clamp(b.metrics[4] * 0.004, 0.11, 0.651), 0.941)
      if (touch && b.metrics[1] > 8) this.sound.play('grit', 0, 0.352, 1.36)
      e.draw(0.062)
    }
    if (b.changed) {
      this.body.update()
      this.threads.update(this)
    }
    if (f.update(dt)) e.draw(0.12)
    if (this.t - this.lastStats > 0.17) {
      this.notify?.()
      this.lastStats = this.t
    }
    this.look.update()
  }
  save() {
    return snapshot(this)
  }
  load(data) {
    restore(this, data)
  }
  destroy() {
    this.look.dispose()
    this.batch.dispose()
  }
}
export const studio =
  (id, over = {}) =>
  (e) =>
    new Bench(e, formula(id, over))
