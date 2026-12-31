// The three blocks contain 24², 12² and 6² candidates. The worker only
// returns a binocular midpoint, an interocular distance and a status.
export function decode(pred, threshold = 0.67) {
  let p = 0
  const detections = []
  for (const stride of [8, 16, 32]) {
    const side = 192 / stride
    for (let row = 0; row < side; row++)
      for (let col = 0; col < side; col++, p += 16) {
        const score = Math.sqrt(1 / ((1 + Math.exp(-pred[p])) * (1 + Math.exp(-pred[p + 1]))))
        if (!(score >= threshold)) continue
        const cx = (col + pred[p + 2]) * stride,
          cy = (row + pred[p + 3]) * stride
        const w = Math.exp(pred[p + 4]) * stride,
          h = Math.exp(pred[p + 5]) * stride
        const left = (col + pred[p + 6]) * stride,
          top = (row + pred[p + 7]) * stride
        const right = (col + pred[p + 8]) * stride,
          bottom = (row + pred[p + 9]) * stride
        const span = Math.hypot(right - left, bottom - top)
        if (
          span < 6 ||
          span > 95 ||
          right - left < span * 0.64 ||
          span > w * 0.7 ||
          span < w * 0.13 ||
          h < 19 ||
          h > 260
        )
          continue
        detections.push({ cx, cy, w, h, x: (right + left) / 2, y: (top + bottom) / 2, span, score })
      }
  }
  detections.sort((a, b) => b.score - a.score)
  const best = detections[0]
  if (!best) return { status: 'lost' }
  for (let k = 1; k < detections.length; k++) {
    const face = detections[k]
    const dx = Math.abs(best.cx - face.cx),
      dy = Math.abs(best.cy - face.cy)
    const w = Math.max(0, Math.min(best.w, face.w, (best.w + face.w) / 2 - dx))
    const h = Math.max(0, Math.min(best.h, face.h, (best.h + face.h) / 2 - dy))
    if ((w * h) / (best.w * best.h + face.w * face.h - w * h) < 0.21) return { status: 'many' }
  }
  const { x, y, span } = best
  if (x < 6 || x > 186 || y < 6 || y > 186) return { status: 'lost' }
  return { status: 'ready', x, y, span }
}
export function eyes(wasm, pixels) {
  new Uint8Array(wasm.memory.buffer, wasm.pixels(), pixels.length).set(pixels)
  const ptr = wasm.landmarks()
  const values = new Float32Array(wasm.memory.buffer, ptr, 12096)
  const result = decode(values)
  values.fill(0)
  return result
}
