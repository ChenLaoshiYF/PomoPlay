import { T, V } from '../graphics.js'
import { restoreStack } from './stack.js'
import { centerZ } from './material.js'
function serializeChunk(q) {
  return [
    q.kind,
    ...q.p.toArray(),
    q.r,
    q.col,
    ...q.normal.toArray(),
    q.spin,
    q.i,
    ...q.delta.toArray(),
    q.a?.gid ?? -1,
    q.static ? 1 : 0,
    q.life,
    q.free ? 1 : 0,
    ...q.v.toArray(),
    q.fall,
    q.splash ? 1 : 0,
  ]
}
export function snapshot(st) {
  const s = st.shell
  return {
    body: st.batch.save(),
    config: { ...st.c },
    layers: s ? s.save() : [],
    dia: st.batch.dia,
    startCount: st.startCount,
    ops: st.count,
    chips: s
      ? s.cells.map((q) => [
          q.wear,
          q.rip,
          q.state === 3 ? 1 : q.state,
          q.age,
          ...q.pos.toArray(),
          ...q.quat.toArray(),
          ...q.vel.toArray(),
          ...q.omega.toArray(),
        ])
      : [],
    pieces: st.filling.items.filter((q) => !q.gone).map(serializeChunk),
    pops: st.filling.bursts,
    turn: st.spin.rotation.z,
    tilt: st.hinge.rotation.x,
    zoom: st.spin.scale.x,
  }
}
export function restore(st, entry) {
  const { batch: b, filling: f } = st
  st.e.cancel()
  st.peeling = null
  st.foamPending = 0
  st.unveil = 0
  st.gather = 0
  st.longest = 0
  Object.assign(st.c, entry.config)
  const m = entry.body
  st.spin.rotation.z = entry.turn
  st.hinge.rotation.x = entry.tilt
  st.spin.scale.setScalar(entry.zoom)
  b.dia = entry.dia || b.dia
  b.setParams(st.c)
  b.restore(m)
  st.mat.position.z = -centerZ(st.c) * 0.774
  st.startCount = entry.startCount || st.startCount
  st.count = entry.ops || 0
  restoreStack(st, entry.layers)
  st.look.remap(st.c, b.cfg)
  const s = st.shell
  if (s) {
    for (const layer of s.sheets) {
      layer.broken = 0
      layer.openings = []
      layer.waves.length = 0
      layer.breakArea = 0
      layer.exposed.fill(0)
      layer.burst = 0
      layer.dirty = false
    }
    for (let i = 0; i < s.cells.length; i++) {
      const a = entry.chips[i],
        q = s.cells[i]
      if (!a) continue
      q.wear = a[0]
      q.rip = a[1]
      q.state = a[2]
      q.age = a[3]
      q.push = 0
      q.pos.fromArray(a, 4)
      q.quat.fromArray(a, 7)
      q.restHeight = q.state === 2 && q.pos.z > 0.16 ? q.pos.z : 0
      q.vel.fromArray(a, 11)
      q.omega.fromArray(a, 14)
      if (q.state) q.sheet.broken++
      q.change = true
    }
    for (const layer of s.sheets) {
      layer.geometry.flush()
      layer.lines.refresh()
    }
  }
  f.clear()
  f.bursts = entry.pops
  for (const a of entry.pieces) {
    const q = f.unit(a[0], V().fromArray(a, 1), a[4], a[5], V().fromArray(a, 6))
    q.spin = a[9]
    q.i = a[10]
    q.delta.fromArray(a, 11)
    q.a = a[14] >= 0 ? s?.cells[a[14]] : null
    q.static = !!a[15]
    q.life = a[16]
    q.free = !!a[17]
    if (a.length >= 23) {
      q.v.fromArray(a, 18)
      q.fall = a[21]
      q.splash = !!a[22]
    }
  }
  f.update(0)
  st.wake(0.6)
  st.notify?.()
}
export class History {
  constructor(st) {
    this.st = st
    this.past = []
    this.future = []
  }
  mark() {
    this.future.length = 0
    this.past.push(snapshot(this.st))
    if (this.past.length > 14) this.past.shift()
    this.st.notify?.()
  }
  visit(back = true) {
    const a = back ? this.past : this.future,
      b = back ? this.future : this.past
    if (!a.length) return false
    b.push(snapshot(this.st))
    restore(this.st, a.pop())
    return true
  }
}
