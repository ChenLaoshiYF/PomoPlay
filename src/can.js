import { T, skin, mesh, group, cyl, ring, steel } from './graphics.js'
import { surface, seeded, tau, clamp } from './common.js'

// The ink belongs to the sheet, including after a fold hides half a letter.
function lacquer() {
  const w = 1536,
    h = 704,
    c = surface(w, h),
    random = seeded(90211)
  c.fillStyle = '#cf202c'
  c.fillRect(0, 0, w, h)
  const stripe = (y, depth, amp, phase, col) => {
    c.fillStyle = col
    c.beginPath()
    for (let j = 0; j <= w; j += 4) {
      const v = y + amp * Math.sin((j / w) * tau * 2 + phase)
      if (!j) c.moveTo(j, v)
      else c.lineTo(j, v)
    }
    for (let j = w; j >= 0; j -= 4) c.lineTo(j, y + depth + amp * Math.sin((j / w) * tau * 2 + phase))
    c.closePath()
    c.fill()
  }
  stripe(47, 17, 31, 0.46, '#ff8737')
  stripe(543, 158, 40, 1.4, '#ed4c26')
  stripe(536, 31, 42, 1.4, '#ffd987')
  stripe(515, 6, 42, 1.42, '#fff3d7')
  for (let j = 0; j < 126; j++) {
    const x = random() * w,
      y = random() * h
    if (Math.abs(x - 768) < 216 && Math.abs(y - 330) < 238) continue
    c.strokeStyle = 'rgba(255,247,191,.51)'
    c.lineWidth = 1.1 + random() * 3.3
    c.beginPath()
    c.arc(x, y, 1.4 + random() ** 2 * 15, 0, tau)
    c.stroke()
  }
  c.textAlign = 'center'
  c.fillStyle = '#fff4c3'
  c.font = 'bold 30px Arial'
  c.fillText('P O M O    •    S O D A', 768, 164)
  c.save()
  c.translate(768, 335)
  c.rotate(-0.134)
  c.transform(0.85, 0, -0.14, 1.11, 0, 0)
  c.font = 'italic 1000 221px Arial Black, Arial'
  c.lineWidth = 10
  c.strokeStyle = '#99202a'
  c.strokeText('POP', -1, 61, 461)
  c.fillStyle = '#8f2020'
  c.fillText('POP', -2, 61, 461)
  c.strokeStyle = '#fff2cd'
  c.strokeText('POP', 0, 51, 461)
  c.fillStyle = '#fff4de'
  c.fillText('POP', 0, 51, 461)
  c.restore()
  c.font = '800 29px Arial'
  c.fillStyle = '#fff4ce'
  c.fillText('S P A R K L I N G', 768, 473)
  c.font = '700 24px Arial'
  c.fillText('330 mL', 768, 654)
  c.fillRect(142, 268, 221, 151)
  c.fillStyle = '#661f1f'
  for (let x = 155; x < 354; x += 4 + random() * 5) c.fillRect(x, 282, 1 + random() * 3, 116)
  const map = new T.CanvasTexture(c.canvas)
  map.wrapS = T.RepeatWrapping
  map.anisotropy = 4
  return map
}
const count = 6,
  order = [4, 5, 3, 2, 1, 0],
  length = 1.208,
  maxCompression = 1.145
