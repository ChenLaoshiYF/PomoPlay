import { clamp, seeded, tau, grad, surface, disc } from './common.js'

function oval(c, x, y, a, b, t, color) {
  c.beginPath()
  c.ellipse(x, y, a, b, t, 0, tau)
  c.fillStyle = color
  c.fill()
}
function line(c, x, y, X, Y, width, col) {
  c.lineWidth = width
  c.beginPath()
  c.moveTo(x, y)
  c.lineTo(X, Y)
  c.strokeStyle = col
  c.stroke()
}
function panel(c, color, ...v) {
  c.beginPath()
  for (let k = 0; k < v.length; k += 2) c.lineTo(v[k], v[k + 1])
  c.fillStyle = color
  c.closePath()
  c.fill()
}
function glow(c, x, y, w, col) {
  const g = c.createRadialGradient(x, y, 0, x, y, w)
  g.addColorStop(0, col)
  g.addColorStop(1, col.slice(0, 7) + '00')
  disc(c, x, y, w, g)
}
function pine(c, x, y, h, rng, fog = 1) {
  c.save()
  c.translate(x, y)
  c.scale(h, h)
  c.globalAlpha = fog
  c.lineCap = 'round'
  line(c, 0, 0, 0, 0.97, 0.028, '#423239')
  for (let j = 0; j < 10; j++) {
    const base = 0.112 + 0.09 * j,
      w = 0.234 - 0.021 * j
    const tip = base + 0.18
    panel(c, '#142c39', -w, base, 0, tip, w, base, 0, base - 0.028)
    for (let p = 0; p < 18; p++) {
      const dir = p % 2 ? -1 : 1,
        u = dir * w * (0.043 + 0.94 * rng())
      const z = base + 0.145 * (1 - Math.abs(u) / w) + 0.045 * rng()
      const r = (0.031 + 0.031 * rng()) * (1 - j * 0.052)
      oval(c, u, z - 0.066, r * 1.55, r * 0.686, -dir * 0.59, p % 3 === 0 ? '#1f5459' : '#143a4b')
      oval(c, u, z - 0.036, r * 1.33, r * 0.58, -dir * 0.59, u < 0 ? '#acd6e9' : '#7596bb')
      oval(c, u - 0.006, z - 0.023, r * 1.19, r * 0.5, -dir * 0.5, u < 0 ? '#f6feff' : '#deedff')
    }
  }
  c.restore()
}
export function snowVillage(c, rng) {
  // Distant trees, a recessed side wall and individually seated log courses.
  glow(c, 0.23, 0.596, 0.3, '#ffffd969')
  disc(c, 0.23, 0.596, 0.109, '#fff5bf')
  for (let i = 0; i < 27; i++)
    disc(c, 0.23 + rng() * 0.132 - 0.066, 0.596 + rng() * 0.14 - 0.07, 0.002 + 0.018 * rng(), '#dc9e5a35')
  for (let i = 0; i < 24; i++) pine(c, -1 + 0.09 * i, -0.48 + rng() * 0.081, 0.256 + rng() * 0.35, rng, 0.39)
  oval(c, 0, -0.693, 1, 0.324, 0, grad(c, 0, -0.38, 0, -0.77, '#d5edf8', '#819ac3', '#46638a'))
  pine(c, -0.684, -0.446, 0.621, rng, 0.87)
  pine(c, -0.523, -0.603, 0.978, rng)
  pine(c, 0.568, -0.568, 0.831, rng)
  pine(c, 0.722, -0.529, 0.574, rng)
  oval(c, -0.081, -0.55, 0.57, 0.095, 0, '#35548581')
  panel(
    c,
    grad(c, -0.435, 0, -0.2, 0, '#281926', '#6a4642'),
    -0.426,
    -0.494,
    -0.207,
    -0.602,
    -0.207,
    -0.146,
    -0.426,
    -0.098,
  )
  const wall = grad(c, -0.21, -0.06, 0.35, -0.611, '#503031', '#ad6b3b', '#743622', '#34232a')
  panel(c, wall, -0.21, -0.597, -0.21, -0.12, 0.067, 0.206, 0.356, -0.12, 0.356, -0.597)
  c.lineCap = 'round'
  for (let k = 0; k < 19; k++) {
    const y = -0.57 + k * 0.04,
      w = Math.min(0.283, Math.max(0.02, 0.924 * (0.189 - y)))
    line(c, 0.069 - w, y, 0.069 + w, y, 0.013, '#351618ba')
    line(c, 0.069 - w, y + 0.009, 0.069 + w, y + 0.009, 0.006, '#fcc08988')
    if (k < 11) {
      line(c, -0.414, y + 0.096, -0.21, y, 0.011, '#130d228e')
      for (const a of [-0.207, 0.35]) disc(c, a, y + 0.022, 0.0164, '#c9834c')
    }
  }
  for (const [x, y, r] of [
    [-0.095, -0.315, 0.072],
    [0.24, -0.315, 0.072],
    [0.071, 0.002, 0.044],
  ]) {
    c.fillStyle = '#301b24'
    c.fillRect(x - r - 0.02, y - r - 0.031, r * 2 + 0.04, r * 2 + 0.06)
    const g = grad(c, x, y - r, x, y + r, '#fb8c30', '#fff490', '#fffde6')
    for (const sx of [-1, 1])
      for (const sy of [-1, 1]) {
        c.fillStyle = g
        c.fillRect(x + sx * r * 0.518 - r * 0.428, y + sy * r * 0.609 - r * 0.517, 0.856 * r, r * 1.034)
      }
    line(c, x - r - 0.02, y - r - 0.026, x + r + 0.02, y - r - 0.026, 0.022, '#e3f5ff')
    glow(c, x, y, 2.5 * r, '#ff9b19a6')
  }
  c.fillStyle = '#3c1420'
  c.fillRect(0.012, -0.59, 0.12, 0.271)
  c.fillStyle = '#8d3931'
  c.fillRect(0.019, -0.58, 0.101, 0.24)
  for (let i = 0; i < 4; i++) line(c, 0.029 + 0.022 * i, -0.55, 0.029 + 0.022 * i, -0.337, 0.006, '#491524')
  disc(c, 0.098, -0.45, 0.012, '#ffb251')
  panel(c, '#381b22', -0.51, -0.061, -0.17, 0.323, 0.082, 0.281, -0.256, -0.172)
  panel(
    c,
    grad(c, -0.31, 0, -0.213, 0.239, '#7c9cc7', '#c1e0f9', '#f6f6ff'),
    -0.525,
    -0.066,
    -0.182,
    0.337,
    0.082,
    0.291,
    -0.26,
    -0.134,
  )
  for (let j = 0; j < 24; j++) {
    const t = j / 24
    oval(c, -0.513 + t * 0.25, -0.066 - 0.085 * t, 0.026, 0.017 + 0.012 * rng(), 0, '#deecff')
  }
  c.fillStyle = '#783d33'
  c.fillRect(-0.267, 0.172, 0.094, 0.218)
  for (let k = 0; k < 5; k++) line(c, -0.267, 0.198 + 0.04 * k, -0.173, 0.198 + 0.04 * k, 0.006, '#ba7c5d')
  line(c, -0.283, 0.39, -0.155, 0.39, 0.046, '#40282e')
  line(c, -0.296, 0.421, -0.153, 0.421, 0.03, '#fcffff')
  for (const d of [-1, 1]) {
    line(c, 0.07, 0.239, 0.07 + d * 0.337, -0.192, 0.086, '#391d1e')
    line(c, 0.07, 0.268, 0.07 + d * 0.335, -0.16, 0.051, '#b26339')
    line(c, 0.07, 0.297, 0.07 + d * 0.353, -0.126, 0.073, '#f4fbff')
    for (let j = 0; j < 64; j++) {
      const f = rng()
      disc(c, 0.07 + d * f * 0.354, 0.317 - f * 0.433, 0.015 + 0.014 * rng(), '#ffffff')
      if (j % 6 === 0) {
        const x = 0.07 + d * f * 0.364,
          y = 0.182 - f * 0.452
        disc(c, x, y, 0.009, '#ffe9a3')
        glow(c, x, y, 0.034, '#ff9d25b0')
      }
    }
  }
  oval(c, 0, -0.759, 0.859, 0.196, 0, grad(c, 0, -0.565, 0, -0.884, '#ecfaff', '#9ebfdd', '#608ab1'))
  pine(c, 0.419, -0.692, 0.41, rng)
  pine(c, -0.437, -0.731, 0.565, rng)
  for (const x of [-0.43, 0.438])
    for (let k = 0; k < 2; k++) {
      line(c, x - 0.198, -0.712 + 0.064 * k, x + 0.198, -0.679 + 0.064 * k, 0.026, '#572e27')
      line(c, x - 0.198, -0.695 + 0.064 * k, x + 0.198, -0.662 + 0.064 * k, 0.014, '#eefaff')
    }
  for (let j = -6; j <= 6; j++) {
    const x = j * 0.093
    if (Math.abs(x) < 0.21) continue
    line(c, x, -0.783, x, -0.599, 0.027, '#885040')
    oval(c, x, -0.587, 0.021, 0.013, 0, 'white')
  }
  glow(c, 0.079, -0.596, 0.171, '#ffad5799')
  for (let j = 0; j < 234; j++)
    disc(c, rng() * 1.3 - 0.65, -0.6 - rng() * 0.2, 0.001 + 0.004 * rng(), '#ffffffdc')
}

