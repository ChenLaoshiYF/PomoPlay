import { T, V, mesh, group, skin, cord } from '../graphics.js'
import { clamp, tau, rand, seeded, surface } from '../common.js'
import { shellPosition, centerZ, rgb } from './material.js'
const set = {
  gold: ['ffd45c', 'eeb43a', 'ffe693'],
  sugar: ['fff4dc', 'fffcf7', 'efead7'],
  rainbow: ['f8b535', 'f17fac', '82e4df', '8c98fc', 'ff6048', 'feffe5'],
  pearl: ['e0edf9', 'fff4df', 'eefde8'],
  balls: ['e66f39', 'ffd562', '5eb3bd', 'ff6a71', 'c8adf3', '79c276'],
  seed: ['ffdd87', 'ffd16e', 'cd943a'],
  star: ['fde07a', 'ff9bba', '8beaf9', 'f8ebff'],
  chip: ['6a3721', '7b4328', '583123'],
  crystal: ['bdefff', 'f2f1ff', '8ecbf1'],
  flower: ['ffa6b6', 'fff0da', 'f66a81', 'f2cdd9'],
  foam: ['fffef8', 'f6ffff', 'eefdeb'],
  fruit: ['ffa33b', 'e6e64f', 'f97562', '91cb51'],
  holo: ['ffeacc', 'f7f4ff', 'a2e7ff', 'f884d6', 'fcbf61'],
  hearts: ['fe7d93', 'ff3980', 'fff1e7'],
  salt: ['fff5ee', 'e5dcce', 'fffeef'],
  sprout: ['439137', '5cb33d', '34733c'],
}
const amount = {
  gold: 39,
  sugar: 362,
  rainbow: 100,
  pearl: 37,
  balls: 174,
  seed: 85,
  star: 58,
  chip: 51,
  crystal: 117,
  flower: 37,
  foam: 264,
  fruit: 14,
  holo: 422,
  hearts: 62,
  salt: 128,
  sprout: 6,
}
const radius = {
  gold: 0.041,
  sugar: 0.012,
  rainbow: 0.025,
  pearl: 0.063,
  balls: 0.044,
  seed: 0.018,
  star: 0.045,
  chip: 0.062,
  crystal: 0.043,
  flower: 0.068,
  foam: 0.048,
  fruit: 0.113,
  holo: 0.018,
  hearts: 0.053,
  salt: 0.018,
  sprout: 0.112,
  shard: 0.044,
}
const toon = ['pearl', 'foam', 'balls', 'bubble']
const Z = V(0, 0, 1),
  O = V(),
  quat = new T.Quaternion(),
  vec = V()
