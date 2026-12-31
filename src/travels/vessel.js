import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { T, mesh, skin, group, cyl, ring, ball, V, color, flat, canvasMat } from '../graphics.js'
import { clamp, tau, surface, seeded } from '../common.js'
import { themeAt } from '../skins.js'
import { printPin } from '../enamel.js'

// A thin hand-blown wall. Interior geometry is drawn before the transparent
// casing. Use environment highlights and a Fresnel rim, leaving the centre open.
export function crystal(tint = '#bce7fc', density = 1) {
  return new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: T.FrontSide,
    uniforms: { tint: { value: color(tint) }, density: { value: density } },
    vertexShader: `varying vec3 n;varying vec3 gaze;
    void main(){
     vec4 p=modelViewMatrix*vec4(position,1.);
     n=normalMatrix*normal;
     gaze=-p.xyz;
     gl_Position=projectionMatrix*p;
    }`,
    fragmentShader: `uniform vec3 tint;uniform float density;
   varying vec3 n;varying vec3 gaze;
   void main(){
     vec3 v=normalize(gaze);
     vec3 N=normalize(n);
     float f=pow(1.-clamp(dot(v,N),.0,1.),3.);
     vec3 r=reflect(-v,N);
     vec2 q=vec2(r.x+.76-r.y*.13,r.y-.43);
     float panel=(1.-smoothstep(.15,.22,abs(q.x)))*(1.-smoothstep(.21,.43,abs(q.y)));
     panel*=.33+.67*smoothstep(.009,.021,min(abs(q.x-.02),abs(q.y+.13)));
     float pen=pow(max(0.,dot(r,normalize(vec3(.89,.06,.31)))),38.)*.54;
     float floorLight=smoothstep(.69,.999,-r.y);
     vec3 rgb=mix(tint,vec3(1.),clamp(.14+panel+.7*f+pen,.0,1.));
     rgb=mix(rgb,vec3(1.,.89,.73),floorLight*.49);
     gl_FragColor=vec4(rgb,clamp(density*(.044+.81*f+.13*floorLight+.36*panel+pen),.0,.91));
   }`,
  })
}
export function lathe(holder, pairs, material, n = 64) {
  const geo = new T.LatheGeometry(
    pairs.map(([x, y]) => new T.Vector2(x, y)),
    n,
  )
  return mesh(holder, geo, material)
}
export function brass(c = '#dbac58') {
  return skin(c, { metal: 0.73, gloss: 0.54, grain: 0.19 })
}
export function hoop(p, r, y, t, m) {
  const o = ring(p, r, t, m, 0, y)
  o.rotation.x = Math.PI / 2
  return o
}
export function link(p, a, b, r, m, n = 14) {
  const v = V(...b).sub(V(...a)),
    center = V(...a).addScaledVector(v, 0.5)
  const o = cyl(p, r, v.length(), m, ...center.toArray(), n)
  o.quaternion.setFromUnitVectors(V(0, 1, 0), v.normalize())
  return o
}
export function base(holder, e, r, y) {
  const body = skin('#8b3521', { metal: 0.28, gloss: 0.48, grain: 0.26 }),
    trim = brass(),
    dark = skin('#342323', { grain: 0.33 })
  const b = group(holder, 0, y)
  lathe(
    b,
    [
      [0, -0.097],
      [r - 0.058, -0.097],
      [r - 0.003, -0.084],
      [r + 0.009, -0.048],
      [r - 0.01, -0.034],
      [r - 0.042, -0.029],
      [r - 0.048, 0.015],
      [r - 0.036, 0.045],
      [r - 0.009, 0.059],
      [r, 0.079],
      [r - 0.014, 0.093],
      [0, 0.093],
    ],
    body,
    96,
  )
  hoop(b, r - 0.006, -0.04, 0.012, trim)
  hoop(b, r - 0.013, 0.073, 0.016, trim)
  hoop(b, r - 0.053, -0.094, 0.014, dark)
  const paint = surface(256, 256),
    sign = canvasMat(paint)
  const face = mesh(b, new T.PlaneGeometry(0.158, 0.158), sign, 0, 0, r + 0.029)
  face.renderOrder = 2
  ball(b, 0.095, 0.093, 0.031, trim, 0, 0, r - 0.002, 24)
  const scale = group(holder, 0, y + 0.105, 0)
  const dots = new T.InstancedMesh(new T.SphereGeometry(0.018, 9, 6), flat('#ffffff'), 25)
  const unit = new T.Object3D()
  for (let i = 0; i < 25; i++) {
    const a = (i / 24 - 0.5) * Math.PI * 0.91
    unit.position.set(Math.sin(a) * (r - 0.04), 0, Math.cos(a) * (r - 0.04))
    unit.scale.set(1, 0.53, 1)
    if (i % 6 === 0) unit.scale.multiplyScalar(1.35)
    unit.updateMatrix()
    dots.setMatrixAt(i, unit.matrix)
  }
  scale.add(dots)
  dots.geometry.addEventListener('dispose', () => dots.dispose())
  let last, step
  return (fraction) => {
    const t = themeAt(e.skin)
    if (last !== t.id) {
      last = t.id
      body.uniforms.paint.value.copy(color(t.upper))
      body.uniforms.accent.value.copy(color(t.base))
      trim.uniforms.paint.value.copy(color(t.rim))
      paint.setTransform(1, 0, 0, 1, 128, 128)
      paint.clearRect(-128, -128, 256, 256)
      paint.beginPath()
      paint.arc(0, 0, 126, 0, tau)
      paint.fillStyle = t.upper
      paint.fill()
      printPin(paint, t, 260)
      sign.map.needsUpdate = true
      step = -1
    }
    const next = Math.floor(fraction * 24)
    if (step !== next) {
      const lit = new T.Color('#ffeb9c'),
        dim = new T.Color('#67452b')
      for (let i = 0; i < 25; i++) dots.setColorAt(i, i <= next ? lit : dim)
      dots.instanceColor.needsUpdate = true
      step = next
    }
  }
}
export function flakes(parent, count, extent, kind, random = seeded()) {
  const g = new T.BufferGeometry(),
    pts = new Float32Array(count * 3)
  g.setAttribute('position', new T.BufferAttribute(pts, 3))
  const data = Array.from({ length: count }, () => [random(), random(), random(), random()])
  const map = surface(40)
  map.fillStyle = 'white'
  map.beginPath()
  map.arc(20, 20, 17, 0, tau)
  map.fill()
  const mat = new T.PointsMaterial({
    color: kind === 'sea' ? '#bcfcff' : '#fffef8',
    size: kind === 'sea' ? 0.022 : 0.017,
    map: new T.CanvasTexture(map.canvas),
    transparent: true,
    opacity: 0.91,
    depthWrite: false,
    alphaTest: 0.02,
  })
  const o = new T.Points(g, mat)
  o.frustumCulled = false
  parent.add(o)
  return (time, shake) => {
    for (let i = 0; i < count; i++) {
      const [a, b, d, w] = data[i]
      const t = (b + time * (0.06 + 0.085 * d)) % 1
      const y = kind === 'sea' ? t : 1 - t
      const r = (0.1 + 0.83 * Math.sqrt(w)) * Math.sqrt(Math.max(0.03, 1 - ((y - 0.5) * 1.78) ** 2)) * extent
      const s = a * tau + 0.13 * Math.sin(time * 0.72 + 9 * d) + shake * (0.1 + d)
      pts.set([Math.sin(s) * r, -0.55 + y * 1.42, Math.cos(s) * r], 3 * i)
    }
    g.attributes.position.needsUpdate = true
  }
}

