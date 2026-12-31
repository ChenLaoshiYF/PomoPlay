import { build } from 'esbuild'
import fs from 'node:fs'
const read = (f) => fs.readFileSync(f, 'utf8')

// Native packages and the single-file download embed all media. Only the
// hosted build supplies an emitter for immutable, same-origin files.
export async function render(emit) {
  const camera = await build({
    entryPoints: ['src/eyes/worker.js'],
    bundle: true,
    minify: true,
    write: false,
    target: ['chrome80', 'safari14'],
    loader: { '.wasm': 'binary' },
    legalComments: 'none',
  })
  const worker = camera.outputFiles[0].text
  const pack = await build({
    define: {
      POMO_EYE_WORKER: JSON.stringify(emit ? emit(Buffer.from(worker), 'js') : worker),
      POMO_STREAM: emit ? 'true' : 'false',
    },
    // Only the site streams sound. Injection keeps single-file builds independent of network APIs.
    inject: emit ? ['src/web-audio.js', 'src/web-offline.js'] : [],
    plugins: emit
      ? [
          {
            name: 'web-asset-paths',
            setup(bundle) {
              bundle.onLoad({ filter: /\.(webp|woff2|mp3)$/ }, ({ path }) => ({
                contents: emit(fs.readFileSync(path), path.split('.').pop()),
                loader: 'text',
              }))
            },
          },
        ]
      : [],
    entryPoints: ['src/app.js'],
    bundle: true,
    minify: true,
    target: ['chrome80', 'safari14'],
    write: false,
    legalComments: 'none',
    loader: {
      '.woff2': 'dataurl',
      '.css': 'text',
      '.wasm': 'binary',
      '.webp': 'dataurl',
      '.mp3': 'dataurl',
      '.txt': 'text',
    },
  })
  function gallery(file) {
    if (!fs.existsSync(file)) return '{}'
    const data = read(file)
    if (!emit) return data
    const pictures = JSON.parse(data)
    for (const [key, src] of Object.entries(pictures)) {
      if (!src.startsWith('data:image/webp;base64,')) throw Error('Unrecognized gallery image ' + key)
      pictures[key] = emit(Buffer.from(src.split(',')[1], 'base64'), 'webp')
    }
    return JSON.stringify(pictures)
  }
  const thumbs = gallery('assets/thumbs.json')
  const recipes = gallery('assets/recipes.json')
  const icon = fs.existsSync('assets/icon.png')
    ? '<link rel="icon" href="data:image/png;base64,' +
      fs.readFileSync('assets/icon.png').toString('base64') +
      '">'
    : ''
  return read('src/index.html')
    .replace('<!--ICON-->', () => icon)
    .replace('/*STYLE*/', () => read('src/style.css'))
    .replace(
      '/*APP*/',
      () => 'window.thumbnails=' + thumbs + ';window.formulaPics=' + recipes + ';' + pack.outputFiles[0].text,
    )
}
