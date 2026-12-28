from view import *
import base64,wave,math,array
def prepare(p,duration=20):
 p.evaluate("""duration=>{
  lab.stage.paused=true
  lab.prefs.quality=1;window.frameClock=0
  Object.defineProperty(performance,'now',{value:()=>20000+window.frameClock*1000})
  window.off=new OfflineAudioContext(2,Math.ceil(44100*duration),44100)
  window.AudioContext=class{constructor(){return new Proxy(off,{get(t,k){if(k==='currentTime')return frameClock;if(k==='state')return 'running';let a=t[k];return typeof a==='function'?a.bind(t):a}})}}
  const s=lab.sound;s.prime(0);s.prime(1);s.prime(2);s.prime(3);s.prime(4);s.wake();s.master.gain.value=.96
 }""",duration)
 for k in range(130):
  if p.evaluate('!!lab.sound.take && !!lab.sound.mic && !!lab.sound.crust && lab.sound.foley.cache.filter(Boolean).length===5'):return
  p.wait_for_timeout(110)
 raise RuntimeError('audio not decoded')
def render(p,name='textures'):
 data=p.evaluate("""async()=>{
  const buffer=await off.startRendering(),n=buffer.length
  const l=buffer.getChannelData(0),r=buffer.getChannelData(1),out=new Int16Array(n*2)
  let peak=0
  for(let i=0;i<n;i++){
   peak=Math.max(peak,Math.abs(l[i]),Math.abs(r[i]))
   out[i*2]=Math.max(-32767,Math.min(32767,l[i]*32767))
   out[i*2+1]=Math.max(-32767,Math.min(32767,r[i]*32767))
  }
  const bytes=new Uint8Array(out.buffer);let str=''
  for(let i=0;i<bytes.length;i+=8192)str+=String.fromCharCode(...bytes.subarray(i,i+8192))
  return [peak,btoa(str)]
 }""")
 print('true sample peak',data[0]);assert .01<data[0]<1
 values=base64.b64decode(data[1])
 with wave.open(str(VOID/(name+'.wav')),'wb') as dst:
  dst.setnchannels(2);dst.setframerate(44100);dst.setsampwidth(2);dst.writeframes(values)
 return array.array('h',values)
def trial(p):
 ids=['knock','rupture','cacao','biscuit','sugar','ice','foam','wax','string','wet','ooze','motor','buckle','shatter','timber','crumble','mist','scrub','hose','wipe','vacuum','suds']
 prepare(p,len(ids)*1.21+.2)
 p.evaluate("""ids=>{
  for(let i=0;i<ids.length;i++){
   frameClock=i*1.21+.08
   for(let k=0;k<(['motor','crumble','scrub','hose','vacuum','suds'].includes(ids[i])?7:1);k++){
    lab.sound.play(ids[i],i%2?.59:-.59,.85,1)
    frameClock+=.136
   }
  }
 }""",ids)
 data=render(p)
 for i,key in enumerate(ids):
  a=data[int(i*44100*1.21)*2:int((i+1)*44100*1.21)*2]
  peak=max(map(abs,a))/32767
  rms=math.sqrt(sum(q*q for q in a)/len(a))/32767
  print('%s %.3f %.4f'%(key,peak,rms));assert peak>.005 and rms>.0005
if __name__=='__main__':
 with sync_playwright() as session:
  b=launch(session);p=attach(b,920,780);trial(p);b.close()