export function domeCover(parent, tint, density, material, radius = 1) {
  const y = 0.054,
    limit = Math.acos((-0.635 - y) / radius)
  const dome = mesh(
    parent,
    new T.SphereGeometry(radius, 56, 38, 0, tau, 0, limit),
    material || crystal(tint, density),
    0,
    y,
    0,
  )
  dome.renderOrder = 5
  return dome
}
// Merge same-finish, solid components in each rigid coordinate frame.
// Keep suspension, tail, flukes, train wagons and other pivots independent.
export function batchFixed(parent, moving) {
  const frames = new Set([parent, ...moving])
  parent.updateWorldMatrix(true, true)
  for (const root of frames) {
    if (root.isMesh) continue
    const buckets = new Map()
    const inverse = root.matrixWorld.clone().invert()
    function collect(node) {
      if (node !== root && frames.has(node)) return
      if (node.isMesh && node.material.userData.room && !node.material.transparent && !node.isInstancedMesh) {
        const u = node.material.uniforms
        const key = [
          u.paint.value.getHex(),
          u.accent.value.getHex(),
          u.gloss.value,
          u.metal.value,
          u.grain.value,
        ].join('/')
        if (!buckets.has(key)) buckets.set(key, [])
        buckets.get(key).push(node)
      }
      node.children.forEach(collect)
    }
    collect(root)
    for (const items of buckets.values()) {
      if (items.length < 2) continue
      const parts = items.map((o) => {
        const geo = o.geometry.clone()
        geo.deleteAttribute('uv')
        if (!geo.index) geo.setIndex(Array.from({ length: geo.attributes.position.count }, (_, i) => i))
        return geo.applyMatrix4(new T.Matrix4().multiplyMatrices(inverse, o.matrixWorld))
      })
      const packed = mergeGeometries(parts, false)
      parts.forEach((g) => g.dispose())
      if (!packed) continue
      mesh(root, packed, items[0].material)
      for (const o of items) {
        o.geometry.dispose()
        o.removeFromParent()
      }
    }
  }
}
