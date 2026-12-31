import { clamp } from '../common.js'

// Coordinates start at the throat. The mouth and the bottom sit at h=1.
// Integrate the vessel once. Invert volume, not height, so the discharge is
// almost constant even when the sand passes the broadest part of the bulb.
export const chamberHeight = 0.735
export function radius(h) {
  const v = clamp(h)
  return 0.019 + 0.512 * Math.pow(Math.sin(Math.PI * 0.64 * v), 1.48)
}
export const fillFraction = 0.799
const n = 2048
const volumes = new Float64Array(n + 1)
for (let i = 1; i <= n; i++) volumes[i] = volumes[i - 1] + (Math.PI * radius((i - 0.5) / n) ** 2) / n
export const capacity = volumes[n]
const full = capacity * fillFraction
function volume(h) {
  const index = clamp(h) * n
  const start = Math.min(n - 1, Math.floor(index))
  return volumes[start] + (volumes[start + 1] - volumes[start]) * (index - start)
}
function invert(target, measure) {
  let a = 0,
    b = 1
  for (let i = 0; i < 26; i++) {
    const h = (a + b) * 0.5
    if (measure(h) < target) a = h
    else b = h
  }
  return (a + b) * 0.5
}
const initial = invert(full, volume)
// Stylised dry grains. A shallower funnel in the upper chamber and a steeper
// heap below avoid the "two rising cylinders" effect. Each intersects the wall
// exactly at its perimeter. The slopes are set in unscaled scene coordinates.
export const rise = Math.tan(Math.PI / 6) / chamberHeight
const fall = Math.tan(Math.PI / 9) / chamberHeight
const cone = (r, d) => (Math.PI * r * r * d) / 3
const funnel = (h, r) => Math.min(h * 0.8, r * fall)
function upper(h) {
  const r = radius(h)
  return volume(h) - cone(r, funnel(h, r))
}
function lower(h) {
  const r = radius(h)
  return volume(h) - cone(r, r * rise)
}
const floor = cone(radius(1), radius(1) * rise)
const ready = upper(initial)
export function sandProfile(progress) {
  const f = clamp(progress),
    left = full * (1 - f),
    fallen = full * f
  // First grains dig a central depression. Only then does the edge retreat.
  const h = !left ? 0 : left >= ready ? initial : invert(left, upper)
  const r = radius(h),
    depth = left >= ready ? (3 * fallen) / (Math.PI * r * r) : funnel(h, r)
  // A free cone expands on the flat base until it reaches the glass.
  const z = fallen < floor ? 1 : invert(capacity - fallen, lower)
  const edge = fallen < floor ? Math.cbrt((fallen * 3) / (Math.PI * rise)) : radius(z)
  return {
    upper: { h, r, tip: h - depth, visible: left > 0 },
    lower: { h: z, r: edge, tip: z - edge * rise, visible: fallen > 0 },
  }
}
