import { T, mesh, group, skin, ball, cyl } from '../graphics.js'
import { tau, seeded, clamp } from '../common.js'
import { lathe, hoop, crystal, brass, batchFixed } from './vessel.js'
import { radius, sandProfile, chamberHeight } from './sand.js'

export function hourglass(root) {
  const p = group(root, 0, 0.032)
  const gold = brass('#e3b46d'),
    wood = skin('#532e20', { grain: 0.34 }),
    grain = skin('#edac49', { grain: 0.82, gloss: 0.14 })
  const neck = chamberHeight
  const pairs = Array.from({ length: 59 }, (_, i) => [radius(i / 58) + 0.016, (i / 58) * neck])
  const shell = lathe(
    p,
    [
      ...pairs
        .slice(1)
        .reverse()
        .map(([r, y]) => [r, -y]),
      ...pairs,
    ],
    crystal('#e9ecff', 1.35),
    64,
  )
  shell.renderOrder = 5
  for (const k of [-1, 1]) {
    cyl(p, 0.678, 0.084, wood, 0, 0.782 * k, 0, 64, 0.672)
    hoop(p, 0.664, 0.77 * k, 0.026, gold)
    cyl(p, 0.561, 0.028, gold, 0, 0.73 * k)
  }
  for (let i = 0; i < 3; i++) {
    const a = ((i + 0.5) / 3) * tau + 0.18
    const pole = group(p, 0.611 * Math.sin(a), 0, 0.611 * Math.cos(a))
    cyl(pole, 0.025, 1.49, gold)
    for (const k of [-1, 1]) {
      cyl(pole, 0.047, 0.077, wood, 0, k * 0.67)
      ball(pole, 0.053, 0.057, 0.053, gold, 0, k * 0.596, 0, 14)
      hoop(pole, 0.033, k * 0.516, 0.013, gold)
    }
  }
  batchFixed(p, [])
  const layers = 33,
    sides = 54,
    verts = sides + 1
  function bed(top) {
    const g = new T.BufferGeometry()
    const position = new T.BufferAttribute(new Float32Array((layers + 2) * verts * 3), 3)
    position.setUsage(T.DynamicDrawUsage)
    g.setAttribute('position', position)
    const indices = []
    for (let i = 0; i <= layers; i++)
      for (let j = 0; j < sides; j++) {
        const a = i * verts + j,
          b = a + 1,
          c = a + verts,
          d = c + 1
        indices.push(a, b, c, b, d, c)
      }
    g.setIndex(indices)
    const o = mesh(p, g, grain)
    o.frustumCulled = false
    let previous = -1,
      crest = -1
    return ({ h, r, tip, visible }) => {
      if (visible === o.visible && Math.abs(h - previous) < 0.000015 && Math.abs(tip - crest) < 0.000015)
        return
      o.visible = visible
      previous = h
      crest = tip
      if (!visible) return
      for (let i = 0; i <= layers + 1; i++) {
        const t = clamp(i / layers),
          z = top ? t * h : 1 - t * (1 - h)
        const rad = i > layers ? 0.0001 : i === layers || (!top && h === 1) ? r : radius(z)
        const y = (top ? 1 : -1) * (i > layers ? tip : z) * neck
        for (let j = 0; j <= sides; j++) {
          const a = (tau * j) / sides
          position.setXYZ(i * verts + j, rad * Math.sin(a), y, rad * Math.cos(a))
        }
      }
      position.needsUpdate = true
      g.computeVertexNormals()
      g.computeBoundingSphere()
    }
  }
  const top = bed(true),
    bottom = bed(false),
    seed = seeded(76)
  const drops = Array.from({ length: 65 }, () => [seed(), seed(), seed()])
  const grains = new T.BufferGeometry(),
    pts = new T.BufferAttribute(new Float32Array(drops.length * 3), 3)
  grains.setAttribute('position', pts)
  const stream = new T.Points(grains, new T.PointsMaterial({ size: 0.014, color: '#ffce61' }))
  stream.frustumCulled = false
  p.add(stream)
  return (time, f, kick, spin, running) => {
    const { upper, lower } = sandProfile(f)
    top(upper)
    bottom(lower)
    stream.visible = running && f < 0.99999
    if (!stream.visible) return
    // Gravity speeds up the stream. A few grains glance off the tip,
    // then run down the heap, fading into the surface at their stop point.
    const impact = lower.tip * neck
    const speed = 0.25 / Math.max(0.1, Math.sqrt((2 * impact) / 9.81))
    drops.forEach(([s, r, u], i) => {
      const phase = (time * 3.2 * speed + s) % 1
      const k = clamp(phase / 0.78),
        t = 0.1 * k + 0.9 * k * k
      const slide = clamp((phase - 0.78) / 0.22)
      const spread = Math.min(0.012 + (0.009 + 0.018 * kick) * t, lower.r * 0.99) * u
      const dist = spread + (lower.r - spread) * slide * (0.17 + 0.82 * u)
      const surface = lower.r ? ((lower.h - lower.tip) * neck * dist) / lower.r : 0
      const lift = (0.018 + 0.022 * u) * Math.sin(Math.PI * slide)
      const y = -t * (impact + surface) + lift - 0.014 * slide ** 5
      pts.setXYZ(i, Math.cos(r * tau) * dist, y, Math.sin(r * tau) * dist)
    })
    pts.needsUpdate = true
  }
}
