import day from '../../assets/villa/garden.webp'
import night from '../../assets/villa/midnight.webp'
import {
  Armchair,
  BookOpen,
  Check,
  Cookie,
  Droplets,
  HandHeart,
  Headphones,
  Moon,
  Shirt,
  Sun,
  SunMoon,
  Timer,
} from 'lucide'
import { bind } from '../actions.js'
import { iso } from '../plan-model.js'
import { format } from '../timer.js'
import { buddy } from './garden.js'
import { btn, icon } from './ui.js'
import style from './room.css'

const petSVG = (
  hat,
  shoes,
) => `<svg viewBox="-96 -90 192 170" fill="none" aria-hidden="true" stroke="#553728" stroke-linejoin="round" stroke-linecap="round" stroke-width="2.8">
 <defs>
  <radialGradient id="petHull" cx=".35" cy=".15" r=".84">
   <stop stop-color="#ffac67"/><stop offset=".54" stop-color="#ff6640"/><stop offset=".92" stop-color="#df3e23"/><stop offset="1" stop-color="#bf371e"/>
  </radialGradient>
 </defs>
 <ellipse cy="64" rx="63" ry="11" fill="#632009" opacity=".23" stroke="none"/>
 <g class="friendMove">${buddy(hat, shoes)}</g>
 </svg>`
function seedling(level, wet) {
  const leaves = Array.from({ length: level + 2 }, (_, i) => {
    const direction = i % 2 === 0 ? -1 : 1
    return `<g transform="translate(${57 + (i % 2) * 3} ${93 - i * 12}) scale(${direction} 1)">
      <path d="M0 0Q11 -26 40 -22Q26 5 0 0Z" fill="${['#63ac60', '#769938', '#a2bf4e'][i % 3]}"/>
      <path d="M0 0l23 -15m-13 7 6 -11" stroke="#426034" fill="none"/>
      ${
        level >= 2 && i % 2 === 1
          ? `<circle cx="24" cy="-6" r="${level === 2 ? 6 : 10}" fill="${['#ffce41', '#adc54f', '#f95e30'][level - 2]}"/>
        <path d="M19 -14l6 -2 6 3 -4 -5 -6 -2z" fill="#508e47"/>`
          : ''
      }
    </g>`
  }).join('')
  return `<svg viewBox="0 0 116 150" aria-hidden="true" stroke="#5e4128" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
  <ellipse cx="58" cy="141" rx="46" ry="7" fill="#58200a" stroke="none" opacity=".3"/>
  <path d="M31 97q0 20 6 40q26 8 44 0l6 -40z" fill="#af5237"/>
  <path d="M34 110l5 25q9 5 30 2l6 -24" fill="#e48651" stroke="none"/>
  <rect x="25" y="94" width="68" height="17" rx="6" fill="#ee9859"/>
  <ellipse cx="59" cy="96" rx="34" ry="8" fill="${wet ? '#572720' : '#905130'}"/>
  <path d="M58 98q-5 -20 0 -${(level + 2) * 12 + 12}" stroke="#4d7d38" stroke-width="6" fill="none"/>
  ${leaves}
  <path d="M52 124Q59 111 65 122Q68 129 54 134Q39 126 43 122Q48 116 52 124" stroke="none" fill="#ffedc1"/>
 </svg>`
}
const pastry = `<svg viewBox="0 0 90 60" aria-hidden="true" stroke="#6f4224" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
  <ellipse cx="45" cy="47" rx="42" ry="11" stroke="none" fill="#621f04" opacity=".27"/>
  <path d="M4 34q6 22 43 17q29 1 39-17" fill="#759797"/>
  <ellipse cx="45" cy="32" rx="41" ry="13" fill="#e2f4df"/>
  <ellipse cx="45" cy="33" rx="31" ry="9" fill="#62ac9e"/>
  <g class="biscuit"><path d="M20 27q-4 13 25 13t23-14z" fill="#c57234"/>
  <ellipse cx="44" cy="25" rx="25" ry="11" fill="#ffcd71"/>
  <path d="M26 22l21 10m-4 -13 18 7m-30 4 20-11m-6 15 13-14" stroke="#ce833c"/>
  <path d="M44 18q1 -13 10 -14q6 3 5 9t-10 8z" fill="#ef3839"/>
  <path d="M46 4l10 2 4 6 1-10" fill="#91be52"/>
  </g>
 </svg>`
