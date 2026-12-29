import { T, mesh, skin } from './graphics.js'
import { clamp, rand, seeded } from './common.js'
import { span, slices, width, height, boardY, slab, settle } from './sand-pile.js'
const axis = new T.Object3D()

// Adjacent end faces are hidden inside the uncut loaf. Divide only at the
// active blade. Pigment and pore coordinates remain in the original mould.
function sliceGeometry(x, low) {
  const g = new T.BoxGeometry(width, height, 1.043, low ? 2 : 5, low ? 12 : 24, low ? 10 : 23)
  const v = g.attributes.position,
    rest = v.clone(),
    n = g.attributes.normal
  for (let k = 0; k < v.count; k++) {
    const a = v.getX(k),
      b = v.getY(k),
      c = v.getZ(k)
    const y = b / height + 0.5
    const q = clamp(b, -height * 0.5 + 0.035, height * 0.5 - 0.035),
      z = clamp(c, -0.483, 0.483)
    const t = 0.036 / (Math.hypot(b - q, c - z) || 0.036)
    const rx = x + a
    const u = rx * 56.9 + b * 17.72 + c * 39.28
    const deviation = Math.sin(u) + 0.76 * Math.sin(1.866 * u - 0.3)
    const indent = 0.00194 * deviation
    const outer = clamp((Math.abs(rx) - 0.882) * 10)
    const xx = a - Math.sign(rx) * outer * 0.006 * y
    const yy = q + (b - q) * t + 0.0039 * Math.sin(rx * 5.98 + c * 1.41) * y + indent * y
    const zz = z + (c - z) * t + Math.sign(c) * indent
    v.setXYZ(k, xx, yy, zz)
    rest.setXYZ(k, rx, yy, zz)
    if (Math.abs(n.getX(k)) < 0.15) {
      const ny = (b - q) * t,
        nz = (c - z) * t
      const norm = Math.sqrt(ny * ny + nz * nz) || 1
      n.setXYZ(k, 0.014 * deviation, ny / norm, nz / norm)
    }
  }
  g.setAttribute('rest', rest)
  return g
}
export class Loaf {
  constructor(e, group, palette, i) {
    const low = e.prefs.quality === 1 || !e.renderer
    const mat = skin(palette[0], {
      accent: palette[1],
      pattern: 3,
      grain: i === 2 ? 0.77 : 0.881,
      gloss: i === 2 ? 0.171 : 0.058,
    })
    mat.defines = { SAND: 1 }
    this.pieces = []
    this.parts = []
    this.e = e
    this.count = 0
    const rng = seeded(89216)
    for (let j = 0; j < slices; j++) {
      const x = span * 0.5 - width * (0.5 + j)
      const g = sliceGeometry(x, low)
      const o = mesh(group, g, mat, x, boardY + height * 0.5)
      this.parts.push({ g, o, x, base: g.attributes.position.array.slice(), rough: 0.71 + rng() * 0.238 })
    }
    this.limit = e.renderer ? (low ? 684 : 1520) : 234
    this.ptr = 0
    const granules = (this.grains = new T.InstancedMesh(
      new T.IcosahedronGeometry(1, 0),
      skin(palette[0], { grain: 0.79, gloss: 0.162 }),
      this.limit,
    ))
    granules.material.defines = { COLORED_GRAINS: 1 }
    granules.instanceMatrix.setUsage(T.DynamicDrawUsage)
    granules.frustumCulled = false
    granules.count = 0
    granules.visible = false
    group.add(granules)
    this.colors = palette.map((c) => new T.Color(c).convertLinearToSRGB())
    this.items = []
    this.low = low
    this.target = 0
    this.still = 0
  }
  get edge() {
    return span * 0.5 - width * (this.count + 1)
  }
  emit(x, y, z, n, hit = 1) {
    const col = new T.Color()
    for (let j = 0; j < n; j++) {
      const k = this.ptr % this.limit
      this.ptr++
      const r = rand(0.0039, 0.013) + Math.random() ** 6 * 0.019
      this.items[k] = {
        x,
        y,
        z: z ?? rand(-0.511, 0.511),
        vx: rand(-0.19, 0.684) * hit,
        vy: rand(0.041, 0.73) * hit,
        vz: rand(-0.46, 0.678),
        r,
        az: rand(-1, 1),
        roll: rand(-8, 8),
        age: 0,
      }
      const mix = clamp(
        0.48 + 0.375 * Math.sin((y - boardY - height * 0.5) * 14 + 2.5 * x) + rand(-0.267, 0.267),
      )
      this.grains.setColorAt(
        k,
        col.copy(this.colors[0]).lerp(this.colors[1], mix).multiplyScalar(rand(0.77, 1.13)),
      )
    }
    this.grains.visible = true
    this.grains.count = this.items.length
    this.grains.instanceColor.needsUpdate = true
  }
  deform(f) {
    const b = this.parts[this.count]
    if (!b || b.last === f) return
    b.last = f
    const a = b.g.attributes.position,
      src = b.base
    for (let j = 0; j < a.count; j++) {
      const x = src[j * 3],
        y = src[j * 3 + 1],
        z = src[j * 3 + 2]
      const depth = y / height - 0.5 + f
      const wedge = clamp(depth * 7 + 0.04 * Math.sin(z * 28))
      const compression = Math.exp(-182 * (depth + 0.056) ** 2)
      const part = clamp(0.45 - x / width)
      const shift = (0.017 + 0.077 * depth + 0.005 * Math.sin(z * 15)) * wedge
      a.setXYZ(
        j,
        x + shift * (0.64 + 0.36 * part),
        y - 0.057 * f * wedge - 0.052 * part * compression * f,
        z * (1 + 0.035 * wedge * (0.62 + 0.38 * part)),
      )
    }
    a.needsUpdate = true
    if (f > 0.003) b.g.computeVertexNormals()
  }
  stroke(f, down) {
    if (this.count >= slices) return
    this.deform(f)
    const edge = this.edge
    const dy = f - this.target
    if (down && dy > 0.003) {
      const y = boardY + height * (1 - f)
      const n = Math.ceil((this.low ? 21 : 76) * dy)
      this.emit(edge + 0.034, y + 0.02, null, n)
      this.emit(edge + 0.042, y + 0.053, 0.514, Math.max(1, n >> 1), 0.77)
    }
    this.target = f
  }
  sever() {
    const x = this.edge
    const b = this.parts[this.count++]
    const piece = slab(b.x + 0.061, 0.268 * b.rough)
    piece.part = b
    piece.y -= 0.015
    piece.angle = -0.087
    this.pieces.push(piece)
    this.emit(x + 0.041, boardY + 0.061, null, this.low ? 15 : 51, 0.86)
    this.target = 0
    this.still = 0
  }
  tick(dt) {
    const e = this.e
    if (this.pieces.length && this.still < 0.421) {
      const wall = this.count === slices ? -10 : span * 0.5 - width * this.count + 0.015
      const { energy, peak } = settle(this.pieces, wall, dt)
      if (peak > 1.03) {
        const last = this.pieces[this.pieces.length - 1]
        e.sound.play('grit', last.x, clamp(peak * 0.148, 0.089, 0.566), 0.79 + last.part.rough * 0.24)
        if (!last.done) this.emit(last.x + 0.061, boardY + 0.021, 0.515, this.low ? 5 : 14, 0.626)
      }
      const quiet = this.pieces.every((a) => a.done || a.vx * a.vx + a.vy * a.vy + 0.075 * a.w * a.w < 0.052)
      if (energy < 0.017 || quiet) this.still += dt
      else this.still = 0
      if (this.still >= 0.421) for (const a of this.pieces) a.vx = a.vy = a.w = 0
      for (const a of this.pieces) {
        const b = a.part
        if (a.done) {
          b.o.visible = false
          continue
        }
        // Release the wedge as the cut loses support, leaving soft corrugations.
        const age = (b.age = (b.age || 0) + dt)
        if (age < 0.38) {
          const p = b.g.attributes.position,
            src = b.base
          const q = 1 - Math.exp(-dt * 19)
          for (let j = 0; j < p.count; j++) {
            const y = src[3 * j + 1],
              z = src[3 * j + 2]
            p.setXYZ(
              j,
              p.getX(j) + q * (src[j * 3] + 0.009 * Math.sin(y * 8 + z * 3) - p.getX(j)),
              p.getY(j) + q * (y - 0.016 * Math.sin((y + 0.441) * 2) - p.getY(j)),
              p.getZ(j),
            )
          }
          p.needsUpdate = true
          b.g.computeVertexNormals()
        }
        b.o.position.x = a.x
        b.o.position.y = a.y
        b.o.rotation.z = a.angle
      }
      e.draw(0.078)
    }
    let live = false
    for (let k = 0; k < this.items.length; k++) {
      const a = this.items[k]
      if (a.done) continue
      a.age += dt
      a.vy -= 8.83 * dt
      a.x += a.vx * dt
      a.y += a.vy * dt
      a.z += a.vz * dt
      a.az += a.roll * dt
      if (a.y < boardY + a.r && a.y > boardY - 0.22 && Math.abs(a.x) < 1.286 && Math.abs(a.z) < 0.783) {
        a.y = boardY + a.r * 0.74
        a.vy *= -0.173
        a.vx *= 0.648
        a.vz *= 0.638
        if (Math.abs(a.vy) < 0.11) a.done = true
      }
      if (a.y < -1.97 || a.age > 2.1) {
        a.done = true
        a.r = 0
      }
      axis.position.set(a.x, a.y, a.z)
      axis.rotation.set(0.66 * a.az, a.az, 0.42 * a.az)
      axis.scale.set(a.r * 1.14, a.r * 0.88, a.r)
      axis.updateMatrix()
      this.grains.setMatrixAt(k, axis.matrix)
      live = true
    }
    if (live) {
      this.grains.instanceMatrix.needsUpdate = true
      e.draw(0.095)
    }
  }
}
