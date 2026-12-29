import { clamp, seeded, tau } from '../common.js'
export const pointFloats = 20
export const vertexFloats = 12
export const contactFloats = 20
// k, viscosity, yield, anchor, cohesion, gravity, diffusion, bounce, bulk,
// implicit surface level, ultimate strain, retained velocity, gloss, scatter, texture.
const gels = {
  custard: [0.081, 0.153, 0.42, 0.0054, 0.016, 5.7, 0.056, 0.16, 0.094, 0.96, 2.65, 0.94, 0.74, 0.54, 0.04],
  butter: [0.068, 0.177, 0.93, 0.0013, 0.021, 3.8, 0.041, 0.03, 0.103, 1.04, 2.37, 0.867, 0.27, 0.32, 0.39],
  water: [0.044, 0.113, 0.93, 0.00091, 0.017, 6.6, 0.076, 0.11, 0.095, 0.82, 2.64, 0.969, 0.94, 0.88, 0.017],
  cloud: [0.062, 0.18, 0.95, 0.0037, 0.023, 2.8, 0.033, 0.035, 0.092, 1.18, 1.88, 0.836, 0.135, 0.19, 0.86],
  elastic: [
    0.114, 0.074, 0.096, 0.013, 0.015, 5.45, 0.029, 0.57, 0.093, 1.016, 3.71, 0.988, 0.82, 0.57, 0.082,
  ],
  sticky: [0.105, 0.139, 0.48, 0.0018, 0.026, 3.47, 0.038, 0.15, 0.089, 0.823, 4.91, 0.931, 0.89, 0.56, 0.08],
  crunch: [0.083, 0.154, 0.67, 0.0037, 0.018, 4.22, 0.042, 0.15, 0.089, 1.112, 1.81, 0.893, 0.44, 0.29, 0.55],
  clay: [0.058, 0.191, 0.996, 0.00047, 0.018, 2.18, 0.034, 0.01, 0.1, 1.07, 1.96, 0.789, 0.187, 0.11, 0.46],
  ice: [0.056, 0.153, 0.59, 0.0025, 0.015, 4.52, 0.05, 0.15, 0.093, 1.26, 1.92, 0.916, 0.56, 0.62, 0.66],
  pearl: [0.091, 0.157, 0.73, 0.0017, 0.021, 3.87, 0.038, 0.07, 0.116, 0.868, 3.23, 0.931, 0.94, 0.18, 0.12],
  foam: [0.06, 0.163, 0.44, 0.0038, 0.024, 2.88, 0.04, 0.08, 0.105, 0.969, 2.76, 0.895, 0.31, 0.53, 0.25],
  jelly: [0.102, 0.089, 0.32, 0.0089, 0.019, 4.68, 0.041, 0.48, 0.089, 0.945, 3.72, 0.982, 0.93, 0.81, 0.043],
}
export const materials = Object.keys(gels)
export const materialNames = [
  '奶冻',
  '黄油泥',
  '水晶泥',
  '云朵泥',
  '弹力胶',
  '拉丝胶',
  '脆响泥',
  '软陶',
  '冰沙泥',
  '珠光泥',
  '发泡泥',
  '果冻胶',
]
export const shapes = {
  egg: [0.754, 0.981, 0.745, 2],
  orb: [0.895, 0.895, 0.848, 2],
  cookie: [0.935, 0.938, 0.47, 2.93],
  bun: [1.007, 0.896, 0.632, 2.19],
  cube: [0.808, 0.801, 0.654, 4.19],
  peach: [0.966, 0.832, 0.662, 2.1],
  berry: [0.774, 0.912, 0.749, 2.19],
  flower: [0.982, 0.984, 0.595, 2.46],
  flan: [0.862, 0.854, 0.686, 3.04],
  heart: [0.931, 0.859, 0.566, 2.61],
  star: [1.017, 1.015, 0.47, 2.2],
  roll: [1.051, 0.592, 0.642, 3.21],
  pillow: [1.028, 0.762, 0.434, 5.61],
  cake: [0.864, 0.866, 0.669, 4.36],
  shell: [0.964, 0.887, 0.593, 2.21],
  pear: [0.844, 0.948, 0.741, 2.03],
}
export const shapeNames = [
  '蛋形',
  '圆球',
  '圆饼',
  '大福',
  '方块',
  '蜜桃',
  '草莓',
  '花朵',
  '布丁',
  '爱心',
  '星星',
  '长条',
  '软枕',
  '蛋糕',
  '贝壳',
  '雪梨',
]
export const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255)
export const hex = (c) =>
  '#' +
  c
    .map((n) =>
      Math.round(clamp(n) * 255)
        .toString(16)
        .padStart(2, '0'),
    )
    .join('')
