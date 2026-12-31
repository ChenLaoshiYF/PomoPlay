import * as T from 'three'
import { roomLight, castLight } from './lighting.js'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { surface, clamp, tau, seeded } from './common.js'
export { T }
export const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z)
export function group(parent, x = 0, y = 0, z = 0) {
  const g = new T.Group()
  g.position.set(x, y, z)
  parent.add(g)
  return g
}
export function mesh(parent, geo, mat, x = 0, y = 0, z = 0) {
  const o = new T.Mesh(geo, mat?.isMaterial ? mat : skin(mat))
  o.position.set(x, y, z)
  parent.add(o)
  return o
}
export function box(p, w, h, d, r, m, x = 0, y = 0, z = 0, s = 3) {
  return mesh(p, r ? new RoundedBoxGeometry(w, h, d, s, r) : new T.BoxGeometry(w, h, d), m, x, y, z)
}
export function ball(p, rx, ry, rz, m, x = 0, y = 0, z = 0, s = 40) {
  const g = new T.SphereGeometry(1, s, Math.max(12, (s * 0.65) | 0))
  g.scale(rx, ry, rz)
  return mesh(p, g, m, x, y, z)
}
export function cyl(p, rad, len, m, x = 0, y = 0, z = 0, n = 64, top = rad) {
  return mesh(p, new T.CylinderGeometry(top, rad, len, n), m, x, y, z)
}
export function ring(p, rad, t, m, x = 0, y = 0, z = 0, n = 64) {
  return mesh(p, new T.TorusGeometry(rad, t, 12, n), m, x, y, z)
}
export function cord(p, points, r, m, n = 24) {
  return mesh(p, new T.TubeGeometry(new T.CatmullRomCurve3(points.map((v) => V(...v))), n, r, 10, false), m)
}
export function flat(color, opacity = 1) {
  return new T.MeshBasicMaterial({
    color,
    side: T.DoubleSide,
    transparent: opacity < 1,
    opacity,
    depthWrite: opacity >= 1,
  })
}
export function canvasMat(c, transparent = true) {
  const map = new T.CanvasTexture(c.canvas || c)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  return new T.MeshBasicMaterial({ map, side: T.DoubleSide, transparent, depthWrite: !transparent })
}
export function shadow(p, x = 0, y = -1, z = -1, w = 2.25, h = 0.38, opacity = 0.35, col = '#672e16') {
  const c = surface(192),
    g = c.createRadialGradient(96, 96, 0, 96, 96, 96)
  g.addColorStop(0, 'rgba(255,255,255,1)')
  g.addColorStop(0.35, 'rgba(255,255,255,.78)')
  g.addColorStop(0.7, 'rgba(255,255,255,.23)')
  g.addColorStop(1, 'rgba(255,255,255,0)')
  c.fillStyle = g
  c.fillRect(0, 0, 192, 192)
  const m = canvasMat(c)
  m.color.set(col)
  m.opacity = opacity
  const o = mesh(p, new T.PlaneGeometry(1, 1), m, x, y, z)
  o.scale.set(w, h, 1)
  o.renderOrder = -10
  return o
}
export function baseShadow(p, w = 2.4, y = -0.85, h = 0.48) {
  const g = group(p, 0.035, y, -1.65)
  shadow(g, 0.13, -0.04, 0, w * 1.22, h * 1.5, 0.27, '#321a10')
  shadow(g, 0, 0, 0.001, w, h, 0.34, '#2b160c')
  shadow(g, -0.02, 0.03, 0.002, w * 0.68, h * 0.52, 0.53, '#1b0b04')
  return g
}
export function dispose(root) {
  const items = new Set()
  root.traverse((o) => {
    if (o.geometry) items.add(o.geometry)
    for (const m of [].concat(o.material || [])) {
      items.add(m)
      if (m.map) items.add(m.map)
      for (const u of Object.values(m.uniforms || {})) if (u.value?.isTexture && !u.shared) items.add(u.value)
    }
  })
  items.forEach((i) => i.dispose())
  root.removeFromParent()
}
export function color(s) {
  return new T.Color(s).convertLinearToSRGB()
}
// Studio shader. Render in display space so material swatches match the controls.
// Original object coordinates stay attached to the surface as the lattice moves.
const vert = `
 varying vec3 N,P,B;
 varying float strain;
 #ifdef CERAMIC
 varying vec2 brushUV;
 #endif
 attribute vec3 rest;
 attribute float pinch;
 #ifdef COLORED_GRAINS
 varying vec3 dust;
 #endif
 void main(){
 #ifdef CERAMIC
 brushUV=uv;
 #endif
 vec4 local=vec4(position,1.);
 vec3 norm=normal;
 #ifdef USE_INSTANCING
 local=instanceMatrix*local;
 norm=normalize(mat3(instanceMatrix)*normal);
 #endif
 #ifdef COLORED_GRAINS
 dust=instanceColor;
 #endif
 vec4 p=modelViewMatrix*local;
 N=normalMatrix*norm;P=(modelMatrix*local).xyz;B=dot(rest,rest)>0.?rest:position;strain=pinch;
 gl_Position=projectionMatrix*p;
 }`
