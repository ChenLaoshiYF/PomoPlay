// Cache only our shell and build-time assets. A running timer keeps the
// current worker until the last window closes. No skipWaiting on updates.
const prefix = 'pomoplay-' + self.registration.scope + '-'
const release = '__POMO_DIGEST__'
const url = (path) => new URL(path, self.registration.scope).href
const shell = url('./')
const files = [shell, url('mark.png'), url('mark192.png'), url('manifest.webmanifest')]
const kit = new Map(__POMO_ASSETS__.map(([key, size]) => [url('kit/' + key), size]))
const name = prefix + release + '-' + kit.size
const total = [...kit.values()].reduce((a, b) => a + b, 0)
const inflight = new Map()
let saving,
  paused = false,
  note = '',
  last = 0

// The first hosted build embedded its whole media collection. Preserve
// those offline downloads during transition, without reading app records.
// Only files in this release's static manifest may cross the boundary.
async function fingerprint(bytes) {
  const id = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes), 0, 12)
  return [...id].map((c) => c.toString(16).padStart(2, '0')).join('')
}
async function unpackLegacy(previous, cache) {
  const page = await previous.match(shell)
  if (!page) return false
  const text = await page.text()
  const types = { 'audio/mpeg': 'mp3', 'image/webp': 'webp', 'font/woff2': 'woff2' }
  const src = /data:(audio\/mpeg|image\/webp|font\/woff2);base64,([A-Za-z0-9+/=]{3000,})/g
  for (const [, type, b64] of text.matchAll(src)) {
    const binary = atob(b64)
    const bytes = new Uint8Array(binary.length)
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i)
    const key = url('kit/' + (await fingerprint(bytes)) + '.' + types[type])
    if (bytes.byteLength !== kit.get(key)) continue
    await cache.put(key, new Response(bytes, { headers: { 'Content-Type': type } }))
  }
  return true
}
async function install() {
  const cache = await caches.open(name)
  const tag = '<meta name="pomo-web" content="' + release + '">'
  let response = await fetch(shell, { cache: 'force-cache' })
  if (!response.ok || !(await response.clone().text()).includes(tag))
    response = await fetch(shell, { cache: 'reload' })
  if (!response.ok || !(await response.clone().text()).includes(tag))
    throw Error('Web assets are still deploying')
  await cache.put(shell, response)
  await cache.addAll(files.slice(1))
  // An update can activate while offline. Reuse previously verified files
  // by content address so a cached sound isn't lost when a tab is closed.
  let wasComplete = false
  for (const old of await caches.keys()) {
    if (old === name || !old.startsWith(prefix)) continue
    const previous = await caches.open(old)
    const version = old.slice(prefix.length)
    if (/^[0-9a-f]{20}$/.test(version)) {
      wasComplete = (await unpackLegacy(previous, cache)) || wasComplete
      continue
    }
    const keys = await previous.keys()
    const oldCount = Number(version.split('-').pop())
    if (oldCount > 0 && keys.filter((k) => k.url.startsWith(url('kit/'))).length === oldCount)
      wasComplete = true
    for (const req of keys) {
      if (!kit.has(req.url) || (await cache.match(req.url))) continue
      const asset = await previous.match(req.url)
      if (asset) await cache.put(req.url, asset)
    }
  }
  // Do not replace a working full offline collection with an incomplete one.
  if (wasComplete && (await stored()).size < kit.size) {
    await collect()
    if ((await stored()).size !== kit.size) throw Error('Pending update still needs media')
  }
}
self.addEventListener('install', (event) => event.waitUntil(install()))
self.addEventListener('activate', (event) =>
  event.waitUntil(
    (async () => {
      for (const k of await caches.keys()) if (k.startsWith(prefix) && k !== name) await caches.delete(k)
      await self.clients.claim()
    })(),
  ),
)

