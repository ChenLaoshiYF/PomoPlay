import * as T from 'three'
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
      for (const u of Object.values(m.uniforms || {})) if (u.value?.isTexture) items.add(u.value)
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
 attribute vec3 rest;
 attribute float pinch;
 void main(){
 vec4 p=modelViewMatrix*vec4(position,1.);
 N=normalMatrix*normal;P=p.xyz;B=dot(rest,rest)>0.?rest:position;strain=pinch;
 gl_Position=projectionMatrix*p;
 }`
const frag = `
 varying vec3 N,P,B;
 varying float strain;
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
 void main(){
 vec3 n=normalize(N);if(!gl_FrontFacing)n=-n;
 vec2 uv=B.xy+B.z*vec2(.361,.659);
 float detail=hash(floor(uv*610.));
 float fine=noise(uv*305.)-.5;
 float bumps=noise(uv*135.)-.5;
 n=normalize(n+vec3(fine,bumps,detail-.5)*grain*.20);
 vec3 light=normalize(vec3(-.55,.85,.58));
 float diffuse=dot(n,light);
 float fres=pow(1.-clamp(n.z,0.,1.),2.);
 vec3 albedo=paint;
 if(pattern==1.){
 float t=length((B.xy-vec2(.0,.0))*vec2(.77,1.));
 float edge=smoothstep(.68,.95,t)*.28;
 albedo=mix(paint,accent,clamp(.22+B.y*.33+edge,0.,.84));
 float cheeks=length((vec2(abs(B.x),B.y)-vec2(.445,-.118))*vec2(1.,1.67));
 albedo=mix(albedo,vec3(1.,.39,.35),.57*(1.-smoothstep(.015,.186,cheeks))*smoothstep(.04,.46,B.z));
 }else if(pattern==2.){
 float marb=sin(10.*B.y+5.*B.x+4.*sin(B.x*3.+B.z*6.+3.*noise(uv*2.))+.73*sin(uv.x*19.+uv.y*11.));
 albedo=mix(paint,accent,.5+.49*marb);
 }else if(pattern==3.){
 float t=sin(14.*B.y+phase+1.5*sin(B.x*2.4+B.z*3.));
 albedo=mix(paint,accent,.45+.42*t);
 }else if(pattern==4.){
 float edge=smoothstep(.52,.92,max(abs(B.x),abs(B.y)*1.09));
 albedo=mix(paint,accent,.16*noise(uv*5.)+edge*.81);
 albedo*=1.-smoothstep(.72,.90,noise(uv*64.))*.24;
 }else if(pattern==5.){
 albedo=mix(paint,accent,.53+.16*sin(uv.y*64.+noise(uv*3.)*7.)+.22*noise(uv*vec2(3.,13.)));
 }else if(pattern==6.){
 albedo=mix(paint,accent,smoothstep(.0,.035,abs(sin(B.y*15.+phase))-.77));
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
 float soft=clamp(diffuse*.52+.53,0.,1.);
 float lower=clamp(-n.y*.83-.05,0.,1.);
 vec3 shade=mix(vec3(.64,.53,.53),vec3(1.027,1.008,.991),soft);
 vec3 outCol=albedo*shade+vec3(.091,.062,.044)*lower;
 outCol+=vec3(.082,.073,.068)*pow(soft,3.);
 outCol+=vec3(.98,.78,.63)*fres*(.19+.18*max(n.y,0.));
 outCol+=vec3(.082,.039,.015)*max(-n.y,0.)*albedo;
 outCol*=1.-.26*clamp(strain,0.,1.);
 vec3 R=reflect(vec3(0,0,-1),n);
 float broad=pow(max(dot(R,normalize(vec3(-.45,.61,.63))),0.),5.);
 float top=softbox(R.xy-vec2(-.44,.59),vec2(.255,.119),.19-.154*gloss)*smoothstep(-.16,.32,R.z);
 float strip=softbox(R.xy-vec2(.86,.18),vec2(.049,.35),.15-.115*gloss)*smoothstep(-.12,.28,R.z);
 float side=pow(max(dot(R,normalize(vec3(.79,.65,-.16))),0.),19.);
 vec3 env=vec3(.08,.068,.086)+vec3(.56,.58,.62)*smoothstep(-.19,.58,R.y)+vec3(.38,.32,.27)*smoothstep(.38,1.,-R.y);
 env+=vec3(.49,.47,.42)*softbox(vec2(R.x+.39,R.y),vec2(.214,1.25),.103);
 env+=.32*softbox(vec2(R.x-.84,R.y),vec2(.052,1.4),.069)+.2*side;
 outCol=mix(outCol,albedo*env*1.32,metal);
 float bounce=pow(max(dot(n,normalize(vec3(.30,-.73,.58))),0.),6.);
 outCol=mix(outCol,albedo*(.74+.3*soft)+vec3(1.,.84,.61)*(.39*bounce+.14*fres)+vec3(.27,.29,.33)*pow(max(0.,n.z),6.),gel*.69);
 outCol+=vec3(1.,.985,.97)*((.021+.071*gloss)*broad+gloss*(.18*broad+.58*top+.37*strip+.42*side+.18*fres));
 outCol+=grain*(fine*.079+bumps*.043+(detail-.5)*.083);
 vec3 excess=max(vec3(0.),outCol-.878);
 outCol=min(outCol,vec3(.878))+.122*(1.-exp(-excess*8.19));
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