const frag =
  roomLight +
  castLight +
  `
 #ifdef COLORED_GRAINS
 varying vec3 dust;
 #endif
 #ifdef PRINTED_CAN
 uniform sampler2D enamel;
 #endif
 #ifdef SOFT_OPTICS
 #if SOFT_OPTICS==1
 uniform vec3 topping;
 #endif
 uniform sampler2D thicknessAtlas;
 #endif
 #ifdef BERRY_SKIN
 uniform float split,fruit;
 #endif
 #ifdef ENAMEL_PIN
 uniform sampler2D enamel;
 #endif
 #ifdef TOMATO_SCALE
 uniform sampler2D dialInk;
 #endif
 #ifdef PRINTED_KEY
 uniform sampler2D glyph;
 #endif
 varying vec3 N,P,B;
 varying float strain;
 #ifdef CERAMIC
 uniform sampler2D slip;
 varying vec2 brushUV;
 #endif
 uniform vec3 paint,accent;
 uniform float gloss,grain,metal,gel,pattern,phase;
 float hash(vec2 p){
 vec3 a=fract(vec3(p.xyx)*vec3(.1031,.103,.0973));
 a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);
 }
 float noise(vec2 p){
 vec2 f=fract(p),i=floor(p);f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
 }
 float softbox(vec2 p,vec2 halfsize,float blur){
 vec2 q=abs(p)-halfsize;return 1.-smoothstep(-blur,blur,length(max(q,0.))+min(max(q.x,q.y),0.));
 }
 float dotStamp(vec2 p,vec2 size){
   float d=length(p/size)-1.;
   float edge=max(.008,fwidth(d)*.55);
   return 1.-smoothstep(-edge,edge,d);
 }
 float lineStamp(vec2 p,vec2 a,vec2 b,float w){
   vec2 v=b-a;
   float d=length(p-a-v*clamp(dot(p-a,v)/dot(v,v),0.,1.));
   float edge=max(.0004,fwidth(d)*.6);
   return 1.-smoothstep(w-edge,w+edge,d);
 }
 void main(){
 vec3 n=normalize(N);if(!gl_FrontFacing)n=-n;
 vec2 uv=B.xy+B.z*vec2(.361,.659);
 float detail=hash(floor(uv*610.));
 float fine=noise(uv*305.)-.5;
 float bumps=noise(uv*135.)-.5;
 n=normalize(n+vec3(fine,bumps,detail-.5)*grain*.146);
 vec3 light=roomLightDir;
 if(metal>.548){
   float machining=noise(vec2(uv.x*18.,B.y*469.))-.5;
   n=normalize(n+vec3(fine*.016,machining*.066,bumps*.017));
 }
 float diffuse=dot(n,light);
 float fres=pow(1.-clamp(n.z,0.,1.),2.);
 vec3 albedo=paint;
 #ifdef COLORED_GRAINS
 albedo=dust;
 #endif
 if(pattern==1.){
 float t=length((B.xy-vec2(.0,.0))*vec2(.77,1.));
 float edge=smoothstep(.68,.95,t)*.28;
 albedo=mix(paint,accent,clamp(.22+B.y*.33+edge,0.,.84));
 // Irregular tabby patches wrap from forehead to spine. Small defects and
 // the mould parting line stay attached to the object as it deforms.
 vec2 fur=vec2(atan(B.x,B.z)*.62,B.y);
 float mottled=noise(fur*16.)*.036+noise(fur*47.)*.01;
 float cap=smoothstep(.36,.46,B.y+abs(B.x)*.42+mottled-.18*B.z);
 float nape=smoothstep(.03,.52,-B.z);
 float saddle=clamp(cap+nape*.78,0.,1.);
 albedo=mix(albedo,accent,saddle*.55);
 float bands=sin(15.*fur.x+2.5*sin(B.y*5.)+noise(fur*6.)*1.3);
 albedo=mix(albedo,accent*vec3(.81,.67,.59),saddle*smoothstep(.35,.94,bands)*.46);
 float bib=1.-smoothstep(.37,.48,length(vec2(B.x*.85,B.y+.36))+mottled);
 albedo=mix(albedo,vec3(1.,.964,.894),bib*smoothstep(.1,.42,B.z)*.8);
 float seam=1.-smoothstep(.002,.009,abs(B.z+.025+mottled*.19));
 float flour=noise(uv*75.)*noise(uv*146.);
 albedo+=vec3(.074,.065,.056)*(flour-.22)+.018*seam;
 albedo*=1.-.041*(1.-smoothstep(.005,.019,abs(B.z+.039)));
 if(phase>1.5){
   float nap=noise(vec2(fur.x*490.,fur.y*110.+sin(fur.x*32.)*1.5));
   albedo+=(nap-.5)*.105;
 }else if(phase>.5){
   albedo+=smoothstep(.88,.99,noise(uv*54.))*.15;
 }
 float cheeks=length((vec2(abs(B.x),B.y)-vec2(.445,-.118))*vec2(1.,1.67));
 albedo=mix(albedo,vec3(1.,.39,.35),.57*(1.-smoothstep(.015,.186,cheeks))*smoothstep(.04,.46,B.z));
 }else if(pattern==2.){
 float marb=sin(10.*B.y+5.*B.x+4.*sin(B.x*3.+B.z*6.+3.*noise(uv*2.))+.73*sin(uv.x*19.+uv.y*11.));
 albedo=mix(paint,accent,.5+.49*marb);
 }else if(pattern==3.){
 float t=sin(14.*B.y+phase+1.5*sin(B.x*2.4+B.z*3.));
 albedo=mix(paint,accent,.45+.42*t);
 #ifdef SAND
 vec2 gritty=uv*69.;
 float crumb=noise(gritty)+noise(gritty*1.93)*.53;
 float pit=smoothstep(.965,1.33,crumb);
 vec3 bands=mix(paint,accent,.46+.41*sin(13.8*B.y+.917*sin(B.x*2.6+B.z*2.2)+.14*crumb+.483*noise(uv*3.4)));
 albedo=bands*(1.036-.253*pit+.076*(crumb-.73));
 n=normalize(n+vec3(noise(gritty+.26)-.48,crumb-.76,0.)*.117);
 #endif
 }else if(pattern==4.){
 float edge=smoothstep(.52,.92,max(abs(B.x),abs(B.y)*1.09));
 albedo=mix(paint,accent,.16*noise(uv*5.)+edge*.81);
 albedo*=1.-smoothstep(.72,.90,noise(uv*37.))*.059;
 }else if(pattern==5.){
 albedo=mix(paint,accent,.53+.16*sin(uv.y*64.+noise(uv*3.)*7.)+.22*noise(uv*vec2(3.,13.)));
 }else if(pattern==6.){
 #ifdef PRINTED_CAN
 vec2 wrapUV=vec2(.5+atan(B.x,B.z)*.159154943,.5+B.y/1.208);
 albedo=texture2D(enamel,wrapUV).rgb;
 float roll=smoothstep(.588,.604,abs(B.y));
 albedo=mix(albedo,vec3(.74,.7,.67),roll*.52);
 #else
 albedo=mix(paint,accent,smoothstep(.0,.035,abs(sin(B.y*15.+phase))-.77));
 #endif
 }else if(pattern==16.){
   float row=B.y-.17*abs(B.x);
   float minor=pow(.5+.5*cos(row*44.),12.)*smoothstep(.05,.19,abs(B.x));
   float mid=1.-smoothstep(.015,.092,abs(B.x));
   albedo=mix(paint,accent,.14+.351*B.y+.381*mid+.116*minor);
   albedo*=.939+.087*noise(B.xy*vec2(7.,19.));
 }else if(pattern==14.){
  // Light wax bloom on the stem side, a deeper red in the skin below.
  float m=clamp(B.y*2.775+.53+.164*sin(phase)+.127*(noise(uv*21.)-.5),.037,.98);
  float stem=1.-smoothstep(.002,.036,length(B.xy));
  float specks=smoothstep(.876,.966,noise(uv*117.));
  albedo=mix(paint,accent,m);
  albedo=mix(albedo,vec3(.458,.348,.176),stem*.516*step(0.,B.z));
  albedo+=.095*specks+.039*(noise(uv*42.)-.412);
  #ifdef BERRY_SKIN
  float tear=noise(uv*25.+phase)+.31*noise(uv*55.);
  float wet=smoothstep(.24,.527,tear+.201*B.z)*split;
  vec3 juice=fruit==0.?vec3(.862,.486,.598):fruit==1.?vec3(.995,.329,.073):vec3(.805,.921,.385);
  vec3 seeds=vec3(.989,.875,.479);
  vec2 c=B.xy*vec2(34.,27.);
  vec2 dd=fract(c)-.5;
  float seed=1.-smoothstep(.081,.173,length(dd*vec2(1.53,.82)));
  seed*=step(.873,hash(floor(c)+phase))*(fruit==1.?.865:.43);
  juice*=.68+.45*tear;
  albedo=mix(albedo,mix(juice,seeds,seed),wet*(.784+.194*B.z));
  #endif
 }else if(pattern==15.){
  albedo=mix(paint,accent,.239+.262*noise(uv*5.));
 }else if(pattern==12.){
  float bloom=noise(uv*4.37)+.41*noise(uv*9.7);
  float dapple=noise(uv*51.36);
  albedo=mix(paint,accent,.098*bloom+.084*dapple);
  albedo*=1.+.106*(bloom-.69)-.113*smoothstep(.879,.98,dapple);
 }else if(pattern==13.){
  albedo=mix(paint,accent,.36*noise(uv*78.)+.152);
 }else if(pattern==8.){
 vec2 warp=smoothstep(vec2(-.12),vec2(.12),sin(B.xy*21.));
 albedo=mix(paint,accent,.42*(warp.x+warp.y));
 float threads=.032*(cos(B.x*340.)+cos(B.y*340.));
 albedo*=.98+threads;
 float edge=smoothstep(.84,.854,abs(B.x))+(1.-smoothstep(.018,.026,abs(B.y+.762)));
 albedo=mix(albedo,accent,min(1.,edge)*.65);
 }else if(pattern==9.){
 albedo=.59+.365*cos(vec3(0.,-2.094,2.094)+B.x*6.82-.37);
 }else if(pattern==10.){
 albedo=mix(vec3(1.,.376,.415),vec3(1.,.854,.307),.5+.5*sin(B.x*21.));
 }else if(pattern==11.){
 albedo=.53+.29*cos(vec3(-.2,-2.52,1.97)+B.y*2.3+n.x*1.25+fres*2.2);
 }else if(pattern==7.){
 albedo=mix(paint,accent,.12+smoothstep(-.7,.69,B.y)*.73);
 }
 #ifdef ZIP_TAPE
 {
 // Stable rest coordinates carry the grain and both rows of stitching
 // with the tape. Filter the fine diagonal twill at thumbnail scale.
 float d=B.x;
 float repeatY=B.y*22.;
 float cloth=smoothstep(.088,.098,d);
 float warpPhase=6.2831853*(B.y*58.+d*87.);
 float twill=sin(warpPhase)*(1.-smoothstep(1.,4.5,fwidth(warpPhase)));
 float weft=noise(vec2(d*164.,B.y*28.));
 float fibres=.53*fine+.27*bumps+.2*weft;
 vec3 thread=vec3(.95,.677,.246);
 #if ZIP_TAPE == 0
 albedo*=.962+.28*fibres+.12*twill+.135*weft;
 albedo+=vec3(.126,.109,.085)*smoothstep(.05,.54,.39*twill+fibres);
 #elif ZIP_TAPE == 1
 float pebble=noise(uv*72.+noise(uv*151.)*.8);
 albedo*=.82+pebble*.32+.123*noise(uv*11.);
 n=normalize(n+vec3((pebble-.5)*.24,bumps*.16,.01));
 thread=vec3(1.,.806,.53);
 #else
 albedo*=.82+.21*noise(uv*13.)+.45*abs(fine);
 albedo+=vec3(.216,.146,.198)*pow(1.-clamp(n.z,0.,1.),.4);
 thread=vec3(.864,.728,.784);
 #endif
 vec3 braid=mix(vec3(.073,.059,.076),paint,.43)*(.868+.146*twill+.34*weft+.36*fibres);
 albedo=mix(braid,albedo,cloth);
 float fold=exp(-abs(d-.093)*106.);
 albedo*=1.-.438*fold;
 albedo+=.183*exp(-abs(d-.109)*141.)+.127*exp(-abs(d-.076)*240.);
 float stitch=min(abs(d-.13),abs(d-.156));
 vec2 path=vec2(stitch,abs(fract(repeatY+.21)-.5));
 float threadLight=1.-smoothstep(.66,1.32,length(path/vec2(.0041,.462)));
 float holes=1.-smoothstep(.34,1.2,length((path-vec2(0.,.393))/vec2(.008,.191)));
 albedo*=1.-.69*holes;
 albedo=mix(albedo,thread*(.87+weft*.22),threadLight*.94);
 n=normalize(n+vec3(.01+.39*fold-.24*threadLight,twill*.036,.012));
 diffuse=dot(n,light);
 }
 #endif
 #ifdef ENAMEL_PIN
 vec2 wrapUV=vec2(.5+atan(B.x,B.z)*.15915494,(B.y+.72)/.68);
 vec4 ornament=texture2D(enamel,wrapUV);
 if(wrapUV.y>=0.&&wrapUV.y<=1.)albedo=mix(albedo,ornament.rgb,ornament.a);
 #endif
 #ifdef TOMATO_SCALE
 vec2 printUV=vec2(.00833333+atan(B.x,B.z)*.15915494,(B.y-.006)/.343);
 vec4 dial=texture2D(dialInk,printUV);
 if(printUV.y>=0.&&printUV.y<=1.)albedo=mix(albedo,dial.rgb,dial.a);
 #endif
 #ifdef PRINTED_KEY
 if(B.z>.069&&max(abs(B.x),abs(B.y))<.112){
  vec4 label=texture2D(glyph,B.xy/.224+.5);
  albedo=mix(albedo,label.rgb,label.a);
 }
 #endif
 // A rough dielectric and a conducting layer share the same light probe.
 float pressure=clamp(strain,0.,1.);
 float sheen=clamp(gloss,0.,1.);
 #ifdef CERAMIC
 float thumb=pressure;
 pressure=0.;
 vec2 mark=vec2(length(B.xz),B.y);
 float groove=sin(B.y*251.+1.18*noise(mark*3.)+.85*B.x+.64*B.z);
 float band=noise(vec2(B.x*2.6,B.y*66.));
 float pressRidge=noise(vec2(B.z*1.8,B.y*133.));
 vec2 traced=brushUV+vec2(fine,noise(uv*66.)-.5)*vec2(.0012,.0022);
 vec3 brush=texture2D(slip,traced).rgb;
 albedo=brush;
 if(strain<-.02)albedo=paint*(.45+.435*exp(5.*(strain+.09)));
 #if CERAMIC == 0
 float pooling=smoothstep(.2,.78,length(B.xz))*(.46+.54*noise(uv*12.));
 albedo*=vec3(1.2,1.126,1.081)-vec3(.476,.306,.269)*pooling;
 albedo+=vec3(.145,.135,.129)*smoothstep(.774,.823,B.y);
 sheen+=.09*band;
 #elif CERAMIC == 1
 float wet=clamp(.17+.65*thumb+.24*noise(uv*5.),0.,1.);
 albedo*=1.04-.175*wet+.085*pressRidge+.16*bumps;
 albedo*=1.-.266*smoothstep(.35,.49,fine);
 sheen+=wet*.56;
 #else
 albedo*=1.+vec3(.096,.217,.16)*(noise(uv*17.)-.46)*(1.-albedo.r);
 sheen+=.049*noise(uv*17.);
 #endif
 float ripple=(.033+.096*thumb)*(groove*.52+band-.41)+.08*thumb*(pressRidge-.5);
 n=normalize(n+vec3(.008*fine,ripple,.006*bumps));
 diffuse=dot(n,light);
 albedo*=.964+.065*band+.027*groove;
 #endif
 #ifdef SOFT_OPTICS
 #if SOFT_OPTICS==1
 float layer=.97803*B.y+.20846*B.z;
 float around=atan(B.x,.97803*B.z-.20846*B.y);
 float run=.151*pow(.5+.5*sin(4.*around+1.173),18.)+.094*pow(.5+.5*sin(7.*around-.268),15.);
 float line=layer-.414+run+.012*cos(12.*around);
 float syrup=smoothstep(-.004,.004,line);
 float meniscus=1.-smoothstep(.0,.014,abs(line));
 albedo=mix(albedo,topping*(.913+.143*noise(uv*8.46)),syrup);
 sheen=mix(sheen,.877,syrup);
 n=normalize(n+vec3(.0,.273,.061)*meniscus);
 #endif
 #endif
 float rough=clamp(.932-.826*sheen+grain*.079+fine*.073,.072,.99);
 float cosV=clamp(n.z,0.,1.);
 vec3 R=reflect(vec3(0,0,-1),n);
 vec3 H=normalize(light+vec3(0.,0.,1.));
 float cosH=clamp(dot(n,H),0.,1.);
 float transmission=gel;
 if(pattern==1.)transmission+=.21;
 if(pattern==4.){
   vec2 crumb=uv*28.;
   float hole=noise(crumb+.57*noise(crumb*1.68))+noise(uv*78.)*.167;
   float shell=smoothstep(.75,.865,max(abs(B.x),abs(B.y)));
   albedo*=1.-(.205-.143*shell)*smoothstep(.837,.998,hole);
   albedo+=vec3(.062,.041,.018)*smoothstep(.64,.75,hole)*(1.-smoothstep(.75,.85,hole));
   albedo=mix(albedo,accent,(.12+.12*noise(uv*11.))*smoothstep(.4,.8,length(B.xy)));
 }
 if((pattern==1.||pattern==4.)&&B.z>.127){
  // Pigment is bound to the undeformed skin. Printed details cannot detach
  // under pressure, including when a finger depresses the nose or mouth.
  bool kitty=pattern==1.;
  vec2 p=vec2(abs(B.x),B.y);
  vec2 eye=p-vec2(.30,kitty?.013:-.025);
  vec3 ink=vec3(.204,.109,.116);
  float eyes=dotStamp(eye,vec2(.054,.069));
  float lightDot=dotStamp(eye+vec2(sign(B.x)*.013,-.026),vec2(.015));
  if(kitty){
    float whisker=0.;
    for(int k=0;k<3;k++){
     float y=float(k)*.052-.102;
     whisker+=lineStamp(p,vec2(.532,y),vec2(.736,y+.052*float(k-1)),.0075);
     vec2 spot=vec2(.164+.061*float(k),-.073-.026*float(k==1?1:0));
     whisker+=dotStamp(p-spot,vec2(.009,.008))*.68;
    }
    albedo=mix(albedo,vec3(.616,.253,.174),clamp(whisker,0.,1.));
    vec2 stripe=p-vec2(.15,.452);
    stripe.x+=stripe.y*.22;
    float stripes=max(dotStamp(stripe,vec2(.044,.095)),dotStamp(p-vec2(0.,.421),vec2(.045,.121)));
    albedo=mix(albedo,accent*vec3(.85,.71,.65),stripes*.78);
    float pawShade=length((p-vec2(.514,-.35))*vec2(1.3,1.));
    albedo*=1.-.15*(1.-smoothstep(.10,.225,pawShade));
    float y=-.082+12.1*(p.x-.063)*(p.x-.063);
    eyes=max(eyes,(1.-smoothstep(.009,.017,abs(p.y-y)))*(1.-smoothstep(.112,.124,p.x)));
    eyes=max(eyes,dotStamp(p-vec2(0.,-.027),vec2(.037,.025)));
  }else{
    eyes=max(eyes,(1.-smoothstep(.01,.018,abs(p.y+.154-5.6*p.x*p.x)))*(1.-smoothstep(.091,.101,p.x)));
    albedo=mix(albedo,vec3(.891,.351,.22),dotStamp(p-vec2(.45,-.15),vec2(.103,.051))*.78);
  }
  albedo=mix(albedo,ink,eyes);
  albedo=mix(albedo,vec3(1.,.958,.874),lightDot);
  sheen=mix(sheen,.22,eyes);
 }
 float noL=max(diffuse,0.);
 float visibility=visibilityAt(P,noL,0.);
 float soft=clamp((diffuse+.24+.39*transmission)/(1.24+.39*transmission),0.,1.);
 float ground=clamp(-n.y,0.,1.);
 float fresnel=power5(1.-cosV);
 float shape=clamp(.5+n.y*.42+.14*n.x,0.,1.);
 vec3 irradiance=mix(woodTint*vec3(.217,.156,.129),skyTint*vec3(.418,.463,.494),shape);
 vec3 key=keyTint*(.795+.05*grain)*soft;
 vec3 lightColor=irradiance+key*mix(visibility,1.,.13*transmission);
 vec3 scatter=vec3(1.,.63,.418)*(.123+.125*transmission)*pow(clamp(-diffuse*.5+.42,0.,1.),1.72);
 lightColor+=scatter+.042*woodTint*ground;
 vec3 pigment=albedo*albedo;
 vec3 body=pigment*lightColor;
 // A saturated optical path and warm internal reflection at thin edges.
 float caustic=pow(max(0.,dot(n,normalize(vec3(.44,-.61,.58)))),7.);
 float edge=pow(1.-cosV,2.);
 vec3 transit=albedo*mix(albedo,vec3(.96,.82,.74),edge*.48+.09);
 transit*=.39+.46*soft+.43*caustic+.21*edge;
 transit+=albedo*.22*caustic*keyTint;
 body=mix(body,transit,transmission*.78);
 #ifdef SOFT_OPTICS
 vec2 backZ=texture2D(thicknessAtlas,.5+vec2(-P.x,P.y)/5.2).rg;
 float path=clamp(P.z+5.-10.*(backZ.r+backZ.g/255.),.018,2.56);
 vec3 transmittance=exp(-(vec3(.131)+pow(max(1.-albedo,vec3(.0)),vec3(1.53))*3.8)*path);
 vec3 ray=refract(vec3(.0,.0,-1.),n,.73);
 vec3 scene=texture2D(windowMap,backdropAt(P.xy+ray.xy*path),2.).rgb;
 vec3 below=mix(vec3(.83,.783,.715),scene,windowWeight*.783);
 vec3 colored=below*below*transmittance+albedo*albedo*(1.-transmittance)*(.532+.346*soft);
 float sunlit=pow(clamp(dot(-n,normalize(light-vec3(.0,.0,.61))),0.,1.),3.);
 float scatterLight=exp(-.983*path);
 #if SOFT_OPTICS==1
  // Opaque custard scatters light near the moulded flutes. Caramel casts
  // a warmer band under the upper edge even when the cap is pressed.
  float underside=(1.-smoothstep(.014,.143,abs(line)))*(1.-syrup);
  body*=mix(vec3(1.),vec3(.847,.712,.426),underside*.481);
  body+=vec3(.133,.093,.054)*scatterLight*(.473+.721*sunlit)*(1.-.75*syrup);
  body*=1.-.213*pressure;
  body+=vec3(.071,.033,.009)*meniscus;
 #else
  body=mix(body,colored*(.693+.307*visibility),.537);
  body+=albedo*.231*(.264+.772*sunlit)*scatterLight;
  vec2 seedUV=uv*27.3;
  vec2 pore=(fract(seedUV)-.5);
  float bubble=smoothstep(.915,.973,hash(floor(seedUV)));
  float air=.158*hash(floor(seedUV)+.11)+.057;
  float pocket=length(pore)/air;
  float dotLight=1.-smoothstep(.091,.634,length(pore/air-vec2(-.29,.273)));
  body+=bubble*(.322*dotLight-.086*(1.-smoothstep(.137,.47,abs(pocket-.781))))*visibility;
 #endif
 #endif
 float wrap=pow(max(0.,dot(n,normalize(vec3(.815,.34,-.49)))),3.);
 body+=skyTint*albedo*(.29+.39*transmission)*wrap;
 vec3 environment=room(R,rough,light);
 float a=rough*rough,a2=a*a;
 float d=cosH*cosH*(a2-1.)+1.;
 float spec=a2/(3.14159*d*d+.0021);
 float refl=clamp(.008+.041*sheen+.013*gel+.36*fresnel,.0,.72);
 float glint=spec*(.033+.044*sheen)*noL;
 vec3 mirror=environment*refl+glint*keyTint;
 vec3 result=body*(1.-refl)+mirror*(.19+.81*visibility);
 vec3 metalCol=albedo*(environment*(.65+.3*sheen)+.09+glint*.53);
 result=mix(result,metalCol*(.38+.62*visibility),metal);
 if(metal>.548){
    float stria=noise(vec2(uv.x*12.,B.y*612.))-.5;
    result*=1.+stria*.064;
 }
 float contact=1.-pressure*(.215+.29*(1.-soft));
 #ifdef AIR_POCKET
 vec3 behind=mix(vec3(.685,.774,.828),texture2D(windowMap,backdropAt(P.xy)-.031*n.xy,1.29).rgb,windowWeight*.73);
 float fold=min(1.,pressure*6.);
 float meniscus=pow(1.-cosV,3.);
 vec3 sheet=behind*behind*(.828+.22*n.y-.326*meniscus)*(.84+.16*visibility);
 float fringe=noise((B.xy+n.xy*.123)*73.);
 result=mix(sheet,result,.116+.255*fold)+environment*(.104+.212*meniscus)*(.647+.34*visibility);
 result+=fringe*.081*fold+vec3(.118)*pow(max(0.,-n.y),6.);
 #endif
 #ifdef FILM_BASE
 vec3 backdrop=texture2D(windowMap,backdropAt(P.xy),1.74).rgb;
 vec3 plastic=mix(vec3(.688,.765,.824),backdrop,windowWeight*.744);
 result=mix(result,plastic*plastic,.73)*(.77+.23*visibility);
 result+=.03*noise(B.xy*26.+noise(B.xy*76.));
 #endif
 result*=contact;
 result+=grain*.009*(detail-.5);
 vec3 outCol=sqrt(max(vec3(.0005),result));
 outCol+=grain*(fine*.073+bumps*.057+(detail-.5)*.065);
 outCol=rollOff(outCol);
 gl_FragColor=vec4(outCol,1.);
 }`