const care = [
  ['water', Droplets, '浇水', '新叶上挂了一滴水。', '土还是湿的，今天浇过啦。', 'water'],
  ['pat', HandHeart, '摸摸', '眯起眼睛，靠近一点。', '再摸一下，也很开心。', 'tiny'],
  ['eat', Cookie, '点心', '午后的小饼干，刚好一块。', '留一块给明天吧。', 'chip'],
]
const local = (id, label, art, cls = '') =>
  `<button type="button" data-room="${id}" class="${cls}" aria-label="${label}" title="${label}">${art}</button>`
const spot = (id, art, label, cls) => btn(id, icon(art), 'roomPin ' + cls, label)
const lights = [
  ['auto', SunMoon, '随时间'],
  ['day', Sun, '白天'],
  ['night', Moon, '夜晚'],
]
export function room({ book, host, sound, timer, prefs }) {
  if (!document.getElementById('roomStyle')) {
    const sheet = document.createElement('style')
    sheet.id = 'roomStyle'
    sheet.textContent = style
    document.head.append(sheet)
  }
  const pet = book.db.pet
  let watch
  const f = host.show(
    pet.name + '的小院',
    `
 <div class="roomTitle"><b class="gardenAge"></b>
   <div>${lights.map(([id, i, title]) => local(id, title, icon(i))).join('')}</div></div>
 <div class="terrarium">
   <img src="${day}" class="bright" alt="" draggable="false">
   <img src="${night}" class="moonlit" alt="" draggable="false">
   ${spot('audio', Headphones, '收音机，混合白噪音', 'cabinet')}
   ${spot('nav:3', BookOpen, '书架，打开手记', 'books')}
   ${spot('toy:breath', Armchair, '扶手椅，去呼吸花园', 'chair')}
   ${local('lamp', '按台灯切换昼夜', icon(SunMoon), 'roomPin shade')}
   ${local('plant', '给小番茄浇水', '', 'planter')}
   ${local('treat', '给小茄吃点心', pastry, 'treat')}
   ${local('friend', '摸摸小茄', petSVG(pet.hat, pet.shoes), 'pal')}
   <div class="effects" aria-hidden="true"></div>
 </div>
 <div class="roomTalk" role="status" aria-live="polite"></div>
 <div class="roomButtons">${care.map(([id, i, label]) => local(id, label, icon(i) + '<span>' + label + '</span><i>' + icon(Check) + '</i>')).join('')}
   ${btn('pet', icon(Shirt) + '换装')}
 </div>
 <div class="roomClock">${btn('clock', icon(Timer) + '<span></span>', 'hot')}</div>
 <small class="help">收音机可以听声音，书架里有你的手记，扶手椅通往呼吸花园。点台灯切换昼夜，也可跟随本机时间。</small>`,
    null,
    '',
    { cls: 'villa', cleanup: () => clearInterval(watch) },
  )
  if (!f) return
  const pick = (id) => f.querySelector('[data-room="' + id + '"]')
  const scene = f.querySelector('.terrarium'),
    fx = f.querySelector('.effects'),
    message = f.querySelector('.roomTalk')
  const reduce = matchMedia('(prefers-reduced-motion: reduce)')
  const gentle = () => prefs.gentle || reduce.matches
  let last = '',
    isNight = false,
    dayStamp = ''
  function paint() {
    const h = new Date().getHours()
    isNight = pet.light === 'night' || (pet.light === 'auto' && (h >= 18 || h < 6))
    scene.classList.toggle('night', isNight)
    scene.classList.toggle('quiet', gentle())
    pick('lamp').setAttribute('aria-label', isNight ? '台灯，切到白天' : '台灯，切到夜晚')
    for (const [id] of lights) pick(id).setAttribute('aria-pressed', id === pet.light)
    const name = timer.s.mode ? (timer.s.mode === 1 ? '短休' : '长休') : timer.forward ? '正计时' : '专注'
    const text = (timer.running || timer.progress ? '回到' : '去') + name + '　' + format(timer.remaining)
    if (last !== text) f.querySelector('.roomClock span').textContent = last = text
    const stamp = iso(),
      key = stamp + '/' + (pet.care[stamp] || 0) + '/' + book.growth
    if (dayStamp === key) return
    dayStamp = key
    const log = pet.care[stamp] || 0,
      visits = Object.keys(pet.care).length
    const rank = Math.min(4, Math.floor(book.growth / 8))
    f.querySelector('.gardenAge').textContent =
      ['初芽', '嫩叶', '开花', '青果', '丰收'][rank] + '　陪伴 ' + visits + ' 天'
    pick('plant').innerHTML = seedling(rank, log & 1)
    for (const [i, [id]] of care.entries()) {
      const complete = (log & (1 << i)) !== 0
      pick(id).classList.toggle('done', complete)
      pick(id).setAttribute('aria-label', care[i][2] + (complete ? '，今天已完成' : ''))
    }
    if (!message.textContent)
      message.textContent = log === 7 ? '今天的小院收拾好啦。' : '摸摸我，或者给小苗浇点水。'
  }

  function light(id) {
    if (id !== pet.light) book.edit(() => (pet.light = id), ['pet'])
    paint()
    sound.buzz(1)
    message.textContent =
      id === 'auto'
        ? '早上六点天亮，傍晚六点亮灯。'
        : isNight
          ? '灯亮了，看看湖边的星星。'
          : '窗边的阳光正好。'
  }
  for (const [id] of lights) bind(pick(id), () => light(id))
  bind(pick('lamp'), () => light(isNight ? 'day' : 'night'))
  const animate = (target, transform, ms, delay = 0) => {
    target
      .getAnimations?.()
      .filter((a) => !a.animationName)
      .forEach((a) => a.cancel())
    target.animate?.(
      transform.map((t) => ({ transform: t })),
      { duration: ms, delay, easing: 'ease-in-out' },
    )
  }
  function act(i) {
    const [id, _, label, fresh, done, audio] = care[i],
      stamp = iso()
    const previous = pet.care[stamp] || 0,
      repeat = !!(previous & (1 << i))
    if (!repeat)
      book.edit(() => {
        pet.care[stamp] = previous | (1 << i)
      }, ['pet'])
    paint()
    message.textContent = repeat ? done : fresh
    sound.buzz(1)
    sound.play(audio, (i - 1) * 0.4, 0.32, repeat ? 1.28 : 1.05)
    fx.replaceChildren()
    if (gentle()) return
    const a = pick('friend').querySelector('.friendMove')
    const step =
      i === 0
        ? 'translate(-29px,0) rotate(-12deg)'
        : i === 1
          ? 'scale(1.1,.75)'
          : 'translate(37px,0) rotate(16deg)'
    animate(a, ['none', 'translateY(-15px)', step, step, 'translateY(-8px)', 'none'], 890)
    if (i === 0)
      animate(
        pick('plant').firstElementChild,
        ['none', 'rotate(-8deg)', 'rotate(5deg)', 'rotate(-3deg)', 'none'],
        750,
        200,
      )
    if (i === 2)
      animate(
        pick('treat').querySelector('.biscuit'),
        ['none', 'translate(-12px,-6px)', 'translate(-27px,-9px) scale(.1)', 'scale(0)', 'none'],
        820,
        155,
      )
    for (let k = 0; k < (i === 0 ? 8 : 5); k++) {
      const p = document.createElement('i')
      p.className = id
      p.style.left = (i === 0 ? 32 - k * 1.4 : i === 1 ? 41 + k * 4 : 67 - k * 2) + '%'
      p.style.top = (i === 0 ? 46 : i === 1 ? 52 : 68) + '%'
      p.style.setProperty('--n', k)
      p.style.setProperty('--drift', (i === 0 ? -5 : i === 1 ? 6 : 4) * (k - 2) + 'px')
      fx.append(p)
    }
  }
  for (const [i, [id]] of care.entries()) {
    bind(pick(id), () => act(i))
    bind(pick(['plant', 'friend', 'treat'][i]), () => act(i))
  }
  paint()
  watch = setInterval(paint, 500)
}