export function reefFish(c, time, k) {
  const t = time * (0.46 + k * 0.074) + k * 1.76
  const dir = Math.cos(t),
    depth = 0.83 + 0.13 * Math.cos(t)
  c.save()
  c.translate(Math.sin(t) * 0.597, 0.211 + Math.sin(t * 0.52 + k * 1.37) * 0.323)
  c.rotate(0.19 * Math.cos(t * 0.52 + k * 1.37))
  c.scale(Math.sign(dir) * (0.22 + 0.78 * Math.pow(Math.abs(dir), 0.58)) * depth, depth)
  const base = ['#ff8642', '#ffb42c', '#2f9cd1', '#e86d43'][k]
  const fluke = 0.043 * Math.sin(t * 8.14)
  c.lineCap = 'round'
  panel(c, base + 'cf', -0.129, 0.007, -0.28, 0.084 + fluke, -0.247, fluke, -0.28, -0.103 + fluke)
  for (let j = 1; j <= 11; j++) {
    const y = (j - 6) * 0.016
    line(c, -0.135, 0, -0.247 - Math.abs(y) * 0.42, fluke + y, 0.003, '#ffffef94')
  }
  oval(c, -0.044, 0.076, 0.103, 0.045, -0.207, base + 'be')
  oval(c, 0.002, 0, 0.172, 0.103, 0, grad(c, 0, 0.1, 0, -0.1, '#612c2e', base, base, '#ffead1', '#ad6448'))
  c.save()
  c.clip()
  for (const x of [-0.11, 0.048]) {
    c.beginPath()
    c.moveTo(x, -0.141)
    c.quadraticCurveTo(x - 0.058, -0.044, x, 0.153)
    c.strokeStyle = '#46242ecc'
    c.lineWidth = 0.061
    c.stroke()
    c.strokeStyle = '#fff6d9'
    c.lineWidth = 0.042
    c.stroke()
  }
  c.restore()
  oval(c, -0.021, -0.021, 0.052, 0.028, 0.524 + 0.18 * fluke, base + 'ea')
  disc(c, 0.106, 0.012, 0.027, '#ffe3a3')
  disc(c, 0.106, 0.012, 0.02, '#1c1b25')
  disc(c, 0.113, 0.021, 0.006, 'white')
  line(c, 0.138, -0.03, 0.17, -0.019, 0.005, '#53261e')
  c.restore()
}

