import { clamp, grad, rounded, seeded, surface } from './common.js'

// The grain boundary, inner wall and refracting outer wall come from the
// same profile. The two small lobes meet at a real, nonzero orifice.
export function throat(h, aperture) {
  return Math.min(0.542, aperture + h * 0.86, Math.sqrt(Math.max(0, 0.54 ** 2 - Math.max(0, h - 0.62) ** 2)))
}
function shell(h, aperture) {
  // Smooth the corner of the funnel where it joins the round portion.
  const k = 0.072,
    a = aperture + Math.hypot(h, 0.018) * 0.86,
    b = Math.sqrt(0.54 ** 2 - Math.max(0, h - 0.62) ** 2)
  return Math.min(a, b) - Math.max(0, k - Math.abs(a - b)) ** 2 / (4 * k) + 0.027
}

// Side view of a hollow glass shell. Cache the normals and offset of the
// near and far interfaces. The grain simulation stays in vessel coordinates,
// the reflected window and the landscape stay in the room as it rotates.
export function blownGlass(e, aperture) {
  const scale = e.prefs?.quality === 1 ? 128 : 208,
    w = Math.round(1.18 * scale),
    h = scale * 2,
    back = surface(w, h),
    front = surface(w, h),
    rear = back.createImageData(w, h),
    face = front.createImageData(w, h),
    indices = [],
    field = new Float32Array(w * h * 6)
  for (let y = 0; y < h; y++) {
    const v = 1 - (y + 0.5) / scale,
      k = Math.abs(v),
      r = shell(k, aperture),
      slope = (Math.sign(v) * (shell(k + 0.008, aperture) - shell(k - 0.008, aperture))) / 0.016,
      len = 1 / Math.hypot(1, slope)
    for (let x = 0; x < w; x++) {
      const u = (x + 0.5 - w / 2) / scale
      if (Math.abs(u) >= r) continue
      const d = u / r,
        k = y * w + x,
        j = k * 6,
        nz = len * Math.sqrt(1 - d * d),
        nx = d * len,
        ny = -slope * len
      const edge = 1 - nz,
        rim = edge ** 3,
        shift = 0.031 / Math.max(0.17, nz) + 0.08 * rim
      field[j] = u - nx * shift
      field[j + 1] = v - ny * shift
      field[j + 2] = nx * 2 * nz
      field[j + 3] = ny * 2 * nz
      field[j + 4] = rim
      field[j + 5] = clamp((r - Math.abs(u)) * scale)
      indices.push(k)
    }
  }
  const rows = Uint32Array.from(indices)
  let angle, key, map
  function update(a) {
    const rig = e.rig,
      p = rig?.probe,
      photo = p?.windowWeight.value ? rig.image : null
    const upper = p?.upperPhoto.value,
      lower = p?.lowerPhoto.value,
      split = p?.splitY.value
    const id = photo
      ? [
          p.windowMap.value.version,
          upper.x,
          upper.y,
          upper.z,
          upper.w,
          lower.x,
          lower.y,
          lower.z,
          lower.w,
          split,
        ].join('/')
      : '-'
    if (angle !== undefined && Math.abs(a - angle) < 0.025 && id === key) return
    if (id !== key) map = photo ? rig.ctx.getImageData(0, 0, 256, 128).data : null
    key = id
    angle = a
    const co = Math.cos(a),
      sn = Math.sin(a),
      bg = rear.data,
      fg = face.data
    for (let q = 0; q < rows.length; q++) {
      const k = rows[q],
        j = 6 * k,
        i = k * 4,
        x = field[j],
        y = field[j + 1],
        dx = field[j + 2],
        dy = field[j + 3],
        u = co * dx - sn * dy,
        v = sn * dx + co * dy,
        rim = field[j + 4],
        opacity = field[j + 5]
      // The rim sees a darker reflected floor with a pair of bright strips.
      const side = Math.max(0, 1 - Math.abs(u - 0.877) * 10),
        sun = clamp((0.243 - Math.abs(u + 0.715)) * 37) * clamp((0.486 - Math.abs(v - 0.266)) * 24),
        bars =
          0.32 + 0.68 * clamp((Math.abs(u + 0.763) - 0.009) * 75) * clamp((Math.abs(v - 0.36) - 0.018) * 65),
        reflection = sun * bars + side * side * 0.48,
        edge = clamp((rim - 0.12) * 3),
        band = clamp((rim - 0.44) * 6),
        f = clamp(reflection + 0.68 * band + 0.26 * edge)
      fg[i] = 69 + 186 * f
      fg[i + 1] = 88 + 167 * f
      fg[i + 2] = 99 + 156 * f
      fg[i + 3] = opacity * clamp(9 + rim * 262 + reflection * 154 + edge * 60, 0, 240)
      if (map) {
        const tx = x * co - y * sn,
          ty = y * co + x * sn,
          m = ty > split ? upper : lower,
          at = 4 * (((clamp(m.x + tx * m.z) * 255) | 0) + 256 * ((clamp(1 - m.y - ty * m.w) * 127) | 0))
        bg[i] = map[at] * 0.87 + 20
        bg[i + 1] = map[at + 1] * 0.89 + 22
        bg[i + 2] = map[at + 2] * 0.9 + 22
        bg[i + 3] = opacity * Math.min(237, 126 + rig.probe.windowWeight.value * 18 + rim * 190)
      } else {
        bg[i] = 224
        bg[i + 1] = 249
        bg[i + 2] = 255
        bg[i + 3] = opacity * (51 + 124 * rim)
      }
    }
    back.putImageData(rear, 0, 0)
    front.putImageData(face, 0, 0)
  }
  function layer(c, ctx) {
    c.save()
    c.scale(1, -1)
    c.drawImage(ctx.canvas, -w / scale / 2, -1, w / scale, 2)
    c.restore()
  }
  const random = seeded(342),
    grit = surface(w, h),
    flecks = surface(w, h),
    noise = flecks.createImageData(w, h)
  for (let i = 0; i < noise.data.length; i += 4) {
    const t = random()
    noise.data[i] = noise.data[i + 1] = noise.data[i + 2] = t > 0.56 ? 255 : 34
    noise.data[i + 3] = Math.abs(t - 0.51) ** 4 * 1250
  }
  flecks.putImageData(noise, 0, 0)
  function sand(tex) {
    grit.clearRect(0, 0, w, h)
    grit.drawImage(
      tex.canvas,
      (w - (tex.canvas.width * scale) / 92) / 2,
      (h - (tex.canvas.height * scale) / 92) / 2,
      (tex.canvas.width * scale) / 92,
      (tex.canvas.height * scale) / 92,
    )
    grit.globalCompositeOperation = 'source-atop'
    grit.drawImage(flecks.canvas, 0, 0)
    grit.globalCompositeOperation = 'source-over'
  }
  function draw(c, a) {
    update(a)
    layer(c, back)
    layer(c, grit)
    layer(c, front)
  }
  return { sand, draw }
}

// Polished turned brass retains narrow dark and luminous bands even when
// the timer is reduced to its thumbnail.
export function brass(c, x, y, w, h, bevel = 0.012) {
  const l = x - w * 0.5,
    b = y - h * 0.5
  rounded(c, l, b, w, h, Math.min(w * 0.4, bevel))
  c.fillStyle = grad(
    c,
    l,
    0,
    l + w,
    0,
    '#422419',
    '#ad6b32',
    '#fbd18b',
    '#fff4c4',
    '#cb8a45',
    '#734423',
    '#523221',
    '#b1783a',
    '#ffe39c',
    '#77401c',
    '#321c18',
  )
  c.fill()
  c.fillStyle = grad(c, 0, b, 0, b + h, '#361809bc', '#31150232', '#fff0b509', '#fff4b746', '#511e1532')
  c.fill()
  c.strokeStyle = '#4f241431'
  c.lineWidth = 0.003
  c.stroke()
  c.beginPath()
  c.moveTo(l + bevel * 0.72, b + h - 0.006)
  c.lineTo(l + w - bevel * 0.72, b + h - 0.006)
  c.strokeStyle = '#fff3c49e'
  c.lineWidth = 0.005
  c.stroke()
}
