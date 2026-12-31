import gesture from '../assets/gesture.mp3'
import squish from '../assets/squish.mp3'
import washing from '../assets/washing.mp3'
import grains from '../assets/textures.mp3'
import hardware from '../assets/press.mp3'
import { clamp, rand } from './common.js'
// Time regions below are auditioned takes from the project's own foley sessions.
// A few unpitched transients plus model-driven thumps make up a collision.
const banks = [grains, hardware, washing, squish, gesture]
export const regions = {
  silk: [
    4,
    'putty',
    115,
    [
      [0.62, 2.93, 1.17],
      [3.18, 4.52, 1.37],
      [5.87, 7.32, 1.6],
      [8.14, 9.32, 0.92],
    ],
    0.298,
  ],
  velvet: [
    4,
    'putty',
    185,
    [
      [13.52, 0.551, 0.76],
      [14.611, 0.54, 0.85],
      [16.061, 0.53, 0.93],
      [17.38, 0.584, 0.8],
      [19.057, 0.556, 0.73],
      [20.46, 0.602, 0.87],
      [21.95, 0.55, 0.84],
      [23.44, 0.54, 0.85],
      [25.11, 0.54, 0.89],
    ],
  ],
  jelly: [
    4,
    'putty',
    146,
    [
      [26.215, 0.78, 0.68],
      [27.817, 0.788, 0.67],
      [29.628, 0.933, 0.92],
      [31.212, 0.626, 0.88],
      [31.86, 0.574, 0.92],
      [33.51, 0.714, 0.84],
      [34.878, 0.94, 0.68],
      [36.787, 0.835, 0.74],
    ],
  ],
  snowShake: [
    4,
    'friction',
    123,
    [
      [39.75, 40.71, 0.86],
      [41.2, 42.33, 0.82],
      [42.83, 44.12, 0.77],
      [44.63, 45.67, 0.59],
      [46.59, 47.95, 0.54],
      [48.78, 49.94, 0.48],
    ],
    0.325,
  ],
  foamPress: [3, 'putty', 112, [[0.42, 5.08, 13]], 0.31],
  rubber: [
    3,
    'putty',
    158,
    [
      [5.58, 0.4, 10.3],
      [6.22, 0.4, 12.6],
      [7.42, 0.41, 11.2],
      [8.117, 0.39, 9.8],
      [9.25, 0.43, 11.1],
    ],
  ],
  poke: [
    3,
    'putty',
    95,
    [
      [10.886, 0.25, 1.11],
      [12.88, 0.31, 1.17],
      [14.67, 0.245, 0.98],
    ],
  ],
  pull: [3, 'putty', 122, [[16.15, 18.91, 30]], 0.315],
  release: [3, 'putty', 166, [[19.109, 0.218, 1.8]]],
  knead: [
    3,
    'putty',
    161,
    [
      [21.49, 0.39, 13.1],
      [22.026, 0.39, 11.4],
      [22.693, 0.46, 12.5],
      [23.192, 0.56, 11.9],
      [24, 0.53, 12.6],
      [25.111, 0.429, 16.5],
      [26.03, 0.48, 13],
    ],
  ],
  airPop: [
    3,
    'putty',
    99,
    [
      [27.052, 0.41, 5.7],
      [27.842, 0.29, 7.2],
      [29.55, 0.218, 1.9],
      [31.3, 0.438, 9.4],
    ],
  ],
  mist: [
    2,
    'water',
    187,
    [
      [0.127, 0.526, 8.42],
      [0.872, 0.536, 8.2],
      [1.724, 0.799, 7.9],
    ],
  ],
  scrub: [2, 'friction', 112, [[4.28, 7.981, 6.18]], 0.317],
  hose: [2, 'water', 112, [[9.015, 13.966, 2.07]], 0.322],
  wipe: [
    2,
    'friction',
    182,
    [
      [16.581, 0.381, 6.12],
      [16.934, 0.51, 9.03],
      [17.45, 0.498, 8.92],
    ],
  ],
  vacuum: [2, 'impact', 106, [[18.598, 21.894, 9.95]], 0.31],
  suds: [2, 'water', 105, [[23.86, 26.82, 5.72]], 0.284],
  cacao: [
    0,
    'crackle',
    89,
    [
      [1.021, 0.138, 0.76],
      [2.041, 0.147, 0.77],
      [3.04, 0.158, 0.86],
    ],
  ],
  sugar: [
    0,
    'crackle',
    112,
    [
      [4.206, 0.263, 0.93],
      [4.481, 0.274, 0.94],
      [5.627, 0.281, 0.72],
      [5.958, 0.371, 0.86],
    ],
  ],
  ice: [
    0,
    'crackle',
    185,
    [
      [4.203, 0.916, 0.98],
      [5.626, 1.097, 0.76],
    ],
  ],
  biscuit: [
    0,
    'crackle',
    154,
    [
      [8.625, 0.494, 2.52],
      [9.347, 0.699, 1.92],
      [10.021, 0.551, 1.72],
      [10.604, 0.648, 2.3],
    ],
  ],
  wax: [
    0,
    'crackle',
    169,
    [
      [13.292, 0.599, 6.1],
      [14.199, 0.612, 9.1],
      [15.25, 0.579, 12.3],
      [16.147, 0.621, 5.3],
      [16.922, 0.517, 8.1],
    ],
  ],
  foam: [
    0,
    'crackle',
    123,
    [
      [18.298, 0.413, 1.85],
      [18.81, 0.391, 2.13],
      [19.217, 0.432, 3.13],
      [20.104, 0.374, 4.1],
      [20.486, 0.386, 3.3],
      [20.995, 0.465, 3.81],
    ],
  ],
  string: [
    0,
    'putty',
    141,
    [
      [22.427, 0.328, 4.6],
      [22.832, 0.523, 3.82],
      [23.39, 0.638, 2.95],
      [24.645, 0.522, 4.66],
      [25.198, 0.526, 3.52],
      [25.738, 0.671, 3.63],
    ],
  ],
  motor: [1, 'impact', 102, [[1.54, 4.9, 2.3]], 0.312],
  buckle: [
    1,
    'impact',
    75,
    [
      [5.306, 0.382, 6.8],
      [6.166, 0.457, 7.41],
      [7.017, 0.49, 8.42],
      [7.775, 0.652, 3.5],
    ],
  ],
  shatter: [
    1,
    'impact',
    250,
    [
      [10.314, 0.953, 0.69],
      [10.329, 0.47, 0.76],
    ],
  ],
  tinkle: [
    1,
    'crackle',
    57,
    [
      [10.923, 0.332, 1.85],
      [11.306, 0.342, 2.39],
      [11.565, 0.421, 1.83],
      [11.905, 0.404, 1.93],
    ],
  ],
  timber: [
    1,
    'impact',
    119,
    [
      [15.134, 0.392, 0.66],
      [16.815, 0.436, 0.7],
    ],
  ],
  crumble: [
    1,
    'crackle',
    95,
    [
      [19.932, 22.11, 4.61],
      [23.03, 24.26, 3.1],
    ],
    0.26,
  ],
  crunch: [
    1,
    'crackle',
    147,
    [
      [21.26, 0.543, 3.54],
      [22.193, 0.805, 2.18],
      [23.026, 0.451, 3.95],
    ],
  ],
  latch: [
    1,
    'impact',
    95,
    [
      [25.043, 0.484, 5.2],
      [26.17, 0.365, 6.2],
      [26.838, 0.324, 6.14],
    ],
  ],
}
export class Foley {
  constructor(bus) {
    this.bus = bus
    this.cache = []
    this.pending = []
    this.previous = {}
  }
  prepare(index) {
    if (this.cache[index] || this.pending[index]) return
    if (POMO_STREAM) {
      this.pending[index] = true
      decodeWebSample(this.bus.ctx, banks[index])
        .then(
          (clip) => {
            this.cache[index] = clip
          },
          () => {},
        )
        .finally(() => {
          this.pending[index] = false
        })
      return
    }
    const data = Uint8Array.from(atob(banks[index].split(',')[1]), (q) => q.charCodeAt(0))
    this.pending[index] = true
    this.bus.ctx.decodeAudioData(
      data.buffer,
      (clip) => {
        this.cache[index] = clip
        this.pending[index] = false
      },
      () => {
        this.pending[index] = false
      },
    )
  }
  play(id, x, v, r) {
    const [index, channel, interval, list, grain] = regions[id]
    const a = this.bus.ctx,
      now = performance.now()
    if (now - (this.bus.last[id] ?? -1e5) < interval) return
    this.bus.last[id] = now
    const buffer = this.cache[index]
    if (!buffer) {
      this.prepare(index)
      return
    }
    let n = Math.floor(list.length * Math.random())
    if (n === this.previous[id] && list.length > 1) n = (n + 1) % list.length
    this.previous[id] = n
    const [lo, d, level] = list[n],
      rate = clamp(rand(0.96, 1.046) * r, 0.48, 1.65)
    const seconds = grain || d / rate
    const start = grain ? rand(lo, d - grain * rate) : lo
    const pan = a.createStereoPanner?.(),
      gain = a.createGain(),
      src = a.createBufferSource()
    if (pan) {
      pan.pan.value = clamp(x * 0.756, -1, 1)
      gain.connect(pan).connect(this.bus.master)
    } else gain.connect(this.bus.master)
    src.buffer = buffer
    src.playbackRate.value = rate
    const strength = level * clamp(v, 0, 1.27)
    const t = a.currentTime
    if (grain || r < 0.92) {
      const low = a.createBiquadFilter()
      low.type = 'lowpass'
      low.Q.value = 0.4
      const cutoff =
        id === 'motor' ? 1130 : channel === 'putty' ? 8670 : channel === 'friction' ? 11600 : 15200
      low.frequency.value = clamp(cutoff * r * r, 490, 18400)
      src.connect(low).connect(gain)
    } else src.connect(gain)
    const g = gain.gain
    g.setValueAtTime(0, t)
    g.linearRampToValueAtTime(strength, t + (grain ? 0.098 : 0.006))
    g.setValueAtTime(strength, t + seconds * (grain ? 0.49 : 0.68))
    g.linearRampToValueAtTime(0, t + seconds)
    src.start(t, start, seconds * rate)
  }
}
