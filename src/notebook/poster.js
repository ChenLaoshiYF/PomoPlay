import { themeAt } from '../skins.js'
import { printPin } from '../enamel.js'
import { oneDecimal } from '../workbook.js'
import { period, publicSummary } from './period.js'
import { exhibits, display } from '../travels/index.js'
import { download } from './ui.js'
import { bind } from '../actions.js'

const units = ['日', '周', '月', '年'],
  w = 1080,
  h = 1440
const printDate = (s) => s.replaceAll('-', '.')
const words = "TomatoPen,'PingFang SC','Microsoft YaHei UI',sans-serif"
const numbers = "TomatoDial,'Trebuchet MS',sans-serif"

function ticket(c, data, t, img, figure) {
  const { mode, start, last, total, count, rounds, breathing, series } = data
  const plot = series.map((d) => d.value),
    peak = Math.max(1, ...plot)
  const labels = [
    printDate(start),
    printDate(start) + '  —  ' + printDate(last),
    start.slice(0, 7).replace('-', '.'),
    start.slice(0, 4),
  ]
  const bg = c.createLinearGradient(0, 0, w, h)
  bg.addColorStop(0, t.glaze)
  bg.addColorStop(1, t.base)
  c.fillStyle = bg
  c.fillRect(0, 0, w, h)
  function box(x, y, a, b, r, col) {
    c.fillStyle = col
    c.beginPath()
    if (c.roundRect) c.roundRect(x, y, a, b, r)
    else {
      r = Math.min(a / 2, b / 2, r)
      c.moveTo(x + r, y)
      c.arcTo(x + a, y, x + a, y + b, r)
      c.arcTo(x + a, y + b, x, y + b, r)
      c.arcTo(x, y + b, x, y, r)
      c.arcTo(x, y, x + a, y, r)
    }
    c.closePath()
    c.fill()
  }
  function spot(x, y, r, v) {
    c.fillStyle = v
    c.beginPath()
    c.arc(x, y, r, 0, 2 * Math.PI)
    c.fill()
  }
  function type(text, x, y, size, color = t.ink, align = 'left', width = 870, font = words, bold = 600) {
    c.font = bold + ' ' + size + 'px ' + font
    c.fillStyle = color
    c.textAlign = align
    c.textBaseline = 'middle'
    c.fillText(text, x, y, width)
  }
  function dash(y, col) {
    c.beginPath()
    c.setLineDash([9, 13])
    c.strokeStyle = col
    c.lineWidth = 3
    c.moveTo(108, y)
    c.lineTo(w - 108, y)
    c.stroke()
    c.setLineDash([])
  }

  c.save()
  c.shadowBlur = 40
  c.shadowOffsetY = 12
  c.shadowColor = '#14152838'
  box(48, 48, 984, 1344, 56, t.paper)
  c.restore()
  for (const x of [48, 1032]) spot(x, 1245, 22, bg)
  box(104, 100, 872, 128, 35, t.soft)
  spot(170, 164, 46, t.upper)
  c.save()
  c.translate(170, 164)
  printPin(c, t, 102)
  c.restore()
  type('番茄小憩', 236, 163, 38)
  type('POMOPLAY', 922, 164, 33, t.jam, 'right', 292, numbers)
  type('专注' + units[mode] + '报', 115, 318, 76)
  type(labels[mode], 117, 397, 39, t.jam, 'left', 516, numbers)
  ;[
    [-1, 0, 11],
    [1, 1, 7],
    [0, 2, 5],
  ].forEach(([dx, dy, s]) => spot(925 + dx * 45, 284 + dy * 24, s, t.jam + '70'))
  c.drawImage(img, 624, 309, 332, 332)
  type(total > 0 && total < 1 ? '累计专注  ·  秒' : '累计专注  ·  分钟', 119, 506, 34, t.ink + 'c4')
  type(
    String(total > 0 && total < 1 ? Math.round(total * 60) : oneDecimal(total)),
    110,
    606,
    146,
    t.jam,
    'left',
    495,
    numbers,
  )
  type(figure.name, 790, 669, 30, t.ink + 'b9', 'center')
  dash(712, t.ink + '39')
  const restText = breathing > 0 && breathing < 1
  for (const [i, [v, label]] of [
    [rounds, '专注番茄'],
    [count, '完成任务'],
    [restText ? Math.round(breathing * 60) : oneDecimal(breathing), restText ? '休息秒数' : '休息分钟'],
  ].entries()) {
    const x = 247 + i * 293
    if (i) box(x - 147, 771, 3, 85, 2, t.ink + '28')
    type(String(v), x, 792, 65, t.ink, 'center', 248, numbers)
    type(label, x, 863, 31, t.ink + 'be', 'center')
  }
  box(104, 933, 872, 257, 34, t.soft)
  type(['按小时', '按天', '按天', '按月份'][mode] + '  ·  专注分钟', 142, 983, 29, t.ink + 'bc')
  const step = 796 / plot.length
  plot.forEach((v, i) => {
    const x = 142 + (i + 0.5) * step,
      bar = Math.min(58, step * 0.61),
      height = Math.max(5, (109 * v) / peak)
    box(x - bar / 2, 1125 - height, bar, height, 12, v ? t.jam : t.ink + '30')
    if (mode === 1 || mode === 3 || i % 4 === 0)
      type(String(series[i].x), x, 1159, 25, t.ink + 'c0', 'center', 57, numbers, 500)
  })
  dash(1245, t.ink + '46')
  type('把时间留给喜欢的事', 112, 1314, 35)
  type(t.name, 962, 1314, 31, t.jam, 'right', 297)
}