// Validate the decoded bytes. A 200 HTML fallback from a proxy is never
// allowed into the cache as a sound, a font or a camera worker.
async function download(path, cache, background, fresh = false) {
  const ac = new AbortController()
  const timer = setTimeout(() => ac.abort(), 65000)
  try {
    const r = await fetch(path, {
      signal: ac.signal,
      mode: 'same-origin',
      redirect: 'error',
      credentials: 'omit',
      cache: fresh ? 'reload' : 'force-cache',
      priority: background ? 'low' : 'auto',
    })
    if (r.status !== 200 || r.url !== path) {
      if (!fresh) return download(path, cache, background, true)
      throw Error('Media unavailable')
    }
    const bytes = await r.clone().arrayBuffer()
    const hex = await fingerprint(bytes)
    if (bytes.byteLength !== kit.get(path) || !path.endsWith('/' + hex + '.' + path.split('.').pop())) {
      // The HTTP cache can hold a bad response even though CacheStorage did not accept it.
      if (!fresh) return download(path, cache, background, true)
      throw Error('Unexpected media bytes')
    }
    try {
      await cache.put(path, r.clone())
    } catch (e) {
      note = e.name === 'QuotaExceededError' ? 'quota' : 'problem'
    }
    return r
  } finally {
    clearTimeout(timer)
  }
}
async function asset(path, background = false) {
  const cache = await caches.open(name)
  const hit = await cache.match(path)
  if (hit) return hit
  if (!inflight.has(path))
    inflight.set(
      path,
      download(path, cache, background).finally(() => inflight.delete(path)),
    )
  return (await inflight.get(path)).clone()
}

async function stored() {
  return new Set((await (await caches.open(name)).keys()).map((r) => r.url).filter((k) => kit.has(k)))
}
async function notify(force = false) {
  if (!force && Date.now() - last < 460) return
  last = Date.now()
  const got = await stored()
  const bytes = [...got].reduce((n, key) => n + kit.get(key), 0)
  const state = got.size === kit.size ? 'ready' : paused ? 'paused' : note || (saving ? 'saving' : 'idle')
  const msg = { type: 'pomoplay-kit', release, bytes, total, done: got.size, count: kit.size, state }
  for (const p of await self.clients.matchAll({ type: 'window' })) p.postMessage(msg)
}
async function collect() {
  const got = await stored()
  const missing = [...kit.keys()].filter((k) => !got.has(k)).sort((a, b) => kit.get(a) - kit.get(b))
  await notify(true)
  let failures = 0
  async function fill() {
    while (missing.length && !paused && failures < 3 && note !== 'quota') {
      const path = missing.shift()
      try {
        await asset(path, true)
      } catch {
        failures++
      }
      await notify()
    }
  }
  await Promise.all([fill(), fill(), fill(), fill()])
  if (failures && !note) note = 'problem'
}
self.addEventListener('message', (event) => {
  const m = event.data
  if (
    !m ||
    m.type !== 'pomoplay-kit' ||
    m.release !== release ||
    !event.source?.url?.startsWith(self.registration.scope)
  )
    return
  if (m.request === 'save') {
    paused = false
    if (!saving) {
      note = ''
      saving = collect()
        .catch(() => {
          note = 'problem'
        })
        .finally(() => {
          saving = null
          return notify(true)
        })
    }
    event.waitUntil(saving)
  } else if (m.request === 'pause' || m.request === 'status') {
    if (m.request === 'pause') paused = true
    event.waitUntil(notify(true))
  }
})
self.addEventListener('fetch', (event) => {
  const req = event.request
  if (req.method !== 'GET' || req.headers.has('range')) return
  if (kit.has(req.url)) {
    const response = asset(req.url)
    event.respondWith(response)
    event.waitUntil(
      response.then(
        () => notify(),
        () => {},
      ),
    )
    return
  }
  const key = req.url.split('?')[0]
  const page = req.mode === 'navigate' && (key === shell || key === url('index.html'))
  if (!page && !files.slice(1).includes(req.url)) return
  const path = page ? shell : req.url
  event.respondWith(
    caches
      .open(name)
      .then((cache) => cache.match(path))
      .then((hit) => hit || fetch(path)),
  )
})
