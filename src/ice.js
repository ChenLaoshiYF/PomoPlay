import { surface, seeded, tau, disc, grad, clamp } from './common.js'

// Frost and trapped air are drawn once. Each shard samples the same sheet
// through its own outline after release, so flaws follow the moving pieces.
export function glassSheet(e, colors) {
  const size = 684,
    c = surface(size),
    spark = seeded(37641)
  let previous,
    loaded = false
  function bake() {
    const image = e.sceneImage?.naturalWidth ? e.sceneImage : null
    if (previous === image && loaded) return
    loaded = true
    previous = image
    c.fillStyle = grad(c, 0, 0, size * 0.78, size, colors[0], colors[2], colors[1], colors[2], colors[0])
    c.fillRect(0, 0, size, size)
    if (image) {
      c.save()
      c.globalAlpha = 0.46
      const d = Math.min(image.naturalWidth, image.naturalHeight)
      c.drawImage(image, (image.naturalWidth - d) * (e.backdrop?.x ?? 50) * 0.01, 0, d, d, 0, 0, size, size)
      c.restore()
    }
    const r = seeded(97261)
    for (let j = 0; j < 18; j++) {
      c.beginPath()
      const x = r() * size,
        y = r() * size
      c.moveTo(x, y)
      for (let k = 0; k < 8; k++) c.lineTo(x + (r() - 0.5) * 172, y + (r() - 0.5) * 362)
      c.fillStyle = j % 3 ? '#cef5ff10' : '#13153c11'
      c.fill()
    }
    // Networks of short milky fissures under the face of the sheet.
    for (let j = 0; j < 18; j++) {
      let x = r() * size,
        y = r() * size,
        a = r() * tau
      c.beginPath()
      c.moveTo(x, y)
      for (let k = 0; k < 22; k++) {
        a += (r() - 0.5) * 0.862
        x += (6 + 10 * r()) * Math.cos(a)
        y += (5 + 11 * r()) * Math.sin(a)
        c.lineTo(x, y)
      }
      c.lineWidth = 0.32 + 1.14 * r()
      c.strokeStyle = '#fefff988'
      c.stroke()
    }
    for (let j = 0; j < 1882; j++) {
      const x = r() * size,
        y = r() * size,
        rad = 0.3 + 2.77 * r() ** 6
      disc(c, x + 0.321 * rad, y + 0.35 * rad, rad, '#16365944')
      disc(c, x, y, rad, '#eaffff7d')
    }
    c.save()
    c.translate(size * 0.5, size * 0.5)
    c.rotate(0.69)
    c.fillStyle = grad(c, 0, -86, 0, 72, '#ffffff03', '#f5ffff7c', '#f0ffff26')
    c.fillRect(-521, -86, 1042, 159)
    c.fillStyle = '#fffefa40'
    c.fillRect(-521, -116, 1042, 13)
    c.restore()
  }
  const stars = []
  function strike(x, y) {
    const list = []
    for (let j = 0; j < 12; j++) {
      const theta = (j * tau) / 12 + spark() * 0.197
      const branch = new Path2D()
      branch.moveTo(x, y)
      let px = x,
        py = y
      for (let k = 0; k < 6 + Math.floor(spark() * 4); k++) {
        const a = theta + 0.58 * (spark() - 0.5),
          length = 0.04 + spark() * 0.052
        px += Math.cos(a) * length
        py += Math.sin(a) * length
        branch.lineTo(px, py)
        if (k >= 2 && spark() > 0.54) {
          const v = a + 0.47 + spark() * 0.92
          branch.lineTo(px + 0.091 * Math.cos(v), py + 0.093 * Math.sin(v))
          branch.moveTo(px, py)
        }
      }
      list.push(branch)
    }
    stars.push({ x, y, list, t: 0 })
    if (stars.length > 5) stars.shift()
  }
  function plate(ctx) {
    bake()
    ctx.save()
    ctx.scale(1, -1)
    ctx.drawImage(c.canvas, -1.07, -1.07, 2.14, 2.14)
    ctx.restore()
  }
  function draw(ctx, f) {
    if (f.path.length < 3) return
    const tilt = Math.cos(f.angle * 0.73),
      x = f.x + f.dx,
      y = f.y + f.dy
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(f.angle)
    ctx.scale(1, (tilt < 0 ? -1 : 1) * Math.max(0.073, Math.abs(tilt)))
    const outline = (f.outline ??= new Path2D())
    if (!f.traced) {
      for (const [px, py] of f.path) outline.lineTo(px - f.x, py - f.y)
      outline.closePath()
      f.traced = true
    }
    if (f.t) {
      ctx.save()
      ctx.translate(0.009, -0.018 - 0.031 * (1 - Math.abs(tilt)))
      ctx.fillStyle = colors[0]
      ctx.fill(outline)
      ctx.restore()
    }
    ctx.save()
    ctx.clip(outline)
    ctx.translate(-f.x, -f.y)
    if (f.t) ctx.translate(0.031 * Math.sin(f.angle), 0.074 * (1 - tilt))
    plate(ctx)
    ctx.restore()
    if (f.t) {
      ctx.fillStyle = 'rgba(255,255,255,' + (0.063 + 0.491 * Math.max(0, Math.sin(f.angle * 3.18))) + ')'
      ctx.fill(outline)
      ctx.lineWidth = 0.008
      ctx.strokeStyle = '#edfffcdd'
      ctx.stroke(outline)
    } else if (f.stress > 0.1) {
      ctx.strokeStyle = 'rgba(249,253,255,' + clamp(f.stress) + ')'
      ctx.lineWidth = 0.002 + 0.005 * clamp(f.stress)
      ctx.stroke(outline)
    }
    ctx.restore()
  }
  function radiate(ctx, dt) {
    for (const star of stars) {
      star.t += dt
      if (star.t > 0.23) continue
      ctx.save()
      ctx.beginPath()
      ctx.rect(-1.069, -1.069, 2.138, 2.138)
      ctx.clip()
      ctx.beginPath()
      ctx.arc(star.x, star.y, 0.14 + star.t * 7, 0, tau)
      ctx.clip()
      ctx.lineWidth = 0.006
      ctx.strokeStyle = 'rgba(255,255,255,' + 0.89 * (1 - star.t / 0.23) + ')'
      for (const bit of star.list) ctx.stroke(bit)
      ctx.restore()
    }
  }
  return { draw, radiate, plate, strike, bake }
}
