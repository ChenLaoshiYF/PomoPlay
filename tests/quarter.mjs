// A dimple on a soft toy must not disappear when it is rotated or folded.
import { Lattice, materials } from '../src/lattice.js'
import assert from 'node:assert/strict'

function turn(input, dir = 1) {
  const out = input.slice()
  for (let i = 0; i < input.length; i += 3) {
    out[i] = dir * input[i + 2]
    out[i + 2] = -dir * input[i]
  }
  return out
}
const points = []
for (let i = 1; i < 250; i++) {
  points.push(0.83 * Math.cos(i * 2), 0.64 * Math.sin(i), 0.72 * Math.sin(i * 5))
}
points.push(0.125, 0.15, 0.7, -0.27, 0.03, 0.55)
const base = Float32Array.from(points)
const view = (grid, xyz) => {
  const buffer = new Float32Array(xyz.length)
  grid.deform(grid.bind(xyz), buffer)
  return buffer
}
function maxError(a, b) {
  let e = 0
  for (let k = 0; k < a.length; k++) e = Math.max(e, Math.abs(a[k] - b[k]))
  return e
}
let error = 0,
  count = 0
for (const id of Object.keys(materials)) {
  for (const dir of [-1, 1]) {
    const model = new Lattice(id)
    const touch = [
      { x: 0.125, y: 0.15, z: 0.7, f: 0.91, dx: 0.17, dy: -0.05, aspect: 1.38 },
      { x: -0.27, y: 0.03, z: 0.55, f: 0.77, dx: -0.13, dy: 0.02, aspect: 0.84 },
    ]
    for (let i = 0; i < 32; i++) model.update(1 / 120, touch)
    assert(model.dents.length === 2 && model.energy > 0.01)
    const next = new Lattice(id)
    next.copyMotion(model)
    assert(next.dents.every((c) => !c.active && c.hand === null))
    assert(next.dents[0] !== model.dents[0] && next.d !== model.d)
    assert(model.dents.every((c) => c.active))
    let expected = view(model, base)
    assert(maxError(expected, base) > 0.02)
    let xyz = base
    for (let k = 0; k < 4; k++) {
      next.quarterTurn(dir)
      xyz = turn(xyz, dir)
      expected = turn(expected, dir)
      const actual = view(next, xyz)
      error = Math.max(error, maxError(actual, expected))
      assert(error < 1e-6, id + ' projection error ' + error)
      count += xyz.length / 3
    }
    for (const field of ['d', 'v', 'hist', 'goal']) {
      assert.equal(maxError(model[field], next[field]), 0)
    }
    next.quarterTurn(dir)
    next.quarterTurn(-dir)
    next.update(1 / 60, [])
    model.update(1 / 60, [])
    assert(maxError(view(next, base), view(model, base)) < 1e-6)
    for (let turn = 0; turn < 13; turn++) {
      next.quarterTurn(dir)
      for (let frame = 0; frame < 12; frame++) next.update(1 / 120, frame < 8 ? touch : [])
    }
    assert(view(next, base).every(Number.isFinite))
  }
}
console.log(
  count,
  'rotated material samples, four-turn conservation, cross-screen release and repeated squeeze OK. Max coordinate error',
  error,
)
