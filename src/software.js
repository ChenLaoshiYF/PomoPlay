// Reduced-resolution triangle rasterizer with optional dual off-axis cameras.
import { creasePanels } from './crease.js'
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
  draw(scene, w, h, unit, fold) {
    const c = this.c,
      scale = Math.min(1, (fold ? 620 : 530) / Math.max(w, h))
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
      if (!o.isMesh && !o.isPoints) return
      if (Array.isArray(o.material)) {
        for (const group of o.geometry.groups) {
          const mat = o.material[group.materialIndex]
          if (mat?.visible) list.push({ o, mat, group })
        }
      } else if (o.material?.visible) list.push({ o, mat: o.material })
    })
    list.sort((a, b) => a.o.renderOrder - b.o.renderOrder || +a.mat.transparent - +b.mat.transparent)
    const panels = fold ? creasePanels(w, h, unit, fold) : [null]
    for (const panel of panels) {
      const x0 = panel?.x || 0,
        y0 = panel ? h - panel.y - panel.height : 0
      const columns = panel?.width || w,
        rows = panel?.height || h
      this.left = x0
      this.right = x0 + columns - 1
      this.top = y0
      this.bottom = y0 + rows - 1
      const projection = panel
        ? new Matrix4().multiplyMatrices(panel.camera.projectionMatrix, panel.camera.matrixWorldInverse)
        : null
      const mvp = new Matrix4()
      this.perspective = !!projection
      for (const { o, mat, group } of list) {
        const geo = o.geometry,
          attrs = geo.attributes,
          pts = attrs.position.array,
          nrm = attrs.normal?.array,
          uv = attrs.uv?.array
        const U = mat.uniforms,
          glass = !!(U?.tint && U?.density),
          dial = !!U?.dialInk,
          overlay = dial || !!mat.defines?.ENAMEL_PIN,
          tex = o.isPoints
            ? null
            : read(overlay ? (U.dialInk || U.enamel)?.value : mat.map || mat.uniforms?.slip?.value),
          geoIdx = geo.index?.array
        const stride = attrs.position.data?.stride || 3,
          count = geo.userData.liveVertices ?? attrs.position.count
        if (!count || !geo.drawRange.count || (U?.kind?.value < 0 && U?.scenic?.value)) continue
        if (this.vtx.length < count * 8) this.vtx = new Float32Array(count * 8)
        if (projection && (!this.invW || this.invW.length < count)) this.invW = new Float32Array(count)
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
          if (glass) color.copy(U.tint.value)
          const M = projection ? mvp.multiplyMatrices(projection, world).elements : world.elements,
            K = normal.getNormalMatrix(world).elements,
            gloss = U?.gloss?.value || 0.12
          for (let j = 0; j < count; j++) {
            const t = j * stride,
              id = j * 8,
              x = pts[t],
              y = pts[t + 1],
              z = pts[t + 2]
            const wx = M[0] * x + M[4] * y + M[8] * z + M[12]
            const wy = M[1] * x + M[5] * y + M[9] * z + M[13]
            const wz = M[2] * x + M[6] * y + M[10] * z + M[14]
            if (projection) {
              const iw = (this.invW[j] = 1 / Math.max(0.001, M[3] * x + M[7] * y + M[11] * z + M[15]))
              v[id] = x0 + columns * (0.5 + 0.5 * wx * iw) - 0.5
              v[id + 1] = y0 + rows * (0.5 - 0.5 * wy * iw) - 0.5
              v[id + 2] = -wz * iw
            } else {
              v[id] = w / 2 + unit * wx
              v[id + 1] = h / 2 - unit * wy
              v[id + 2] = wz
            }
            if (o.isPoints) {
              this.point(
                v[id],
                v[id + 1],
                v[id + 2],
                w,
                Math.max(0.59, mat.size * unit * 0.5),
                color,
                mat.opacity,
              )
              continue
            }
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
              if (glass) {
                const fresnel = Math.pow(1 - nz * q, 3)
                const panel = Math.pow(Math.max(0, q * (-0.42 * nx + 0.33 * ny + 0.84 * nz)), 62)
                v[id + 6] = Math.min(0.85, U.density.value * (0.042 + fresnel * 0.76 + panel * 0.46))
                f = 1
                l = 0.27 * panel + 0.11 * fresnel
              }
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
            if (tex && overlay) {
              v[id + 6] = (uv[j * 2] + (dial ? 1 / 120 : 0.5)) * tex.width
              v[id + 7] = (1 - (dial ? (y - 0.006) / 0.343 : (y + 0.72) / 0.68)) * tex.height
            } else if (tex) {
              v[id + 6] = uv[j * 2] * (tex.width - 1)
              v[id + 7] = (1 - uv[j * 2 + 1]) * (tex.height - 1)
            }
          }
          if (o.isPoints) continue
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
              glass ? -1 : mat.transparent && mat.isShaderMaterial ? 0.41 : mat.opacity,
              mat.depthWrite,
              overlay,
            )
        }
      }
    }
    c.putImageData(this.image, 0, 0)
  }
  point(x, y, dep, w, r, color, opacity) {
    const buf = this.image.data
    for (let py = Math.max(this.top, Math.ceil(y - r)); py <= Math.min(this.bottom, y + r); py++)
      for (let px = Math.max(this.left, Math.ceil(x - r)); px <= Math.min(this.right, x + r); px++) {
        const loc = py * w + px
        if (dep < this.depth[loc] || (px - x) ** 2 + (py - y) ** 2 > r * r) continue
        const i = loc * 4,
          old = (buf[i + 3] / 255) * (1 - opacity),
          a = old + opacity
        if (!a) continue
        buf[i] = (buf[i] * old + color.r * 255 * opacity) / a
        buf[i + 1] = (buf[i + 1] * old + color.g * 255 * opacity) / a
        buf[i + 2] = (buf[i + 2] * old + color.b * 255 * opacity) / a
        buf[i + 3] = 255 * a
      }
  }
  raster(v, a, b, c, w, h, tex, alpha, write, overlay) {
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
    const x0 = Math.max(this.left, Math.ceil(Math.min(ax, bx, cx))),
      x1 = Math.min(this.right, Math.max(ax, bx, cx) | 0)
    const y0 = Math.max(this.top, Math.ceil(Math.min(ay, by, cy))),
      y1 = Math.min(this.bottom, Math.max(ay, by, cy) | 0)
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
        if (this.perspective && (dep > 1 || dep < -1)) continue
        let u = alpha < 0 ? v[a + 6] * r + v[b + 6] * t + v[c + 6] * s : alpha,
          p = 0,
          ink = 0
        if (tex) {
          const ar = this.perspective ? r * this.invW[a / 8] : r
          const bt = this.perspective ? t * this.invW[b / 8] : t
          const cs = this.perspective ? s * this.invW[c / 8] : s
          const z = ar + bt + cs
          const tx = ((v[a + 6] * ar + v[b + 6] * bt + v[c + 6] * cs) / z) | 0,
            ty = ((v[a + 7] * ar + v[b + 7] * bt + v[c + 7] * cs) / z) | 0
          if (overlay) {
            if (ty >= 0 && ty < tex.height) {
              p = 4 * ((tx % tex.width) + tex.width * ty)
              ink = tex.data[p + 3] / 255
            }
          } else {
            p = 4 * (tx + tex.width * ty)
            u *= tex.data[p + 3] / 255
            if (u <= 0.005) continue
          }
        }
        if (write) z[loc] = dep
        const old = (px[idx + 3] / 255) * (1 - u),
          a2 = old + u
        for (let j = 0; j < 3; j++) {
          let q = v[a + 3 + j] * r + v[b + 3 + j] * t + v[c + 3 + j] * s
          if (overlay) q = q * (1 - ink) + tex.data[p + j] * ink
          else if (tex) q *= tex.data[p + j] / 255
          px[idx + j] = (q * u + px[idx + j] * old) / a2
        }
        px[idx + 3] = a2 * 255
      }
  }
}
