import { T, mesh, skin, steel, group, cyl, ring, baseShadow } from './graphics.js'
import { clamp, seeded, surface, tau } from './common.js'
import { ThrownClay } from './throwing.js'

function lotus(c) {
  const rng = seeded(177),
    blue = '#15447c',
    ink = '#224e89'
  c.strokeStyle = blue
  c.lineCap = 'round'
  function band(y, width, col = blue) {
    c.fillStyle = col
    c.fillRect(0, y, 1024, width)
  }
  function sprig(x, y, a, w, h) {
    c.save()
    c.translate(x, y)
    c.rotate(a)
    c.scale(w, h)
    c.beginPath()
    c.moveTo(0, 0)
    c.bezierCurveTo(-0.58, -0.19, -0.48, -0.57, 0.2, -1)
    c.bezierCurveTo(0.64, -0.57, 0.43, -0.16, 0, 0)
    const g = c.createLinearGradient(0, -0.89, 0.1, 0)
    g.addColorStop(0, '#174681ee')
    g.addColorStop(0.54, '#386aa784')
    g.addColorStop(1, '#0b3877')
    c.fillStyle = g
    c.fill()
    c.lineWidth = 0.052
    c.stroke()
    c.beginPath()
    c.moveTo(0, 0)
    c.quadraticCurveTo(-0.1, -0.42, 0.12, -0.78)
    c.strokeStyle = '#123f87af'
    c.lineWidth = 0.032
    c.stroke()
    c.restore()
  }
  for (const y of [7, 15, 107, 116, 132, 187, 202, 423, 431, 476, 491])
    band(y, y === 116 || y === 431 ? 6 : 2.4)
  for (let k = 0; k < 32; k++) {
    const x = k * 32
    sprig(x + 15, 470, -0.1, 24, 28)
    sprig(x + 16, 178, 0, 16, 29)
    sprig(x + 22, 152, 0.97, 9, 13)
    sprig(x + 9, 152, -0.97, 9, 13)
    c.lineWidth = 1.5
    c.beginPath()
    c.arc(x + 16, 163, 15, 0, Math.PI)
    c.stroke()
  }
  for (let j = -1; j <= 8; j++) {
    const x = 128 * j
    c.lineWidth = 2.4
    c.beginPath()
    c.moveTo(x, 57)
    c.bezierCurveTo(x + 68, -34, x + 60, 149, x + 128, 57)
    c.stroke()
    sprig(x + 14, 45, 1.3, 17, 33)
    sprig(x + 76, 82, -1.37, 18, 33)
    sprig(x + 76, 82, 0.6, 19, 35)
  }
  for (let j = -1; j <= 5; j++) {
    const x = j * 204.8 + 8,
      y = 317 + Math.sin((j * tau) / 5) * 7
    c.lineWidth = 3.9
    c.beginPath()
    c.moveTo(x - 65, 319)
    c.bezierCurveTo(x - 26, 198, x + 38, 211, x + 72, 316)
    c.bezierCurveTo(x + 86, 384, x + 123, 411, x + 143, 309)
    c.stroke()
    c.beginPath()
    c.moveTo(x + 47, 266)
    c.bezierCurveTo(x + 121, 166, x + 160, 304, x + 101, 299)
    c.bezierCurveTo(x + 68, 291, x + 107, 245, x + 111, 273)
    c.stroke()
    c.beginPath()
    c.moveTo(x - 48, 354)
    c.bezierCurveTo(x - 46, 438, x + 33, 389, x + 64, 340)
    c.stroke()
    for (const [dx, dy, a] of [
      [68, 293, 1],
      [83, 353, -1.06],
      [120, 373, 0.63],
      [16, 394, -1.37],
      [38, 377, 0.95],
      [-31, 243, 1.02],
      [124, 230, 1.64],
      [55, 279, -0.28],
    ]) {
      sprig(x + dx, y + dy - 317, a, 18 + rng() * 12, 32 + rng() * 10)
    }
    c.save()
    c.translate(x, y)
    c.rotate(rng() * 0.52 - 0.26)
    for (let k = 0; k < 9; k++) sprig(0, 0, (k * tau) / 9, 35, 54 + rng() * 10)
    for (let k = 0; k < 7; k++) sprig(0, 0, ((k + 0.3) * tau) / 7, 22, 35 + rng() * 5)
    c.fillStyle = ink
    for (let k = 0; k < 12; k++) {
      c.beginPath()
      c.arc(Math.cos((k * tau) / 12) * 13, Math.sin((k * tau) / 12) * 13, 2.06, 0, tau)
      c.fill()
    }
    c.beginPath()
    c.arc(0, 0, 8, 0, tau)
    c.fill()
    c.restore()
  }
}
// Faint, warped crackle network on the celadon. A periodic grid joins
// cleanly at the seam of a surface of revolution.
function crackle(c) {
  const rng = seeded(212),
    cols = 26,
    rows = 12
  const points = Array.from({ length: rows + 1 }, () =>
    Array.from({ length: cols }, () => [rng() - 0.5, rng() - 0.5]),
  )
  const at = (x, y) => {
    const [dx, dy] = points[y][(x + cols) % cols]
    return [((x + dx * 0.83) * 1024) / cols, ((y + dy * 0.75) * 512) / rows]
  }
  function segment(a, b) {
    c.beginPath()
    c.moveTo(...a)
    c.bezierCurveTo(
      a[0] * 0.75 + b[0] * 0.25 + 2,
      a[1] * 0.75 + b[1] * 0.25 + 3,
      a[0] * 0.29 + b[0] * 0.71 - 2,
      a[1] * 0.29 + b[1] * 0.71,
      b[0],
      b[1],
    )
    c.lineWidth = 0.7
    c.strokeStyle = '#2a48394a'
    c.stroke()
  }
  for (let i = -1; i <= cols; i++)
    for (let j = 0; j < rows; j++) {
      segment(at(i, j), at(i + 1, j))
      segment(at(i, j), at(i, j + 1))
      if ((i + j) % 4 === 0) segment(at(i, j), at(i + 1, j + 1))
    }
}
function glaze(i) {
  const col = ['#85b7aa', '#b4633e', '#f3f3e9'][i],
    sheet = surface(1024, 512)
  sheet.fillStyle = col
  sheet.fillRect(0, 0, 1024, 512)
  if (i === 0) crackle(sheet)
  if (i === 2) lotus(sheet)
  const m = skin(col, { grain: [0.15, 0.48, 0.09][i], gloss: [0.745, 0.26, 0.775][i] })
  const tex = new T.CanvasTexture(sheet.canvas)
  tex.wrapS = T.RepeatWrapping
  tex.anisotropy = 3
  m.uniforms.slip = { value: tex }
  m.defines = { CERAMIC: i }
  return m
}

