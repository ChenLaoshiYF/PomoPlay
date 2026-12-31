// The scope is only this app. Never cache external requests, uploads, user
// media or query parameters. A running timer keeps the old worker until exit.
const prefix = 'pomoplay-' + self.registration.scope + '-'
const release = 'b07ed5fdec02bfd09d54'
const name = prefix + release
const url = (path) => new URL(path, self.registration.scope).href
const shell = url('./')
const files = [shell, url('mark.png'), url('mark192.png'), url('manifest.webmanifest')]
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
self.addEventListener('fetch', (event) => {
  const req = event.request
  if (req.method !== 'GET') return
  const key = req.url.split('?')[0]
  const page = req.mode === 'navigate' && (key === shell || key === url('index.html'))
  if (!page && !files.slice(1).includes(key)) return
  const path = page ? shell : key
  event.respondWith(
    caches
      .open(name)
      .then((cache) => cache.match(path))
      .then((hit) => hit || fetch(path)),
  )
})
