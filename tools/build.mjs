import { build } from 'esbuild'
import fs from 'node:fs'
import { createHash } from 'node:crypto'
const read = (f) => fs.readFileSync(f, 'utf8')
const camera = await build({
  entryPoints: ['src/eyes/worker.js'],
  bundle: true,
  minify: true,
  write: false,
  target: ['chrome80', 'safari14'],
  loader: { '.wasm': 'binary' },
  legalComments: 'none',
})
const pack = await build({
  define: { POMO_EYE_WORKER: JSON.stringify(camera.outputFiles[0].text) },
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
const thumbs = fs.existsSync('assets/thumbs.json') ? read('assets/thumbs.json') : '{}'
const recipes = fs.existsSync('assets/recipes.json') ? read('assets/recipes.json') : '{}'
const icon = fs.existsSync('assets/icon.png')
  ? '<link rel="icon" href="data:image/png;base64,' +
    fs.readFileSync('assets/icon.png').toString('base64') +
    '">'
  : ''
const html = read('src/index.html')
  .replace('<!--ICON-->', () => icon)
  .replace('/*STYLE*/', () => read('src/style.css'))
  .replace(
    '/*APP*/',
    () => 'window.thumbnails=' + thumbs + ';window.formulaPics=' + recipes + ';' + pack.outputFiles[0].text,
  )
fs.mkdirSync('dist', { recursive: true })
fs.writeFileSync('dist/index.html', html)
console.log(
  'PomoPlay',
  Math.round(Buffer.byteLength(html) / 1024),
  'KiB',
  createHash('sha256').update(html).digest('hex').slice(0, 16),
)
