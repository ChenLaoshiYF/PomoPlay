import { group, skin, V } from './graphics.js'
import { Shell } from './studio/crust.js'
import { clamp } from './common.js'

// Reuse the same closed, two-sided fracture surface as the workbench.
// Here the solid core is an elastic lattice instead of a particle fill.
export class WaxCoating {
  constructor(stage, parent, color, index) {
    const c = {
      crust: 'wax',
      orbRadius: 0.962,
      seed: 8041 + 329 * index,
      thickness: [0.44, 0.584, 0.36][index],
      brittle: [0.642, 0.493, 0.83][index],
      core: 0,
      gravity: 1,
    }
    const outside = skin(color, { gloss: 0.316, grain: 0.27, gel: 0.142, accent: '#f3ead6', pattern: 12 })
    const inside = skin(color, { gloss: 0.149, grain: 0.72, accent: '#a98b67', pattern: 13 })
    const pose = group(parent)
    const angle = Math.atan(0.235)
    this.cos = Math.cos(angle)
    this.sin = Math.sin(angle)
    this.z = c.orbRadius + 0.003
    pose.position.set(0, -this.z * this.cos, -this.z * this.sin)
    pose.rotation.x = -Math.PI * 0.5 + angle
    this.sheet = new Shell(stage, pose, null, c, null, { outside, inside })
    this.sheet.geometry.o.geometry.setAttribute('rest', this.sheet.geometry.o.geometry.attributes.localPoint)
    this.at = V()
  }
  press(p, t, dt) {
    const sheet = this.sheet
    const z = Math.sqrt(Math.max(0.001, 0.962 ** 2 - p.x * p.x - p.y * p.y))
    const at = this.at.set(p.x, p.y * this.sin - z * this.cos, this.z + p.y * this.cos + z * this.sin)
    const q = sheet.find(at, 0.431)
    const locked = q && !q.state
    const radius = (0.409 + 0.245 * Math.min(0.95, t.age)) * (0.69 + 0.31 * t.wide)
    const force = dt ? dt * (5.25 * t.f + Math.min(1.47, t.speed || 0)) : 0.194
    if (z > 0.056 && (!dt || locked || t.age < 1.85)) sheet.strike(at, radius, force, 'poke', p)
    if (locked) {
      t.f *= 0.157 + 0.334 * clamp(q.wear / q.limit)
    }
    return locked
  }
  tick(dt) {
    const sheet = this.sheet
    const moving = sheet.tick(dt)
    return moving || sheet.waves.length > 0
  }
}
