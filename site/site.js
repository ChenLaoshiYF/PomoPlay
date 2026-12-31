const find = (selector) => document.querySelector(selector)
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
const updatePhoto = (el, [key, caption]) => {
  el.alt = caption
  el.src = 'media/' + key + '.webp'
  el.parentElement.querySelector('figcaption')?.replaceChildren(caption)
  if (!reduced.matches)
    el.animate?.(
      [
        { opacity: 0.5, transform: 'translateY(5px)' },
        { opacity: 1, transform: 'none' },
      ],
      { duration: 250 },
    )
}
const sets = {
  skins: [
    ['sakura', '樱花邮局'],
    ['moon', '玉兔望月'],
    ['lucky', '朱砂福至'],
    ['wardrobe', '限定皮肤柜'],
  ],
  clocks: [
    ['train', '林间小火车'],
    ['alps', '雪线缆车'],
    ['glass', '流金沙漏'],
    ['ocean', '鲸鱼浅湾'],
  ],
  play: [
    ['cat', '麻薯小猫'],
    ['toys', '玩具箱与捏泥工坊'],
    ['room', '小茄的小院'],
    ['sound', '白噪音混音'],
  ],
  plan: [
    ['plan', '四象限计划'],
    ['agenda', '月历'],
    ['mood', '心情印章'],
    ['review', '每周复盘'],
  ],
}
function group(key, run) {
  const buttons = Array.from(document.querySelectorAll('[data-' + key + ']'))
  for (const [i, b] of buttons.entries()) {
    b.setAttribute('aria-pressed', String(i === 0))
    b.onclick = () => {
      buttons.forEach((x) => x.setAttribute('aria-pressed', String(x === b)))
      run(b.dataset[key])
    }
  }
}
const movie = find('#tourMovie')
const movieError = find('#movieError')
movie.addEventListener('error', () => {
  movieError.hidden = movie.hidden
})
movie.addEventListener('playing', () => {
  movieError.hidden = true
})
document.addEventListener('visibilitychange', () => {
  if (document.hidden) movie.pause()
})
group('desktop', (id) => {
  const watch = id === 'movie'
  find('#desktop').hidden = watch
  movie.hidden = !watch
  movieError.hidden = true
  if (watch) {
    if (!movie.hasAttribute('src') || movie.error) {
      movie.querySelector('track').src = 'media/tour.vtt'
      movie.src = 'media/tour.mp4'
      if (movie.textTracks?.[0]) movie.textTracks[0].mode = 'showing'
    }
    if (movie.ended) movie.currentTime = 0
    movie.play().catch(() => {
      if (movie.error) movieError.hidden = movie.hidden
    })
    return
  }
  movie.pause()
  updatePhoto(find('#desktop'), [
    id,
    id === 'night' ? '玉兔望月，深色桌面与四象限' : '晨雾雪山，浅色桌面与四象限',
  ])
})
group('series', (id) => {
  document.querySelectorAll('#screens img').forEach((el, i) => updatePhoto(el, sets[id][i]))
  find('#screens').scrollLeft = 0
})
const tilt = find('#tilt')
function angle() {
  const deg = Number(tilt.value)
  find('.paperPhone').style.setProperty('--half', (180 - deg) / 2 + 'deg')
  find('.foldCopy output').textContent = deg + '°'
}
tilt.oninput = angle
angle()
