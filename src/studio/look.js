import { T, mesh, color, V } from '../graphics.js'
import { clamp } from '../common.js'
import { roomLight, depthVertex, depthFragment, captureDepth } from '../lighting.js'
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
const common = `
 varying vec3 N,P,W,B,D,A;
 varying vec4 Q;
 uniform float scenic;
 uniform float board,style,kind,gloss,gel,grain,detail,coat,lum,hasSun,around,env;
 uniform vec3 paint,accent,tone,lightVec;
 uniform sampler2D sun,nearMap,rear;
 uniform mat4 toBoard;
 uniform float hasRear;
 // Depth of the last interface along the orthographic viewing ray.
 // Camera at -5.18 looks towards +Z. Its horizontal axis is reversed.
 float opticalLength(){
    vec2 uv=vec2(-P.x,P.y)/5.2+.5;
    vec2 zz=texture2D(rear,uv).rg;
    float rearZ=(zz.r+zz.g/255.)*10.-5.;
    return hasRear>.5?clamp(P.z-rearZ,.021,2.46):max(.03,W.z);
 }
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
  float d=u.z-.00129-.00187*(1.-angle);
  vec2 step1=vec2(.0027,0.);
  float minD=min(depthRead(u.xy),min(min(depthRead(u.xy-step1),depthRead(u.xy+step1)),min(depthRead(u.xy+step1.yx),depthRead(u.xy-step1.yx))));
  float gap=max(d-minD,0.);
  float r=clamp(.0014+gap*.204,.0014,.026);
  if(kind<-.1)r=.018+min(.016,gap*.143);
  float phi=6.28318*fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
  vec2 stepper=vec2(cos(phi),sin(phi));
  float f=0.;
  float samples=kind<-.1?24.:12.;
  for(int j=0;j<24;j++){
   if(float(j)>=samples)break;
   float dist=sqrt((float(j)+.5)/samples);
   float z=depthRead(u.xy+stepper*dist*r);
   f+=smoothstep(-.00168-r*.51,.0003,z-d+r*.57*(1.-angle));
   stepper=mat2(-.737369,.67549,-.67549,-.737369)*stepper;
  }
  return f/samples;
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
  roomLight +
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
   vec3 b=desk(W.xy)*mix(vec3(1.),woodTint,.33);
   float ribbon=smoothstep(.32,.83,sin(4.5*(P.x-.31*P.y)+.6))*.024;
   float shine=exp(-dot(P.xy-vec2(-.861,1.),P.xy-vec2(-.861,1.))*.48)*.1;
   float field=.974+.038*P.y-.016*P.x+ribbon-.038*dot(P.xy,P.xy);
   vec3 col=b*max(.61,field)*mix(vec3(.742,.701,.678),vec3(1.),sh);
   col*=1.-ao*.526*full;
   col+=shine*(.68+.32*sh)*vec3(1.,.964,.879);
   col+=.011*(hash12(floor(gl_FragCoord.xy))-.5);
   float opacity=1.;
   if(scenic>0.){
    // Keep the actual material, occlusion and projected shadows on the work mat.
    float d=length(W.xy);
    float facingRim=dot(normalize(W.xy+vec2(1.e-5)),normalize((mat3(toBoard)*L).xy));
    float fw=max(.0018,fwidth(d));
    float mat=1.-smoothstep(1.613-fw,1.614+fw,d);
    float bevel=smoothstep(1.572,1.606,d);
    float groove=1.-smoothstep(.0018,.0046+fw,abs(d-1.542));
    float shineLine=1.-smoothstep(.0021,.01,abs(d-1.592));
    col*=1.+(.13*facingRim-.146)*bevel-.067*groove;
    col+=vec3(.134,.119,.101)*shineLine*(.51+.49*facingRim);
    float occl=clamp((1.-sh)*.74+ao*full*.61,0.,1.);
    float ground=1.-smoothstep(1.599,1.712,length(W.xy+vec2(-.018,.017)));
    opacity=max(mat,max(ground*.326,.015+occl*.934));
    col=mix(vec3(.052,.039,.027),col,mat);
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
   albedo=mix(albedo,clamp((albedo-.563)*1.414+.473,.0,1.),inner);
   shine=mix(gloss,.932,inner);
   clear=mix(gel,.651,inner);
   micro=mix(grain,.044,inner);
   occlusion=A.y;
   float swell=fb(B*4.1);
   albedo+=.055*(swell-.51);
   // Cellular pores and scuffed flecks in matte materials.
   if(micro>.13){
    float pore=stamp(B*52.,.46,.235);
    float flock=fb(B*33.)-.5;
    albedo*=1.+(flock*.31-pore*.312)*micro;
    n=normalize(n+vec3(flock,noise3(B*38.+11.)-.5,0.)*micro*.32);
   }
   if(detail==1.){
    float k=sin(B.z*45.+swell*62.+B.x*14.+B.y*12.)*.13+.15;
    albedo=mix(albedo,accent,k);
   }
   if(detail==2.){
    vec3 cell=hash33(floor(B*212.));
    albedo+=smoothstep(.92,.985,cell.x)*vec3(.16,.155,.18);
   }
  }else{
   float farb=fb(B*6.);
   albedo*=1.+(farb-.53)*.088;
   if(style==1.){
    float speck=stamp(B*27.3,.878,.208)+.61*stamp(B*52.,.80,.144);
    float pore=stamp(B*97.,.361,.269);
    albedo*=1.+.074*(fb(B*13.)-.47)-.089*pore;
    n=normalize(n+vec3(farb-.5,noise3(B*12.)-.5,0.)*.033);
    albedo=mix(albedo,vec3(.369,.24,.146),speck*.71);
    albedo*=1.+.044*(noise3(B*72.)-.5);
   }
   if(style==2.){
    float bloom=fb(B*19.+farb*1.32);
    albedo=mix(albedo,accent,.52*sat(B.y+.29)+.16*farb);
    albedo=mix(albedo,vec3(1.,.961,.915),smoothstep(.41,.87,bloom)*.114);
    shine*=.82+.26*bloom;
   }
   if(style==3.){
    float grit=stamp(B*43.,.38,.239);
    albedo+=.067*(farb-.5)+.154*grit;
    n=normalize(n+grit*(hash33(floor(B*43.))-.5)*.21);
   }
   if(style==4.){
    float t=smoothstep(.62,.785,noise3(B*4.5+.96*noise3(B*21.)));
    float temper=fb(B*8.2+farb*2.);
    albedo+=vec3(.092,.047,.035)*t+.069*(temper-.59);
    shine*=.87+.24*temper;
   }
   if(style==5.){
    float t=noise3(B*8.2+farb*2.);
    float fault=1.-smoothstep(.0,.015,abs(noise3(B*3.21+.64*t)-.487));
    albedo+=.153*fault;
    shine=mix(shine,.45,fault);
    albedo=mix(albedo,vec3(.95,.982,1.),.21+.47*smoothstep(.53,.68,t));
   }
   if(style==6.){
    float b=fb(B*22.);
    albedo=mix(albedo,albedo*vec3(.532,.356,.208),sat(.69-1.87*(b-.23)));
    albedo+=.104*(noise3(B*48.)-.5)-.19*stamp(B*25.,.43,.288);
    n=normalize(n+vec3(b-.5,noise3(B*28.+33.)-.5,0.)*.65);
   }
   if(style==7.){
    float cell=stamp(B*42.,.11,.297);
    albedo+=.118*(noise3(B*119.)-.5)-.119*cell;
    n=normalize(n+cell*.255*(hash33(floor(B*42.))-.5));
   }
   if(kind==2.){
    float porous=fb(B*46.);
    vec3 fracture=mix(albedo*vec3(.59,.49,.38),albedo+vec3(.16,.14,.109),porous);
    if(style==1.)fracture=mix(fracture,vec3(.893,.85,.75),.59);
    if(style==3.||style==5.)fracture=mix(fracture,vec3(1.),.376);
    albedo=fracture;micro=.675;shine=.15;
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
  vec3 envColor=room(reflect(-V,n),clamp(1.-shine+.112*micro,.063,1.),L);
  vec3 bouncing=woodTint*vec3(1.,.835,.69)*sat(-n.y*.74-.1);
  vec3 fill=vec3(.065,.089,.129)*sat(.68*n.x+.25);
  vec3 tint=mix(skyTint,keyTint,.46+.34*dl);
  vec3 shaded=albedo*(lambert-.009)*mix(vec3(.619,.58,.564),vec3(1.),sh)*mix(vec3(1.),tint,.725);
  shaded+=fill+(bouncing*.117+vec3(.108,.099,.094)*pow(wrap,4.))*sh;
  // Thin edges transmit coloured light. Dense liquid cores are more saturated.
  vec3 sub=albedo*(.69+.229*wrap)+vec3(1.,.849,.737)*(.2*grazing+.093*pow(sat(dot(n,normalize(vec3(.54,-.69,.36)))),6.));
  shaded=mix(shaded,sub,clear*.56);
  if(kind==0.){
    // Integrate Beer absorption through the two measured interfaces. The
    // optical path grows at glancing angles and reveals wood grain in thin films.
    float liquid=smoothstep(.467,.854,gel);
    float transparent=max(liquid,inner*.34);
    if(transparent>.03){
      vec3 ray=refract(-V,n,.714);
      float path=opticalLength()/max(.69,-ray.z);
      vec3 inMat=mat3(toBoard)*ray;
      vec2 sampleAt=W.xy+inMat.xy*path;
      vec3 floorColor=desk(sampleAt)*mix(vec3(1.),woodTint,.31);
      vec3 sigma=vec3(.084)+2.28*pow(max(vec3(.0),1.-albedo),vec3(1.24));
      vec3 pass=exp(-sigma*path*1.44);
      float edge=smoothstep(.02,.346,path);
      float caustic=pow(sat(-n.y+.31*n.x),6.)*sqrt(edge);
      vec3 scatter=albedo*(.346+.505*wrap+.27*caustic);
      vec3 transmitted=floorColor*pass*(.65+.32*sh)+scatter*(1.-pass)*.526;
      transmitted+=albedo*(.073+.202*caustic+.099*grazing)*edge;
      transmitted*=1.-.136*smoothstep(.53,1.46,path);
      shaded=mix(shaded,transmitted,transparent*(.92-.47*inner));
      shaded+=mix(vec3(1.),albedo,.548)*(.144*caustic+.063*fres)*transparent;
      shine=max(shine,transparent*.881);
    }
    // Closed air pockets move with the material. A small opposing glint and
    // dark meniscus keep inclusions distinct from opaque white dots.
    float air=clamp(A.z,0.,1.);
    if(air>.003||liquid>.19){
      vec3 cell=B*(17.+7.*micro);
      vec3 seed=hash33(floor(cell));
      vec3 z=fract(cell)-(.243+seed*.514);
      float radius=.095+.072*seed.z+.08*air;
      float r=length(z)/radius;
      float gate=smoothstep(.83-.59*air,.892-.59*air,hash3(floor(cell)));
      float dark=smoothstep(.47,.72,r)*(1.-smoothstep(.72,1.22,r));
      float flash=1.-smoothstep(.12,.56,length(z.xy/radius-vec2(-.27,.38)));
      shaded+=gate*(.57+.43*sh)*((.5*flash+.07)*(1.-smoothstep(.55,.97,r))-.195*dark);
    }
  }
  if(kind==0.&&detail==1.){
    vec3 iri=.6+.4*cos(6.28318*(vec3(.01,.37,.68)+facing*.73+noise3(B*12.)*.135));
    shaded=mix(shaded,iri,.12+.32*grazing);
    shaded*=.81+.23*envColor;
  }
  float highlight=pow(sat(dot(n,normalize(V+L))),8.+shine*143.);
  shaded+=highlight*(.046+.068*shine)*sh;
  shaded+=envColor*(.004+.061*shine*shine+(.041+.185*shine)*fres)*(.341+.659*sh);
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
    this.depth = new T.ShaderMaterial({
      vertexShader: depthVertex,
      fragmentShader: depthFragment,
      side: T.DoubleSide,
    })
    this.lamp = V(-0.526, 0.792, 0.711).normalize()
    const r = e.prefs.quality === 1 ? 512 : 1024
    this.map = new T.WebGLRenderTarget(r, r, {
      magFilter: T.NearestFilter,
      minFilter: T.NearestFilter,
      generateMipmaps: false,
    })
    const d = r === 512 || innerWidth < 680 ? 384 : 640
    this.back = new T.OrthographicCamera(-2.6, 2.6, 2.6, -2.6, 0.18, 10.18)
    this.back.position.z = -5.18
    this.back.lookAt(0, 0, 0)
    this.back.layers.set(1)
    this.rear = new T.WebGLRenderTarget(d, d, {
      magFilter: T.LinearFilter,
      minFilter: T.LinearFilter,
      generateMipmaps: false,
    })
    this.contact = new T.DataTexture(new Uint8Array(128 * 128 * 4), 128, 128, T.RGBAFormat)
    this.contact.minFilter = this.contact.magFilter = T.LinearFilter
    this.contact.needsUpdate = true
    this.all = []
    this.common = {
      ...e.rig?.probe,
      sun: { value: this.map.texture },
      rear: { value: this.rear.texture },
      hasRear: { value: 0 },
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
        u.gel.value = c.gel === 'sticky' ? 0.845 : p[14]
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
    this.common.hasRear.value =
      ['sticky', 'jelly', 'water', 'elastic', 'custard', 'ice'].includes(c.gel) || c.core > 0.01 ? 1 : 0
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
    try {
      this.base.visible = false
      captureDepth(renderer, e.scene, light, this.depth, this.map)
      if (this.common.hasRear.value) captureDepth(renderer, e.scene, this.back, this.depth, this.rear)
    } finally {
      this.base.visible = true
    }
  }
  dispose() {
    this.depth.dispose()
    this.map.dispose()
    this.rear.dispose()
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
    this.reference = new T.BufferAttribute(batch.reference, 3).setUsage(T.DynamicDrawUsage)
    g.setAttribute('localPoint', this.reference)
    this.indices = new T.BufferAttribute(batch.index, 1).setUsage(T.DynamicDrawUsage)
    g.setIndex(this.indices)
    g.setDrawRange(0, 0)
    g.boundingSphere = new T.Sphere(V(0, 0, 0.92), 3.4)
    this.mesh = mesh(parent, g, look.shader(0, c, 'body'))
    this.mesh.visible = false
    this.mesh.frustumCulled = false
    this.mesh.layers.enable(1)
  }
  update() {
    const b = this.batch
    b.extract()
    for (const [a, num] of [
      [this.verts, b.nv * 12],
      [this.reference, b.nv * 3],
      [this.indices, b.ni],
    ]) {
      a.clearUpdateRanges?.()
      a.addUpdateRange?.(0, num)
      a.needsUpdate = true
    }
    this.geo.userData.liveVertices = b.nv
    this.geo.setDrawRange(0, b.ni)
    this.mesh.visible = b.ni > 0
    this.look.height(b)
  }
}
