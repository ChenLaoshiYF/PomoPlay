// The downloadable, self-contained version stays in dist/index.html.
// Only this build may emit network URLs. Every generated URL identifies
// immutable bytes and is part of the service worker's same-origin allowlist.
import { build } from 'esbuild'
import fs from 'node:fs'
import { createHash } from 'node:crypto'
import { render } from './render.mjs'
const output = 'dist/site'
const kit = output + '/play/kit'
const media = new Map()
const pathPattern = /^[a-f0-9]{24}\.(webp|mp3|woff2|js)$/
fs.mkdirSync(kit, { recursive: true })
if (fs.lstatSync(kit).isSymbolicLink()) throw Error('Unexpected media directory')
const raw = await render((bytes, extension) => {
  const key = createHash('sha256').update(bytes).digest('hex').slice(0, 24) + '.' + extension
  if (!pathPattern.test(key) || !bytes.length) throw Error('Invalid asset name or size')
  fs.writeFileSync(kit + '/' + key, bytes)
  media.set(key, bytes.length)
  return './kit/' + key
})
for (const name of fs.readdirSync(kit)) {
  if (!pathPattern.test(name)) throw Error('Unexpected file in generated kit')
  if (!media.has(name)) fs.unlinkSync(kit + '/' + name)
}
const entries = JSON.stringify([...media].sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)))
const opening = fs.readFileSync('tools/opening.html', 'utf8').replace(/\r\n/g, '\n')
console.log(
  'First view',
  Buffer.byteLength(raw),
  'bytes,',
  media.size,
  'separate assets',
  [...media.values()].reduce((a, b) => a + b, 0),
)
if (Buffer.byteLength(raw) > 2150000 || media.size < 100) throw Error('Cold start payload budget exceeded')
const digest = createHash('sha256')
  .update(raw)
  .update(entries)
  .update(opening)
  .update(fs.readFileSync('tools/site.mjs', 'utf8').replace(/\r\n/g, '\n'))
  .update(fs.readFileSync('site/play/manifest.webmanifest'))
  .update(fs.readFileSync('site/play/sw.js'))
  .digest('hex')
  .slice(0, 20)
const app = raw
  .replace("connect-src 'none'", "connect-src 'self'")
  .replace('font-src data:', "font-src 'self' data:")
  .replace('<body>', () => '<body>' + opening)
  .replace(
    '<script>window.thumbnails=',
    () => '<script>document.getElementById("pomoBoot").remove();window.thumbnails=',
  )
  .replace('worker-src blob:', "manifest-src 'self'; worker-src 'self' blob:")
  .replace('img-src data:', "img-src 'self' data:")
  .replace(
    '</title>',
    `</title><meta name="pomo-web" content="${digest}"><link rel="manifest" href="./manifest.webmanifest"><link rel="apple-touch-icon" href="./mark192.png">`,
  )
if (
  !app.includes('pomoBoot").remove()') ||
  !app.includes("manifest-src 'self'") ||
  !app.includes('name="pomo-web"')
)
  throw Error('Application template changed')
fs.cpSync('site', output, { recursive: true })
fs.copyFileSync('assets/models/clock.webp', output + '/dial.webp')
fs.copyFileSync('assets/models/train.webp', output + '/train.webp')
fs.writeFileSync(
  output + '/cat.webp',
  Buffer.from(JSON.parse(fs.readFileSync('assets/thumbs.json', 'utf8')).cat.split(',')[1], 'base64'),
)
fs.cpSync('assets/fonts', output + '/fonts', { recursive: true })
fs.copyFileSync('THIRD_PARTY_NOTICES.txt', output + '/notices.txt')
await build({
  entryPoints: ['src/showroom.js'],
  bundle: true,
  minify: true,
  target: ['chrome90', 'safari15'],
  loader: { '.webp': 'dataurl' },
  outfile: output + '/showroom.js',
})
fs.copyFileSync('assets/icon.png', output + '/play/mark.png')
fs.copyFileSync('assets/icon.png', output + '/icon.png')
fs.writeFileSync(output + '/play/index.html', app)
fs.writeFileSync(
  output + '/play/sw.js',
  fs
    .readFileSync('site/play/sw.js', 'utf8')
    .replace('__POMO_DIGEST__', digest)
    .replace('__POMO_ASSETS__', entries),
)
fs.writeFileSync(output + '/.nojekyll', '')
await build({
  entryPoints: ['src/help/gallery.js'],
  bundle: true,
  minify: true,
  target: ['chrome90', 'safari15'],
  outfile: output + '/guide/guide.js',
})
console.log('Web app', digest)
