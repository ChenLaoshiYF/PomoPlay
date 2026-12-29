import { coil, ferrofluid } from './elastic.js'
import { rake } from './rake.js'
import { balance, cascade, doodle } from './gravity.js'
import { steamedGlass, globe } from './weather.js'
import { cloth } from './drape.js'
import { hourglass, sling, trampoline } from './rhythm.js'
import { soft } from './soft.js'
import { press, slicing } from './crush.js'
import { gridToy, spinner, cradle } from './mechanics.js'
import { pond, ink } from './fluids.js'
import { garden } from './turntable.js'
import { pottery, scrub, symmetry } from './craft.js'
import { switchboard, pins, zip, marbles } from './table.js'
import { gridGame, sortWater } from './puzzle.js'
import { soap, fireworks, breathe, sandfall, stars, rain } from './atmosphere.js'
import { fracture, shred, roller, cords } from './break.js'
import { tower, maze, knot, organizer } from './play.js'
const order =
  'cat press pop sandcut pond slime keys globe roll rake steam paw spinner slide cascade ferro pudding balance ink doodle coil carpet maze ice wrap pottery zip breath shell peg sym toast cloth'.split(
    ' ',
  )
const add = (id, name, cat, tint, hint, make, variants, dark = false) => ({
  id,
  name,
  cat,
  tint,
  hint,
  make,
  variants,
  dark,
})
export const toys = [
  add('ferro', '磁流体', '光影', '#bbd6d8', '按住牵引磁场，双指让尖峰分向两边', ferrofluid, [
    '曜石',
    '液态银',
    '极光',
  ]),
  add('coil', '彩虹弹簧', '机械', '#e6dfce', '拖动任意一圈，试试双指拉开再松手', coil, [
    '彩虹',
    '镀银',
    '橘糖',
  ]),
  add('rake', '枯山水沙庭', '手作', '#e2d5b9', '慢慢耙出沙纹，拖动石块留下印迹', rake, [
    '细齿',
    '宽齿',
    '抹平',
  ]),
  add('balance', '叠石平衡', '整理', '#ccd8ce', '托起一颗石头，轻轻放在另一颗上', balance, [
    '溪畔',
    '低重力',
    '九层石',
  ]),
  add('cascade', '百钉落珠', '机械', '#c3cdc9', '左右拖动落珠口，按住让彩珠连续落下', cascade, [
    '弹跳',
    '密林',
    '慢落',
  ]),
  add('doodle', '重力涂鸦', '手作', '#e9d9ca', '画出任意图形，松手看它坠落和碰撞', doodle, [
    '重力',
    '飘浮',
    '高弹',
  ]),
  add('steam', '雾窗涂鸦', '清洁', '#416980', '在雾气里写字或擦窗，试试切换风景', steamedGlass, [
    '水汽',
    '冰花',
    '皂沫',
  ]),
  add('globe', '摇摇水晶球', '自然', '#ccdfed', '点一下或左右摇晃，松手等它慢慢落下', globe, [
    '冬夜',
    '樱花',
    '珊瑚海',
  ]),
  add('glass', '流彩沙漏', '机械', '#cce3e0', '点一下翻面，沿圆周拖动改变倾角', hourglass, [
    '金沙',
    '碧海',
    '玫瑰',
  ]),
  add('sling', '桌面弹弓', '机械', '#f2dbb5', '向左下方拉，松手把对面的小球击落', sling, [
    '金字塔',
    '气球',
    '低重力',
  ]),
  add('jump', '蹦床弹球', '机械', '#d2e5e6', '拖住小球抛起，或下拉网面后松开', trampoline, [
    '单球',
    '四球',
    '九球',
  ]),
  add('cloth', '布料工坊', '手作', '#ebe3d8', '提起格子布，试试双手拉扯或划开布面', cloth, [
    '轻拽',
    '撕扯',
    '裁剪',
  ]),
  add('cat', '麻薯小猫', '揉捏', '#ffdfc2', '按住揉捏，向两侧拉开试试', soft('cat'), [
    '糯米',
    '果冻',
    '慢回弹',
  ]),
  add('pudding', '摇摇布丁', '揉捏', '#fce6ae', '从侧面推一推，松手看它晃动', soft('pudding'), [
    '焦糖',
    '莓果',
    '抹茶',
  ]),
  add('paw', '软软肉垫', '揉捏', '#ffd7db', '捏住肉垫轻轻拉伸', soft('paw'), ['奶油', '香芋', '黑糖']),
  add('slime', '星云软泥', '揉捏', '#e5dafa', '双指拉伸，按住揉开闪粉', soft('slime'), [
    '葡萄',
    '薄荷',
    '海盐',
  ]),
  add('shell', '脆皮蜡球', '揉捏', '#e9d8f8', '持续按压敲开外壳，再捏内芯', soft('shell'), [
    '桃心',
    '青提',
    '蓝莓',
  ]),
  add('toast', '慢弹吐司', '揉捏', '#f7dfbc', '压出指印，松手观察回弹', soft('toast'), [
    '松软',
    '可塑',
    '弹韧',
  ]),
  add('press', '液压粉碎机', '碾切', '#cdddda', '按住下压，或上下拖动控制压板', press, [
    '易拉罐',
    '晶簇',
    '弹力球',
  ]),
  add('sandcut', '切动力沙', '碾切', '#ece1f8', '按住连切，抬手停刀', slicing, ['紫莓', '落日', '青柠']),
  add('pop', '彩虹泡泡板', '按压', '#ffecd1', '按下或连续划过，按完自动翻面', gridToy('pop'), [
    '彩虹',
    '海岸',
    '暮色',
  ]),
  add('wrap', '气泡纸', '按压', '#d9eff8', '用手指划过，一口气捏破一排', gridToy('wrap'), [
    '标准',
    '密集',
    '大泡',
  ]),
  add('keys', '机械小键盘', '按压', '#d9e6dd', '敲击或划过键帽，试试记忆挑战', gridToy('keys'), [
    '复古',
    '紫罗兰',
    '记忆挑战',
  ]),
  add('spinner', '指尖陀螺', '机械', '#cdebe9', '绕着轴心拨动，按下刹车', spinner, ['三叶', '黄铜', '樱粉']),
  add('cradle', '牛顿摆', '机械', '#e7e1d6', '拉开最外面的摆球，松手传递动量', cradle, [
    '钢珠',
    '木纹',
    '琉璃',
  ]),
  add('pond', '涟漪鱼池', '自然', '#cfebe3', '点水泛起涟漪，指尖轻划水面', pond, ['锦鲤', '清泉', '夜雨']),
  add(
    'ink',
    '极光流墨',
    '自然',
    '#111327',
    '拖动注入彩墨，双手搅动涡流',
    ink,
    ['霓虹', '熔岩', '极光'],
    true,
  ),
  add('garden', '沙画转盘', '自然', '#e6dfd1', '按住在转盘上画沙纹，缓慢向外推画螺旋', garden, [
    '顺时针',
    '静止指画',
    '逆时针',
  ]),
  add('pottery', '旋转陶坊', '手作', '#f6e4ce', '沿瓶身上下拉坯，左右控制粗细', pottery, [
    '青釉',
    '陶土',
    '青花',
  ]),
  add('fog', '清窗挑战', '清洁', '#cbdfe8', '抹去玻璃上的雾气，看窗外风景', scrub('fog'), [
    '晴空',
    '日落',
    '月夜',
  ]),
  add('carpet', '洗地毯', '清洁', '#edd5b9', '推着海绵刷过污渍，还原花纹', scrub('carpet'), [
    '松蓝',
    '蔷薇',
    '草木',
  ]),
  add('roller', '滚筒上色', '手作', '#f0dacc', '拖动滚筒，给整幅风景上色', scrub('roller'), [
    '湖光',
    '晚霞',
    '月影',
  ]),
  add(
    'sym',
    '光绘万花筒',
    '手作',
    '#19152d',
    '拖动绘制对称光纹，抬手换色',
    symmetry,
    ['八瓣', '冰晶', '花火'],
    true,
  ),
  add('switch', '开关阵列', '机械', '#e3decb', '来回拨动翘板，点亮小灯', switchboard, [
    '米白',
    '玄黑',
    '薄荷',
  ]),
  add('pins', '针雕板', '按压', '#d1dbea', '按出立体轮廓，沿着轮廓涂画', pins, ['留痕', '回弹', '浮雕']),
  add('zip', '顺滑拉链', '机械', '#d5e3ec', '拉住金属拉片上下滑动', zip, ['牛仔', '皮革', '紫绒']),
  add('balls', '彩球池', '自然', '#f6e0bf', '快速划开小球，看它们互相碰撞', marbles('balls'), [
    '糖果',
    '低重力',
    '森系',
  ]),
  add('peg', '弹珠落雨', '机械', '#f5dcb8', '按住持续投珠，左右移动换落点', marbles('pegs'), [
    '彩虹',
    '粉紫',
    '森系',
  ]),
  add('mag', '磁力钢珠', '机械', '#ccdde0', '按住移动磁场，吸引或推开钢珠', marbles('magnet'), [
    '吸附',
    '排斥',
    '强磁',
  ]),
  add('pairs', '翻牌配对', '益智', '#ffe4cd', '依次翻开两张，找出相同图案', gridGame('pairs'), [
    '6 对',
    '8 对',
    '18 对',
  ]),
  add('slide', '数字滑块', '益智', '#f3e4cb', '点空格旁的数字，按从小到大排列', gridGame('slide'), [
    '三阶',
    '四阶',
    '五阶',
  ]),
  add(
    'lights',
    '熄灭星星',
    '益智',
    '#222a3d',
    '轻点切换自己和上下左右，熄灭所有星星',
    gridGame('lights'),
    ['三阶', '四阶', '五阶'],
    true,
  ),
  add(
    'wire',
    '旋转接线',
    '益智',
    '#192732',
    '旋转每格，接通左上角的光源',
    gridGame('wire'),
    ['三阶', '四阶', '五阶'],
    true,
  ),
  add('order', '顺序点点', '益智', '#e2edde', '从 1 开始依次点击，没有时间限制', gridGame('order'), [
    '16 格',
    '25 格',
    '36 格',
  ]),
  add('color', '渐变拼色', '整理', '#f0e0c8', '依次点两格交换颜色，四角固定', gridGame('color'), [
    '三阶',
    '四阶',
    '五阶',
  ]),
  add('pour', '分色实验室', '整理', '#d5e8ed', '点两支试管，把同色液体倒在一起', sortWater, [
    '三色',
    '五色',
    '七色',
  ]),
  add('soap', '吹泡泡', '自然', '#9fbdd8', '按住空白吹泡泡，点一下戳破', soap, ['漂浮', '轻盈', '易破']),
  add(
    'fire',
    '掌心烟花',
    '光影',
    '#12182c',
    '轻点绽放，按住连续发射',
    fireworks,
    ['流彩', '花瓣', '金雨'],
    true,
  ),
  add('breath', '呼吸花园', '自然', '#ddf1e6', '跟随花瓣自然呼吸，轻点暂停', breathe, [
    '舒缓',
    '匀速',
    '轻快',
  ]),
  add('sand', '彩砂漏斗', '手作', '#e6d3b7', '按住撒沙，松手再按换色', sandfall, ['堆沙', '漏斗', '挖沙']),
  add(
    'stars',
    '牵引星群',
    '光影',
    '#121a2e',
    '移动手指改变星群的引力场',
    stars,
    ['聚拢', '推开', '环流'],
    true,
  ),
  add('rain', '窗边雨滴', '自然', '#d8e2ea', '划动让雨滴相遇，汇成水珠滑落', rain, ['微雨', '霓虹', '夕照']),
  add('ice', '碎冰薄片', '碾切', '#daebf7', '在任意位置敲击，滑过碎片继续敲', fracture, [
    '冰蓝',
    '紫晶',
    '琥珀',
  ]),
  add('shred', '烦恼碎纸机', '碾切', '#e5d9da', '在纸上随手写画，点下方按钮粉碎', shred, [
    '米纸',
    '粉笺',
    '薄荷',
  ]),
  add('roll', '果粒碾压', '碾切', '#ebd4c8', '横向拖动滚轴，把果粒碾成汁', roller, [
    '葡萄',
    '小番茄',
    '青提',
  ]),
  add('bands', '切橡皮筋', '碾切', '#ede2cf', '横着划过橡皮筋，看断口收缩', cords, ['标准', '细密', '宽带']),
  add('tower', '积木叠高', '益智', '#d9e8e8', '对准下层积木，轻点放下', tower, ['慢速', '中速', '快速']),
  add('maze', '掌心迷宫', '益智', '#e8d5b8', '手指引导小球，从左上走到右下', maze, ['小径', '花园', '森林']),
  add('knot', '解开绳结', '益智', '#e2f1e6', '拖动圆点，把交叉的线分开', knot, ['五点', '七点', '十点']),
  add('tidy', '彩珠收纳', '整理', '#efe0ca', '把小珠子拖入同色收纳格', organizer, ['三格', '四格', '五格']),
].sort(
  (a, b) =>
    (order.includes(a.id) ? order.indexOf(a.id) : 99) - (order.includes(b.id) ? order.indexOf(b.id) : 99),
)
