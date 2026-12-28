import { T, skin, flat, group, mesh, ball, ring, baseShadow, canvasMat, cord, V } from './graphics.js'
import { surface, tau, clamp, damp, disc, grad } from './common.js'
function lathe(root, profile, m, bulge = 0) {
  const pts = new T.SplineCurve(profile.map(([r, y]) => new T.Vector2(r, y))).getPoints(45)
  const g = new T.LatheGeometry(pts, 160),
    a = g.attributes.position
  for (let i = 0; i < a.count; i++) {
    const x = a.getX(i),
      y = a.getY(i),
      z = a.getZ(i),
      f = 1 + bulge * Math.pow(Math.abs(y), 2) * Math.cos(Math.atan2(x, z) * 6 + 0.5)
    a.setXYZ(i, x * f, y, z * f)
  }
  g.computeVertexNormals()
  return mesh(root, g, m)
}
function scaleRing(root) {
  const c = surface(3072, 188),
    w = c.canvas.width
  c.clearRect(0, 0, w, 188)
  c.fillStyle = '#fffcf0'
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  c.font = 'bold 84px Arial'
  for (let i = 0; i < 60; i++) {
    const x = ((i + 0.5) * w) / 60
    c.fillRect(x - (i % 5 ? 3 : 5), i % 5 ? 116 : 88, i % 5 ? 6 : 10, i % 5 ? 41 : 69)
    if (i % 5 === 0) c.fillText(String(i), x, 42)
  }
  const geo = new T.CylinderGeometry(1.014, 1.033, 0.345, 180, 1, true)
  const o = mesh(root, geo, canvasMat(c), 0, 0.165, 0)
  o.rotation.y = -Math.PI / 60
  return o
}
function leaf(p, i) {
  const geo = new T.PlaneGeometry(1, 1, 10, 22),
    a = geo.attributes.position
  const L = [0.59, 0.54, 0.59, 0.67, 0.59, 0.57, 0.65][i]
  for (let k = 0; k < a.count; k++) {
    const u = a.getX(k) * 2,
      t = a.getY(k) + 0.5
    const width = (0.145 + 0.097 * Math.sin(t * Math.PI)) * (1 - t * t) * (0.9 + 0.2 * Math.sin(t * 18))
    const h =
      0.754 +
      0.023 * Math.sin(6 * t + i * 0.48) +
      Math.pow(t, 3) * (0.016 + (i % 2) * 0.038) -
      0.07 * t * t +
      0.044 * (1 - Math.abs(u))
    a.setXYZ(k, u * width + Math.sin(t * 5 + i) * 0.046, h, t * L + 0.014)
  }
  geo.computeVertexNormals()
  const l = mesh(p, geo, skin(i % 2 ? '#83bb47' : '#669f38', { gloss: 0.22, grain: 0.43 }))
  l.rotation.y = (i * tau) / 7 + 0.18
  return l
}
export function Clock(e, timer, onAdjust) {
  let r = 0,
    dest = 0,
    grab = null,
    tilt = 0,
    lastMinute = -1
  const current = () => timer.remaining / 60000
  if (e.renderer) {
    const shadow = baseShadow(e.root, 2.22, -0.831, 0.415)
    const root = group(e.root, 0, -0.028, 0)
    root.rotation.x = 0.234
    const top = group(root)
    const red = skin('#ed3428', { gloss: 0.56, grain: 0.18, accent: '#fe4938', pattern: 7 })
    const red2 = skin('#e93226', { gloss: 0.45, grain: 0.18, accent: '#ff5842', pattern: 7 })
    lathe(
      top,
      [
        [0.01, 0.643],
        [0.22, 0.701],
        [0.5, 0.682],
        [0.76, 0.575],
        [0.931, 0.412],
        [1.001, 0.254],
        [1.015, 0.017],
        [0.986, -0.012],
        [0.97, -0.02],
      ],
      red,
      0.019,
    )
    lathe(
      root,
      [
        [0.972, -0.024],
        [1.011, -0.061],
        [1.006, -0.182],
        [0.954, -0.359],
        [0.82, -0.55],
        [0.64, -0.694],
        [0.49, -0.771],
        [0.38, -0.787],
        [0.001, -0.787],
      ],
      red2,
      0.019,
    )
    const belt = ring(root, 0.982, 0.025, skin('#75271f', { gloss: 0.1 }), 0, -0.018, 0)
    belt.rotation.x = Math.PI / 2
    const mark = new T.Shape()
    mark.moveTo(0, -0.074)
    mark.lineTo(-0.06, -0.181)
    mark.lineTo(0.06, -0.181)
    mesh(root, new T.ShapeGeometry(mark), flat('#fff6df'), 0, 0, 1.029)
    const dial = scaleRing(top)
    for (let i = 0; i < 7; i++) leaf(top, i)
    ball(top, 0.184, 0.09, 0.18, skin('#58912f'), 0, 0.755, 0)
    cord(
      top,
      [
        [0.02, 0.72, 0.01],
        [0.008, 0.824, 0],
        [-0.031, 0.912, -0.02],
        [-0.081, 0.967, -0.046],
      ],
      0.061,
      skin('#659f38'),
      24,
    )
    ball(top, 0.06, 0.041, 0.062, skin('#83b448'), -0.079, 0.968, -0.046)
    var animate = (dt) => {
      top.rotation.y = r
      root.rotation.z = tilt
      shadow.scale.x = 1 + Math.abs(tilt) * 0.15
    }
  }
  function change(p) {
    if (!grab || grab.id !== p.id) return
    const min = clamp(Math.round(grab.start - (p.x - p.ox) * 12 + (p.y - p.oy) * 4), 1, 120)
    if (min !== timer.s.dur[timer.s.mode]) {
      onAdjust(min)
      e.sound.play('click', p.x, 0.42, 1.35)
      e.sound.buzz(1)
    }
  }
  return {
    span: 2.18,
    down(p) {
      if (Math.hypot(p.x, p.y) > 0.99 || grab) return
      if (timer.running || timer.progress > 0) {
        e.notify?.('暂停并重置后可旋转调时')
        return
      }
      grab = { id: p.id, start: current() }
      e.sound.play('key', p.x, 0.5)
    },
    move: change,
    up(p) {
      if (grab?.id === p.id) grab = null
    },
    tick(dt) {
      const min = current()
      dest = (-tau * min) / 60
      if (lastMinute === -1) r = dest
      r = damp(r, dest, grab ? 34 : 17, dt)
      tilt = damp(tilt, grab ? -0.036 : 0, 13, dt)
      lastMinute = min
      animate?.(dt)
    },
    paint: e.renderer
      ? null
      : (c) => {
          c.save()
          c.scale(1, -1)
          c.fillStyle = 'rgba(90,47,7,.16)'
          c.beginPath()
          c.ellipse(0.05, 0.81, 0.75, 0.093, 0, 0, tau)
          c.fill()
          const g = c.createRadialGradient(-0.37, -0.4, 0.04, 0, 0, 1.03)
          g.addColorStop(0, '#ff9361')
          g.addColorStop(0.48, '#fc5440')
          g.addColorStop(1, '#bc2c22')
          c.fillStyle = g
          c.beginPath()
          c.ellipse(0, 0.04, 1, 0.782, 0, 0, tau)
          c.fill()
          for (let j = 0; j < 7; j++) {
            c.save()
            c.translate(0, -0.693)
            c.scale(1, 0.44)
            c.rotate((j * tau) / 7)
            c.fillStyle = j % 2 ? '#397a29' : '#79b442'
            c.beginPath()
            c.ellipse(0.24, 0, 0.3, 0.13, 0, 0, tau)
            c.fill()
            c.restore()
          }
          c.font = 'bold .136px Arial'
          c.textAlign = 'center'
          c.fillStyle = '#fff'
          for (let i = 0; i < 60; i++) {
            const angle = (i * tau) / 60 + r
            if (Math.cos(angle) < 0.14) continue
            const x = Math.sin(angle)
            c.fillRect(x, 0.113, i % 5 ? 0.01 : 0.021, i % 5 ? 0.063 : 0.1)
            if (i % 5 === 0) c.fillText(i, x, 0.084)
          }
          c.fillRect(-0.957, 0.251, 1.914, 0.012)
          c.fillText('▲', 0, 0.423)
          c.restore()
        },
  }
}
