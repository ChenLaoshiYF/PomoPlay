// PP3 is a portable list of settings, with no image, profile or name.
// Preserve this field order in future versions of the decoder.
const rooms = [
  'dawn',
  'bamboo',
  'glow',
  'camp',
  'hearth',
  'field',
  'paper',
  'jade',
  'violet',
  'blush',
  'harbor',
  'carbon',
]
const channels = [
  'rain',
  'surf',
  'stream',
  'leaves',
  'birds',
  'insects',
  'fire',
  'train',
  'desk',
  'cafe',
  'white',
  'pink',
  'brown',
  'blue',
  'fan',
  'hush',
]
const byte = (n) =>
  Math.max(0, Math.min(100, Math.round(n || 0)))
    .toString(16)
    .padStart(2, '0')
export function makeCode(m) {
  const scene = rooms.indexOf(m.scene)
  // A code for a local photo only carries audio and appearance preferences.
  const digits = [
    scene < 0 ? 99 : scene,
    m.level * 100,
    m.visual.dim * 100,
    (m.visual.blur * 100) / 12,
    +m.visual.weather,
    ...channels.map((id) => 100 * m.levels[id]),
  ]
  return 'PP3-' + digits.map(byte).join('').toUpperCase()
}
export function readCode(text, current = 'dawn') {
  const plain = text.trim()
  if (!/^PP3-[A-F0-9]{42}$/i.test(plain)) return
  const fields = plain
    .slice(4)
    .match(/../g)
    .map((s) => parseInt(s, 16))
  const [id, v, d, b, w, ...values] = fields
  if (fields.some((x) => x > 100) || (!rooms[id] && id !== 99) || d > 76 || w > 1) return
  const levels = {}
  values.forEach((n, i) => {
    if (n > 0) levels[channels[i]] = n / 100
  })
  return {
    scene: id === 99 ? current : rooms[id],
    level: v / 100,
    visual: { dim: d / 100, blur: b * 0.12, weather: !!w },
    levels,
  }
}
