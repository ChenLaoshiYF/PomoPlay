import { creaseCamera } from '../src/crease.js'
import { Vector3 } from 'three'
import assert from 'node:assert/strict'
let trials = 0
for (const angle of [45, 55, 70, 90, 115, 135, 158, 180])
  for (const x of [-2.4, 0, 2.4])
    for (const y of [-1.6, 0, 1.6]) {
      const f = { angle, x, y },
        a = creaseCamera(1, 4, 2, f),
        b = creaseCamera(-1, 4, 2, f)
      for (const u of [-1.2, 0, 0.4, 1.2]) {
        const q = new Vector3(u, 0, -1.38),
          p = q.clone().project(a),
          r = q.project(b)
        assert.ok(Math.abs(p.x - r.x) < 1e-6 && Math.abs(p.x - u / 2) < 1e-6)
        assert.ok(Math.abs(p.y + 1) < 1e-6 && Math.abs(r.y - 1) < 1e-6)
        trials++
      }
    }
console.log(trials, 'projection seam checks passed')
