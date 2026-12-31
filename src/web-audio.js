// This module is tree-shaken out of every single-file build. Audio files
// come only from the manifest created at build time, never from user input.
export async function decodeWebSample(ctx, path) {
  if (!/^\.\/kit\/[0-9a-f]{24}\.mp3$/.test(path)) throw Error('Unknown sound')
  const r = await fetch(path, { mode: 'same-origin', credentials: 'omit', redirect: 'error' })
  if (!r.ok) throw Error('Sound is unavailable')
  const bytes = await r.arrayBuffer()
  return new Promise((ok, fail) => ctx.decodeAudioData(bytes, ok, fail))
}

export function loadWebTakes(bus, source, material, crust) {
  const retry = (bus.sampleRequests ||= {})
  function load(key, path) {
    if (bus[key] || retry[key] > Date.now()) return
    retry[key] = Infinity
    decodeWebSample(bus.ctx, path).then(
      (clip) => {
        bus[key] = clip
      },
      () => {
        retry[key] = Date.now() + 3500
      },
    )
  }
  load('take', source)
  load('mic', material)
  load('crust', crust)
}
