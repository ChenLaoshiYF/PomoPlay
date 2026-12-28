import { T, mesh, color, V } from '../graphics.js'
import { clamp } from '../common.js'
// All contact distances are expressed in the local space of the working mat.
// A light-space depth pass gives the chips, shell and filling mutual shadows.
const vertex = `
 attribute vec3 pigment;
 attribute vec3 localPoint;
 attribute vec3 part;
 varying vec3 N,P,W,B,D,A;
 varying vec4 Q;
 uniform mat4 sunMatrix;
 uniform mat4 toBoard;
 void main(){
  vec4 world=modelMatrix*vec4(position,1.);
  W=(toBoard*world).xyz;
  P=world.xyz;
  vec3 transformed=normalize(normalMatrix*normal);
  N=transformed;
  B=dot(localPoint,localPoint)>.0001?localPoint:position;
  D=pigment;
  A=part;
  Q=sunMatrix*world;
  gl_Position=projectionMatrix*viewMatrix*world;
 }`
const shadowV = `void main(){
 vec4 p=vec4(position,1.);
 #ifdef USE_INSTANCING
 p=instanceMatrix*p;
 #endif
 gl_Position=projectionMatrix*modelViewMatrix*p;
}`
const shadowF = `void main(){
 float d=gl_FragCoord.z*255.;
 gl_FragColor=vec4(floor(d)/255.,fract(d),0.,1.);
}`
const common = `
 varying vec3 N,P,W,B,D,A;
 varying vec4 Q;
 uniform float scenic;
 uniform float board,style,kind,gloss,gel,grain,detail,coat,lum,hasSun,around,env;
 uniform vec3 paint,accent,tone,lightVec;
 uniform sampler2D sun,nearMap;
 float sat(float a){return clamp(a,0.,1.);}
 float hash12(vec2 v){
  vec3 a=fract(vec3(v.xyx)*vec3(.1013,.1077,.0919));a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);
 }
 vec3 hash33(vec3 p){
  p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);
  return fract((p.xxy+p.yxx)*p.zyx);
 }
 float hash3(vec3 v){
  v=fract(v*.1013);v+=dot(v,v.zyx+31.32);return fract((v.x+v.y)*v.z);
 }
 float noise2(vec2 v){
  vec2 i=floor(v),f=fract(v);f=f*f*(3.-2.*f);
  return mix(mix(hash12(i),hash12(i+vec2(1,0)),f.x),mix(hash12(i+vec2(0,1)),hash12(i+1.),f.x),f.y);
 }
 float noise3(vec3 p){
  vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(mix(hash3(i),hash3(i+vec3(1,0,0)),f.x),mix(hash3(i+vec3(0,1,0)),hash3(i+vec3(1,1,0)),f.x),f.y),
  mix(mix(hash3(i+vec3(0,0,1)),hash3(i+vec3(1,0,1)),f.x),mix(hash3(i+vec3(0,1,1)),hash3(i+1.),f.x),f.y),f.z);
 }
 float fb(vec3 p){
  return noise3(p)*.56+noise3(p*2.088+1.3)*.27+noise3(p*4.61+4.7)*.12+noise3(p*9.533)*.05;
 }
 float stamp(vec3 p,float a,float size){
  vec3 cell=floor(p);
  return (1.-smoothstep(size*.69,size,length(fract(p)-(.22+hash33(cell+.5)*.56))))*step(a,hash3(cell));
 }
 float depthRead(vec2 uv){
  vec2 s=texture2D(sun,uv).rg;
  return s.x+s.y/255.;
 }
 float shadow(float angle){
  if(hasSun<.5)return 1.;
  vec3 u=Q.xyz/Q.w*.5+.5;
  if(max(abs(u.x-.5),abs(u.y-.5))>.49)return 1.;
  float d=u.z-.00195-.0028*(1.-angle);
  float r=clamp((d-depthRead(u.xy))*.125,.0023,.021);
  if(kind<-.1)r=.012;
  float phi=hash12(floor(gl_FragCoord.xy))*6.28318;
  vec2 stepper=vec2(cos(phi),sin(phi));
  float f=0.;
  for(int j=0;j<12;j++){
   float dist=sqrt((float(j)+.58)*.083);
   float z=depthRead(u.xy+stepper*dist*r);
   f+=smoothstep(-.0021,.0005,z-d);
   stepper=mat2(-.737369,.67549,-.67549,-.737369)*stepper;
  }
  return f/12.;
 }
 float rect(vec2 p,vec2 s,float blur){
  vec2 q=abs(p)-s;
  return 1.-smoothstep(-blur,blur,length(max(q,0.))+min(max(q.x,q.y),0.));
 }
 vec3 studio(vec3 R,float rough){
  vec3 a=normalize(vec3(-.51,.735,.47));
  vec3 right=normalize(cross(a,vec3(0.,1.,0.)));
  vec2 pos=vec2(dot(R,right),dot(R,cross(right,a)));
  float left=rect(pos,vec2(.316,.202),.009+rough*.112)*sat(dot(R,a));
  left*=1.-.37*(1.-smoothstep(.003,.017+rough*.034,abs(pos.x-.047)));
  left*=1.-.21*(1.-smoothstep(.003,.012+rough*.03,abs(pos.y+.09)));
  float strip=rect(R.xy-vec2(.814,.151),vec2(.04,.423),.012+rough*.092)*smoothstep(.05,.42,R.z);
  float rim=rect(R.xy-vec2(.21,.869),vec2(.26,.055),.023+rough*.156)*sat(-R.z*3.);
  float window=pow(sat(dot(R,normalize(vec3(-.72,.34,-.64)))),9.);
  vec3 low=vec3(.53,.421,.34)*(.55+.42*noise2(R.xz*vec2(4.,12.)));
  vec3 hdr=mix(low,vec3(.76,.825,.875),smoothstep(-.25,.69,R.y));
  hdr*=.36+.64*smoothstep(-.46,.93,R.y);
  hdr+=vec3(2.83,2.75,2.54)*left+vec3(1.28,1.66,1.99)*strip+vec3(2.53,2.04,1.65)*rim+vec3(.71,.925,1.08)*window;
  return hdr;
 }
 vec3 desk(vec2 p){
  vec2 q=p*.91+vec2(.12,.74);
  float s=noise2(q*234.)-.5;
  float l=noise2(q*3.9);
  if(board==1.){
   float v=q.y+.042*sin(q.x*3.)+.061*noise2(q*vec2(1.8,4.))+.021*noise2(q*5.8);
   float rings=.54+.37*sin(v*128.+1.3*sin(14.*q.x+3.*v));
   float t=.41*noise2(vec2(q.x*2.,v*19.))+.26*noise2(vec2(6.*q.x,v*166.))+.22*rings+.11*l;
   return mix(vec3(.632,.386,.207),vec3(1.,.852,.694),t+.17*s);
  }
  if(board==2.||board==6.){
   float marb=noise2(q*2.45+l)+.24*noise2(q*6.2)+.12*noise2(q*19.);
   float fine=1.-smoothstep(.0,.026,abs(marb-.712));
   return tone+(board==2.?.073:.047)*(s+(l-.5)*.55)+.035*(marb-.67)+fine*.077;
  }
  if(board==7.){
   vec2 k=abs(fract(p*7.)-.5);
   return tone+.04*max(smoothstep(.474,.493,k.x),smoothstep(.474,.493,k.y))+s*.019;
  }
  return tone+s*.027+.017*(l-.5);
 }
 vec3 grade(vec3 color){
  vec3 v=max(vec3(0.),color-.898);
  return min(color,vec3(.898))+.102*(1.-exp(-v*9.8));
 }
`
const fragment =
  common +
  `
 void main(){
  vec3 n=normalize(N);
  if(!gl_FrontFacing)n=-n;
  vec3 V=vec3(0.,0.,1.);
  vec3 L=normalize(lightVec);
  float diff=sat(dot(n,L));
  float sh=shadow(diff);
  float full=1.-smoothstep(1.65,3.44,length(W.xy));
  if(kind<-.1){
   vec2 uv=W.xy/4.52+.5;
   float ao=texture2D(nearMap,uv).r;
   vec3 b=desk(W.xy);
   float ribbon=smoothstep(.32,.83,sin(4.5*(P.x-.31*P.y)+.6))*.024;
   float shine=exp(-dot(P.xy-vec2(-.861,1.),P.xy-vec2(-.861,1.))*.48)*.1;
   float field=.974+.038*P.y-.016*P.x+ribbon-.038*dot(P.xy,P.xy);
   vec3 col=b*max(.61,field)*mix(vec3(.698,.646,.635),vec3(1.),sh);
   col*=1.-ao*.46*full;
   col+=shine*(.68+.32*sh)*vec3(1.,.964,.879);
   col+=.011*(hash12(floor(gl_FragCoord.xy))-.5);
   float opacity=1.;
   if(scenic>0.){
    // Keep the actual material, occlusion and projected shadows on the work mat.
    float mat=1.-smoothstep(1.595,1.628,length(W.xy));
    float occl=clamp((1.-sh)*.87+ao*full*.66,0.,1.);
    opacity=max(mat,.04+occl*.94);
    col=mix(vec3(.033,.026,.022),col,mat);
   }
   gl_FragColor=vec4(grade(col*lum)*opacity,opacity);return;
  }
  float coatVal=gloss;
  float shine=gloss;
  float clear=gel;
  float micro=grain;
  vec3 albedo=paint;
  vec3 high=B;
  float occlusion=0.;
  float inner=0.;
  float rimmark=0.;
  if(kind==0.){
   albedo=D;
   inner=smoothstep(.053,.921,A.x);
   albedo=mix(albedo,clamp((albedo-.54)*1.19+.51,.0,1.),inner);
   shine=mix(gloss,.932,inner);
   clear=mix(gel,.651,inner);
   micro=mix(grain,.044,inner);
   occlusion=A.y;
   high=W;
   float swell=fb(W*4.1);
   albedo+=.055*(swell-.51);
   // Cellular pores and scuffed flecks in matte materials.
   if(micro>.13){
    float pore=stamp(W*63.,.46,.235);
    float flock=fb(W*38.)-.5;
    albedo*=1.+(flock*.31-pore*.312)*micro;
    n=normalize(n+vec3(flock,noise3(W*39.+11.)-.5,0.)*micro*.32);
   }
   if(detail==1.){
    float k=sin(W.z*45.+swell*62.+W.x*14.+W.y*12.)*.13+.15;
    albedo=mix(albedo,accent,k);
   }
   if(detail==2.){
    vec3 cell=hash33(floor(W*212.));
    albedo+=smoothstep(.92,.985,cell.x)*vec3(.16,.155,.18);
   }
  }else{
   float farb=fb(B*6.);
   albedo*=1.+(farb-.53)*.088;
   if(style==1.){
    float speck=stamp(B*28.4,.932,.188)+.61*stamp(B*44.,.91,.12);
    albedo=mix(albedo,vec3(.369,.24,.146),speck*.71);
    albedo*=1.+.044*(noise3(B*72.)-.5);
   }
   if(style==2.){
    albedo=mix(albedo,accent,.52*sat(B.y+.29)+.16*farb);
   }
   if(style==3.){
    albedo+=.047*(farb-.5)+.13*stamp(B*57.,.58,.244);
   }
   if(style==4.){
    float t=smoothstep(.62,.785,noise3(B*4.5+.96*noise3(B*21.)));
    albedo+=vec3(.115,.066,.047)*t;
   }
   if(style==5.){
    float t=noise3(B*8.2+farb*2.);
    albedo=mix(albedo,vec3(.95,.982,1.),.21+.47*smoothstep(.53,.68,t));
   }
   if(style==6.){
    float b=fb(B*28.);
    albedo=mix(albedo,albedo*vec3(.532,.356,.208),sat(.69-1.87*(b-.23)));
    albedo+=.18*(noise3(B*48.)-.5);
    n=normalize(n+vec3(b-.5,noise3(B*28.+33.)-.5,0.)*.65);
   }
   if(style==7.){
    albedo+=.13*(noise3(B*119.)-.5);
   }
   if(kind==2.){
    albedo=mix(albedo,albedo*vec3(.571,.47,.386),.61);micro=.725;shine=.089;
   }
   if(detail==11.){
    float dotty=exp(-23.*(B.x*B.x+B.y*B.y));
    albedo=mix(albedo,accent,.42*dotty);
   }else if(detail==12.){
    albedo=mix(albedo,accent,sat(B.y+.44)*.32);
   }else if(detail==13.){
    albedo=mix(albedo,accent,.23+.19*sin(28.*B.z+farb*11.+B.x*2.5));
   }
   rimmark=clamp(A.z,0.,1.);
  }
  vec3 grain3=hash33(floor(high*513.))-.5;
  vec2 xy=high.xy+high.z*vec2(.619,.873);
  float fine=noise2(xy*260.)-.5;
  n=normalize(n+micro*(grain3*.087+vec3(fine,noise2(xy*155.)-.5,0.)*.179));
  float dl=dot(n,L);
  float lambert=.39+.61*sat(.45+.56*dl);
  float facing=sat(n.z);
  float grazing=1.-facing;
  float fres=grazing*grazing*grazing;
  float wrap=sat(.51+dl*.38);
  vec3 envColor=studio(reflect(-V,n),1.-shine);
  vec3 bouncing=vec3(1.,.835,.69)*sat(-n.y*.74-.1);
  vec3 fill=vec3(.065,.089,.129)*sat(.68*n.x+.25);
  vec3 shaded=albedo*(lambert-.015)*mix(vec3(.612,.562,.543),vec3(1.),sh);
  shaded+=fill+(bouncing*.117+vec3(.108,.099,.094)*pow(wrap,4.))*sh;
  // Thin edges transmit coloured light. Dense liquid cores are more saturated.
  vec3 sub=albedo*(.69+.229*wrap)+vec3(1.,.849,.737)*(.2*grazing+.093*pow(sat(dot(n,normalize(vec3(.54,-.69,.36)))),6.));
  shaded=mix(shaded,sub,clear*.56);
  if(kind==0.&&gel>.66){
    vec3 refracted=refract(-V,n,.733);
    vec3 behind=desk(W.xy+refracted.xy*(.34+.32*W.z));
    float transmission=(gel-.63)*1.21*sat(1.47-W.z*.47)*(1.-inner*.84);
    shaded=mix(shaded,behind*(.24+.86*albedo),transmission);
    shaded+=albedo*(.047*pow(grazing,2.)+.034*pow(sat(-n.y),4.));
  }
  if(kind==0.&&detail==1.){
    vec3 iri=.6+.4*cos(6.28318*(vec3(.01,.37,.68)+facing*.73+noise3(W*12.)*.135));
    shaded=mix(shaded,iri,.12+.32*grazing);
    shaded*=.81+.23*envColor;
  }
  float highlight=pow(sat(dot(n,normalize(V+L))),8.+shine*82.);
  shaded+=highlight*(.074+.094*shine)*sh;
  shaded+=envColor*(.008+.136*shine*shine+(.058+.171*shine)*fres)*(.47+.53*sh);
  shaded+=vec3(.091,.089,.081)*pow(grazing,2.)*(1.-micro*.62);
  shaded+=(fine*.083+(grain3.x+grain3.y)*.076)*micro;
  shaded*=1.-.35*max(occlusion,0.)-.053*rimmark;
  shaded*=.752+.248*smoothstep(.0,.27,W.z);
  gl_FragColor=vec4(grade(shaded*lum),1.);
 }`