export const tint = (a, b, t) => a.map((u, i) => u + (b[i] - u) * clamp(t))
export function form(kind, x, y, z) {
  const [a, b, c, n] = shapes[kind]
  let r =
    (Math.pow(Math.abs(x / a), n) + Math.pow(Math.abs(y / b), n) + Math.pow(Math.abs(z / c), n)) ** (-1 / n)
  const phi = Math.atan2(y, x),
    rho = 1 - z * z
  switch (kind) {
    case 'egg':
      r *= 1 - 0.18 * y * (1 - y * y)
      break
    case 'berry':
      r *= 1 + 0.262 * y * (1 - y * y) - 0.062 * Math.max(0, y) ** 7
      break
    case 'pear':
      r *= 1 - 0.291 * y * (1 - y * y) + 0.084 * Math.cos(6 * phi) * rho * 0.12
      break
    case 'bun':
      r *= 1 - 0.099 * z * (1 - z * z)
      break
    case 'peach':
      r *= 1 - 0.105 * Math.exp((-x * x) / 0.019) * Math.max(0, y + 0.31 * z)
      break
    case 'heart':
      r *=
        1 +
        rho *
          (0.238 * y -
            0.579 * Math.exp((-x * x) / 0.074) * Math.max(0, y) +
            0.263 * Math.min(0, y) * x * x +
            0.184 * Math.pow(Math.max(0, -y), 19) -
            0.256 * Math.max(0, -y) * (1 - y * y))
      break
    case 'flower':
      r *= 1 + rho * 0.127 * Math.sin(6 * phi)
      break
    case 'star':
      r *= 1 + rho * (0.218 * Math.sin(5 * phi) - 0.037 * Math.cos(10 * phi))
      break
    case 'flan':
      r *= 1 + rho * (0.047 * Math.cos(13 * phi) - 0.188 * z)
      break
    case 'cake':
      r *= 1 + 0.008 * Math.cos(phi * 24) * rho
      break
    case 'shell':
      r *= 1 + rho * (0.051 * Math.cos(11 * phi) + 0.166 * y)
      break
  }
  return r
}
export const centerZ = (config) => shapes[config.shape][2] + 0.006
export function shellPosition(config, x, y, z, extra = 0) {
  const r = form(config.shape, x, y, z) + extra
  return [x * r, y * r, z * r + centerZ(config)]
}
export function dye(config, x, y, z, r, radial, palette) {
  let [a, b, c] = palette
  const p = Math.atan2(y, x),
    d = Math.hypot(x, y)
  const gap = radial - config.core + 0.017 * Math.sin(x * 6.2 + y * 2.87 + z * 4)
  const strength = config.core > 0 ? clamp(0.5 - 11.8 * gap) : 0
  let ratio = 0
  switch (config.pattern) {
    case 'stripe':
      ratio = 0.47 + 0.46 * Math.sin(z * 26 + Math.sin(y * 4))
      break
    case 'swirl':
      ratio = 0.48 + 0.51 * Math.sin(2 * p + d * 12 + z * 4 + Math.cos(x * 4))
      break
    case 'duo':
      ratio = clamp(x * 10 + 0.48 + Math.sin(y * 3 + z * 3) * 0.84)
      break
    case 'top':
      ratio = clamp((z - 0.36) * 9 + 0.45)
      break
    case 'marble':
      ratio = 0.49 + 0.49 * Math.sin(6 * y + 3 * Math.sin(x * 6 + z * 4) + Math.cos(y * 14 + x * 4))
      break
    case 'layer':
      ratio = clamp(0.5 + 0.621 * Math.sin(16 * z))
      break
    case 'sunrise':
      ratio = clamp(0.5 + y * 0.65 - 0.11 * z)
      break
    case 'ring':
      ratio = clamp(0.5 + 0.61 * Math.cos(14 * d + 2 * z))
      break
    case 'speckle':
      ratio = clamp((r() - 0.84) * 6)
      break
    case 'rainbow':
      ratio = clamp((y + 1) * 0.52)
      a = tint(a, b, clamp(x + 0.54))
      b = c
      break
  }
  const mix = tint(tint(a, b, ratio), c, strength)
  return [mix[0], mix[1], mix[2], strength]
}
export function fill(config, dia, buf, max) {
  const a = shapes[config.shape],
    center = centerZ(config),
    rng = seeded(config.seed || 34193),
    step = dia / Math.SQRT2
  const pad =
    config.crust === 'none'
      ? 0.018
      : (config.shape === 'star' ? 0.133 : 0.076) + config.thickness * 0.031 + (dia - 0.113) * 0.81
  let n = 0
  const palette = [config.base, config.second, config.heart].map(rgb)
  // Face-centred cubic initial packing has twelve equal-length nearest neighbours.
  for (let k = -18; k < 19; k++) {
    const z = k * step
    if (Math.abs(z) > a[2] * 1.2) continue
    for (let j = -20; j <= 20; j++)
      for (let i = -20 + Math.abs((j + k) % 2); i <= 20; i += 2) {
        const x = i * step,
          y = j * step
        const rr = Math.hypot(x, y, z) || 0.0001
        const r = form(config.shape, x / rr, y / rr, z / rr)
        if (rr > r - pad || z + center < 0.045 || n >= max) continue
        const radial = rr / r
        const col = dye(config, x, y, z, rng, radial, palette)
        const seal = config.crust === 'none' ? 0 : clamp((radial - 0.37) * 1.9, 0.12, 1)
        const u = x + (rng() - 0.5) * 0.00064,
          w = y + (rng() - 0.5) * 0.00064,
          h = z + center
        buf.set([u, w, h, 0, 0, 0, u, w, h, ...col, radial, seal, 0, 0, 0, rng(), 1], n * 20)
        n++
      }
  }
  return n
}
export function baseParams(config, dia) {
  const v = [dia, ...gels[config.gel]]
  v[1] *= 0.72 + 0.52 * config.firm
  v[2] *= 0.88 + 0.19 * config.visc
  v[3] *= 1.24 - 0.39 * config.memory
  v[4] *= 0.34 + 1.26 * config.memory
  v[5] *= 0.68 + 0.64 * config.tack
  v[6] *= config.gravity
  v[7] *= 0.44 + 1.19 * config.mix
  v[11] *= 0.78 + 0.49 * config.tack
  const draw = {
    sticky: 1,
    water: 0.39,
    elastic: 0.37,
    jelly: 0.48,
    pearl: 0.79,
    foam: 0.32,
    butter: 0.29,
    cloud: 0.087,
    custard: 0.19,
    ice: 0.13,
    crunch: 0.18,
    clay: 0.04,
  }
  v[16] = config.tack * draw[config.gel]
  return v
}
export class Batch {
  constructor(api, config, res = 80, dia = 0.113) {
    this.max = 5200
    this.api = api
    this.config = config
    this.dia = dia
    this.res = res
    this.handle = api.create(this.max, res)
    this.rebind()
    this.n = fill(config, dia, this.p, this.max)
    this.setParams(config)
    api.populate(this.handle, this.n, 1)
    this.elapsed = 0
    this.steps = 0
    this.changed = true
  }
  rebind() {
    const a = this.api,
      m = a.memory.buffer,
      ptr = (t) => a.addr(this.handle, t)
    this.mem = m
    const view = (id, len) => new Float32Array(m, ptr(id), len)
    this.p = view(0, this.max * 20)
    this.cfg = view(1, 24)
    this.metrics = view(2, 16)
    this.vertices = view(3, ptr(6) * 12)
    this.reference = view(11, ptr(6) * 3)
    this.index = new Uint32Array(m, ptr(4), ptr(7))
    this.contacts = view(5, 120)
    this.fibres = view(10, 256 * 4)
  }
  setParams(config) {
    this.config = config
    this.cfg.set(baseParams(config, this.dia))
  }
  pick(x, y) {
    let id = -1,
      z = -100
    for (let i = 0; i < this.n; i++) {
      const k = i * 20,
        d = (this.p[k] - x) ** 2 + (this.p[k + 1] - y) ** 2
      if (d < 0.04 && this.p[k + 2] - d * 5 > z) {
        z = this.p[k + 2] - d * 5
        id = i
      }
    }
    return id
  }
  hit(
    slot,
    mode,
    rad,
    f,
    first,
    from,
    to,
    prev,
    axis = [1, 0, 0],
    power = 1,
    width = 0.32,
    rot = 0,
    age = 0,
  ) {
    this.contacts.set(
      [mode, rad, f, first ? 1 : 0, ...from, ...to, ...prev, ...axis, power, width, rot, age],
      20 * slot,
    )
  }
  clear(slot) {
    this.contacts[slot * 20] = 0
  }
  step(count = 1) {
    for (let j = 0; j < count; j++) {
      this.api.step(this.handle)
      this.steps++
    }
    this.changed = true
  }
  update(dt) {
    this.elapsed = Math.min(this.elapsed + dt, 4 / 90)
    const n = Math.floor(this.elapsed * 90)
    if (n) {
      this.step(n)
      this.elapsed -= n / 90
    }
    return n
  }
  extract() {
    const a = this.api
    a.extract(this.handle)
    if (this.mem !== a.memory.buffer) this.rebind()
    this.nv = a.addr(this.handle, 8)
    this.ni = a.addr(this.handle, 9)
    this.changed = false
  }
  add(points) {
    for (const pt of points) {
      if (this.n >= this.max) break
      const { p, v = [0, 0, 0], color, liquid = 0, foam = 0, size = 1 } = pt
      this.p.set([...p, ...v, ...p, ...color, liquid, 1, 0, 1, foam, 0.2, Math.random(), size], 20 * this.n++)
    }
    this.api.populate(this.handle, this.n, 0)
    this.changed = true
  }
  save() {
    return this.p.slice(0, this.n * 20)
  }
  restore(q) {
    this.p.set(q)
    this.n = q.length / 20
    this.api.populate(this.handle, this.n, 1)
    this.changed = true
  }
  dispose() {
    if (this.handle) {
      this.api.destroy(this.handle)
      this.handle = 0
    }
  }
}
