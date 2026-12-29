// Reduced-resolution orthographic triangle rasterizer used when WebGL is unavailable.
// Simulations, ray picking and geometry stay the same. Shadows use the source maps.
import { Matrix4, Matrix3, Color } from 'three'
import { clamp } from './common.js'
const textureCache = new WeakMap()
function read(tex) {
  const m = tex?.image
  if (!m?.getContext) return null
  if (!textureCache.has(m)) textureCache.set(m, m.getContext('2d').getImageData(0, 0, m.width, m.height))
  return textureCache.get(m)
}
export class Software {
  constructor(c) {
    this.c = c
    this.mode = 'cpu'
    this.vtx = new Float32Array(1)
  }
  draw(scene, w, h, unit) {
    const c = this.c,
      scale = Math.min(1, 530 / Math.max(w, h))
    w = Math.max(1, Math.floor(w * scale))
    h = Math.max(1, Math.floor(h * scale))
    unit *= scale
    if (c.canvas.width !== w || c.canvas.height !== h) {
      c.canvas.width = w
      c.canvas.height = h
    }
    if (!this.image || this.image.width !== w || this.image.height !== h) {
      this.image = c.createImageData(w, h)
      this.depth = new Float32Array(w * h)
    }
    this.depth.fill(-1e6)
    this.image.data.fill(0)
    scene.updateMatrixWorld(true)
    const color = new Color(),
      inst = new Matrix4(),
      world = new Matrix4(),
      normal = new Matrix3()
    const list = []
    scene.traverseVisible((o) => {
      if (!o.isMesh) return
      if (Array.isArray(o.material)) {
        for (const group of o.geometry.groups) {
          const mat = o.material[group.materialIndex]
          if (mat?.visible) list.push({ o, mat, group })
        }
      } else if (o.material?.visible) list.push({ o, mat: o.material })
    })
    list.sort((a, b) => a.o.renderOrder - b.o.renderOrder || +a.mat.transparent - +b.mat.transparent)
    for (const { o, mat, group } of list) {
      const geo = o.geometry,
        attrs = geo.attributes,
        pts = attrs.position.array,
        nrm = attrs.normal?.array,
        uv = attrs.uv?.array
      const U = mat.uniforms,
        tex = read(mat.map || mat.uniforms?.slip?.value),
        geoIdx = geo.index?.array
      const stride = attrs.position.data?.stride || 3,
        count = geo.userData.liveVertices ?? attrs.position.count
      if (!count || !geo.drawRange.count || (U?.kind?.value < 0 && U?.scenic?.value)) continue
      if (this.vtx.length < count * 8) this.vtx = new Float32Array(count * 8)
      const v = this.vtx
      for (let part = 0; part < (o.isInstancedMesh ? o.count : 1); part++) {
        if (o.isInstancedMesh) {
          o.getMatrixAt(part, inst)
          world.multiplyMatrices(o.matrixWorld, inst)
          if (o.instanceColor) {
            o.getColorAt(part, color)
            color.convertLinearToSRGB()
          } else if (U?.paint) color.copy(U.paint.value)
          else if (mat.color) color.copy(mat.color).convertLinearToSRGB()
          else color.setRGB(0.83, 0.94, 1)
        } else {
          world.copy(o.matrixWorld)
          if (U?.kind?.value < 0) color.copy(U.tone.value)
          else if (U?.paint) color.copy(U.paint.value)
          else if (mat.color) color.copy(mat.color).convertLinearToSRGB()
          else color.setRGB(0.83, 0.94, 1)
        }
        const M = world.elements,
          K = normal.getNormalMatrix(world).elements,
          gloss = U?.gloss?.value || 0.12
        for (let j = 0; j < count; j++) {
          const t = j * stride,
            id = j * 8,
            x = pts[t],
            y = pts[t + 1],
            z = pts[t + 2]
          v[id] = w / 2 + unit * (M[0] * x + M[4] * y + M[8] * z + M[12])
          v[id + 1] = h / 2 - unit * (M[1] * x + M[5] * y + M[9] * z + M[13])
          v[id + 2] = M[2] * x + M[6] * y + M[10] * z + M[14]
          let f = 1,
            l = 0,
            ac = 0
          if (!mat.isMeshBasicMaterial && nrm) {
            const ni = t + (attrs.normal.offset || 0),
              ax = nrm[ni],
              ay = nrm[ni + 1],
              az = nrm[ni + 2]
            if (attrs.pigment) color.setRGB(pts[t + 6], pts[t + 7], pts[t + 8])
            const nx = K[0] * ax + K[3] * ay + K[6] * az,
              ny = K[1] * ax + K[4] * ay + K[7] * az,
              nz = K[2] * ax + K[5] * ay + K[8] * az
            const q = (nz < 0 ? -1 : 1) / Math.max(0.00001, Math.sqrt(nx * nx + ny * ny + nz * nz))
            f = 0.794 + 0.26 * q * (-0.55 * nx + 0.72 * ny + 0.46 * nz)
            l =
              gloss * 0.74 * Math.pow(Math.max(0, q * (-0.308 * nx + 0.401 * ny + 0.864 * nz)), 36) +
              0.09 * Math.pow(1 - nz * q, 2)
            if (U?.metal?.value) f *= 0.62 + 0.38 * Math.cos(q * ny * 8 + q * nx * 5)
            const k = U?.pattern?.value
            if (k)
              ac =
                k === 1
                  ? clamp(0.3 + 0.45 * y)
                  : k === 2
                    ? 0.49 + 0.48 * Math.sin(y * 9 + x * 4 + 2 * Math.sin(z * 12 + x * 8))
                    : k === 3
                      ? 0.45 + 0.42 * Math.sin(14 * y + 1.5 * Math.sin(2.4 * x + 3 * z))
                      : k === 4
                        ? clamp((Math.max(Math.abs(x), Math.abs(y)) - 0.58) * 3)
                        : k === 6
                          ? +(Math.abs(Math.sin(15 * y)) > 0.77)
                          : clamp(y + 0.47)
          }
          v[id + 3] = 255 * (l + f * (color.r * (1 - ac) + (ac ? U.accent.value.r * ac : 0)))
          v[id + 4] = 255 * (l + f * (color.g * (1 - ac) + (ac ? U.accent.value.g * ac : 0)))
          v[id + 5] = 255 * (l + f * (color.b * (1 - ac) + (ac ? U.accent.value.b * ac : 0)))
          if (tex) {
            v[id + 6] = uv[j * 2] * (tex.width - 1)
            v[id + 7] = (1 - uv[j * 2 + 1]) * (tex.height - 1)
          }
        }
        const start = Math.max(geo.drawRange.start, group?.start || 0),
          n = Math.min(
            geoIdx ? geoIdx.length : count,
            geo.drawRange.start + geo.drawRange.count,
            group ? group.start + group.count : Infinity,
          )
        for (let j = start; j + 2 < n; j += 3)
          this.raster(
            v,
            (geoIdx ? geoIdx[j] : j) * 8,
            (geoIdx ? geoIdx[j + 1] : j + 1) * 8,
            (geoIdx ? geoIdx[j + 2] : j + 2) * 8,
            w,
            h,
            tex,
            mat.transparent && mat.isShaderMaterial ? 0.41 : mat.opacity,
            mat.depthWrite,
          )
      }
    }
    c.putImageData(this.image, 0, 0)
  }
  raster(v, a, b, c, w, h, tex, alpha, write) {
    const ax = v[a],
      ay = v[a + 1],
      bx = v[b],
      by = v[b + 1],
      cx = v[c],
      cy = v[c + 1]
    const e = bx - ax,
      f = by - ay,
      g = cx - ax,
      k = cy - ay,
      d = e * k - g * f
    if (Math.abs(d) < 0.0001) return
    const x0 = Math.max(0, Math.ceil(Math.min(ax, bx, cx))),
      x1 = Math.min(w - 1, Math.max(ax, bx, cx) | 0)
    const y0 = Math.max(0, Math.ceil(Math.min(ay, by, cy))),
      y1 = Math.min(h - 1, Math.max(ay, by, cy) | 0)
    const px = this.image.data,
      z = this.depth
    for (let y = y0; y <= y1; y++)
      for (let x = x0; x <= x1; x++) {
        const t = (k * (x - ax) - g * (y - ay)) / d,
          s = (e * (y - ay) - f * (x - ax)) / d,
          r = 1 - t - s
        if (t < -0.00001 || s < -0.00001 || r < -0.00001) continue
        const dep = v[a + 2] * r + v[b + 2] * t + v[c + 2] * s,
          loc = y * w + x,
          idx = loc * 4
        if (dep < z[loc] - 0.000001) continue
        let u = alpha,
          p = 0
        if (tex) {
          const tx = (v[a + 6] * r + v[b + 6] * t + v[c + 6] * s) | 0,
            ty = (v[a + 7] * r + v[b + 7] * t + v[c + 7] * s) | 0
          p = 4 * (tx + tex.width * ty)
          u *= tex.data[p + 3] / 255
          if (u <= 0.005) continue
        }
        if (write) z[loc] = dep
        const old = (px[idx + 3] / 255) * (1 - u),
          a2 = old + u
        for (let j = 0; j < 3; j++) {
          let q = v[a + 3 + j] * r + v[b + 3 + j] * t + v[c + 3 + j] * s
          if (tex) q *= tex.data[p + j] / 255
          px[idx + j] = (q * u + px[idx + j] * old) / a2
        }
        px[idx + 3] = a2 * 255
      }
  }
}
