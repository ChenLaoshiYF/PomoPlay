import * as T from 'three'

// A shared, low resolution light probe. Only the selected local image is used,
// with a roughness-dependent mip level. No network or GPU readback is needed.
export const roomLight = `
uniform sampler2D windowMap;
uniform float windowWeight;
uniform vec3 keyTint, skyTint, woodTint;
uniform vec3 roomLightDir;
uniform vec4 upperPhoto,lowerPhoto;
uniform float splitY;
vec2 backdropAt(vec2 p){
 vec4 frame=p.y>splitY?upperPhoto:lowerPhoto;
 return clamp(frame.xy+p*frame.zw,vec2(.007),vec2(.993));
}
float power5(float x){float x2=x*x;return x2*x2*x;}
float boxLight(vec2 p, vec2 size, float width){
 vec2 q=abs(p)-size;
 return 1.-smoothstep(-width,width,max(q.x,q.y));
}
vec3 room(vec3 dir,float rough,vec3 light){
 // Projected local basis keeps the window fixed to the light as it moves.
 vec3 right=normalize(cross(vec3(0.,1.,0.),light));
 vec3 up=cross(light,right);
 float front=dot(dir,light);
 vec2 st=vec2(dot(right,dir),dot(up,dir))/max(.41,front);
 float spread=.009+.38*rough*rough;
 float pane=boxLight(st,vec2(.54,.40),spread)*smoothstep(.3,.68,front);
 float frame=boxLight(vec2(st.x+.07,0.),vec2(.017,.6),spread*.57)
            +boxLight(vec2(0.,st.y-.136),vec2(.7,.013),spread*.51);
 pane*=1.-.78*clamp(frame,0.,1.)*(1.-rough);
 vec2 mapUV=vec2(.51+.42*dir.x,.51+.45*dir.y);
 vec3 image=texture2D(windowMap,mapUV,rough*4.).rgb;
 vec3 outside=image*image;
 float floorEdge=smoothstep(-.23-.22*rough,.03+.34*rough,dir.y);
 vec3 floorColor=woodTint*vec3(.52,.40,.32)*(.55+.41*abs(dir.y));
 vec3 wall=mix(vec3(.065,.046,.044),vec3(.71,.75,.81)*skyTint,smoothstep(-.18,1.,dir.y));
 wall*=.68+.31*smoothstep(-.1,.36,dir.z);
 vec3 roomCol=mix(floorColor,wall,floorEdge);
 // Dark camera and a bounce card opposite the window.
 float flag=boxLight(dir.xy-vec2(.05,-.092),vec2(.278,.312),.07+.3*rough)*smoothstep(.56,.92,dir.z);
 roomCol*=1.-.78*flag;
 roomCol=mix(roomCol,roomCol*.62+outside*1.24,windowWeight*(.74+.26*abs(dir.y)));
 vec3 panel=keyTint*(.58+.56*outside*windowWeight);
 float rim=pow(max(0.,dot(dir,normalize(vec3(.65,.54,-.65)))),8.+(1.-rough)*22.);
 float rightBand=boxLight(dir.xy-vec2(.828,.138),vec2(.073,.49),.02+.16*rough)*smoothstep(-.27,.24,dir.z);
 float sill=boxLight(dir.xy-vec2(-.59,.02),vec2(.099,.65),.05+.13*rough)*smoothstep(.12,.7,-dir.z);
 return roomCol+(panel*pane*8.5+skyTint*(1.24*rightBand+1.42*sill+2.91*rim))*(1.-.86*rough);
}
vec3 rollOff(vec3 c){
 vec3 excess=max(c-.84,vec3(0.));
 return min(c,vec3(.84))+.16*(1.-exp(-excess*6.25));
}
`
export const castLight = `
uniform sampler2D depthAtlas;
uniform mat4 shadowCamera;
uniform float penumbra;
float readBlock(vec2 uv){
 vec2 z=texture2D(depthAtlas,uv).rg;
 return z.x+z.y/255.;
}
float visibilityAt(vec3 p,float cosine,float floorMask){
 if(penumbra<0.)return 1.;
 vec3 q=(shadowCamera*vec4(p,1.)).xyz*.5+.5;
 if(max(abs(q.x-.5),abs(q.y-.5))>.48)return 1.;
 // Search either side of a contact before choosing a filter radius.
 vec2 j=vec2(.0032,0.);
 float z=q.z-.00077-.00126*(1.-cosine);
 float block=min(readBlock(q.xy),min(min(readBlock(q.xy+j),readBlock(q.xy-j)),min(readBlock(q.xy+j.yx),readBlock(q.xy-j.yx))));
 float gap=max(z-block,0.)*10.;
 float blur=mix(min(.026,.00121+gap*penumbra),.029+min(.045,gap*.028),floorMask);
 float phi=6.2831853*fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
 vec2 delta=vec2(cos(phi),sin(phi));
 float occlusion=0.;
 float samples=12.+20.*floorMask;
 for(int i=0;i<32;i++){
  if(float(i)>=samples)break;
  float r=sqrt((float(i)+.5)/samples)*blur;
  float test=readBlock(q.xy+r*delta);
  occlusion+=smoothstep(.0001,.00185+r*.55,z-test-r*.44*(1.-cosine));
  delta=mat2(-.737369,.67549,-.67549,-.737369)*delta;
 }
 return 1.-occlusion/samples;
}
`
export const depthVertex = `
void main(){
 vec4 p=vec4(position,1.);
 #ifdef USE_INSTANCING
 p=instanceMatrix*p;
 #endif
 gl_Position=projectionMatrix*modelViewMatrix*p;
}`
export const depthFragment = `
void main(){
 float d=gl_FragCoord.z*255.;
 gl_FragColor=vec4(floor(d)/255.,fract(d),0.,1.);
}`
export function captureDepth(renderer, scene, camera, material, map) {
  const old = renderer.getRenderTarget(),
    a = renderer.getClearAlpha(),
    c = renderer.getClearColor(new T.Color()),
    prev = scene.overrideMaterial
  try {
    scene.overrideMaterial = material
    renderer.setRenderTarget(map)
    renderer.setClearColor(0xffffff, 1)
    renderer.clear()
    renderer.render(scene, camera)
  } finally {
    scene.overrideMaterial = prev
    renderer.setRenderTarget(old)
    renderer.setClearColor(c, a)
  }
}
const shared = (value) => ({ value, shared: true })
export class LightRig {
  constructor(stage) {
    this.stage = stage
    this.canvas = document.createElement('canvas')
    this.canvas.width = 256
    this.canvas.height = 128
    this.ctx = this.canvas.getContext('2d', { willReadFrequently: true })
    this.ctx.fillStyle = '#808080'
    this.ctx.fillRect(0, 0, 256, 128)
    const texture = new T.CanvasTexture(this.canvas)
    this.sun = new T.OrthographicCamera(-2.62, 2.62, 2.62, -2.62, 0.18, 10.18)
    this.depth = new T.ShaderMaterial({
      vertexShader: depthVertex,
      fragmentShader: depthFragment,
      side: T.DoubleSide,
    })
    const dim = stage.prefs.quality === 1 || innerWidth < 600 ? 512 : 1024
    this.target = new T.WebGLRenderTarget(dim, dim, {
      magFilter: T.NearestFilter,
      minFilter: T.NearestFilter,
      generateMipmaps: false,
    })
    const d = dim === 512 ? 320 : 512
    this.through = new T.WebGLRenderTarget(d, d, {
      minFilter: T.LinearFilter,
      magFilter: T.LinearFilter,
      generateMipmaps: false,
    })
    this.rear = new T.OrthographicCamera(-2.6, 2.6, 2.6, -2.6, 0.18, 10.18)
    this.rear.position.set(0, 0, -5.18)
    this.rear.lookAt(0, 0, 0)
    this.rear.layers.set(1)
    this.probe = {
      windowMap: shared(texture),
      windowWeight: shared(0),
      upperPhoto: shared(new T.Vector4(0.5, 0.5, 0.35, 0.35)),
      lowerPhoto: shared(new T.Vector4(0.5, 0.5, 0.35, 0.35)),
      splitY: shared(0.0),
      roomLightDir: shared(new T.Vector3(-0.68, 1.05, 0.85).normalize()),
      skyTint: shared(new T.Vector3(1, 1, 1)),
      keyTint: shared(new T.Vector3(1.045, 1, 0.95)),
      woodTint: shared(new T.Vector3(1, 1, 1)),
    }
    this.all = {
      ...this.probe,
      thicknessAtlas: shared(this.through.texture),
      depthAtlas: shared(this.target.texture),
      shadowCamera: shared(new T.Matrix4()),
      penumbra: shared(0.031),
    }
  }
  setWindow(image, view) {
    this.image = image
    const use = () => {
      if (this.image !== image) return
      const u = this.probe
      u.keyTint.value.set(1.045, 1, 0.965)
      u.skyTint.value.set(0.94, 0.98, 1.067)
      u.woodTint.value.set(1, 1, 1)
      u.windowWeight.value = 0
      if (!image || !image.naturalWidth || !view) {
        this.ctx.fillStyle = '#808080'
        this.ctx.fillRect(0, 0, 256, 128)
        u.windowMap.value.needsUpdate = true
        return
      }
      const c = this.ctx
      c.clearRect(0, 0, 256, 128)
      c.drawImage(image, 0, 0, 256, 128)
      const data = c.getImageData(0, 0, 256, 128).data
      const band = (a, b, weight) => {
        const col = new T.Vector3()
        let n = 0,
          luma = 0
        for (let j = a; j < b; j += 3)
          for (let i = 0; i < 256; i += 3) {
            const k = (j * 256 + i) * 4
            const y = (data[k] + 2 * data[k + 1] + data[k + 2]) / 1020
            const w = 0.1 + y * y
            col.x += data[k] * w
            col.y += data[k + 1] * w
            col.z += data[k + 2] * w
            n += 255 * w
            luma += 255 * y * w
          }
        col.multiplyScalar(1 / Math.max(n * 0.23, luma))
        col.clampScalar(0.59, 1.43)
        return new T.Vector3(1, 1, 1).lerp(col, weight).multiplyScalar(0.78 + (0.36 * luma) / n)
      }
      const end = Math.floor((view.edge || 0.66) * 126)
      u.keyTint.value.multiply(band(1, end, 0.57))
      u.skyTint.value.multiply(band(1, end, 0.74))
      u.woodTint.value.copy(band(end, 128, 0.84))
      u.windowWeight.value = 1
      u.windowMap.value.needsUpdate = true
      this.layout()
      this.stage.draw(0.18)
    }
    if (image && !image.complete) {
      use()
      image.addEventListener('load', use, { once: true })
    } else use()
  }
  layout() {
    const image = this.image,
      e = this.stage
    if (!image?.naturalWidth || !image.parentElement || !e.u) return
    const u = this.probe,
      r = e.host.getBoundingClientRect(),
      source = image.getBoundingClientRect()
    if (!r.width || !source.width || !source.height) return
    const lower = image.parentElement.nextElementSibling
    const cx = r.left + r.width * 0.5,
      cy = r.top + r.height * 0.5
    const fit = (out, l, t, w, h) => out.value.set((cx - l) / w, 1 - (cy - t) / h, e.u / w, e.u / h)
    if (lower && !lower.hidden) {
      const bottom = lower.firstElementChild.getBoundingClientRect()
      if (!bottom.width || !bottom.height) return
      fit(u.upperPhoto, source.left, source.top, source.width, source.height)
      fit(u.lowerPhoto, bottom.left, bottom.top, bottom.width, bottom.height)
      u.splitY.value = (cy - lower.getBoundingClientRect().top) / e.u
    } else {
      const scale = Math.max(source.width / image.naturalWidth, source.height / image.naturalHeight)
      const w = image.naturalWidth * scale,
        h = image.naturalHeight * scale
      fit(
        u.upperPhoto,
        source.left + (source.width - w) * ((e.backdrop?.x ?? 50) / 100),
        source.top + (source.height - h) * 0.12,
        w,
        h,
      )
      u.lowerPhoto.value.copy(u.upperPhoto.value)
    }
  }
  update() {
    const e = this.stage,
      root = e.scene,
      omitted = []
    let found = false
    root.traverseVisible((o) => {
      if (!o.isMesh) return
      const m = o.material
      const skins = Array.isArray(m) ? m : [m]
      for (const skin of skins)
        if (skin?.userData?.room) {
          if (!skin.uniforms.shadowCamera) Object.assign(skin.uniforms, this.all)
          found = true
        }
      if (m?.transparent || m?.map || o.renderOrder < 0 || !o.geometry.drawRange.count) omitted.push(o)
    })
    if (!found) return
    const u = this.all,
      c = this.sun
    if (e.toy.studio) {
      u.penumbra.value = -1
      return
    }
    u.penumbra.value = 0.037
    c.position.copy(u.roomLightDir.value).multiplyScalar(5.18)
    c.lookAt(0, 0, 0)
    c.updateMatrixWorld()
    u.shadowCamera.value.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse)
    for (const o of omitted) o.visible = false
    try {
      captureDepth(e.renderer, root, c, this.depth, this.target)
      if (e.toy.through) captureDepth(e.renderer, root, this.rear, this.depth, this.through)
    } finally {
      for (const o of omitted) o.visible = true
    }
  }
}
