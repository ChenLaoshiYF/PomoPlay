import * as T from 'three'
import { castLight } from './lighting.js'

// Ground contact is reconstructed from live surface vertices, in x/z on
// the table. Render this as a shadow catcher, leaving the scene visible.
const width = 128,
  depth = 96,
  scale = 34
const vertex = `varying vec2 groundXY;
void main(){
 vec4 world=modelMatrix*vec4(position,1.);
 groundXY=world.xy;
 gl_Position=projectionMatrix*viewMatrix*world;
}`
const fragment =
  castLight +
  `
varying vec2 groundXY;
uniform sampler2D footprint;
uniform float floorY, slope;
float contact(vec2 uv){return texture2D(footprint,clamp(uv,.004,.996)).r;}
void main(){
 vec2 xz=vec2(groundXY.x,(floorY-groundXY.y)/slope);
 if(abs(xz.y)>2.24)discard;
 vec2 uv=xz*vec2(.265625,.35416667)+.5;
 vec2 r=vec2(.024,.031);
 float core=contact(uv);
 float ao=(contact(uv+r)+contact(uv-r)+contact(uv+vec2(r.x,-r.y))+contact(uv+vec2(-r.x,r.y)))*.25;
 vec3 world=vec3(xz.x,groundXY.y,xz.y);
 float f=visibilityAt(world,.82,1.);
 float light=(1.-f)*(.238+.14*ao)*(1.-smoothstep(1.,2.05,length(xz)));
 float alpha=(1.-(1.-light)*(1.-.72*core)*(1.-.43*ao))*(1.-smoothstep(1.6,2.24,abs(xz.y)));
 gl_FragColor=vec4(.074,.038,.029,alpha);
}
`
export class Ground {
  constructor(e, root, y, slope = 0.238) {
    this.root = root
    this.y = y
    this.slope = slope
    const data = new Uint8Array(width * depth * 4)
    const tex = (this.tex = new T.DataTexture(data, width, depth))
    tex.minFilter = tex.magFilter = T.LinearFilter
    const mat = new T.ShaderMaterial({
      uniforms: { ...e.rig.all, footprint: { value: tex }, floorY: { value: y }, slope: { value: slope } },
      transparent: true,
      depthWrite: false,
      vertexShader: vertex,
      fragmentShader: fragment,
    })
    const o = this.mesh = new T.Mesh(new T.PlaneGeometry(8, 4.5 * slope), mat)
    o.renderOrder = -20
    o.position.set(0, y, -3)
    e.root.add(o)
    this.height = new Float32Array(width * depth)
    this.blur = new Float32Array(width * depth)
    this.refresh()
  }
  refresh() {
    const y0 = this.y,
      slope = this.slope,
      field = this.height
    field.fill(0)
    this.root.updateWorldMatrix(true, true)
    this.root.traverseVisible((o) => {
      if (!o.isMesh || o.material.transparent || o.renderOrder < 0) return
      const a = o.geometry.attributes.position.array,
        m = o.matrixWorld.elements
      const step = a.length > 85000 ? 12 : 3
      for (let k = 0; k < a.length; k += step) {
        const x = a[k],
          y = a[k + 1],
          z = a[k + 2]
        const yy = m[1] * x + m[5] * y + m[9] * z + m[13] - y0
        if (yy > 0.87) continue
        const zz = m[2] * x + m[6] * y + m[10] * z + m[14]
        const gap = yy + slope * zz
        if (gap > 0.49) continue
        const u = Math.floor(width * 0.5 + scale * (m[0] * x + m[4] * y + m[8] * z + m[12]))
        const v = Math.floor(depth * 0.5 + scale * zz)
        if (u < 1 || u >= width - 1 || v < 1 || v >= depth - 1) continue
        const at = u + v * width
        const occl = Math.exp(-Math.max(0, gap) * 10.4)
        if (field[at] < occl) field[at] = occl
      }
    })
    // Spread only near the underside. A broad lobe simulates diffuse skylight.
    const b = this.blur,
      arr = this.tex.image.data
    for (let j = 0; j < field.length; j += width)
      for (let i = j + 4; i < j + width - 4; i++) {
        let m = field[i]
        for (let k = 1; k <= 4; k++)
          m = Math.max(m, Math.max(field[i - k], field[i + k]) * (1 - k * k * 0.053))
        b[i] = m
      }
    for (let i = width * 4; i < field.length - width * 4; i++) {
      let m = b[i]
      for (let k = 1; k <= 4; k++)
        m = Math.max(m, Math.max(b[i - k * width], b[i + k * width]) * (1 - k * k * 0.053))
      arr[4 * i] = Math.round(m * 245)
    }
    this.tex.needsUpdate = true
  }
}
