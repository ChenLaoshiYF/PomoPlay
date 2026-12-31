// The clock enamel, printed ornament, planner ink and paper are a set.
// Values are literal swatches, so a backup can only select a known design.
const designs = [
  // title / motif / description / matching landscape / paper, tint, text, accent,
  // pressed, upper body, edge highlight, base, ornamental ink, metallic seam
  [
    '番茄奶油',
    'tomato',
    '初见 · 杏色手账',
    'dawn',
    'fbf8f1 efece3 382e27 b83d2b ffebdb cc211b fc3e2f bc2115 fff9ed 75271f',
  ],
  [
    '青柠薄荷',
    'lime',
    '清晨的薄荷苏打',
    'bamboo',
    'f4faf3 e2eee5 223c32 146452 d1edda 18816d 47aa83 12584f fcf7b2 e3bd71',
  ],
  [
    '蓝莓牛乳',
    'berry',
    '蓝莓果酱与牛奶',
    'violet',
    'f7f5ff ece8f7 3a3054 6542a1 e7ddfc 64419c 9672c7 463072 f8e7ff e3afd4',
  ],
  [
    '海盐汽水',
    'sail',
    '靠岸 · 帆影与白浪',
    'glow',
    'f3f9fc dfeff7 253849 136386 d5eaf7 126e98 41a5bf 0c4d79 eafffa e9d3a4',
  ],
  [
    '蜜桃来信',
    'letter',
    '小小的手写情书',
    'blush',
    'fff7f5 f6e6e5 452e34 a53754 f8dfe7 c43f61 f27987 9e214c fff0d7 f8c58c',
  ],
  [
    '拿铁时光',
    'mug',
    '午后的咖啡香',
    'hearth',
    'faf4e9 eee1d0 44312b 885027 f4dec6 89462d bc7746 4b3028 fde6b6 e9be7a',
  ],
  [
    '深夜航线',
    'stars',
    '夜间 · 满天星河',
    'camp',
    '151c2a 252f41 f4f5fb accafe 303f5e 253657 485b88 111d39 ffd68b d49659',
    true,
  ],
  [
    '黑曜石',
    'orbit',
    '夜间 · 银灰唱片',
    'carbon',
    '191a1c 2c2e33 f9f8f4 ffb98c 44342b 232428 60646d 141417 eee9d7 b7aea3',
    true,
  ],
  [
    '新年零点',
    'firework',
    '元旦 · 第一道烟火',
    'camp',
    '171f34 273450 fbf2de fbd28a 493b38 1b2553 374481 182344 ffd884 e4aa51',
    true,
  ],
  [
    '朱砂福至',
    'fortune',
    '春节 · 剪纸与鎏金',
    'hearth',
    'fff5df f4e6c9 4b2319 a02226 f8d4bb 9e0716 d12627 870c17 ffd37a e2a343',
  ],
  [
    '一盏上元',
    'lantern',
    '元宵 · 橙灯映纸',
    'glow',
    'fff6ed f9e5cf 512d1c a44210 ffdfb8 cb3a10 f27014 982a11 ffd780 f0ae41',
  ],
  [
    '樱花邮局',
    'sakura',
    '春日 · 风吹花信',
    'field',
    'fff8f9 f8e7ef 4b313e 9f345c f7dce9 b6426e ec78a0 8b3559 ffeaca e5b8a0',
  ],
  [
    '粽叶青青',
    'dumpling',
    '端午 · 竹叶清香',
    'bamboo',
    'f8faee e8edda 283b21 3f6b2a ddecc5 315f38 729947 184830 f9f2b5 d6a751',
  ],
  [
    '鹊桥星夜',
    'love',
    '七夕 · 银河相逢',
    'camp',
    '251c35 392c4d fbf3ff f8bce6 573c5a 632a76 994e9b 39204f ffcddd e1abee',
    true,
  ],
  [
    '玉兔望月',
    'moon',
    '中秋 · 月桂与玉兔',
    'camp',
    '192739 273f54 fff1d7 f6cf75 454342 124260 2a637e 0d304e ffdb83 eeb154',
    true,
  ],
  [
    '枫糖书签',
    'maple',
    '深秋 · 山间红叶',
    'glow',
    'fcf5e7 eee2ca 452a1b 9f3919 f5d9b7 993010 d36423 832110 ffd18b d7954e',
  ],
  [
    '南瓜夜游',
    'pumpkin',
    '万圣夜 · 微光南瓜',
    'hearth',
    '241d30 352b43 fff4eb ffb477 53382e bd3a05 f97b10 922706 3b1e30 a886e9',
    true,
  ],
  [
    '雪松铃铛',
    'snow',
    '圣诞 · 松针与初雪',
    'hearth',
    'f1f8f6 e3eee9 263832 116051 d2e9e0 0b5949 1d8675 0b3f3d fff4cf e2ad55',
  ],
]
export const skins = designs.map(([name, motif, story, scene, swatches, dark = false], id) => {
  const [paper, soft, ink, jam, wash, upper, glaze, base, print, rim] = swatches
    .split(' ')
    .map((v) => '#' + v)
  return {
    name,
    motif,
    story,
    scene,
    id,
    dark,
    limited: id >= 8,
    paper,
    soft,
    ink,
    jam,
    wash,
    upper,
    glaze,
    base,
    print,
    rim,
  }
})
export const themeAt = (n) => skins[n] || skins[0]
export const themeFor = (db, isNight) => (db.night && isNight && !themeAt(db.skin).dark ? 6 : db.skin)
