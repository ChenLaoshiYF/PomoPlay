import topics from './topics.json'
import gallery from './gallery.json'
const pictures = gallery.files
const chapters = topics.map((t) => [
  t.group,
  t.title,
  t.route,
  gallery.routes[t.command].join(','),
  ...t.steps,
  t.hint,
  t.tags,
])
const $ = (id) => document.getElementById(id)
// Permanent app shortcuts are also used by the installed PWA. Other
// illustrated destinations are keyed by topic, independent of chapter order.
const shortcuts = new Map([
  ['home', ''],
  ['skins', 'skin'],
  ['today', 'plan'],
  ['jot', 'jot'],
  ['desk', 'desk'],
])
const labels = new Map([
  ['home', '打开在线番茄钟'],
  ['skins', '在线试穿皮肤'],
  ['cat', '查看小猫操作并试玩'],
  ['coat', '查看裹壳操作并试玩'],
  ['return', '打开应用内按钮目录'],
])
const root = '../play/'
let current = -1,
  slide = -1,
  matching = []
function button(parent, text, cb) {
  const b = document.createElement('button')
  b.textContent = text
  b.addEventListener('click', cb)
  parent.append(b)
  return b
}
function showSlide(index) {
  const ids = chapters[current][3].split(',')
  if (!ids[index]) return
  slide = index
  const [src, label, tall] = pictures[ids[index]]
  $('body').classList.toggle('tall', tall)
  $('picture').classList.toggle('portrait', tall)
  $('haze').src = src
  $('image').alt = label
  $('image').src = src
  $('caption').textContent = label + (ids.length > 1 ? '　' + (index + 1) + ' / ' + ids.length : '')
  Array.from($('thumbs').children).forEach((t, i) => t.setAttribute('aria-current', String(i === slide)))
  if ($('dialog').open && !$('large').hidden) {
    $('large').src = src
    $('large').alt = label
    $('dialogTitle').textContent = label
  }
}
function mark() {
  const nav = $('list')
  for (const t of nav.querySelectorAll('button'))
    t.setAttribute('aria-current', String(Number(t.dataset.item) === current))
  const pos = matching.indexOf(current)
  $('prev').disabled = pos < 1
  $('next').disabled = pos < 0 || pos >= matching.length - 1
  $('position').textContent = pos + 1 + ' / ' + matching.length
  const selected = nav.querySelector('[aria-current=true]')
  if (!selected) return
  const a = nav.getBoundingClientRect(),
    r = selected.getBoundingClientRect()
  if (r.top < a.top || r.bottom > a.bottom) nav.scrollTop += r.top - a.top - 88
  if (r.left < a.left || r.right > a.right) nav.scrollLeft += r.left - a.left - 16
}
function reveal(i, scroll = true) {
  if (!chapters[i]) i = 0
  current = i
  const [tag, name, route, pics, ...copy] = chapters[i]
  const texts = copy.slice(0, -1)
  $('title').textContent = name
  $('tag').textContent = tag
  $('route').textContent = route
  $('note').textContent = texts.pop()
  $('steps').replaceChildren()
  for (const t of texts) {
    const li = document.createElement('li')
    li.textContent = t
    $('steps').append(li)
  }
  const t = topics[i]
  const shortcut = shortcuts.get(t.command)
  $('webLink').href =
    root + (shortcut === undefined ? '?guide=' + t.command : shortcut ? '?open=' + shortcut : '')
  $('webLink').textContent = (labels.get(t.command) || t.button) + ' ↗'
  $('thumbs').replaceChildren()
  const ids = pics.split(',')
  if (ids.length > 1)
    ids.forEach((key, n) => {
      const [src, label] = pictures[key]
      const b = button($('thumbs'), '', () => showSlide(n))
      b.title = label
      b.setAttribute('aria-label', '查看' + label)
      const img = document.createElement('img')
      img.alt = ''
      img.src = src
      b.append(img)
    })
  showSlide(0)
  if (location.hash !== '#' + (i + 1)) history.replaceState(null, '', '#' + (i + 1))
  mark()
  if (scroll) window.scrollTo({ top: 0, behavior: 'instant' })
}
function refresh(prefer = current) {
  const words = $('search').value.trim().toLowerCase().split(/\s+/)
  const list = $('list')
  list.replaceChildren()
  matching = []
  for (const group of [...new Set(chapters.map((ch) => ch[0]))]) {
    let titled = false
    chapters.forEach((ch, i) => {
      if (ch[0] !== group || !words.every((w) => ch.join(' ').toLowerCase().includes(w))) return
      if (!titled) {
        const h = document.createElement('h3')
        h.textContent = group
        list.append(h)
        titled = true
      }
      matching.push(i)
      const item = button(list, ch[1], () => reveal(i))
      item.dataset.item = i
      const n = document.createElement('i')
      n.textContent = String(i + 1).padStart(2, '0')
      const end = document.createElement('b')
      end.textContent = '›'
      end.setAttribute('aria-hidden', 'true')
      item.prepend(n)
      item.append(end)
    })
  }
  $('empty').hidden = !!matching.length
  $('count').textContent = matching.length + ' 节图解'
  if (!matching.length) {
    $('prev').disabled = $('next').disabled = true
    $('position').textContent = '请重选目录'
    return
  }
  if (!matching.includes(prefer)) prefer = matching[0]
  if (current !== prefer) reveal(prefer, false)
  else mark()
}
function step(by) {
  const x = matching[matching.indexOf(current) + by]
  if (x !== undefined) reveal(x)
}
$('search').addEventListener('input', () => refresh())
$('reset').addEventListener('click', () => {
  $('search').value = ''
  refresh()
  $('search').focus()
})
$('back').addEventListener('click', () => {
  window.scrollTo(0, 0)
  $('search').focus()
})
$('prev').addEventListener('click', () => step(-1))
$('next').addEventListener('click', () => step(1))
const dialog = $('dialog'),
  film = $('film')
