// Build a versioned Pages tree without changing the offline download. The
// marker is only present in the hosted copy. It also prevents mixed versions
// of the worker and the shell during a Pages deployment.
import { build } from 'esbuild'
import fs from 'node:fs'
import { createHash } from 'node:crypto'
const raw = fs.readFileSync('dist/index.html', 'utf8')
const output = 'dist/site'
const digest = createHash('sha256')
  .update(raw)
  .update(fs.readFileSync('site/play/manifest.webmanifest'))
  .update(fs.readFileSync('site/play/sw.js'))
  .digest('hex')
  .slice(0, 20)
const app = raw
  .replace('worker-src blob:', "manifest-src 'self'; worker-src 'self' blob:")
  .replace('img-src data:', "img-src 'self' data:")
  .replace(
    '</title>',
    `</title><meta name="pomo-web" content="${digest}"><link rel="manifest" href="./manifest.webmanifest"><link rel="apple-touch-icon" href="./mark192.png">`,
  )
if (!app.includes("manifest-src 'self'") || !app.includes('name="pomo-web"'))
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
  fs.readFileSync('site/play/sw.js', 'utf8').replace('__POMO_DIGEST__', digest),
)
fs.writeFileSync(output + '/.nojekyll', '')
console.log('Web app', digest)
