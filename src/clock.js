import { printPin } from './enamel.js'
import { themeAt } from './skins.js'
import { T, color, skin, flat, group, mesh, ball, ring, baseShadow, canvasMat, cord, V } from './graphics.js'
import { surface, tau, clamp, damp, disc, grad } from './common.js'
import { Ground } from './ground.js'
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
function scaleRing(material, step = 1, end = 0) {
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
    if (i % 5 === 0) c.fillText(String(i ? i * step : end), x, 42)
  }
  const map = new T.CanvasTexture(c.canvas)
  map.wrapS = T.RepeatWrapping
  map.anisotropy = 4
  material.uniforms.dialInk?.value.dispose()
  material.uniforms.dialInk = { value: map }
  material.defines = { TOMATO_SCALE: 1 }
}
function enamelPaint(material, theme) {
  const c = surface(theme.id ? 2048 : 1, theme.id ? 224 : 1)
  if (theme.id) {
    c.strokeStyle = theme.print
    c.fillStyle = theme.rim
    c.globalAlpha = 0.74
    c.fillRect(0, 10, 2048, 2)
    c.fillRect(0, 202, 2048, 4)
    c.fillRect(0, 210, 2048, 1.5)
    c.globalAlpha = 0.96
    for (let i = 0; i < 8; i++) {
      const center = i * 256
      c.save()
      c.translate(center, 129)
      c.scale(1, 1.02)
      printPin(c, theme, i === 4 ? 104 : 72)
      c.restore()
      for (let j = 0; j < 2; j++) {
        const x = center + 88 + j * 80
        c.save()
        c.translate(x, 125)
        c.rotate(Math.PI / 4)
        c.fillRect(-4, -4, 8, 8)
        c.restore()
      }
      c.beginPath()
      c.moveTo(center + 97, 125)
      c.quadraticCurveTo(center + 128, 132, center + 159, 125)
      c.lineWidth = 2
      c.stroke()
    }
  }
  const map = new T.CanvasTexture(c.canvas)
  map.anisotropy = 4
  map.wrapS = T.RepeatWrapping
  material.uniforms.enamel?.value.dispose()
  material.uniforms.enamel = { value: map }
  material.defines = { ENAMEL_PIN: 1 }
}
function leaf(p, i) {
  const geo = new T.PlaneGeometry(1, 1, 22, 33),
    a = geo.attributes.position
  const uv = new T.BufferAttribute(new Float32Array(a.count * 3), 3)
  geo.setAttribute('rest', uv)
  const L = [0.59, 0.54, 0.59, 0.67, 0.59, 0.57, 0.65][i]
  for (let k = 0; k < a.count; k++) {
    const u = a.getX(k) * 2,
      t = a.getY(k) + 0.5
    uv.setXYZ(k, u, t, 1)
    const width = (0.123 + 0.092 * Math.sin(t * Math.PI)) * (1 - t * t) * (0.94 + 0.06 * Math.sin(t * 22 + i))
    const h =
      0.748 -
      0.114 * t * t +
      0.012 * Math.sin(t * 5 + 0.85 * i) +
      0.011 * Math.cos(12 * t) * t * t +
      0.025 * (1 - Math.sqrt(u * u + 0.021)) +
      0.009 * Math.exp(-u * u * 143) +
      0.059 * (i % 2) * t ** 4 -
      0.019 * Math.abs(u) * Math.sin(t * Math.PI)
    a.setXYZ(k, u * width + Math.sin(t * 5 + i) * 0.046, h, t * L + 0.014)
  }
  geo.computeVertexNormals()
  const l = mesh(
    p,
    geo,
    skin(i % 2 ? '#69972e' : '#40772d', { accent: '#97c54b', pattern: 16, gloss: 0.321, grain: 0.186 }),
  )
  l.rotation.y = (i * tau) / 7 + 0.18
  return l
}
export function Clock(e, timer, onAdjust) {
  let r = 0,
    dest = 0,
    grab = null,
    pitch = 0.234,
    tilt = 0,
    velocity = 0,
    target = 0,
    lastMinute = -1
  const current = () => timer.remaining / 60000
  const units = () => (timer.length > 3600000 ? 2 : 1)
  const spatial = !!(e.renderer || e.fold)
  if (spatial) {
    const root = group(e.root, 0, -0.028, 0)
    root.rotation.x = 0.234
    const top = group(root)
    const red = skin('#cc211b', { gloss: 0.594, grain: 0.137, accent: '#fc3e2f', pattern: 7 })
    const red2 = skin('#bc2115', { gloss: 0.477, grain: 0.146, accent: '#ff4434', pattern: 7 })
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
    let ringKey = ''
    let enamel = -1
    function refreshSkin() {
      const t = themeAt(e.skin)
      if (t.id === enamel) return
      enamel = t.id
      red.uniforms.paint.value.copy(color(t.upper))
      red.uniforms.accent.value.copy(color(t.glaze))
      red2.uniforms.paint.value.copy(color(t.base))
      red2.uniforms.accent.value.copy(color(t.id ? t.upper : '#ff4434'))
      belt.material.uniforms.paint.value.copy(color(t.rim))
      belt.material.uniforms.accent.value.copy(color(t.rim))
      belt.material.uniforms.metal.value = t.id ? 0.44 : 0
      belt.material.uniforms.gloss.value = t.id ? 0.73 : 0.1
      enamelPaint(red2, t)
    }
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
    const floor = e.fold ? null : new Ground(e, root, -0.809, 0.22)
    let needsRest = false
    var animate = (dt) => {
      refreshSkin()
      const end = timer.length === units() * 60 * 60000 && current() > units() * 30 ? units() * 60 : 0
      if (ringKey !== units() + ':' + end) {
        scaleRing(red, units(), end)
        ringKey = units() + ':' + end
      }
      const desired = 0.234 + clamp(((e.hingeAngle ?? 90) - 90) * 0.003, -0.12, 0.22)
      pitch = damp(pitch, desired, 12, dt)
      root.rotation.x = pitch
      top.rotation.y = r
      root.rotation.z = tilt
      root.position.x = -0.39 * Math.sin(tilt)
      root.position.y = -0.028 + 0.31 * Math.abs(Math.sin(tilt))
      if (floor && (Math.abs(pitch - desired) > 0.0001 || Math.abs(tilt) > 0.002 || needsRest))
        floor.refresh()
      needsRest = Math.abs(tilt) > 0.002
    }
  }
  function change(p) {
    if (!grab || grab.id !== p.id) return
    target = -0.27 * Math.tanh(1.85 * (p.x - p.ox)) * (e.prefs.gentle ? 0.38 : 1)
    if (grab.locked || timer.running || timer.progress > 0 || timer.forward) return
    const min = clamp(Math.round(grab.start - (p.x - p.ox) * 12 + (p.y - p.oy) * 4), 1, 120)
    if (min !== (timer.s.mode === 0 && timer.s.custom ? timer.s.custom : timer.s.dur[timer.s.mode])) {
      onAdjust(min)
      e.sound.play('click', p.x, 0.42, 1.35)
      e.sound.buzz(1)
    }
  }
  return {
    span: 2.18,
    get tilt() {
      return tilt
    },
    down(p) {
      if (Math.hypot(p.x, p.y) > 0.99 || grab) return
      grab = { id: p.id, start: current(), locked: timer.running || timer.progress > 0 }
      e.sound.play('key', p.x, 0.5)
    },
    move: change,
    up(p) {
      if (grab?.id === p.id) {
        grab = null
        target = 0
        if (!e.prefs.gentle) velocity -= clamp(p.vx || 0, -4, 4) * 0.19
        e.draw(1)
      }
    },
    tick(dt) {
      const min = current()
      dest = (-tau * min) / (60 * units())
      if (lastMinute === -1) r = dest
      r = damp(r, dest, grab ? 34 : 17, dt)
      if (Math.abs(dest - r) > 0.0002) e.draw(0.1)
      // Integrate a damped restoring torque in short steps at low frame rates.
      const n = Math.ceil(dt * 120),
        h = dt / n
      for (let i = 0; i < n; i++) {
        velocity +=
          ((grab ? 290 : 142) * Math.sin(target - tilt) - (grab ? 28 : e.prefs.gentle ? 24 : 10) * velocity) *
          h
        tilt = clamp(tilt + h * velocity, -0.34, 0.34)
      }
      if (!grab && Math.abs(tilt) + Math.abs(velocity) > 0.001) e.draw(0.09)
      lastMinute = min
      animate?.(dt)
    },
    paint: spatial
      ? null
      : (c) => {
          c.save()
          c.scale(1, -1)
          c.fillStyle = 'rgba(90,47,7,.16)'
          c.beginPath()
          c.ellipse(0.05, 0.81, 0.75, 0.093, 0, 0, tau)
          c.fill()
          c.translate(-0.39 * Math.sin(tilt), -0.31 * Math.abs(Math.sin(tilt)))
          c.rotate(-tilt)
          const g = c.createRadialGradient(-0.37, -0.4, 0.04, 0, 0, 1.03)
          const t = themeAt(e.skin)
          g.addColorStop(0, t.id ? t.glaze : '#ff9361')
          g.addColorStop(0.48, t.id ? t.upper : '#fc5440')
          g.addColorStop(1, t.id ? t.base : '#bc2c22')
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
            if (i % 5 === 0)
              c.fillText(i ? i * units() : current() > units() * 57 ? units() * 60 : 0, x, 0.084)
          }
          c.fillRect(-0.957, 0.251, 1.914, 0.012)
          c.fillText('▲', 0, 0.423)
          if (t.id) {
            c.translate(0, 0.6)
            printPin(c, t, 0.25)
          }
          c.restore()
        },
  }
}
