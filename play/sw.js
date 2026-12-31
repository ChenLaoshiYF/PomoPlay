// Cache only our shell and build-time assets. A running timer keeps the
// current worker until the last window closes. No skipWaiting on updates.
const prefix = 'pomoplay-' + self.registration.scope + '-'
const release = 'cdb4af563fc3da2902b9'
const url = (path) => new URL(path, self.registration.scope).href
const shell = url('./')
const files = [shell, url('mark.png'), url('mark192.png'), url('manifest.webmanifest')]
const kit = new Map([["027d66221155b24d79056f6a.webp",15444],["03fff507f4d6b7cc6b9f41a3.webp",9226],["047b8307de9e18d42b8405b3.webp",14680],["0495320c19a5e7e986f677a7.webp",8146],["06390abd5cf5231247d3b176.webp",6172],["08e7397629b3be28ccb1ceee.webp",16248],["09576f0e50f1d3bfe1703237.webp",20108],["0d111dcc022b921d38dcc726.webp",16206],["10f556325bf5444081bc2706.mp3",448931],["140382acc1b14f512ef10e24.mp3",433048],["169a959d87f152d51d025b8e.js",352187],["1ab0d6acafa6ea5a41939a11.mp3",264140],["1e035e72dc95aabdcd3c2e40.webp",14544],["20d11d600f519164414f9a26.webp",7568],["24fd15a9b3677595f15db8b8.webp",18890],["2581089c4fc143d2860c0653.webp",12234],["25dde77223423dd85d012ef9.webp",13554],["2608c7a0be307aa68733be34.webp",12718],["26603d0ccffd3dc30d1399f5.webp",8486],["26eb5e3040fd0c027998e45a.webp",19488],["27ca752f97fba46ab4d83aa0.webp",12860],["2dc83fb863159825b2f26174.webp",16764],["2ef62370d0271a488cb17b41.webp",14886],["2f482b20e2d064d74e2c50b3.mp3",381431],["2f573ac4a20292f3f60a67f1.webp",22322],["329cdc527d60ef280c4a7855.webp",16596],["34e92015466180a23faa55a3.webp",13806],["359f68117b30f650e092cf70.webp",38514],["3793c7157e9f3bcbcf03e48f.webp",152710],["384e9365a0edd14bd2fe7ecc.webp",16190],["385d22f4d56f4803fbc96c9d.webp",24164],["39db29f982751935d4a3897e.webp",48500],["3a69b90e4bac378bbabc423c.webp",13104],["3a95b1409c84ab88a7e5a83f.webp",16728],["3a9b34448f38e64eab70f2ab.webp",24928],["3aae466b676d5e939cd91304.webp",14248],["3d318e2ef6d40fc65df4689c.webp",13772],["3d75aea80ff4dc22f944f421.webp",12896],["3e348befbeccd3d932b61a00.mp3",293876],["3e67947802e2f717a948301a.webp",35670],["3f21809bd03cd818ad1fa22f.webp",17622],["3f30955594913849352bd841.webp",223156],["4218c36ee73cc343b4173794.webp",13952],["43a6843dc813969be4fb8555.webp",17952],["445b6bfc05d28269c7975898.webp",17602],["452ed3975bddd9ae994f375c.webp",22714],["46e3f671fb5a8e3f991a3b55.mp3",224905],["46fd5391ee15094af824e306.webp",12788],["47c3ca6ca019cae15362b3d3.mp3",298412],["47c9ac0af123d32ca6bbb363.webp",25834],["47f9f9d0705e4fac0e04db0a.webp",147194],["492066ab0870bc7c93ccfe13.webp",24716],["4939c9ef0a3405304ff3dada.webp",12352],["4aa52402802b7dea14387ffb.webp",17490],["4f3531934e7482a5843337a2.webp",10846],["518eadb1ff26c31bed520092.mp3",260612],["5213c9ce8b7794cdd8718d8a.mp3",263636],["5476835e6f91f738c479c3d4.webp",469124],["59a360f9836a1e2b869af7b1.mp3",353218],["5c4a49f89ff0ee0e9bf1daa9.webp",16190],["63cc850f36c020a7a30fe928.webp",9504],["646d570d80322fab4c0770d4.webp",176112],["65fae6aa7dafa89c8aa141bc.webp",18728],["660b5659dd67a029da4e07e2.woff2",277396],["6794bfdc5d07125ea402532f.webp",17098],["748a4941eec9f8d85bb38388.mp3",239444],["7593db740ab014dfaa9c3638.webp",13886],["75fa0b9588272276c240509d.webp",8688],["78de7ecaa59dc8e79bfa51ac.webp",17936],["7b1d7c18a8b0f3dce950def2.mp3",728912],["7f82803b1e3e0478919476d3.webp",18162],["81f70452b650673f0f488601.webp",16164],["8289a84ff516aa9913fce878.webp",19838],["87890d188808059104908b52.webp",17242],["87fdca14e60172f4ba05a98c.webp",7206],["89d876130eec86e7ceea3ea2.webp",7718],["8c3a4c8e18b5dd705dfdb8f1.webp",10808],["8e51a52d1a9618840cd3a2cb.webp",6816],["8ebdcc2905062401e699d7cd.webp",18374],["8eedd9c78d927e43921b3df5.webp",17104],["91a0fef3f61b9df6db0aed79.webp",24300],["961cbc854c3811fcc01539c4.mp3",297908],["97ff993fc304e9a32772d889.webp",13054],["98473408db5a00cf798e128b.webp",9954],["98e6a7aa84d6c71bb26194d5.mp3",433048],["9fb80b64a3d99f010b63b441.webp",34386],["a03cec7c499e71ff3d790e81.webp",21922],["a0d1cb4e339da30b000ca3ad.webp",32646],["a23c2aad22df6710d07306ff.woff2",8276],["a6ed1075ae54fe6a948b3c2a.webp",10938],["a8d96b4e6afcfdc4a15006e3.mp3",295892],["a8f2c4e70ec138100941ae05.mp3",512878],["b0b473472555d5bdc7d84d8c.mp3",306980],["b1f2ecc05dc96f368ff99bc6.webp",24262],["b204c5196429f5aea1885bf7.webp",25278],["b5209453c98fd35a791c9f13.webp",19566],["b5bbed7b77ba87011ffc9f0d.webp",20764],["b77fa656609edb5460673aa8.webp",17588],["b91869947c5f40b28ada7e1c.webp",17870],["b92f241e178c39349530f86c.webp",485058],["b96b2fb811587f196bd70539.webp",22804],["babf167da30673592f0e53bf.webp",36288],["c9001c516cffbecd03614539.webp",17250],["ca2bbac934197f82e5e5ede9.webp",18446],["ca8cb4af3c45facba7ba3669.webp",25622],["cb17004df0b9423bd0aaec1d.webp",18352],["d289bccfd90af53b18460037.webp",236256],["d961bab380b4b0741c8dece9.webp",18686],["dae84f9b72e9372edcd10299.webp",25290],["ddaaf93dcbc12b05192ea70f.webp",19058],["def852b6fa7daffa2bbbd16e.mp3",291356],["e004cda0ba45d68191a55201.webp",29082],["e142662ae2578fcb22360a16.webp",14800],["e79b9f772dc74843e1acc414.webp",11434],["e7ed43d5245a692ca25e8d32.webp",12824],["f29167914541a959820137c7.webp",172376],["f462c2cef4aa3c05d3c854c0.webp",20610],["f4d84c24c6fd71f416b64821.webp",12074],["f4e0ea60cc04c94dab5edb75.webp",12404],["f68248322ca2754df449e0e8.webp",20130],["fa735944a043f66d0e1dc207.webp",27488],["fff488ad9a6cc5275747ada0.webp",23478]].map(([key, size]) => [url('kit/' + key), size]))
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
