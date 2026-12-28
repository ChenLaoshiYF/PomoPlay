import { T, group, box, cyl, ball, skin, steel, mesh, cord, V, ring, flat, dispose } from '../graphics.js'
import { clamp, tau } from '../common.js'
export const actions = [
  ['auto', '揉捏', '轻点试硬度，按住压陷，拖动揉开'],
  ['peel', '剥壳', '夹住一小片外壳，慢慢揭下来，放到桌面'],
  ['hammer', '敲碎', '轻敲留裂纹，长按连续敲，碎壳还能继续碾细'],
  ['squeeze', '对捏', '单指控制两侧向内挤，也可以双指合拢'],
  ['stretch', '拉伸', '捏住一角向外拉长，松手观察回缩'],
  ['palm', '掌压', '用整块掌面压扁，拖动把泥推向一侧'],
  ['knife', '切开', '沿切线划开，刀刃把两边推开，揭开看夹心'],
  ['fold', '翻叠', '从边缘向中心推，用铲子把泥翻过来'],
  ['whisk', '旋拌', '长按搅拌，左右拖动改变旋转方向'],
  ['rolling', '擀平', '拖动擀面杖，来回压薄泥层'],
  ['comb', '梳齿', '四根齿针排开，慢慢划出沟槽'],
  ['air', '吹泡', '按住吹出薄膜，松手留泡，轻触戳破'],
  ['inject', '注心', '把针尖伸进泥里，持续添加有色软芯'],
  ['paint', '滴色', '按住滴入染料，拖动上色，再换旋拌混色'],
  ['sprinkle', '撒料', '按住撒下配料，换揉捏把它们压进泥里'],
  ['sweep', '刮拢', '贴桌拖动刮板，把散开的泥和颗粒收回'],
  ['view', '转台', '左右拖动旋转，向上或向下调整俯视角度'],
]
export const toolLabels = Object.fromEntries(actions.map((a) => [a[0], a[1]]))
function model(root, name, ink) {
  const g = group(root)
  const wood = skin('#a46035', { pattern: 5, accent: '#f0c17d', gloss: 0.31 })
  const dark = skin('#4e2820', { pattern: 5, accent: '#90513b', gloss: 0.17 })
  const silver = steel('#e1e2df'),
    gold = steel('#efb266'),
    steelDark = steel('#878688')
  const tip = skin('#f0c2af', { gloss: 0.19, grain: 0.41, gel: 0.21 })
  const gel = skin(ink, { gloss: 0.84, gel: 0.62 })
  if (name === 'hammer') {
    const head = group(g)
    const cap = cyl(head, 0.126, 0.382, silver, 0, 0, 0.211, 36)
    cap.rotation.x = Math.PI / 2
    for (let i = 0; i < 2; i++) {
      cyl(head, 0.145, 0.085, steelDark, 0, 0, 0.05 + i * 0.332).rotation.x = Math.PI / 2
      cyl(head, 0.142, 0.033, silver, 0, 0, 0.111 + i * 0.214).rotation.x = Math.PI / 2
    }
    cyl(g, 0.067, 0.55, wood, 0, -0.33, 0.211)
    cyl(g, 0.085, 0.474, dark, 0, -0.794, 0.211, 40, 0.069)
    cyl(g, 0.081, 0.044, gold, 0, -0.583, 0.211)
    ball(g, 0.085, 0.079, 0.085, dark, 0, -1.026, 0.211, 20)
    g.rotation.z = 0.65
  } else if (name === 'knife') {
    const blade = group(g)
    const f = new T.Shape()
    f.moveTo(-0.44, 0)
    f.lineTo(0.31, 0)
    f.quadraticCurveTo(0.505, 0.031, 0.565, 0.272)
    f.lineTo(-0.44, 0.299)
    const b = mesh(
      blade,
      new T.ExtrudeGeometry(f, { depth: 0.021, bevelSize: 0.009, bevelThickness: 0.007, bevelSegments: 3 }),
      silver,
    )
    b.rotation.x = Math.PI / 2
    b.rotation.y = 0.015
    box(blade, 0.777, 0.044, 0.038, 0.013, steelDark, -0.055, 0.005, 0.026)
    box(blade, 0.067, 0.102, 0.221, 0.022, gold, -0.437, 0, 0.223)
    box(blade, 0.606, 0.119, 0.165, 0.045, dark, -0.761, 0, 0.244, 5)
    for (let k = 0; k < 3; k++) ball(blade, 0.019, 0.019, 0.018, gold, -0.599 - 0.154 * k, 0.004, 0.326, 12)
    blade.rotation.x = -0.41
  } else if (name === 'peel') {
    g.rotation.z = 0.69
    for (let s of [-1, 1]) {
      const arm = group(g, 0.033 * s, 0, 0.02)
      arm.rotation.y = -s * 0.047
      cord(
        arm,
        [
          [0, 0, 0],
          [s * 0.017, -0.038, 0.184],
          [s * 0.053, -0.353, 0.559],
          [s * 0.03, -0.651, 0.879],
        ],
        0.023,
        silver,
      )
      box(arm, 0.038, 0.062, 0.169, 0.011, gold, s * 0.004, -0.01, 0.096).rotation.x = 0.158
      const grip = box(arm, 0.061, 0.059, 0.34, 0.021, steelDark, s * 0.054, -0.473, 0.69)
      grip.rotation.x = 0.72
    }
  } else if (name === 'rolling') {
    cyl(g, 0.147, 1.16, wood, 0, 0, 0.153, 56).rotation.z = Math.PI / 2
    for (let s of [-1, 1]) {
      cyl(g, 0.114, 0.061, gold, s * 0.594, 0, 0.153).rotation.z = Math.PI / 2
      cyl(g, 0.053, 0.129, silver, s * 0.666, 0, 0.153).rotation.z = Math.PI / 2
      box(g, 0.332, 0.152, 0.149, 0.072, dark, s * 0.865, 0, 0.153, 6)
      cyl(g, 0.077, 0.049, gold, s * 0.747, 0, 0.153).rotation.z = Math.PI / 2
    }
  } else if (name === 'fold' || name === 'sweep') {
    const mat = name === 'fold' ? silver : skin('#f6e5ca')
    box(g, 0.496, 0.842, 0.028, 0.012, mat, -0.124, 0, 0.019, 3).rotation.y = 0.162
    box(g, 0.107, 0.856, 0.154, 0.038, name === 'fold' ? dark : wood, -0.355, 0, 0.098)
    if (name === 'fold') {
      box(g, 0.509, 0.087, 0.084, 0.032, silver, -0.577, 0, 0.196).rotation.y = 0.461
      box(g, 0.418, 0.16, 0.139, 0.062, dark, -0.911, 0, 0.366).rotation.y = 0.451
    }
  } else if (name === 'comb') {
    for (let k = 0; k < 4; k++) {
      const x = (k - 1.5) * 0.159
      cyl(g, 0.024, 0.54, silver, x, 0, 0.27, 18, 0.031).rotation.x = Math.PI / 2
      ball(g, 0.023, 0.023, 0.024, steelDark, x, 0, 0.031, 12)
    }
    box(g, 0.748, 0.142, 0.222, 0.038, wood, 0, 0, 0.582)
    box(g, 0.576, 0.15, 0.018, 0.009, gold, 0, 0, 0.595)
  } else if (name === 'whisk') {
    for (let j = 0; j < 5; j++) {
      const y = group(g)
      y.rotation.z = (tau * j) / 5
      cord(
        y,
        [
          [0, 0, 0.46],
          [0.173, 0, 0.18],
          [0, 0, 0.005],
          [-0.173, 0, 0.18],
          [0, 0, 0.46],
        ],
        0.0095,
        silver,
        28,
      )
    }
    cyl(g, 0.051, 0.478, wood, 0, 0, 0.666, 28).rotation.x = Math.PI / 2
    cyl(g, 0.058, 0.048, gold, 0, 0, 0.469).rotation.x = Math.PI / 2
  } else if (name === 'inject' || name === 'paint') {
    g.rotation.x = 0.495
    g.rotation.y = 0.44
    const thin = name === 'inject'
    cyl(g, 0.019, 0.29, silver, 0, 0, 0.145, 18).rotation.x = Math.PI / 2
    cyl(g, 0.045, 0.122, gold, 0, 0, 0.286, 30, 0.019).rotation.x = Math.PI / 2
    cyl(g, 0.068, 0.443, gel, 0, 0, 0.555, 36).rotation.x = Math.PI / 2
    const glass = new T.MeshStandardMaterial({
      color: '#f4fdfe',
      transparent: true,
      opacity: 0.32,
      roughness: 0.08,
      depthWrite: false,
    })
    cyl(g, 0.08, 0.482, glass, 0, 0, 0.558, 36).rotation.x = Math.PI / 2
    for (let k = 0; k < 6; k++)
      box(g, k % 2 ? 0.034 : 0.067, 0.012, 0.011, 0.002, flat('#fefdf9'), -0.022, -0.071, 0.386 + k * 0.063)
    if (thin) {
      cyl(g, 0.109, 0.027, silver, 0, 0, 0.814).rotation.x = Math.PI / 2
      cyl(g, 0.044, 0.223, silver, 0, 0, 0.926).rotation.x = Math.PI / 2
      cyl(g, 0.084, 0.041, gold, 0, 0, 1.037).rotation.x = Math.PI / 2
    } else ball(g, 0.086, 0.086, 0.169, skin('#5c3430'), 0, 0, 0.91)
  } else if (name === 'palm') {
    cyl(g, 0.344, 0.093, wood, 0, 0, 0.059, 60).rotation.x = Math.PI / 2
    cyl(g, 0.297, 0.028, gold, 0, 0, 0.111).rotation.x = Math.PI / 2
    ball(g, 0.161, 0.161, 0.116, dark, 0, 0, 0.217, 32)
  } else {
    const point = group(g)
    point.rotation.z = 0.42
    const mat = new T.MeshBasicMaterial({
      color: 0xfffaf2,
      transparent: true,
      opacity: 0.77,
      depthWrite: false,
    })
    ring(point, 0.095, 0.0064, mat, 0, 0, 0.008, 42)
  }
  return g
}
export class Toolkit {
  constructor(e, mat) {
    this.e = e
    this.mat = mat
    this.tools = new Map()
  }
  pick(name, ink) {
    if (this.tool !== name || this.ink !== ink) {
      for (const q of this.tools.values()) dispose(q.wrap)
      this.tools.clear()
      this.ink = ink
      this.tool = name
    }
  }
  locate(slot, p, angle = 0, lean = 0, raise = 0) {
    if (['air', 'view', 'sprinkle'].includes(this.tool)) return
    if (!this.tools.has(slot)) {
      const wrap = group(this.mat),
        tool = model(wrap, this.tool, this.ink)
      this.tools.set(slot, { wrap, tool })
    }
    const { wrap, tool } = this.tools.get(slot)
    wrap.visible = true
    wrap.position.copy(p)
    wrap.position.z += raise
    wrap.rotation.z = angle
    if (this.tool === 'hammer') wrap.rotation.x = lean
    if (this.tool === 'rolling') tool.rotation.x = lean
    if (this.tool === 'rolling') tool.position.set(0, 0.153 * Math.sin(lean), 0.153 * (1 - Math.cos(lean)))
  }
  hide() {
    for (const q of this.tools.values()) q.wrap.visible = false
  }
}
