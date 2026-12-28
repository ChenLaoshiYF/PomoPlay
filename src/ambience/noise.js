import { seeded } from '../common.js'

// Unit white noise and independent filtered banks. Each stream is normalised
// after filtering, so gain remains useful when switching between colours.
export function noiseSamples(kind, rate = 32000, seconds = 13, seed = 19027) {
  const random = seeded(seed)
  const data = new Float32Array(Math.floor(seconds * rate))
  let s0 = 0,
    s1 = 0,
    s2 = 0,
    s3 = 0,
    s4 = 0,
    s5 = 0,
    s6 = 0,
    last = 0,
    brown = 0,
    low = 0,
    mid = 0,
    power = 0
  const drift = Math.exp((-2 * Math.PI * 33) / rate)
  for (let i = -2000; i < data.length; i++) {
    const w = random() + random() + random() - 1.5
    let v = w
    if (kind === 'pink') {
      // Parallel one-pole filter bank covering successive frequency bands.
      s0 = 0.99886 * s0 + w * 0.0555179
      s1 = 0.99332 * s1 + w * 0.0750759
      s2 = 0.969 * s2 + w * 0.153852
      s3 = 0.8665 * s3 + w * 0.3104856
      s4 = 0.55 * s4 + w * 0.5329522
      s5 = -0.7616 * s5 - w * 0.016898
      v = s0 + s1 + s2 + s3 + s4 + s5 + s6 + w * 0.5362
      s6 = w * 0.115926
    } else if (kind === 'brown') {
      brown = brown * drift + w
      v = brown
    } else if (kind === 'blue') {
      s0 = 0.958 * s0 + 0.042 * w
      s1 = 0.79 * s1 + 0.21 * w
      s2 = 0.4 * s2 + 0.6 * w
      v = 0.16 * (w - s0) + 0.24 * (w - s1) + 0.69 * (w - s2) + 0.39 * (w - last)
      last = w
    } else if (kind === 'fan') {
      low += 0.038 * (w - low)
      mid += 0.275 * (w - mid)
      brown += 0.006 * (w - brown)
      v =
        (low - brown + 0.138 * mid) *
        (1 + 0.052 * Math.sin((86 * i) / rate) + 0.08 * Math.sin((2.2 * i) / rate))
    } else if (kind === 'hush') {
      s0 += 0.165 * (w - s0)
      s1 += 0.119 * (s0 - s1)
      s2 += 0.013 * (s1 - s2)
      v = (s1 - s2) * (0.89 + 0.19 * Math.sin((1.21 * i) / rate) + 0.095 * Math.cos((0.69 * i) / rate))
    }
    if (i < 0) continue
    data[i] = v
    power += v * v
  }
  const scale =
    (kind === 'blue' ? 0.036 : kind === 'brown' ? 0.085 : kind === 'white' ? 0.047 : 0.061) /
    Math.sqrt(power / data.length || 1)
  for (let i = 0; i < data.length; i++) data[i] *= scale
  return data
}

// The last segment overlaps the first. There is no timer-driven rescheduling
// or seek at the seam, even when the browser throttles hidden windows.
export function seam(source, count) {
  const n = source.length - Math.round(count)
  if (count < 2 || n <= count) return new Float32Array(source)
  const out = source.slice(0, n)
  for (let i = 0; i < count; i++) {
    const t = (i / (count - 1)) * Math.PI * 0.5
    out[i] = source[n + i] * Math.cos(t) + source[i] * Math.sin(t)
  }
  return out
}
