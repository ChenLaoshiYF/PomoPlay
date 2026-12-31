import model from '../../assets/eyes.wasm'
import { eyes } from './inference.js'
let wasm
self.onmessage = (e) => {
  if (!wasm || e.data?.byteLength !== 192 * 192 * 4) return
  try {
    const result = eyes(wasm, new Uint8Array(e.data))
    self.postMessage(result)
  } catch {
    self.postMessage({ status: 'unsupported' })
  }
}
WebAssembly.instantiate(model, {})
  .then(({ instance }) => {
    wasm = instance.exports
    self.postMessage({ status: 'online' })
  })
  .catch(() => self.postMessage({ status: 'unsupported' }))
