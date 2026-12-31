// Only injected into the hosted build. This preference controls prefetch,
// without disabling explicit requests made by the toy or sound mixer.
const marker = () => document.querySelector('meta[name="pomo-web"]')?.content
const preference = 'pomoplay.cacheMedia'
let worker, refresh, kit
function automatic() {
  try {
    const mode = localStorage.getItem(preference)
    if (mode) return mode === 'yes'
  } catch {}
  return !navigator.connection?.saveData
}
function request(action) {
  worker?.postMessage({ type: 'pomoplay-kit', release: marker(), request: action })
}
function sync() {
  worker = navigator.serviceWorker.controller
  if (!worker) return
  request(automatic() && navigator.onLine !== false ? 'save' : 'status')
  refresh()
}
export function connectWebMedia(update) {
  refresh = update
  navigator.serviceWorker.addEventListener('message', (e) => {
    if (
      e.source !== navigator.serviceWorker.controller ||
      e.data?.type !== 'pomoplay-kit' ||
      e.data.release !== marker()
    )
      return
    kit = e.data
    refresh()
  })
  navigator.serviceWorker.addEventListener('controllerchange', sync)
  window.addEventListener('online', sync)
  window.addEventListener('offline', update)
  window.addEventListener('storage', (e) => {
    if (e.key === preference) sync()
  })
  sync()
}
export function webMediaStatus() {
  const mb = (n) => (n / 1000000).toFixed(1)
  const core = '计时与计划可离线使用。'
  if (!kit) return core + '正在检查素材…'
  if (kit.state === 'ready') return '已缓存全部画面和声音，可离线打开。清除站点数据会同时移除本机记录。'
  const progress = mb(kit.bytes) + ' / ' + mb(kit.total) + ' MB'
  if (navigator.onLine === false) return core + '当前离线，素材已存 ' + progress + '。'
  if (kit.state === 'quota') return core + '可用空间不足，已存 ' + progress + '。'
  if (kit.state === 'problem') return core + '部分素材未下载，已存 ' + progress + '。'
  if (kit.state === 'saving') return core + '正在保存画面与声音 ' + progress + '。'
  return (
    core + (navigator.connection?.saveData ? '已开启省流量，' : '') + '素材按需加载，已存 ' + progress + '。'
  )
}
export function displayWebMedia(reg, active) {
  const button = document.getElementById('webMedia')
  if (!button) return
  button.hidden = !active || !worker || !kit || kit.state === 'ready' || !!reg?.waiting
  const meter = document.getElementById('mediaMeter')
  meter.hidden = button.hidden || (!kit?.bytes && kit?.state !== 'saving')
  if (!meter.hidden) {
    meter.max = kit.total
    meter.value = kit.bytes
  }
  document.getElementById('webCache').setAttribute('aria-live', kit?.state === 'saving' ? 'off' : 'polite')
  button.disabled = navigator.onLine === false
  button.textContent = kit?.state === 'saving' ? '暂停下载' : kit?.done ? '继续下载素材' : '保存所有离线素材'
}
export function toggleWebMedia() {
  const save = kit?.state !== 'saving'
  try {
    localStorage.setItem(preference, save ? 'yes' : 'no')
  } catch {}
  request(save ? 'save' : 'pause')
}
