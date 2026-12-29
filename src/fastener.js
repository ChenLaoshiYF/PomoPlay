import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { T, box, mesh, skin, flat, steel, group, shadow, cord } from './graphics.js'
import { clamp, damp } from './common.js'

const stride = 0.073,
  count = 29
export function tapeGap(row, slider) {
  const d = Math.max(0, row - slider + 0.047)
  return 0.045 + 0.297 * Math.pow(d, 1.49)
}
function puller(parent, metal) {
  const tab = group(parent, 0, 0, 0.097)
  const plate = new T.Shape()
  plate.moveTo(-0.152, 0.105)
  plate.quadraticCurveTo(0, 0.173, 0.152, 0.105)
  plate.bezierCurveTo(0.159, 0.008, 0.118, -0.034, 0.116, -0.107)
  plate.quadraticCurveTo(0, -0.139, -0.116, -0.107)
  plate.bezierCurveTo(-0.118, -0.034, -0.159, 0.006, -0.152, 0.105)
  const form = (o, d, b) =>
    mesh(
      tab,
      new T.ExtrudeGeometry(o, {
        depth: d,
        bevelThickness: b,
        bevelSize: b,
        bevelSegments: 4,
        curveSegments: 12,
      }),
      metal,
    )
  form(plate, 0.043, 0.017)
  const bridge = steel('#d0b591')
  box(tab, 0.075, 0.174, 0.061, 0.024, bridge, 0, 0.007, 0.088)
  const pivot = group(tab, 0, -0.04, 0.129)
  const frame = new T.Shape()
  frame.moveTo(-0.051, 0.018)
  frame.quadraticCurveTo(0, 0.04, 0.051, 0.018)
  frame.lineTo(0.107, -0.327)
  frame.quadraticCurveTo(0.113, -0.39, 0, -0.395)
  frame.quadraticCurveTo(-0.113, -0.39, -0.107, -0.327)
  frame.closePath()
  const eye = new T.Path()
  eye.absellipse(0, -0.072, 0.032, 0.047, 0, 2 * Math.PI, true)
  frame.holes.push(eye)
  const window = new T.Path()
  window.moveTo(-0.043, -0.212)
  window.lineTo(-0.055, -0.316)
  window.quadraticCurveTo(0, -0.338, 0.055, -0.316)
  window.lineTo(0.043, -0.212)
  window.quadraticCurveTo(0, -0.196, -0.043, -0.212)
  frame.holes.push(window)
  const tongue = form(frame, 0.031, 0.009)
  pivot.add(tongue)
  box(pivot, 0.155, 0.039, 0.042, 0.017, metal, 0, 0, 0.003)
  for (const y of [-0.167, -0.15, -0.133]) box(pivot, 0.117, 0.006, 0.009, 0.002, bridge, 0, y, 0.038)
  cord(
    tab,
    [
      [0, 0.092, 0.08],
      [0, 0.068, 0.151],
      [0, -0.015, 0.183],
      [0, -0.055, 0.165],
      [0, -0.055, 0.113],
    ],
    0.021,
    metal,
  )
  return { tab, pivot }
}
export function zip(e, i) {
  const metal = steel(['#e1dcd3', '#e1b568', '#d1bcd0'][i])
  const fabric = skin(['#28547a', '#8d3923', '#673961'][i], {
    gloss: [0.09, 0.37, 0.22][i],
    grain: [0.52, 0.31, 0.76][i],
  })
  fabric.defines = { ZIP_TAPE: i }
  const lines = []
  const sections = 22,
    rows = 64
  for (const side of [-1, 1]) {
    const plane = mesh(e.root, new T.PlaneGeometry(1, 2.22, sections, rows), fabric)
    const pos = plane.geometry.attributes.position
    const rest = pos.clone()
    for (let j = 0; j < pos.count; j++) {
      const t = (j % (sections + 1)) / sections
      rest.setXYZ(j, side === 1 ? t : 1 - t, pos.getY(j), 0.0001)
    }
    plane.geometry.setAttribute('rest', rest)
    lines.push({ side, plane, pos, rest, stop: box(e.root, 0.115, 0.065, 0.089, 0.017, metal) })
  }
  const batch = (w, h, d, bevel) => {
    const geo = new RoundedBoxGeometry(w, h, d, 1, bevel)
    const parts = new T.InstancedMesh(geo, metal, count * 2)
    parts.frustumCulled = false
    parts.instanceMatrix.setUsage(T.DynamicDrawUsage)
    e.root.add(parts)
    return parts
  }
  const teeth = batch(0.124, 0.032, 0.055, 0.009)
  const roots = batch(0.052, 0.052, 0.069, 0.012)
  const stamp = new T.Object3D()
  box(e.root, 0.21, 0.084, 0.08, 0.022, metal, 0, -1.083, 0.069)
  box(e.root, 0.064, 0.053, 0.007, 0.003, flat('#312927'), 0, -1.081, 0.114)
  const { tab, pivot } = puller(e.root, metal)
  const contact = shadow(e.root, 0, 0, -0.157, 2.84, 2.81, 0.31, '#1c110f')
  contact.scale.x = 2.96
  let y = 0.473,
    target = y,
    last = Math.round(y / stride),
    hand,
    offset = 0,
    tilt = 0,
    speed = 0,
    pull = 0,
    wind = 0,
    roll = 0,
    prev
  function move(p) {
    if (p !== hand) return
    target = clamp(p.y + offset, -0.93, 1.007)
    pull = clamp(p.x * 1.97, -0.93, 0.93)
  }
  function pose() {
    const gap = (v) => tapeGap(v, y),
      center = (v) => wind * Math.exp(-((v - y) ** 2) / 0.39)
    let slot = 0
    for (const { side, plane, pos, rest, stop } of lines) {
      for (let row = 0; row <= rows; row++) {
        const v = rest.getY(row * (sections + 1)),
          dist = gap(v),
          left = center(v),
          bump = Math.exp(-((v - y) ** 2) / 0.044)
        for (let x = 0; x <= sections; x++) {
          const j = row * (sections + 1) + x,
            u = rest.getX(j)
          // Keep the edge binding nearly inextensible. Gather the cloth
          // outside it in small folds as the two rows come apart.
          const t = u * (0.9 + 0.1 * u),
            sx = dist + 0.033 + u * 1.036 - (dist - 0.045) * t
          const wave = (0.022 + 0.05 * dist) * Math.sin(u * 29 + v * 2.9 + side * 0.57 + dist * 2.33)
          pos.setX(j, left * (1 - t) + side * sx)
          pos.setZ(
            j,
            -0.009 + 0.028 * (1 - u) + 0.035 * bump * (1 - t) + wave * (0.08 + 0.92 * Math.sin(Math.PI * u)),
          )
        }
      }
      pos.needsUpdate = true
      plane.geometry.computeVertexNormals()
      plane.geometry.boundingSphere = null
      for (let k = 0; k < count; k++) {
        const v = 1.005 - k * stride + side * stride * 0.25
        const sl = (gap(v + 0.002) - gap(v - 0.002)) * 250
        const theta = -side * Math.atan(sl)
        stamp.rotation.z = theta
        stamp.position.set(center(v) + side * gap(v), v, 0.064 + 0.03 * Math.exp(-((v - y) ** 2) / 0.044))
        stamp.updateMatrix()
        teeth.setMatrixAt(slot, stamp.matrix)
        stamp.translateX(0.059 * side)
        stamp.updateMatrix()
        roots.setMatrixAt(slot, stamp.matrix)
        slot++
      }
      stop.position.set(center(1.078) + side * (gap(1.078) + 0.046), 1.078, 0.066)
      stop.rotation.z = -side * Math.atan((gap(1.082) - gap(1.074)) * 125)
    }
    teeth.instanceMatrix.needsUpdate = true
    roots.instanceMatrix.needsUpdate = true
  }
  return {
    span: 2.64,
    down(p) {
      if (hand) return
      hand = p
      offset = Math.abs(p.x) < 0.265 && p.y <= y + 0.145 && p.y > y - 0.55 ? y - p.y : 0
      move(p)
      e.sound.play('metal', p.x, 0.31, 1.29)
    },
    move,
    up(p, cancel) {
      if (p !== hand) return
      hand = null
      if (cancel) target = y
      pull = 0
      speed += clamp((p.vx || 0) * 0.35, -3, 3)
    },
    state: () => ({ y, tilt, target, wind, held: !!hand }),
    tick(dt) {
      const before = y
      y = damp(y, target, 33, dt)
      if (Math.abs(target - y) < 0.00018) y = target
      const dy = (y - before) / Math.max(0.0001, dt)
      const angle = clamp(pull + 0.029 * dy, -1.08, 1.08)
      for (let j = 0; j < 4; j++) {
        speed += (angle - tilt) * dt * 77
        speed *= Math.exp(-(hand ? 5.9 : 2.21) * dt)
        tilt += speed * dt * 0.25
      }
      const w = 0.043 * pull
      wind = damp(wind, w, 26, dt)
      if (Math.abs(wind - w) < 0.00022) wind = w
      const atEnd = clamp((-y - 0.69) * 4.15)
      const resting = 0.025 + 0.988 * atEnd
      roll = damp(roll, hand ? Math.max(resting, 0.62 + clamp(dy * 0.061, -0.18, 0.82)) : resting, 17, dt)
      if (y !== before || prev !== wind) pose()
      prev = wind
      tab.position.y = y
      tab.position.x = wind
      pivot.rotation.z = tilt
      pivot.rotation.x = -roll
      const k = Math.round(y / stride)
      if (k !== last) {
        const rate = Math.min(1, Math.abs(dy) * 0.26)
        e.sound.play('clack', wind, 0.26 + 0.18 * rate, (k > last ? 1.49 : 1.19) + rate * 0.14)
        e.sound.play('sand', wind, 0.36 + rate * 0.38, 0.87 + rate * 0.27)
        if (Math.abs(k - last) > 1 || k % 3 === 0) e.sound.buzz(1, 'tooth')
        last = k
      }
      if (
        target !== y ||
        Math.abs(speed) + Math.abs(tilt - angle) > 0.009 ||
        wind !== w ||
        (!hand && Math.abs(roll - resting) > 0.003)
      )
        e.draw(0.12)
    },
  }
}