export function makePoster(host, db, state) {
  const data = publicSummary(period(db, state.day, state.sub[4], state.trailing))
  const t = themeAt(+document.documentElement.dataset.pomoSkin)
  const filename = 'PomoPlay-' + data.start + '-' + ['day', 'week', 'month', 'year'][data.mode] + '.png'
  let figure = display(db.settings.figure),
    seq = 0
  const form = host.show(
    '复盘明信片',
    `<div class="postPreview"><canvas width="${w}" height="${h}" role="img" aria-label="专注${units[data.mode]}报，完成 ${data.count} 项任务"></canvas></div>
 <div class="postVariants">${exhibits.map((f) => '<button type="button" aria-label="' + f.name + '" data-exhibit="' + f.id + '"><img alt="" src="' + f.thumb + '"></button>').join('')}</div>
 <small class="help">只绘制当前时段的日期和统计。任务名、标签、手记和照片都不会出现在图片里。</small>`,
    () => {
      const uri = canvas.toDataURL('image/png')
      if (!uri.startsWith('data:image/png;base64,')) throw Error('设备内存不足，请关闭其他窗口后重试')
      download(filename, uri, 'image/png')
    },
    '保存图片',
    {
      transient: true,
      cls: 'postcard',
      cleanup() {
        seq++
      },
    },
  )
  if (!form) return
  const canvas = form.querySelector('canvas'),
    ok = form.querySelector('[type=submit]'),
    error = form.querySelector('.formError')
  const all = [...form.querySelectorAll('[data-exhibit]')]
  async function choose(f) {
    figure = f
    const token = ++seq
    ok.disabled = true
    error.hidden = true
    for (const b of all) b.setAttribute('aria-pressed', String(figure.id === b.dataset.exhibit))
    const img = new Image()
    try {
      img.src = f.thumb
      await Promise.all([
        img.decode(),
        document.fonts?.load('600 39px TomatoPen', '专注'),
        document.fonts?.load('600 92px TomatoDial', '25'),
      ])
      if (token !== seq) return
      ticket(canvas.getContext('2d'), data, t, img, f)
      ok.disabled = false
    } catch {
      if (token !== seq) return
      error.hidden = false
      error.textContent = '暂时无法绘制，请换个摆件重试'
    }
  }
  all.forEach((b) => bind(b, () => choose(display(b.dataset.exhibit))))
  choose(figure)
}
