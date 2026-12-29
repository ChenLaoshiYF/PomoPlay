import { clamp } from './common.js'

// Small vocabulary of material events, never arbitrary waveforms from the
// page. Native bridges clamp both fields and enforce a second rate limit.
const kinds = { key: 0, soft: 1, crack: 2, fold: 3, snap: 4, tooth: 5 }
const duration = [8, 12, 7, 16, 6, 5]
export function touchFeedback(host, power, texture, now, bridge, web) {
  if (!host.prefs.vibrate) return false
  const kind = kinds[texture] ?? 0,
    level = Math.round(clamp(power, 1, 3))
  const gap = kind === 5 ? 81 : kind === 1 ? 74 : kind === 2 ? 54 : 60
  if (!Number.isFinite(level) || now - host.lastBuzz < gap) return false
  host.lastBuzz = now
  try {
    if (typeof bridge?.feel === 'function') bridge.feel(kind, level)
    else if (typeof bridge?.pulse === 'function') bridge.pulse(level)
    else if (web?.vibrate) {
      const t = duration[kind] + (level - 1) * 3
      web.vibrate(kind === 2 ? [t, 14, 5] : t)
    } else return false
    return true
  } catch {
    return false
  }
}
