import { Lattice, materials } from '../src/lattice.js'
import assert from 'node:assert/strict'
const report = []
for (const name of Object.keys(materials)) {
  const l = new Lattice(name),
    b = l.bind([0, 0, 0.7, 0.8, 0, 0.32, -0.8, 0, 0.32, 0, 0.69, 0.25])
  const out = new Float32Array(12)
  const probe = () => {
    l.deform(b, out)
    return [+(0.7 - out[2]).toFixed(4), +(out[3] - out[6] - 1.6).toFixed(4)]
  }
  const press = [{ x: 0, y: 0, z: 0.7, f: 1, dx: 0, dy: 0 }]
  l.target(press)
  for (let i = 0; i < 60; i++) l.step(true)
  const [dip, spread] = probe()
  l.target([])
  for (let i = 0; i < 25; i++) l.step(false)
  const after = probe()[0]
  for (let i = 0; i < 215; i++) l.step(false)
  const after2 = probe()[0]
  l.target([
    { ...press[0], x: -0.5, dx: -1 },
    { ...press[0], x: 0.5, dx: 1 },
  ])
  for (let i = 0; i < 42; i++) l.step(true)
  const stretch = probe()[1]
  for (let i = 0; i < 220; i++) {
    if (i % 3 === 0)
      l.target(
        [0, 1, 2, 3, 4].map((k) => ({
          x: Math.sin(i * 0.1 + k),
          y: Math.cos(k + i * 0.2) * 0.5,
          z: 0.45,
          f: 1.12,
          dx: Math.sin(i * 0.1) * 2,
          dy: Math.cos(i * 0.1) * 2,
        })),
      )
    l.step(true)
  }
  assert(l.d.every((v) => Number.isFinite(v) && Math.abs(v) < 2))
  report.push({ name, dip, spread, after, after2, stretch })
}
const model = Object.fromEntries(report.map((a) => [a.name, a]))
for (const a of report) {
  assert(a.dip > 0.15 && a.spread > 0.025 && a.stretch > 0.4)
}
assert(model.jelly.after < -0.02 && model.foam.after > 0.1)
assert(model.clay.after2 > model.slime.after2 && model.slime.after2 > model.foam.after2)
assert(model.rubber.dip < model.mochi.dip && model.mochi.dip < model.foam.dip)
console.table(report)