export function wheel(e, i) {
  const g = group(e.root, 0, 0.04)
  g.rotation.x = 0.236
  const clay = new ThrownClay(i),
    { rad, inside, N } = clay,
    seg = e.prefs.quality === 1 ? 64 : 96,
    rim = 10,
    last = 2 * N + rim,
    count = (seg + 1) * (last + 1)
  const geo = new T.BufferGeometry(),
    ids = [],
    p = new T.BufferAttribute(new Float32Array(count * 3), 3),
    uv = new T.BufferAttribute(new Float32Array(count * 2), 2),
    meta = new T.BufferAttribute(new Float32Array(count), 1)
  const col = (j) => (j <= N ? j : j >= N + rim ? last - j : N)
  const sin = [],
    cos = []
  for (let k = 0; k <= seg; k++) {
    sin.push(Math.sin((tau * k) / seg))
    cos.push(Math.cos((tau * k) / seg))
  }
  for (let j = 0; j <= last; j++)
    for (let k = 0; k <= seg; k++) {
      const a = j * (seg + 1) + k,
        b = a + seg + 1
      if (j < last && k < seg) ids.push(a, a + 1, b, a + 1, b + 1, b)
      uv.setXY(a, k / seg, col(j) / N)
    }
  geo.setIndex(ids)
  geo.setAttribute('position', p)
  geo.setAttribute('uv', uv)
  geo.setAttribute('pinch', meta)
  const mat = glaze(i)
  const vase = mesh(g, geo, mat)
  const base = cyl(g, 1, 0.065, skin(['#5c8c7e', '#9b523b', '#d9d2bd'][i], { grain: 0.34 }), 0, -0.809)
  const wood = skin('#9a6140', { pattern: 5, accent: '#dda66a', gloss: 0.29 })
  const turn = cyl(g, 0.952, 0.121, wood, 0, -0.897)
  const steelRim = steel('#bc9f76')
  for (const [y, r, d] of [
    [-0.837, 0.927, 0.016],
    [-0.953, 0.939, 0.015],
    [-0.834, 0.849, 0.005],
    [-0.834, 0.767, 0.006],
  ]) {
    const o = ring(g, r, d, steelRim, 0, y, 0, 96)
    o.rotation.x = Math.PI / 2
  }
  cyl(g, 0.777, 0.141, steel('#68554b'), 0, -1.008)
  cyl(g, 0.753, 0.043, steelRim, 0, -1.072)
  baseShadow(e.root, 2.47, -1.116, 0.486)
  function update() {
    const w = (rad[N] - inside[N]) * 0.5
    for (let j = 0; j <= last; j++) {
      const n = col(j),
        t = n / N,
        a = Math.PI * clamp((j - N) / rim)
      const r = j < N ? rad[n] : j > N + rim ? inside[n] : rad[N] - w + w * Math.cos(a)
      const y = 1.64 * (t - 0.5) + Math.sin(a) * w
      for (let k = 0; k <= seg; k++) {
        const u = j * (seg + 1) + k
        const warp = 0.0018 * sin[k] + 0.0024 * Math.sin((2 * tau * k) / seg + t * 7.9)
        const ring = 0.0018 * Math.sin(t * 163 + 1.05 * sin[k]) * (0.39 + clay.groove[n])
        p.setXYZ(u, (r + warp + ring) * sin[k], y + 0.0025 * sin[k], (r + warp + ring) * cos[k])
        meta.setX(u, j > N + rim ? -0.09 - (1 - t) * 0.91 : clay.groove[n])
      }
    }
    p.needsUpdate = true
    meta.needsUpdate = true
    geo.computeVertexNormals()
    const normals = geo.attributes.normal
    for (let j = 0; j <= last; j++) {
      const l = j * (seg + 1),
        r = l + seg
      const x = normals.getX(l) + normals.getX(r),
        y = normals.getY(l) + normals.getY(r),
        z = normals.getZ(l) + normals.getZ(r)
      const h = 1 / (Math.hypot(x, y, z) || 1)
      normals.setXYZ(l, x * h, y * h, z * h)
      normals.setXYZ(r, x * h, y * h, z * h)
    }
    geo.boundingSphere = null
    base.scale.set(rad[0] - 0.007, 1, rad[0] - 0.007)
  }
  update()
  return {
    span: 2.81,
    down(p) {
      clay.touch(p)
      e.sound.play('rub', p.x, 0.53, 0.733)
    },
    move(p) {
      const speed = Math.hypot(p.vx || 0, p.vy || 0)
      e.sound.play('rub', p.x, clamp(speed * 0.18, 0.22, 0.89), 0.72 + Math.min(0.3, speed * 0.094))
    },
    up(p) {
      clay.release(p)
    },
    tick(dt) {
      if (clay.step(dt, e.prefs.gentle)) update()
      vase.rotation.y = turn.rotation.y = clay.angle
      e.draw(0.1)
    },
    state: () => clay,
  }
}