const transcript = $('transcript')
let captionsReady = false
function explainPlayback() {
  if (!dialog.open || film.hidden) return
  transcript.open = true
  $('playerHint').hidden = false
  transcript.scrollIntoView({ block: 'nearest' })
}
function playClip() {
  film.play().catch((e) => {
    if (e.name !== 'AbortError') explainPlayback()
  })
}
film.addEventListener('error', explainPlayback)
film.addEventListener('playing', () => {
  $('playerHint').hidden = true
})
document.addEventListener('visibilitychange', () => {
  if (document.hidden) film.pause()
})
for (const cue of transcript.querySelectorAll('button[data-at]')) {
  cue.addEventListener('click', () => {
    if (film.error) return explainPlayback()
    film.currentTime = Number(cue.dataset.at)
    playClip()
    film.scrollIntoView({ block: 'center' })
  })
}
function openDialog(video, textOnly = false) {
  transcript.hidden = !video
  transcript.open = textOnly
  $('playerHint').hidden = true
  $('large').hidden = video
  film.hidden = !video
  if (video) {
    $('dialogTitle').textContent = '番茄小憩 · 52 秒有声演示'
    dialog.showModal()
    if (!captionsReady && film.textTracks?.[0]) {
      film.textTracks[0].mode = 'showing'
      captionsReady = true
    }
    if (textOnly) transcript.scrollIntoView({ block: 'nearest' })
    else {
      if (film.ended) film.currentTime = 0
      playClip()
    }
  } else {
    $('large').src = $('image').src
    $('large').alt = $('dialogTitle').textContent = $('image').alt
    dialog.showModal()
  }
}
$('picture').addEventListener('click', () => openDialog(false))
$('movie').addEventListener('click', () => openDialog(true))
$('close').addEventListener('click', () => dialog.close())
dialog.addEventListener('click', (e) => {
  if (e.target === dialog || e.target === $('large')) dialog.close()
})
dialog.addEventListener('close', () => film.pause())
window.addEventListener('keydown', (e) => {
  if (e.target === $('search') || e.altKey || e.ctrlKey || e.metaKey || e.isComposing) return
  const by = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0
  if (!by) return
  if (dialog.open) {
    if (!$('large').hidden) showSlide(slide + by)
    return
  }
  step(by)
})
function fromHash() {
  const n = Number(location.hash.slice(1)) - 1
  $('search').value = ''
  refresh(chapters[n] ? n : 0)
}
window.addEventListener('hashchange', fromHash)
fromHash()

if (new URLSearchParams(location.search).get('tour') === 'text') openDialog(true, true)