export function skin(c = '#fff', opt = {}) {
  const { accent = c, gloss = 0.19, grain = 0.15, metal = 0, gel = 0, pattern = 0, phase = 0 } = opt
  const uniforms = {}
  for (const [k, v] of Object.entries({
    paint: color(c),
    accent: color(accent),
    gloss,
    grain,
    metal,
    gel,
    pattern,
    phase,
  }))
    uniforms[k] = { value: v }
  const mat = new T.ShaderMaterial({ uniforms, vertexShader: vert, fragmentShader: frag, side: T.DoubleSide })
  mat.userData.room = true
  mat.defaultAttributeValues.rest = [0, 0, 0]
  mat.defaultAttributeValues.pinch = [0]
  return mat
}
export const steel = (c = '#d2d8e0') => skin(c, { metal: 0.85, gloss: 0.52, grain: 0.05 })
export function sprinkles(p, n, bounds, colors = ['#ffffff', '#ffe68d', '#fff6fc'], size = 0.012) {
  const s = seeded(),
    arr = [],
    geo = new T.OctahedronGeometry(1)
  const mats = colors.map((c) => skin(c, { gloss: 0.8, metal: 0.33 }))
  for (let i = 0; i < n; i++) {
    const [x, y, z] = bounds(s, i),
      o = mesh(p, geo, mats[i % colors.length], x, y, z)
    o.scale.setScalar(size * (0.4 + s()))
    o.rotation.set(s() * tau, s() * tau, s() * tau)
    arr.push(o)
  }
  return arr
}
