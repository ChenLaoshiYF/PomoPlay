// Original 100-unit enamel pins. Identical paths feed SVG previews and
// the cylindrical print map of the physical timer.
const petal = 'M0 0 C-23 -9 -14 -45 -3 -40 L0 -33 L5 -40 C20 -41 20 -8 0 0Z'
const star = 'M0 -38 Q2 -4 26 0 Q3 3 0 39 Q-4 4 -26 0 Q-3 -5 0 -38Z'
const heart = 'M0 33 Q-40 5 -36 -14 Q-31 -41 0 -17 Q32 -41 36 -14 Q40 6 0 33Z'
const leaf = 'M0 0 Q-6 -29 30 -32 Q28 -1 0 0Z'
const circle = (x, y, r) => `M${x - r} ${y}a${r} ${r} 0 1 1 ${2 * r} 0a${r} ${r} 0 1 1 ${-2 * r} 0`
const line = (x1, y1, x2, y2) => `M${x1},${y1} L${x2},${y2}`
export function decoration(theme) {
  const all = [],
    P = theme.print,
    A = theme.rim,
    B = theme.base,
    C = theme.glaze
  const white = '#fffae7',
    black = '#402535',
    green = '#76b669',
    pink = '#f69aa3',
    gold = '#ffce72'
  const add = (d, fill = P, stroke = '', width = 3, x = 0, y = 0, rotation = 0, size = 1) =>
    all.push({ d, fill, stroke, width, x, y, rotation, size })
  const pen = (d, color = P, w = 3) => add(d, '', color, w)
  const dot = (x, y, r, col = P) => add(circle(x, y, r), col)
  const glint = (x, y, s, col = P) => add(star, col, '', 0, x, y, 0, s)
  switch (theme.motif) {
    case 'tomato':
      add('M0 -29 C-54 -42 -53 38 0 36 C53 38 54 -42 0 -29', '#eb4432', white, 3)
      add(
        'M0 -27 Q-10 -46 -26 -40 L-12 -27 L-31 -18 L-4 -19 L4 -9 L8 -21 L29 -21 L11 -29 L19 -42 Q8 -42 0 -27',
        '#438152',
      )
      dot(-13, 0, 3, black)
      dot(13, 0, 3, black)
      pen('M-4 4q4 7 8 0', black, 3)
      pen('M-34 13Q0 23 34 13', white, 2)
      for (let i = -3; i < 4; i++) pen(line(i * 8, 18 - i * i * 0.4, i * 8, 23 - i * i * 0.4), white, 2)
      break
    case 'lime':
      dot(-5, 4, 35, '#9bd067')
      dot(-5, 4, 31, white)
      dot(-5, 4, 27, '#c3e677')
      for (let i = 0; i < 8; i++) add('M0 0V-27', '', white, 3, -5, 4, i * 45)
      dot(-5, 4, 5, white)
      add(leaf, green, white, 2, 12, -10, 3, 0.9)
      pen('M15 -11L31 -24', '#cdef8e', 2)
      break
    case 'berry':
      add(leaf, green, '', 0, -7, -6, -12, 1.1)
      add(leaf, '#bddc80', '', 0, 1, -10, -85, 0.9)
      for (const [x, y, v] of [
        [-18, 3, '#8289d8'],
        [18, 4, '#7470c8'],
        [0, 21, '#5059a7'],
      ]) {
        dot(x, y, 18, white)
        dot(x, y, 16, v)
        add('M0 -8L3 -3L9 -3L4 2L6 7L0 4L-7 8L-5 1L-9 -4L-3 -4Z', '#363467', '', 0, x + 3, y - 4)
        dot(x - 8, y - 6, 2, white)
      }
      break
    case 'sail':
      add('M-39 11L38 11L26 27L-25 27Z', gold)
      add('M-3 -39L-28 5L-3 5Z', white)
      add('M4 -29Q29 -10 31 5L4 5Z', '#b7e5e8')
      pen('M-40 30q11 -6 20 0t20 0t20 0t20 0', white, 4)
      dot(25, -24, 8, '#ff985f')
      break
    case 'letter':
      add('M-37 -21H37V29H-37Z', white, A, 3)
      pen('M-34 26L-9 4M34 26L9 4M-36 -19L0 12L36 -19', B, 2)
      add(heart, C, B, 3, 0, 1, 0, 0.52)
      glint(27, -30, 0.34)
      glint(38, -20, 0.18)
      break
    case 'mug':
      add('M-32 -5H19V11Q18 31 -8 31Q-31 28 -32 11Z', white)
      pen('M20 0Q42 -4 35 11Q32 18 18 17M-36 35H27', white, 5)
      pen('M-19 -13C-29 -26 -10 -27 -17 -39M-5 -13C-15 -23 7 -29 -1 -42M10 -14C3 -22 22 -28 14 -36', gold, 4)
      add(heart, B, '', 0, -7, 10, 0, 0.32)
      break
    case 'stars':
      pen('M-38 12L-17 -17L6 -5L23 -26L35 4L17 19', P, 2)
      for (const [x, y] of [
        [-38, 12],
        [-17, -17],
        [6, -5],
        [23, -26],
        [35, 4],
        [17, 19],
      ])
        dot(x, y, 3, white)
      glint(-12, 15, 0.7, gold)
      glint(24, -26, 0.39, white)
      glint(19, 27, 0.28, white)
      break
    case 'orbit':
      dot(-1, 0, 29, '#b8b7be')
      dot(-5, -4, 23, P)
      add('M-42 0C-42 -14 42 -14 42 0C42 13 -42 13 -42 0Z', '', B, 6, 0, 0, -21)
      add('M-42 0C-42 -14 42 -14 42 0C42 13 -42 13 -42 0Z', '', white, 2.5, 0, 0, -21)
      glint(29, -25, 0.4, gold)
      glint(-26, 27, 0.2, white)
      break
    case 'firework':
      for (let i = 0; i < 14; i++) {
        const long = i % 2
        add('M0 -8Q-5 -23 0 -30', '', long ? pink : gold, 4, -6, -2, (i * 360) / 14, long ? 0.79 : 1)
        add(circle(0, -38, 2.3), long ? gold : white, '', 0, -6, -2, (i * 360) / 14, long ? 0.8 : 1)
      }
      glint(27, 19, 0.52)
      glint(35, 7, 0.24, white)
      glint(-30, 29, 0.3)
      break
    case 'fortune':
      add('M0 -44L44 0L0 44L-44 0Z', '#b51220', P, 3)
      pen(
        'M-20 -13l4 4M-24 -5h12l-12 11m6 -4v13m1 -15l6 6M-5 -15h22M-3 -9h18v6H-3zM-6 2h24v14H-6zM6 3v13M-5 9h23',
        P,
        3.4,
      )
      dot(0, -29, 2)
      dot(0, 29, 2)
      break
    case 'lantern':
      pen('M0 -45V45M-6 32V41M6 32V41', gold, 3)
      add('M-12 -27Q-51 -8 -15 21H15Q51 -8 12 -27Z', '#d32924', gold, 3)
      pen('M-7 -24Q-21 -3 -7 17M7 -24Q21 -3 7 17M0 -25V17', P, 2.5)
      add('M-16 -34H16V-26H-16ZM-16 18H16V25H-16Z', gold)
      glint(-34, 19, 0.31, white)
      break
    case 'sakura':
      for (let i = 0; i < 5; i++) add(petal, i % 2 ? '#fff0ee' : '#ffb8c4', white, 2, 0, 0, 72 * i)
      for (let i = 0; i < 5; i++) add('M0 0L0 -17', '', B, 2, 0, 0, 72 * i + 7)
      dot(0, 0, 6, gold)
      break
    case 'dumpling':
      add('M-38 19Q-14 -40 0 -39Q14 -40 38 19Q37 35 0 37Q-37 35 -38 19Z', '#eff7c0', P, 3)
      add('M-28 -2Q-21 10 22 25L4 36Q-37 35 -37 18Z', '#629a51')
      add('M28 -2Q11 17 -30 30Q0 43 36 24L37 15Z', '#347048')
      pen('M-29 4L26 29M25 8L-19 27', gold, 3)
      dot(-9, -6, 2.3, B)
      dot(9, -6, 2.3, B)
      pen('M-3 -3q3 4 6 0', B, 2)
      break
    case 'love':
      add(heart, '#e891ba', P, 3, 6, 3, 12, 0.85)
      add(heart, '#fcbdc8', P, 3, -8, -4, -12, 0.8)
      pen('M-36 19Q2 40 37 -13', white, 3)
      glint(27, -24, 0.46, white)
      glint(-27, 27, 0.35, gold)
      break
    case 'moon':
      dot(-5, 0, 37, gold)
      dot(-16, -12, 6, '#efb758')
      dot(13, -16, 5, '#efb758')
      add(
        'M-34 34Q-31 17 -8 13Q-17 5 -10 -3Q-24 -23 -18 -25Q-13 -31 -4 -9Q-2 -29 3 -28Q11 -27 5 -7Q22 6 9 17Q28 22 25 34Z',
        white,
        B,
        2,
      )
      dot(4, 4, 2.4, B)
      dot(-24, 21, 6, white)
      glint(31, -19, 0.33, white)
      break
    case 'maple':
      add(
        'M0 28L-28 33L-21 21L-43 6L-32 4L-37 -13L-16 -5L-18 -26L-9 -21L0 -42L10 -21L19 -26L17 -5L37 -13L33 4L44 6L21 21L28 33Z',
        '#ffd375',
      )
      pen('M0 39V-20M0 18L-24 3M0 18L24 3', B, 3)
      break
    case 'pumpkin':
      pen('M-4 -18Q-9 -36 7 -41', green, 7)
      for (const x of [-14, 14, 0])
        add('M0 -27C-37 -30 -34 32 0 30C34 32 37 -30 0 -27Z', '#ff9e22', '#ba4f1a', 3, x, 4)
      add('M-22 4L-9 -10L-3 5ZM22 4L9 -10L3 5ZM-22 11L-9 16V12H-3V17L16 12Q0 34 -22 11Z', black)
      glint(31, -22, 0.3, white)
      break
    case 'snow':
      for (let i = 0; i < 6; i++)
        add('M0 0V-39M-12 -30L0 -19L12 -30M-6 -35L0 -29L6 -35', '', white, 4, 0, 0, i * 60)
      dot(0, 0, 8, gold)
      glint(32, -26, 0.19)
      glint(-36, 22, 0.21)
      break
  }
  return all
}
export function pin(theme) {
  return `<svg class="skinPin" aria-hidden="true" viewBox="-50 -50 100 100" stroke-linecap="round" stroke-linejoin="round">${decoration(
    theme,
  )
    .map(
      (o) =>
        `<path d="${o.d}" fill="${o.fill || 'none'}" stroke="${o.stroke || 'none'}" stroke-width="${o.width}" transform="translate(${o.x},${o.y}) rotate(${o.rotation}) scale(${o.size})"/>`,
    )
    .join('')}</svg>`
}
export function printPin(ctx, theme, size) {
  ctx.save()
  ctx.lineCap = ctx.lineJoin = 'round'
  ctx.scale(size / 100, size / 100)
  for (const p of decoration(theme)) {
    const outline = new Path2D(p.d)
    ctx.save()
    ctx.translate(p.x, p.y)
    ctx.rotate((p.rotation * Math.PI) / 180)
    ctx.scale(p.size, p.size)
    if (p.fill) {
      ctx.fillStyle = p.fill
      ctx.fill(outline)
    }
    if (p.stroke) {
      ctx.strokeStyle = p.stroke
      ctx.lineWidth = p.width
      ctx.stroke(outline)
    }
    ctx.restore()
  }
  ctx.restore()
}
