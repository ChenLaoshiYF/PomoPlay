import rain from '../../assets/sounds/rain.mp3'
import surf from '../../assets/sounds/surf.mp3'
import stream from '../../assets/sounds/stream.mp3'
import leaves from '../../assets/sounds/leaves.mp3'
import birds from '../../assets/sounds/birds.mp3'
import insects from '../../assets/sounds/insects.mp3'
import fire from '../../assets/sounds/fire.mp3'
import train from '../../assets/sounds/train.mp3'
import desk from '../../assets/sounds/desk.mp3'
import cafe from '../../assets/sounds/cafe.mp3'
import dawn from '../../assets/views/dawn.webp'
import bamboo from '../../assets/views/bamboo.webp'
import glow from '../../assets/views/glow.webp'
import camp from '../../assets/views/camp.webp'
import hearth from '../../assets/views/hearth.webp'
import field from '../../assets/views/field.webp'
export const tracks = [
  ['rain', '窗外雨声', rain],
  ['surf', '海浪', surf],
  ['stream', '山溪', stream],
  ['leaves', '林间风', leaves],
  ['birds', '清晨鸟鸣', birds],
  ['insects', '夏夜虫鸣', insects],
  ['fire', '柴火', fire],
  ['train', '夜车', train],
  ['desk', '轻敲键盘', desk],
  ['cafe', '倒茶声', cafe],
  ['white', '白噪音'],
  ['pink', '粉红噪音'],
  ['brown', '棕噪音'],
  ['blue', '蓝噪音'],
  ['fan', '风扇'],
  ['hush', '轻柔气流'],
].map(([id, name, src]) => ({ id, name, src }))
export const byId = Object.fromEntries(tracks.map((t) => [t.id, t]))
export const locations = [
  ['dawn', '晨雾雪山', dawn, 'mist', { birds: 0.55, stream: 0.32, leaves: 0.23 }, 0.616, 57],
  ['bamboo', '听雨竹庐', bamboo, 'rain', { rain: 0.78, stream: 0.24 }, 0.631, 32],
  ['glow', '海岸落日', glow, 'breeze', { surf: 0.91, leaves: 0.16 }, 0.605, 31],
  ['camp', '星河露营', camp, 'stars', { insects: 0.42, fire: 0.47, hush: 0.24 }, 0.599, 76],
  ['hearth', '雪夜木屋', hearth, 'snow', { fire: 0.78, leaves: 0.23, brown: 0.2 }, 0.561, 63],
  ['field', '山野花田', field, 'petals', { birds: 0.58, leaves: 0.52 }, 0.6, 41],
].map(([id, name, src, weather, mix, edge, x]) => ({ id, name, src, weather, mix, edge, x }))
export const swatches = [
  ['paper', '原色', 'radial-gradient(ellipse at 46% 34%,#fff6df,#ffdfc9)'],
  ['jade', '薄荷', 'radial-gradient(ellipse at 49% 34%,#ebffe4,#8bc4b3)'],
  ['violet', '芋泥', 'radial-gradient(ellipse at 49% 34%,#faf3ff,#c4b9e9)'],
  ['blush', '桃花', 'linear-gradient(147deg,#fff0e5,#f9cad0)'],
  ['harbor', '深海', 'radial-gradient(ellipse at 46% 24%,#376578,#11253e)'],
  ['carbon', '石墨', 'radial-gradient(ellipse at 50% 36%,#474957,#171a23)'],
].map(([id, name, fill]) => ({ id, name, fill, dark: ['carbon', 'harbor'].includes(id) }))
export const views = [...locations, ...swatches]
export const readyMixes = [
  ['林间小雨', 'bamboo', { rain: 0.78, birds: 0.31, leaves: 0.16 }],
  ['潮汐入梦', 'glow', { surf: 0.79, brown: 0.23 }],
  ['雪夜读书', 'hearth', { fire: 0.62, desk: 0.33, pink: 0.12 }],
  ['车窗细雨', 'bamboo', { train: 0.56, rain: 0.43 }],
  ['夜色微风', 'camp', { insects: 0.34, leaves: 0.32, fire: 0.43 }],
  ['安静书桌', 'dawn', { white: 0.34, fan: 0.5 }],
  ['雨天茶室', 'hearth', { cafe: 0.47, desk: 0.26, rain: 0.24 }],
  ['山间清早', 'field', { birds: 0.49, stream: 0.55, hush: 0.23 }],
].map(([name, scene, levels]) => ({ name, scene, levels }))
