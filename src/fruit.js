import { T, mesh, ball, group, box, cyl, skin, shadow, steel, canvasMat } from './graphics.js'
import { clamp, damp, seeded, surface, disc, rand, tau } from './common.js'

const board = -0.149
export function flatten(f, load) {
  const amount = clamp(load) * (f.open ? 0.873 : 0.604)
  f.o.material.uniforms.split.value = f.open ? clamp(load * 1.5) : 0
  const { a, ref, r } = f
  for (let j = 0; j < a.count; j++) {
    const k = j * 3,
      u = ref[k] / r,
      v = ref[k + 1] / r,
      z = ref[k + 2] / r
    const rad = 1 + amount * (0.339 + 0.138 * Math.cos(z * 3.1))
    const split = f.open ? Math.sin(6 * u + 3 * v + f.seed) * Math.sin(4 * v + 3 * z - f.seed) : 0
    const x = (u * rad + (0.257 + 0.11 * Math.cos(f.seed)) * amount * (z + 1) * f.dir + 0.209 * split) * r
    const y = (v * rad + 0.179 * split + 0.087 * amount * Math.cos(f.seed)) * r
    const h = (z + 1) * (1 - amount) + 0.107 * split + 0.061 * amount * (u * u + v * v)
    a.setXYZ(j, x, y, board + Math.max(0.014, h * r))
  }
  a.needsUpdate = true
  f.o.geometry.computeVertexNormals()
}
export function roller(e, i) {
  e.sound.prime(3)
  const root = group(e.root, 0, -0.017, 0),
    s = e.sound
  const [outer, inner, syrup] = [
    ['#57254b', '#b05b92', '#941342'],
    ['#be2012', '#ff7938', '#da3816'],
    ['#62a027', '#d2e95c', '#829d0c'],
  ][i]
  const wood = skin('#d1a270', { accent: '#f4ddb3', pattern: 5, gloss: 0.19, grain: 0.29 })
  box(root, 2.287, 2.22, 0.114, 0.056, wood, 0, 0, board - 0.057, 6)
  shadow(root, 0.041, -0.083, -0.317, 3.388, 3.266, 0.35)
  const bed = surface(768),
    stain = canvasMat(bed)
  stain.depthWrite = false
  const ink = mesh(root, new T.PlaneGeometry(2.224, 2.173), stain, 0, 0, board + 0.001)
  ink.renderOrder = 1
  bed.setTransform(768 / 2.224, 0, 0, -768 / 2.173, 384, 384)
  const fill = skin(inner, { accent: syrup, gloss: 0.84, gel: 0.667, pattern: 15, grain: 0.16 })
  const stalk = skin(i === 1 ? '#398529' : '#603729', { gloss: 0.24, grain: 0.43 })
  const pulp = [],
    fruits = [],
    rng = seeded(31817 + i)
  for (let j = 0; j < 6; j++)
    for (let k = 0; k < 6; k++) {
      const x = -0.877 + j * 0.283 + (rng() - 0.5) * 0.056
      const y = -0.831 + k * 0.331 + (rng() - 0.5) * 0.061
      const r = 0.098 + rng() * 0.031
      const seed = rng() * tau
      const mat = skin(outer, {
        gloss: i === 1 ? 0.68 : 0.462 + rng() * 0.178,
        gel: i === 2 ? 0.551 : 0.246,
        accent: inner,
        pattern: 14,
        grain: i === 1 ? 0.114 : 0.255,
        phase: seed,
      })
      mat.defines = { BERRY_SKIN: 1 }
      mat.uniforms.split = { value: 0 }
      mat.uniforms.fruit = { value: i }
      const o = ball(root, r, r, r, mat, x, y, 0, e.renderer ? 32 : 18)
      const a = o.geometry.attributes.position
      for (let l = 0; l < a.count; l++) {
        const u = a.getX(l),
          v = a.getY(l),
          w = a.getZ(l)
        const dent = w > 0 ? 0.235 * r * Math.exp(-65 * ((u / r) ** 2 + (v / r) ** 2)) : 0
        a.setXYZ(
          l,
          u * (1 + 0.032 * Math.sin((5 * v) / r + seed)),
          v * (0.943 + 0.119 * Math.sin(seed)),
          w - dent,
        )
      }
      const ref = a.array.slice()
      o.geometry.setAttribute('rest', new T.BufferAttribute(ref, 3))
      const mark = group(root, x, y, board + 1.817 * r)
      mark.rotation.z = seed
      if (i === 1) {
        for (let k = 0; k < 5; k++) {
          const leaf = ball(mark, 0.029, 0.009, 0.004, stalk, 0, 0, 0, 9)
          leaf.position.set(0.023 * Math.cos((k * tau) / 5), 0.023 * Math.sin((k * tau) / 5), 0.01)
          leaf.rotation.z = (k * tau) / 5 - 0.162
        }
      }
      ball(mark, 0.014, 0.012, 0.011, stalk, 0, 0, 0.004, 10)
      const f = {
        o,
        mark,
        x,
        y,
        r,
        a,
        ref,
        seed,
        dir: -1,
        k: 0,
        limit: 0.517 + 0.21 * rng(),
        open: false,
        stretch: 0,
      }
      flatten(f, 0)
      o.frustumCulled = false
      fruits.push(f)
    }
  const roller = group(root, 0.931, 0, 0.138)
  const core = steel('#cacbcd')
  cyl(roller, 0.194, 2.127, core)
  cyl(roller, 0.071, 2.534, steel('#71635c'))
  for (const d of [-1, 1]) {
    cyl(roller, 0.128, 0.212, skin('#805030', { accent: '#bf8550', pattern: 5 }), 0, d * 1.193)
    cyl(roller, 0.179, 0.039, steel('#53555b'), 0, d * 1.038)
  }
  const groove = steel('#9a9287')
  for (let k = 0; k < 33; k++) cyl(roller, 0.197, 0.004, groove, 0, k * 0.0617 - 0.985)
  const sh = shadow(root, 0.977, -0.044, board + 0.013, 0.639, 2.861, 0.36)
  const puff = new T.InstancedMesh(new T.IcosahedronGeometry(1, 1), fill, e.renderer ? 360 : 144)
  puff.frustumCulled = false
  puff.visible = false
  root.add(puff)
  const obj = new T.Object3D()
  let target = 0.931,
    held = false,
    dirty = false
  function pool(x, y, r, vx, vy, amount) {
    bed.save()
    bed.translate(x, y)
    bed.rotate(Math.atan2(vy, vx))
    bed.scale(r * (1.077 + 0.266 * clamp(Math.hypot(vx, vy))), r * 0.833)
    const wet = bed.createRadialGradient(0.085, -0.16, 0.067, 0, 0, 1)
    wet.addColorStop(0, syrup + '81')
    wet.addColorStop(0.837, inner + '96')
    wet.addColorStop(0.957, syrup + 'b5')
    wet.addColorStop(1, syrup + '11')
    bed.globalAlpha = amount
    disc(bed, 0, 0, 1, wet)
    bed.lineWidth = 0.041
    bed.beginPath()
    bed.arc(0, 0, 0.909, 1.983, 2.858)
    bed.strokeStyle = '#fff5c9ad'
    bed.stroke()
    bed.restore()
    dirty = true
  }
  function rupture(f, speed) {
    f.open = true
    f.mark.visible = false
    const strength = clamp(0.446 + 0.64 * Math.abs(speed), 0.41, 1.36)
    pool(f.x + 0.106 * f.dir, f.y, f.r * 1.77, f.dir * 0.85, 0.12, 1)
    for (let j = 0; j < 6; j++)
      pool(
        f.x + rand(0.016, 0.221) * f.dir,
        f.y + rand(-0.144, 0.144),
        f.r * rand(0.184, 0.674),
        f.dir,
        0.07,
        0.772,
      )
    for (let j = 0; j < (e.renderer ? 10 : 4); j++) {
      const a = rand(0, tau),
        v = rand(0.166, 1.06) * strength
      const r = rand(0.009, 0.033)
      pulp.push({
        x: f.x + Math.cos(a) * f.r * 0.615,
        y: f.y + Math.sin(a) * f.r * 0.68,
        z: board + 0.06,
        vx: v * (Math.cos(a) + 0.27 * f.dir),
        vy: v * Math.sin(a),
        vz: rand(0.64, 1.93),
        r,
        dir: a,
      })
    }
    s.play('goo', f.x, 0.44 + 0.254 * strength, clamp(0.105 / f.r, 0.71, 1.37))
    s.play('pop', f.x, 0.43 + 0.15 * strength, clamp(0.139 / f.r, 0.86, 1.47))
    s.buzz(1, 'snap')
  }
  function move(p) {
    target = clamp(p.x, -1.104, 1.104)
  }
  return {
    span: 2.76,
    down(p) {
      held = true
      move(p)
    },
    move,
    up() {
      held = e.hands.size > 0
    },
    tick(dt) {
      const before = roller.position.x,
        x = (roller.position.x = damp(before, target, 16, dt))
      const force = held ? 0.711 : 0
      const speed = (x - before) / dt
      roller.position.z = damp(roller.position.z, held ? 0.081 : 0.146, 19, dt)
      sh.position.x = x + 0.046
      roller.rotation.y = x / 0.194
      if (Math.abs(x - target) > 0.003 || Math.abs(roller.position.z - (held ? 0.081 : 0.146)) > 0.0007)
        e.draw(0.1)
      if (Math.abs(speed) > 0.05)
        s.play('spin', x, 0.286 + 0.177 * clamp(Math.abs(speed)), 0.896 + 0.154 * clamp(Math.abs(speed)))
      for (const f of fruits) {
        const pos = clamp(f.x, Math.min(before, x), Math.max(before, x))
        const dist = Math.abs(pos - f.x)
        const pressure = clamp((0.314 - dist) / 0.19) * (0.622 + 0.529 * force)
        if (!f.open && pressure > f.limit && held) {
          f.dir = Math.sign(x - before) || -1
          rupture(f, speed)
        }
        const load = f.open ? 1 : held ? pressure : 0
        if (Math.abs(f.k - load) < 0.001) continue
        f.k = damp(f.k, load, f.open ? 27 : 18, dt)
        f.mark.position.z = board + 1.814 * f.r * (1 - f.k * 0.62)
        flatten(f, f.k)
        e.draw(0.07)
      }
      for (let j = 0; j < pulp.length; j++) {
        const p = pulp[j]
        if (p.stop) continue
        p.x += p.vx * dt
        p.y += p.vy * dt
        p.vz -= 8.23 * dt
        p.z += p.vz * dt
        const touches = p.z < board + p.r * 0.62
        if (touches && Math.abs(p.x) < 1.108 && Math.abs(p.y) < 1.076) {
          p.stop = true
          p.z = board + p.r * 0.45
          pool(p.x, p.y, p.r * 2.134, p.vx, p.vy, 0.84)
        }
        if (p.z < -1.32) {
          p.stop = true
          p.r = 0
        }
        obj.position.set(p.x, p.y, p.z)
        obj.rotation.set(0.004, 0.092, p.dir)
        obj.scale.set(p.r * (p.stop ? 1.61 : 1.09), p.r, p.r * (p.stop ? 0.461 : 1))
        obj.updateMatrix()
        puff.setMatrixAt(j, obj.matrix)
        puff.instanceMatrix.needsUpdate = true
        e.draw(0.076)
      }
      puff.count = pulp.length
      puff.visible = puff.count > 0
      if (dirty) {
        stain.map.needsUpdate = true
        dirty = false
      }
    },
  }
}
