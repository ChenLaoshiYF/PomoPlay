export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v))
export const mix = (a, b, f) => a + (b - a) * f
export const rand = (a, b) => a + Math.random() * (b - a)
export const tau = 2 * Math.PI
export const damp = (a, b, k, dt) => mix(a, b, 1 - Math.exp(-dt * k))
export const seeded =
  (s = 73) =>
  () =>
    (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296
export function nearLine(x, y, x1, y1, x2, y2) {
  const dx = x2 - x1,
    dy = y2 - y1,
    t = clamp(((x - x1) * dx + (y - y1) * dy) / (dx * dx + dy * dy || 1))
  return Math.hypot(x - x1 - t * dx, y - y1 - t * dy)
}
export function surface(w = 1024, h = w) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  return c.getContext('2d')
}
export function rounded(c, x, y, w, h, r) {
  r = Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2)
  c.beginPath()
  c.moveTo(x + r, y)
  c.arcTo(x + w, y, x + w, y + h, r)
  c.arcTo(x + w, y + h, x, y + h, r)
  c.arcTo(x, y + h, x, y, r)
  c.arcTo(x, y, x + w, y, r)
  c.closePath()
}
export function disc(c, x, y, r, f) {
  c.fillStyle = f
  c.beginPath()
  c.arc(x, y, r, 0, tau)
  c.fill()
}
export function grad(c, x, y, u, v, ...colors) {
  const g = c.createLinearGradient(x, y, u, v)
  colors.forEach((col, i) => g.addColorStop(i / (colors.length - 1), col))
  return g
}