const pickCol = (a, r) => '#' + a[Math.floor(r() * a.length)]
function shape(type, rng) {
  if (toon.includes(type))
    return new T.SphereGeometry(1, type === 'bubble' ? 22 : 13, type === 'bubble' ? 16 : 10)
  if (type === 'rainbow') {
    const g = new T.CapsuleGeometry(0.57, 2.1, 3, 8)
    g.scale(1, 1, 0.89)
    return g
  }
  if (type === 'sprout' || type === 'seed') {
    const g = new T.SphereGeometry(1, 14, 11),
      v = g.attributes.position
    for (let k = 0; k < v.count; k++) {
      const x = v.getX(k),
        y = v.getY(k),
        z = v.getZ(k)
      v.setXYZ(
        k,
        x * 0.816 * (1 - y * 0.373),
        y * 1.71,
        z * (type === 'sprout' ? 0.128 : 0.576) + 0.15 * y * y,
      )
    }
    g.computeVertexNormals()
    return g
  }
  if (type === 'holo' || type === 'fruit') {
    const g = new T.CylinderGeometry(1, 1, type === 'holo' ? 0.104 : 0.224, type === 'holo' ? 6 : 32)
    g.rotateX(Math.PI / 2)
    return g
  }
  if (['star', 'hearts', 'flower', 'gold', 'shard'].includes(type)) {
    const f = new T.Shape()
    if (type === 'hearts') {
      f.moveTo(0, -0.78)
      f.bezierCurveTo(-0.49, -0.39, -1, 0.16, -0.78, 0.603)
      f.bezierCurveTo(-0.58, 0.94, -0.24, 0.91, 0, 0.54)
      f.bezierCurveTo(0.24, 0.91, 0.58, 0.94, 0.78, 0.603)
      f.bezierCurveTo(1, 0.16, 0.49, -0.39, 0, -0.78)
    } else {
      const n = type === 'flower' ? 45 : type === 'star' ? 10 : 7
      for (let k = 0; k < n; k++) {
        let a = (k * tau) / n
        let rad =
          type === 'star'
            ? k % 2
              ? 0.49
              : 1
            : type === 'flower'
              ? 0.762 + 0.22 * Math.cos(5 * a)
              : 0.54 + 0.63 * rng()
        f[k ? 'lineTo' : 'moveTo'](Math.sin(a) * rad, Math.cos(a) * rad)
      }
      f.closePath()
    }
    return new T.ExtrudeGeometry(f, {
      depth: type === 'gold' ? 0.023 : 0.213,
      bevelThickness: 0.036,
      bevelSize: 0.043,
      bevelSegments: 1,
      curveSegments: 8,
    })
  }
  const g = new T.IcosahedronGeometry(1, 0)
  g.scale(0.94, 1.16, 0.763)
  return g
}
function material(type) {
  const glossy = type === 'gold' || type === 'holo'
  if (type === 'bubble') {
    return new T.ShaderMaterial({
      transparent: true,
      side: T.FrontSide,
      depthWrite: false,
      vertexShader: `varying vec3 n;void main(){n=normalize(normalMatrix*mat3(instanceMatrix)*normal);gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec3 n;void main(){
    vec3 N=normalize(n);float rim=pow(1.-max(0.,N.z),1.5);float d=dot(N,normalize(vec3(-.46,.529,.692)));
    float hi=smoothstep(.937,.968,d)+.45*smoothstep(.944,.987,dot(N,normalize(vec3(.62,-.63,.45))));
    vec3 iridescent=.77+.23*cos(vec3(.2,1.9,4.2)+N.z*13.+N.y*3.);
    gl_FragColor=vec4(mix(iridescent,vec3(1.),hi*.65),min(.89,.096+rim*.72+hi*.71));
   }`,
    })
  }
  const m = new T.MeshStandardMaterial({
    roughness: glossy ? 0.21 : type === 'pearl' ? 0.22 : type === 'foam' ? 0.82 : 0.42,
    metalness: glossy ? 0.19 : 0.019,
    side: T.DoubleSide,
    flatShading: ['chip', 'crystal', 'salt', 'sugar'].includes(type),
  })
  if (type === 'fruit') {
    const c = surface(128)
    c.fillStyle = '#fafafa'
    c.fillRect(0, 0, 128, 128)
    c.lineCap = 'round'
    c.lineWidth = 5
    c.strokeStyle = '#fffdde'
    c.beginPath()
    c.arc(64, 64, 56, 0, tau)
    c.stroke()
    for (let j = 0; j < 9; j++) {
      c.strokeStyle = '#ffe5d5'
      c.lineWidth = 4
      c.beginPath()
      c.moveTo(64, 64)
      c.lineTo(64 + 56 * Math.cos((tau * j) / 9), 64 + 56 * Math.sin((tau * j) / 9))
      c.stroke()
      for (let k = 0; k < 7; k++) {
        const t = (tau * (j + 0.21 + k * 0.1)) / 9
        c.lineWidth = 1.5
        c.strokeStyle = '#eebfaa'
        c.beginPath()
        c.moveTo(64 + 14 * Math.cos(t), 64 + 14 * Math.sin(t))
        c.lineTo(64 + 47 * Math.cos(t), 64 + 47 * Math.sin(t))
        c.stroke()
      }
    }
    m.map = new T.CanvasTexture(c.canvas)
    m.map.colorSpace = T.SRGBColorSpace
  }
  return m
}
function batch(parent, type) {
  const o = new T.InstancedMesh(shape(type, seeded(127)), material(type), 960)
  o.frustumCulled = false
  o.count = 0
  o.visible = false
  o.instanceMatrix.setUsage(T.DynamicDrawUsage)
  parent.add(o)
  return o
}
const temp = new T.Object3D(),
  c0 = new T.Color()
