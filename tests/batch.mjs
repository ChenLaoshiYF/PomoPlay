import fs from 'node:fs'
import { Batch } from '../src/studio/material.js'
import { recipes } from '../src/studio/formulas.js'
import assert from 'node:assert/strict'
const api = (await WebAssembly.instantiate(fs.readFileSync('assets/material.wasm'))).instance.exports
const info = (q) => {
  let maxZ = -100,
    minZ = 100,
    xx = -100,
    xm = 100,
    err = 0
  for (let j = 0; j < q.n; j++) {
    let p = j * 20
    const d = q.p
    maxZ = Math.max(maxZ, d[p + 2])
    minZ = Math.min(minZ, d[p + 2])
    xx = Math.max(xx, d[p])
    xm = Math.min(xm, d[p])
    err += Math.hypot(d[p] - d[p + 6], d[p + 1] - d[p + 7], d[p + 2] - d[p + 8])
  }
  return [maxZ, xx - xm, err / q.n, Math.sqrt(q.metrics[0] / q.n)].map((x) => +x.toFixed(3))
}
const test =
  process.argv[2] === undefined ? recipes : recipes.filter((x) => process.argv.slice(2).includes(x.id))
for (const r of test) {
  const t0 = performance.now(),
    q = new Batch(api, r, 80, 0.115),
    p = q.p
  const t1 = performance.now()
  q.extract()
  // Translate the entire fill. The reconstructed skin must keep the same
  // local coordinates even when all world-space grid cells are different.
  const backup = p.slice(0, 20 * q.n)
  for (let i = 0; i < q.n; i++) p[i * 20] += 0.17
  q.extract()
  for (let i = 0; i < q.nv; i++) {
    assert(Math.abs(q.vertices[i * 12] - q.reference[3 * i] - 0.17) < 0.0001)
  }
  p.set(backup)
  q.extract()
  const init = info(q)
  const t2 = performance.now()
  q.step(60)
  const t3 = performance.now()
  const base = info(q)
  const grabAt = [0, 0, base[0]]
  const target = [0, 0, base[0]]
  for (let j = 0; j < 35; j++) {
    const point = [j / 40, 0, base[0] + (0.3 * j) / 34]
    q.hit(0, 1, 0.637, 1, j === 0, grabAt, point, target)
    q.step()
    target.splice(0, 3, ...point)
  }
  const held = info(q)
  q.clear(0)
  q.step(60)
  const end = info(q)
  const t4 = performance.now()
  for (let k = 0; k < 5; k++) q.extract()
  assert(q.ni > 100 && q.nv > 100 && q.ni < q.index.length - 6)
  assert(q.index.subarray(0, q.ni).every((x) => x < q.nv))
  assert(q.vertices.subarray(0, q.nv * 12).every(Number.isFinite))
  assert(q.reference.byteOffset > 0 && q.reference.length * 4 === q.vertices.length)
  assert(q.reference.subarray(0, q.nv * 3).every(Number.isFinite))
  assert(p.subarray(0, q.n * 20).every(Number.isFinite))
  const record = [
    r.id,
    q.n,
    q.nv,
    't',
    +(t1 - t0).toFixed(2),
    +((t3 - t2) / 60).toFixed(2),
    +((performance.now() - t4) / 5).toFixed(2),
    [init[0], init[1]],
    base,
    held,
    end,
  ]
  console.log(record.map((n) => (typeof n === 'object' ? n.join(',') : n)).join('  '))
  q.dispose()
}