const boards = ['#b5cec7', '#daab80', '#33383b', '#efe2ce', '#e7c7c0', '#35434f', '#c5c5bd', '#acb39f']
const batchStyle = ['egg', 'wax', 'sugar', 'chocolate', 'ice', 'biscuit', 'foam', 'none']
const gloss = [0.168, 0.332, 0.898, 0.42, 0.81, 0.098, 0.057, 0.15],
  grain = [0.376, 0.312, 0.162, 0.341, 0.199, 0.944, 0.906, 0.3],
  gel = [0.049, 0.169, 0.39, 0.058, 0.63, 0.054, 0.068, 0.2]
export class Atmos {
  constructor(e, parent, config) {
    this.e = e
    this.parent = parent
    this.camera = new T.OrthographicCamera(-2.92, 2.92, 2.92, -2.92, 0.25, 11)
    this.depth = new T.ShaderMaterial({ vertexShader: shadowV, fragmentShader: shadowF, side: T.DoubleSide })
    this.lamp = V(-0.526, 0.792, 0.711).normalize()
    const r = e.prefs.quality === 1 ? 512 : 1024
    this.map = new T.WebGLRenderTarget(r, r, {
      magFilter: T.NearestFilter,
      minFilter: T.NearestFilter,
      generateMipmaps: false,
    })
    this.contact = new T.DataTexture(new Uint8Array(128 * 128 * 4), 128, 128, T.RGBAFormat)
    this.contact.minFilter = this.contact.magFilter = T.LinearFilter
    this.contact.needsUpdate = true
    this.all = []
    this.common = {
      sun: { value: this.map.texture },
      nearMap: { value: this.contact },
      sunMatrix: { value: new T.Matrix4() },
      toBoard: { value: new T.Matrix4() },
      lightVec: { value: this.lamp },
      tone: { value: color(boards[config.table]) },
      board: { value: config.table },
      scenic: { value: 0 },
      hasSun: { value: 1 },
      lum: { value: 1 },
    }
    this.base = mesh(parent, new T.PlaneGeometry(36, 36), this.shader(-1, config, 'mat'), 0, 0, -0.018)
    this.remap(config)
  }
  shader(kind, c, type) {
    const uniforms = { ...this.common }
    const keys = {
      paint: color(c.skin),
      accent: color(c.second),
      kind,
      style: 0,
      gloss: 0.5,
      grain: 0.12,
      gel: 0.19,
      detail: 0,
    }
    for (const [k, v] of Object.entries(keys)) uniforms[k] = { value: v }
    const m = new T.ShaderMaterial({
      vertexShader: vertex,
      fragmentShader: fragment,
      side: T.DoubleSide,
      uniforms,
    })
    m.defaultAttributeValues = {
      ...m.defaultAttributeValues,
      part: [0, 0, 0],
      localPoint: [0, 0, 0],
      pigment: [1, 1, 1],
    }
    this.all.push({ m, type })
    this.apply(m, type, c)
    return m
  }
  apply(m, type, c) {
    const u = m.uniforms
    const w = batchStyle.indexOf(c.crust)
    if (type === 'body') {
      const p = this.cfg
      u.paint.value = color(c.base)
      u.accent.value = color(c.second)
      if (p) {
        u.gloss.value = clamp(p[13] * (0.63 + 0.76 * c.glow))
        u.gel.value = p[14]
        u.grain.value = p[15]
      }
      u.detail.value = c.gel === 'pearl' ? 1 : c.gel === 'ice' ? 2 : 0
    } else if (type !== 'mat') {
      u.paint.value = color(c.skin)
      u.accent.value = color(c.base)
      u.style.value = w + 1
      u.gloss.value = clamp(gloss[w] * (0.66 + 0.72 * c.glow))
      u.grain.value = grain[w]
      u.gel.value = gel[w]
      u.detail.value = c.shape === 'berry' ? 11 : c.shape === 'peach' ? 12 : c.shape === 'star' ? 13 : 0
    }
  }
  remap(c, params) {
    if (params) this.cfg = params
    this.common.tone.value = color(boards[c.table])
    this.common.board.value = c.table
    this.common.lum.value = [1, 0.967, 0.958, 1.039][c.light] || 1
    this.lamp
      .set(
        ...[
          [-0.526, 0.792, 0.711],
          [0.74, 0.54, 0.82],
          [-0.83, 0.22, 0.55],
          [-0.26, 0.21, 1.06],
        ][c.light || 0],
      )
      .normalize()
    for (const { m, type, coat } of this.all) this.apply(m, type, coat ? { ...coat, glow: c.glow } : c)
  }
  height(batch) {
    const field = this.contact.image.data,
      a = batch.p
    field.fill(0)
    for (let j = 0; j < batch.n; j++) {
      const i = j * 20,
        z = a[i + 2]
      if (z > 0.63) continue
      const x = (a[i] / 4.52 + 0.5) * 128,
        y = (a[i + 1] / 4.52 + 0.5) * 128
      const h = clamp((0.64 - z) * 1.7)
      const ix = x | 0,
        iy = y | 0
      for (let v = Math.max(0, iy - 6); v <= Math.min(127, iy + 6); v++)
        for (let u = Math.max(0, ix - 6); u <= Math.min(127, ix + 6); u++) {
          const rr = (u + 0.5 - x) ** 2 + (v + 0.5 - y) ** 2
          if (rr > 38) continue
          const at = 4 * (v * 128 + u)
          field[at] = Math.max(field[at], (1 - rr / 38) ** 2 * 253 * h)
        }
    }
    this.contact.needsUpdate = true
  }
  update() {
    const e = this.e,
      renderer = e.renderer
    e.scene.updateMatrixWorld(true)
    this.common.scenic.value = e.scenery ? 1 : 0
    this.common.toBoard.value.copy(this.parent.matrixWorld).invert()
    if (!renderer) return
    const light = this.camera
    light.position.copy(this.lamp).multiplyScalar(5.15)
    light.lookAt(0, 0, 0)
    light.updateMatrixWorld(true)
    this.common.sunMatrix.value.multiplyMatrices(light.projectionMatrix, light.matrixWorldInverse)
    const old = renderer.getRenderTarget(),
      alpha = renderer.getClearAlpha(),
      col = renderer.getClearColor(new T.Color())
    try {
      this.base.visible = false
      e.scene.overrideMaterial = this.depth
      renderer.setRenderTarget(this.map)
      renderer.setClearColor(0xffffff, 1)
      renderer.clear()
      renderer.render(e.scene, light)
    } finally {
      e.scene.overrideMaterial = null
      this.base.visible = true
      renderer.setRenderTarget(old)
      renderer.setClearColor(col, alpha)
    }
  }
  dispose() {
    this.depth.dispose()
    this.map.dispose()
    this.contact.dispose()
  }
}
export class ClaySurface {
  constructor(parent, batch, look, c) {
    this.batch = batch
    this.look = look
    const g = (this.geo = new T.BufferGeometry())
    this.verts = new T.InterleavedBuffer(batch.vertices, 12).setUsage(T.DynamicDrawUsage)
    const attach = (key, offset) =>
      g.setAttribute(key, new T.InterleavedBufferAttribute(this.verts, 3, offset))
    attach('position', 0)
    attach('normal', 3)
    attach('pigment', 6)
    attach('part', 9)
    this.indices = new T.BufferAttribute(batch.index, 1).setUsage(T.DynamicDrawUsage)
    g.setIndex(this.indices)
    g.setDrawRange(0, 0)
    g.boundingSphere = new T.Sphere(V(0, 0, 0.92), 3.4)
    this.mesh = mesh(parent, g, look.shader(0, c, 'body'))
    this.mesh.frustumCulled = false
  }
  update() {
    const b = this.batch
    b.extract()
    for (const [a, num] of [
      [this.verts, b.nv * 12],
      [this.indices, b.ni],
    ]) {
      a.clearUpdateRanges?.()
      a.addUpdateRange?.(0, num)
      a.needsUpdate = true
    }
    this.geo.userData.liveVertices = b.nv
    this.geo.setDrawRange(0, b.ni)
    this.look.height(b)
  }
}