export class Chunks {
  constructor(e, parent, config, body, shell) {
    this.e = e
    this.parent = parent
    this.c = config
    this.b = body
    this.shell = shell
    this.items = []
    this.groups = {}
    this.active = 0
    this.bursts = 0
    const ambient = new T.HemisphereLight(0xfffbf6, 0xffc6aa, 1.61)
    const sun = new T.DirectionalLight(0xfff9df, 2.26)
    sun.position.set(-2, 3.3, 4.5)
    const blue = new T.DirectionalLight(0xb4e0ff, 0.74)
    blue.position.set(2, -1, 1.5)
    e.root.add(sun, ambient, blue)
    if (shell) shell.crumb = (pos, q) => this.breakup(pos, q)
    this.place(config.trim)
    if (config.shape === 'berry' && config.trim === 'seed') this.place('sprout')
    this.update(0)
  }
  get(type) {
    return this.groups[type] || (this.groups[type] = batch(this.parent, type))
  }
  unit(type, p, r, col, normal = Z) {
    if (this.items.length > 1450) {
      const first = this.items.findIndex((q) => q.kind !== 'bubble' && !q.static)
      this.items.splice(first >= 0 ? first : 0, 1)
    }
    const id = {
      kind: type,
      p: p.clone(),
      r,
      col,
      normal: normal.clone(),
      v: V(),
      q: new T.Quaternion().setFromUnitVectors(Z, normal),
      spin: rand(0, tau),
      a: null,
      delta: V(),
      i: -1,
      free: false,
      fall: 0,
      gone: false,
      life: 0,
    }
    this.items.push(id)
    this.get(type)
    return id
  }
  place(type) {
    if (!amount[type]) return
    const c = this.c,
      rng = seeded((c.seed || 19358) + type.charCodeAt(0))
    const num =
      type === 'sprout'
        ? c.shape === 'berry'
          ? 8
          : 2
        : Math.max(1, Math.round(amount[type] * (0.11 + c.beads * 1.55)))
    const center = centerZ(c)
    const candidates = []
    if (!this.shell) {
      for (let i = 0; i < this.b.n; i++)
        if (this.b.p[20 * i + 13] > 0.819 && this.b.p[20 * i + 2] > 0.117) candidates.push(i)
    }
    for (let j = 0; j < num; j++) {
      const a = (j + rng() * 0.375) * 2.399963,
        z = type === 'sprout' ? 0.225 : 1 - (1.695 * (j + 0.5)) / num,
        r = Math.sqrt(1 - z * z)
      const normal =
        type === 'sprout' ? V(0, 0.98, 0.187).normalize() : V(Math.cos(a) * r, Math.sin(a) * r, z)
      let pos = V(),
        i = -1
      if (this.shell) pos.fromArray(shellPosition(c, normal.x, normal.y, normal.z))
      else if (candidates.length) {
        let dist = Infinity
        const want = V(...shellPosition(c, normal.x, normal.y, normal.z, 0.018))
        for (const j of candidates) {
          const a = vec.fromArray(this.b.p, j * 20)
          const cost = a.distanceToSquared(want) * 0.28 + (1 - this.b.p[j * 20 + 13]) * 0.098
          if (cost < dist) {
            i = j
            dist = cost
          }
        }
        pos.fromArray(this.b.p, 20 * i)
        pos.addScaledVector(normal, 0.059)
        if (!['balls', 'pearl', 'foam'].includes(type)) pos.addScaledVector(normal, 0.017)
      } else continue
      let size = radius[type] * (0.706 + 0.565 * rng())
      if (type === 'sprout') {
        const theta = (tau * j) / num
        const rad = c.shape === 'berry' ? 0.126 : 0.1
        pos.x += rad * Math.sin(theta)
        pos.z += rad * Math.cos(theta) + 0.117
        pos.y += 0.052 + 0.04 * Math.cos(theta)
        normal.set(0.16 * Math.sin(theta), 0.735, 0.67 + 0.194 * Math.cos(theta)).normalize()
      }
      const p = pos.addScaledVector(normal, size * (toon.includes(type) ? 0.46 : 0.16))
      const col = c.id === 'milk' && type === 'pearl' ? '#532d27' : pickCol(set[type], rng)
      const q = this.unit(type, p, size, col, normal)
      q.spin = type === 'sprout' ? (j * tau) / num : rng() * tau
      q.static = true
      if (type === 'sprout') q.r *= 1.27
      if (this.shell) {
        const o = this.shell.find(p, 0.52)
        if (o) {
          q.a = o
          q.delta.copy(p).sub(o.center)
        }
      } else {
        q.i = i
        q.delta.copy(p).sub(vec.fromArray(this.b.p, i * 20))
      }
    }
  }
  sprinkle(p, type, n = 14) {
    if (!amount[type]) return
    const size = radius[type]
    for (let j = 0; j < n; j++) {
      const a = rand(0, tau),
        r = rand(0.036, 0.423)
      const b = this.unit(
        type,
        V(p.x + Math.sin(a) * r, p.y + Math.cos(a) * r, Math.min(2.85, p.z + rand(0.564, 1.31))),
        size * rand(0.63, 1.37),
        pickCol(set[type], Math.random),
      )
      b.free = true
      b.v.set(rand(-0.34, 0.34), rand(-0.29, 0.29), rand(-1.1, -0.52))
    }
    this.active = 2
    this.e.sound.play('tiny', p.x, 0.65, 1.31)
  }
  breakup(p, q) {
    for (let j = 0; j < Math.min(16, 4 + q.bounds * 39); j++) {
      const a = rand(0, tau),
        r = rand(0.014, 0.113)
      const f = this.unit(
        'shard',
        V(p.x + Math.sin(a) * r, p.y + Math.cos(a) * r, p.z + 0.027),
        rand(0.018, 0.062),
        q.sheet?.c.skin || this.c.skin,
      )
      f.free = true
      f.v.set(rand(-0.76, 0.76), rand(-0.76, 0.76), rand(0.11, 1.95))
    }
    this.active = 2
  }
  pin(p, pos, offset) {
    if (!this.b.n) return
    let i = this.b.pick(pos.x, pos.y)
    if (i < 0) return
    p.i = i
    p.delta.copy(pos).sub(vec.fromArray(this.b.p, i * 20))
    p.delta.z = offset
    p.a = null
    p.free = false
    p.static = false
  }
  bubble(at, rad = 0.129) {
    const a = this.unit('bubble', at, rad, '#ffffff')
    this.pin(a, at, 0.062)
    this.active = 1.25
    return a
  }
  pop(q) {
    if (!q.gone && q.r > 0.048)
      this.e.sound.play('airPop', q.p.x, clamp(0.28 + q.r * 0.96), clamp(1.34 - q.r, 0.68, 1.32))
    if (q.gone) return
    this.bursts++
    q.gone = true
    this.e.sound.play(
      q.r < 0.082 ? 'tiny' : 'pop',
      q.p.x,
      clamp(q.r * 2.58 + 0.32),
      clamp(0.126 / q.r, 0.69, 1.64),
    )
    this.e.sound.buzz(q.r > 0.18 ? 2 : 1, 'snap')
    if (q.i >= 0) this.b.p[q.i * 20 + 16] = 0
    if (q.r > 0.119)
      for (let k = 0; k < 6; k++) {
        const a = (k * tau) / 6
        const b = this.unit('bubble', q.p, rand(0.012, 0.036), '#fbfbfb')
        b.free = true
        b.v.set(Math.cos(a) * 1.63, Math.sin(a) * 1.63, rand(0.57, 1.54))
        b.splash = true
      }
  }
  touch(at, r, kind, dir) {
    let count = 0
    const len = this.items.length
    for (let i = 0; i < len; i++) {
      const q = this.items[i]
      if (q.gone || q.p.distanceToSquared(at) > (r + q.r) ** 2) continue
      if (q.kind === 'bubble') {
        this.pop(q)
        continue
      }
      if (q.a && !q.a.state) continue
      if (kind === 'sweep') {
        q.a = null
        q.i = -1
        q.free = true
        q.fall = 0
        q.static = false
        q.v.set(dir.x * 1.94, dir.y * 1.94, 0.04)
      } else if (q.i < 0 && !q.a && !q.free) {
        this.pin(q, at, 0.026)
      } else if (q.i >= 0 && kind !== 'stretch') {
        q.delta.multiplyScalar(0.974)
        if (
          q.kind === 'foam' ||
          q.kind === 'balls' ||
          q.kind === 'chip' ||
          q.kind === 'crystal' ||
          q.kind === 'sugar'
        )
          count++
      }
    }
    if (count > 1)
      this.e.sound.play(
        this.c.gel === 'foam' || this.c.gel === 'crunch' || this.c.trim === 'foam' ? 'foam' : 'grit',
        at.x,
        clamp(0.15 + count * 0.047, 0.21, 0.76),
        0.89,
      )
  }
  update(dt) {
    const p = this.b.p
    let active = false,
      dirty = false
    for (const m of Object.values(this.groups)) m.count = 0
    for (const q of this.items) {
      if (q.gone) {
        dirty = true
        continue
      }
      q.life += dt
      if (q.a) {
        if (q.a.state === 4) {
          q.a = null
          q.free = true
          q.v.set(rand(-1, 1), rand(-1, 1), rand(0.17, 1.76))
          q.static = false
        } else q.p.copy(q.delta).applyQuaternion(q.a.quat).add(q.a.pos)
      }
      if (q.i >= 0) {
        q.p.fromArray(p, q.i * 20).add(q.delta)
        if (q.kind === 'bubble' && q.life > 14 + q.r * 18) {
          q.gone = true
          dirty = true
          continue
        }
      }
      if (q.free) {
        active = true
        q.fall += dt
        q.v.z -= 9 * dt
        q.p.addScaledVector(q.v, dt)
        q.p.x = clamp(q.p.x, -1.99, 1.99)
        q.p.y = clamp(q.p.y, -1.99, 1.99)
        q.spin += dt * 4
        const k = this.b.pick(q.p.x, q.p.y)
        let h = k >= 0 ? p[k * 20 + 2] + 0.052 : 0
        let surface = null
        if (this.shell && q.kind !== 'shard') {
          surface = this.shell.find(q.p, 0.239)
          if (surface && surface.pos.z > h) h = surface.pos.z
          else surface = null
        }
        if (q.p.z < h + q.r * 0.52 && q.v.z < 0) {
          if (q.splash) {
            q.gone = true
            dirty = true
            continue
          }
          if (k >= 0 && q.p.z > h - 0.184) {
            q.p.z = h + q.r * 0.42
            if (surface) {
              q.a = surface
              q.delta.copy(q.p).sub(surface.pos).applyQuaternion(quat.copy(surface.quat).invert())
              q.free = false
            } else this.pin(q, q.p, 0.048 + q.r * 0.42)
            if (q.r > 0.025) this.e.sound.play('tiny', q.p.x, 0.27)
          } else if (q.p.z < q.r * 0.55) {
            q.p.z = q.r * 0.55
            q.v.z *= -0.34
            q.v.x *= 0.73
            q.v.y *= 0.73
            if (q.v.length() < 0.12 || q.fall > 1.2) {
              q.free = false
              q.v.set(0, 0, 0)
            }
          }
        }
        if (q.fall > 2.65) q.free = false
      }
      const o = this.groups[q.kind]
      if (!o || o.count >= o.instanceMatrix.count) continue
      temp.position.copy(q.p)
      temp.quaternion.copy(q.q)
      if (q.a) temp.quaternion.premultiply(q.a.quat)
      temp.rotateZ(q.spin)
      const scale = q.r
      temp.scale.setScalar(scale)
      if (q.kind === 'bubble') temp.scale.z *= 0.77
      temp.updateMatrix()
      o.setMatrixAt(o.count, temp.matrix)
      o.setColorAt(o.count++, c0.set(q.col))
    }
    if (dirty) this.items = this.items.filter((q) => !q.gone)
    for (const m of Object.values(this.groups)) {
      m.visible = m.count > 0
      if (!m.visible) continue
      m.instanceMatrix.needsUpdate = true
      if (m.instanceColor) m.instanceColor.needsUpdate = true
    }
    this.active -= dt
    return active || this.active > 0
  }
  clear() {
    this.items = []
    this.update(0)
  }
}
