const clamp = (n, min, max) => Math.max(min, Math.min(max, n))
export function layoutFeature(raw) {
  // Bounds have already been clipped and converted to coordinates local to
  // the WebView. Ignore features outside the portion occupied by this window.
  if (
    !raw ||
    !['x', 'y'].includes(raw.axis) ||
    !Number.isFinite(raw.ratio) ||
    raw.ratio < 0.14 ||
    raw.ratio > 0.86
  )
    return null
  return {
    axis: raw.axis,
    ratio: raw.ratio,
    located: raw.located !== false,
    gap: clamp(Number(raw.gap) || 0, 0, 0.18),
    state: ['half', 'flat'].includes(raw.state) ? raw.state : 'unknown',
  }
}
export class Posture {
  constructor() {
    this.angle = null
    this.feature = null
    this.blocked = false
    this.since = null
    this.leave = null
  }
  hinge(degrees) {
    if (!Number.isFinite(degrees) || degrees < 0 || degrees > 180) return false
    this.angle = degrees
    return true
  }
  layout(info) {
    this.feature = layoutFeature(info)
  }
  get half() {
    return this.angle === null ? this.feature?.state === 'half' : this.angle >= 51 && this.angle <= 140
  }
  get released() {
    return this.angle === null ? this.feature?.state !== 'half' : this.angle < 32 || this.angle >= 158
  }
  cancel() {
    this.blocked = !this.released
    this.since = this.leave = null
  }
  update(now, { visible, automatic, ready, enabled }) {
    if (this.released) {
      this.since = null
      if (this.leave == null) this.leave = now
      if (now - this.leave >= 220) {
        this.blocked = false
        if (visible && automatic) return 'exit'
      }
      return
    }
    this.leave = null
    if (visible || !ready || !this.half || this.blocked || !enabled) {
      this.since = null
      return
    }
    if (this.since == null) this.since = now
    if (now - this.since >= 420) {
      this.since = null
      return 'enter'
    }
  }
  resolve(width, height, { simulated, axis = 'auto', angle = 90, split = 50 } = {}) {
    const f = simulated ? null : this.feature
    const sensed = !simulated && this.angle !== null
    const direction =
      (f?.located ? f.axis : null) ||
      (axis === 'x' || axis === 'y' ? axis : width > height * 1.16 ? 'x' : 'y')
    const source = sensed ? 'sensor' : f?.state === 'half' ? 'pose' : 'manual'
    const raw = sensed ? this.angle : source === 'pose' ? 90 : clamp(+angle || 90, 45, 180)
    const length = direction === 'x' ? width : height
    const position = (f?.located ? f.ratio : null) ?? clamp(+split / 100 || 0.5, 0.32, 0.68)
    const gap = Math.round((f?.gap || 0) * length)
    const mid = Math.round(length * position)
    const room = Math.min(mid, length - mid)
    const reserve =
      direction === 'x' ? clamp(width * 0.22, 134, 246) : clamp(height * 0.19, height < 540 ? 76 : 118, 188)
    const reach = Math.max(44, Math.min(room - reserve, room * 0.62, 480))
    return {
      angle: clamp(raw, 42, 180),
      raw,
      axis: direction,
      source,
      located: !!f?.located,
      mid,
      reach: Math.floor(reach),
      gap,
      cramped: room - reach < reserve - 1,
    }
  }
}
