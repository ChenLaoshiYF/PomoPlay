import fs from 'node:fs'
import { createHash } from 'node:crypto'
import { render } from './render.mjs'
const html = await render()
fs.mkdirSync('dist', { recursive: true })
fs.writeFileSync('dist/index.html', html)
console.log(
  'PomoPlay',
  Math.round(Buffer.byteLength(html) / 1024),
  'KiB',
  createHash('sha256').update(html).digest('hex').slice(0, 16),
)