const triangle = (x) => 1 - 4 * Math.abs(x - Math.round(x))
export class BucklingSheet {
  constructor(radial = 120, axial = 108) {
    this.radial = radial
    this.axial = axial
    this.vertices = new Float32Array((radial + 1) * (axial + 1) * 3)
    this.dents = new Float32Array(this.vertices.length / 3)
    this.columns = []
    for (let j = 0; j <= radial; j++) {
      const theta = (j * tau) / radial,
        x = Math.sin(theta),
        z = Math.cos(theta)
      const edges = [0]
      // Small imperfections of an open, thin-walled aluminium container.
      for (let i = 1; i < count; i++) {
        const v = 0.14 * Math.sin(3 * theta + 2.3 * i) + 0.09 * triangle((theta * 4 + i * 2.5) / tau)
        edges.push((i + v) / count)
      }
      edges.push(1)
      const rows = []
      for (let k = 0; k <= axial; k++) {
        const t = k / axial
        let i = 0
        while (i < count - 1 && edges[i + 1] < t) i++
        const u = (t - edges[i]) / (edges[i + 1] - edges[i])
        // Offset the crests on successive bands. The closest inward crease
        // makes a diamond with the two adjacent peaks, rather than a full ring.
        const lobe = (theta * 6) / tau + i * 0.5 + 0.048 * Math.sin(theta * 3 + i * 0.91) + 0.12 * t
        const hinge = 0.5 + 0.146 * Math.sin(5 * theta + 2 * i)
        const ridge = u < hinge ? u / hinge : (1 - u) / (1 - hinge)
        const wave = triangle(lobe + 0.22 * (u - 0.5))
        const diamond = Math.max(0, ridge - 0.5 * (1 - wave))
        const shape =
          0.41 * ridge -
          0.077 * wave * Math.sin(Math.PI * u) -
          1.53 * diamond +
          0.174 * (1 + wave) * Math.sin(Math.PI * 2 * u)
        const warp = 0.7 * Math.sin(theta * 3 + t * 13) + 0.3 * Math.sin(theta * 6 - t * 7)
        rows.push({ u, i, t, shape, warp, ridge, lean: Math.sin(Math.PI * t) })
      }
      this.columns.push({ x, z, edges, rows, reduced: new Float32Array(count), low: new Float32Array(count) })
    }
  }
  update(d) {
    d = clamp(d, 0, maxCompression)
    const remaining = length - d
    for (let j = 0; j <= this.radial; j++) {
      const { x, z, edges, rows, reduced, low } = this.columns[j]
      let compression = d
      for (const i of order) {
        const segment = (edges[i + 1] - edges[i]) * length
        const amount = Math.min((segment * maxCompression) / length, Math.max(0, compression))
        compression -= amount
        reduced[i] = amount * 0.824 + segment * (d / length) * 0.176
      }
      let base = -remaining / 2
      for (let i = 0; i < count; i++) {
        low[i] = base
        base += length * (edges[i + 1] - edges[i]) - reduced[i]
      }
      for (let k = 0; k <= this.axial; k++) {
        const { u, i, t, shape, warp, ridge, lean } = rows[k]
        const h = length * (edges[i + 1] - edges[i])
        const rate = clamp(reduced[i] / h)
        const fold = Math.sqrt(Math.max(0, 2 * rate - rate * rate))
        const buckle = 0.84 * fold + 0.16 * rate
        const wrinkle = Math.min(d * 5.7, 1) * lean
        const adjacent = (i > 0 ? reduced[i - 1] * (1 - u) : 0) + (i < count - 1 ? reduced[i + 1] * u : 0)
        const r = 0.425 + buckle * h * 0.623 * shape + 0.014 * wrinkle * warp + 0.124 * adjacent * lean
        const id = (this.axial - k) * (this.radial + 1) + j
        const angle = buckle * 0.043 * ridge * warp
        const yy = low[i] + (h - reduced[i]) * clamp(u + 0.241 * rate * ridge * warp)
        this.vertices[3 * id] = x * r + 0.057 * d * lean + 0.011 * wrinkle * warp + z * angle
        this.vertices[3 * id + 1] = yy
        this.vertices[3 * id + 2] = z * r + 0.017 * wrinkle * warp - x * angle
        this.dents[id] = clamp(buckle * (1 - ridge) * 0.84 + 0.07 * wrinkle)
      }
    }
    return remaining
  }
}
export function soda(root) {
  const g = group(root)
  const Al = steel('#dddde2'),
    rim = skin('#ebeced', { metal: 0.96, gloss: 0.71, grain: 0.097 })
  const mat = skin('#d62f31', { gloss: 0.517, metal: 0.087, grain: 0.075, accent: '#ffe6be', pattern: 6 })
  mat.uniforms.enamel = { value: lacquer() }
  mat.defines = { PRINTED_CAN: 1 }
  const sheet = new BucklingSheet()
  const geom = new T.CylinderGeometry(0.425, 0.425, length, sheet.radial, sheet.axial, true)
  const can = mesh(g, geom, mat, 0, 0.708, 0)
  geom.setAttribute('rest', geom.attributes.position.clone())
  const xyz = new T.BufferAttribute(sheet.vertices, 3).setUsage(T.DynamicDrawUsage)
  const dents = new T.BufferAttribute(sheet.dents, 1).setUsage(T.DynamicDrawUsage)
  geom.setAttribute('position', xyz)
  geom.setAttribute('pinch', dents)
  const head = group(g, 0, 1.313)
  const roll = (p, r, h, t) => {
    const o = ring(p, r, t, rim, 0, h, 0, 96)
    o.rotation.x = Math.PI / 2
    return o
  }
  cyl(head, 0.425, 0.078, Al, 0, 0.035, 0, 96, 0.373)
  roll(head, 0.416, 0.012, 0.006)
  roll(head, 0.383, 0.063, 0.008)
  roll(head, 0.377, 0.084, 0.018)
  cyl(head, 0.377, 0.019, Al, 0, 0.069, 0, 96)
  roll(head, 0.324, 0.081, 0.004)
  const tab = roll(head, 0.071, 0.091, 0.011)
  tab.scale.y = 1.49
  tab.position.z = 0.043
  cyl(head, 0.026, 0.018, rim, 0, 0.084, -0.051, 32)
  cyl(g, 0.373, 0.112, Al, 0, 0.061, 0, 96, 0.425)
  roll(g, 0.377, 0.02, 0.019)
  roll(g, 0.417, 0.101, 0.007)
  const n = geom.attributes.normal
  return {
    h: 1.415,
    apply(d) {
      const available = sheet.update(d)
      can.position.y = 0.104 + available * 0.5
      head.position.y = 1.313 - d
      xyz.needsUpdate = dents.needsUpdate = true
      geom.computeVertexNormals()
      // Arc endpoints are duplicated for UVs, but share a normal.
      for (let k = 0; k <= sheet.axial; k++) {
        const left = k * (sheet.radial + 1),
          right = left + sheet.radial
        const x = n.getX(left) + n.getX(right),
          y = n.getY(left) + n.getY(right),
          z = n.getZ(left) + n.getZ(right)
        const inv = 1 / (Math.hypot(x, y, z) || 1)
        n.setXYZ(left, x * inv, y * inv, z * inv)
        n.setXYZ(right, x * inv, y * inv, z * inv)
      }
    },
  }
}
