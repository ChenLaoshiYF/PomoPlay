import assert from 'node:assert/strict'
import { Posture, layoutFeature } from '../src/posture.js'
import { creaseContact, creaseCamera } from '../src/crease.js'
import { Viewpoint } from '../src/eyes/view.js'
import { Vector3 } from 'three'
const p = new Posture()
assert.equal(layoutFeature({ axis: 'y', ratio: 4 }), null)
assert.equal(p.hinge(null), false)
assert.equal(p.hinge(185), false)
assert.equal(p.hinge(NaN), false)
const state = { visible: false, automatic: false, ready: true, enabled: true }
p.layout({ axis: 'x', ratio: 0.61, state: 'half', gap: 0.02 })
const d = p.resolve(900, 720)
assert.deepEqual([d.mid, d.gap, d.angle, d.source, d.axis], [549, 18, 90, 'pose', 'x'])
assert.equal(p.update(0, state), undefined)
assert.equal(p.update(421, state), 'enter')
p.cancel()
assert.equal(p.update(1100, state), undefined)
p.hinge(179)
p.update(1230, state)
assert.equal(p.update(1520, { ...state, visible: true, automatic: true }), 'exit')
p.hinge(89)
p.update(1740, state)
p.update(1845, { ...state, ready: false })
assert.equal(p.update(2311, state), undefined)
assert.equal(p.update(2731, state), 'enter')
assert.equal(p.resolve(900, 720).angle, 89)
assert.equal(p.resolve(900, 720, { simulated: true, angle: 104, axis: 'y' }).angle, 104)
p.hinge(158)
assert.equal(p.update(2944, { ...state, visible: true, automatic: true }), undefined)
p.hinge(150)
assert.equal(p.update(3380, { ...state, visible: true, automatic: true }), undefined)
let checks = 0
for (const axis of ['x', 'y'])
  for (const angle of [42, 51, 66, 90, 115, 135, 164, 180])
    for (const z of [7.7, 10, 16])
      for (const x of [-2.4, 0, 2.4])
        for (const y of [-1.6, 0, 1.6])
          for (const lift of [0.9, 1.38, 1.68]) {
            const f = { axis, x, y, z, lift, angle },
              book = axis === 'x'
            const a = creaseCamera(1, book ? 2 : 4, book ? 4 : 2, f),
              b = creaseCamera(-1, book ? 2 : 4, book ? 4 : 2, f)
            const cross = book ? 'y' : 'x'
            for (const q of [-1.4, -0.6, 0, 0.84, 1.3]) {
              const point = new Vector3(book ? 0 : q, book ? q : 0, -lift)
              const u = point.clone().project(a),
                v = point.clone().project(b)
              assert.ok(Math.abs(u[cross] - v[cross]) < 1e-6 && Math.abs(u[cross] - q / 2) < 1e-6)
              assert.ok(Math.abs(u[axis] + 1) < 1e-6 && Math.abs(v[axis] - 1) < 1e-6)
              for (const side of [1, -1]) {
                const onScreen = { x: book ? side * 0.4 : q, y: book ? q : side * 0.4 }
                const hit = creaseContact(onScreen.x, onScreen.y, f)
                const view = new Vector3(hit.x, hit.y, 0).project(side === 1 ? a : b)
                assert.ok(
                  Math.abs(view[axis] + side - onScreen[axis]) < 1e-6 && Math.abs(view[cross] * 2 - q) < 1e-6,
                )
                checks++
              }
            }
          }
const camera = new Viewpoint()
camera.observe({ status: 'ready', x: 100, y: 80, span: 32 })
for (let i = 0; i < 6; i++) camera.observe({ status: 'ready', x: 127, y: 73, span: 41 })
assert.ok(camera.value.x < -0.85 && camera.value.y > 0.1 && camera.value.z < 8.5)
camera.center()
assert.deepEqual(camera.value, { x: 0, y: 0, z: 10 })
for (let i = 0; i < 20; i++) camera.observe({ status: 'lost' })
assert.equal(camera.base, null)
console.log(checks, 'binocular seam, contact and posture cases passed')