export function globeLens(e) {
  // A reflection is preprojected once per selected scene. The fixed room
  // should stay in place while the weighted miniature rocks under the glass.
  let photo, canvas
  return (c, tilt) => {
    const image = e.sceneImage?.naturalWidth ? e.sceneImage : null
    if (!canvas || image !== photo) {
      photo = image
      const n = 452,
        map = surface(n),
        out = surface(n)
      if (image) map.drawImage(image, 0, 0, n, n)
      else {
        map.fillStyle = grad(map, 0, 0, 0, n, '#effaff', '#99b7c6', '#c38c50')
        map.fillRect(0, 0, n, n)
      }
      const src = map.getImageData(0, 0, n, n).data,
        dst = out.createImageData(n, n),
        pixels = dst.data
      for (let j = 0; j < n; j++)
        for (let i = 0; i < n; i++) {
          const x = (2 * (i + 0.5)) / n - 1,
            y = (2 * (j + 0.5)) / n - 1,
            r = x * x + y * y
          if (r >= 1) continue
          const z = Math.sqrt(1 - r),
            rx = 2 * x * z,
            ry = 2 * y * z,
            rz = 1 - 2 * r
          const index = (Math.floor((0.5 + 0.492 * rx) * n) + Math.floor((0.5 - 0.494 * ry) * n) * n) * 4
          const at = (j * n + i) * 4,
            fr = 0.041 + 0.87 * (1 - z) ** 4
          const X = rx * 0.561 + rz * 0.828,
            Y = ry * 0.63 - 0.775 * (-rx * 0.828 + rz * 0.561)
          const pane =
            clamp((0.397 - Math.abs(X)) / 0.033) *
            clamp((0.291 - Math.abs(Y)) / 0.031) *
            clamp((-rx * 0.828 + rz * 0.561) * 0.97 + ry)
          const bars = clamp(Math.abs(X + 0.069) * 53) * clamp(Math.abs(Y - 0.003) * 58)
          const flag = clamp((0.087 - Math.abs(ry + 0.13)) / 0.08) * clamp((-rz - 0.47) * 6)
          const card =
            clamp((0.069 - Math.abs(rx - 0.745)) / 0.033) *
            clamp((0.563 - Math.abs(ry + 0.17)) / 0.068) *
            clamp(-rz * 8)
          const w = pane * (0.24 + 0.703 * bars) + card * 0.544 + flag * 0.166
          const a = clamp(1.49 * fr + 0.16 * r * r * r + w * 0.571)
          for (let m = 0; m < 3; m++)
            pixels[at + m] = clamp(src[index + m] * (1 - 0.94 * w) + w * 287, 0, 255)
          pixels[at + 3] = 255 * a
        }
      out.putImageData(dst, 0, 0)
      canvas = out.canvas
    }
    c.save()
    c.rotate(-tilt)
    c.drawImage(canvas, -1.057, -1.057, 2.114, 2.114)
    c.restore()
  }
}
export function brassBase(c, gilt, wood) {
  c.save()
  const rng = seeded(6491)
  c.fillStyle = wood
  c.fillRect(-0.779, -1.193, 1.558, 0.304)
  for (let j = 0; j < 59; j++) {
    c.beginPath()
    const v = -0.91 - rng() * 0.277,
      s = rng() * 9.42
    for (let k = 0; k <= 34; k++) {
      const u = k / 34
      c.lineTo((2 * u - 1) * 0.773, v + 0.019 * Math.cos((u - 0.5) * Math.PI) + 0.0045 * Math.sin(11 * u + s))
    }
    c.strokeStyle = j % 3 ? '#3f130c4c' : '#ec9e6164'
    c.lineWidth = 0.002 + 0.006 * rng()
    c.stroke()
  }
  const turn = (y, r, h) => {
    oval(c, 0, y, r, h, 0, gilt)
    c.fillStyle = gilt
    c.fillRect(-r, y, r * 2, h * 0.59)
    oval(c, 0, y + 0.62 * h, r, h, 0, '#51200fad')
    oval(c, 0, y + 0.76 * h, r * 0.98, h * 0.95, 0, gilt)
    oval(c, 0, y + 0.85 * h, r * 0.969, h * 0.895, 0, wood)
  }
  turn(-1.187, 0.826, 0.066)
  oval(c, 0, -0.845, 0.795, 0.089, 0, '#402216')
  turn(-0.916, 0.81, 0.058)
  oval(c, 0, -0.838, 0.754, 0.051, 0, '#2e1913')
  for (let k = -4; k <= 4; k++) {
    const x = k * 0.152,
      y = -1.073 + x * x * 0.064
    const r = 0.037 - 0.004 * Math.abs(k)
    c.save()
    c.translate(x, y)
    c.beginPath()
    for (let j = 0; j < 8; j++) {
      const u = r * (j % 2 ? 0.32 : 1)
      c.lineTo(Math.cos((j * tau) / 8) * u, Math.sin((j * tau) / 8) * u)
    }
    c.fillStyle = grad(c, 0, r, 0, -r, '#fffacd', '#b36b36', '#ffefbc')
    c.fill()
    c.restore()
  }
  c.restore()
}
