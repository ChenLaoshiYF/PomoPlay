from hearing import *
import os
def test(p):
 ids=['foamPress','rubber','poke','pull','release','knead','airPop']
 prepare(p,24)
 p.evaluate("""ids=>{
 const s=lab.sound
 for(let i=0;i<ids.length;i++){
   const id=ids[i]
   frameClock=i*1.45+.07
   for(let j=0;j<(['foamPress','pull'].includes(id)?8:3);j++){
    s.play(id,i%2?.43:-.43,.8)
    frameClock+=['foamPress','pull'].includes(id)?.145:.437
   }
 }
 for(let i=0;i<6;i++){
   frameClock=10.3+i*2.24
   const hand={age:0},mat=['foam','mochi','jelly','rubber','slime','clay'][i]
   s.contact("press",hand,mat,-.74,.57)
   for(let k=1;k<=85;k++){
    frameClock+=.02; hand.age=k*.02
    s.contact("hold",hand,mat,-.74+hand.age*.92,1-Math.exp(-hand.age*6),k>23?1.35:0,k>23?(k-23)*.018:0)
   }
   frameClock+=.09
   s.contact('release',hand,mat,.81,1,1,1)
 }
 }""",ids)
 data=render(p,'squish')
 for i,key in enumerate(ids+['foam','mochi','jelly','rubber','slime','clay']):
  seconds=1.45 if i<7 else 2.24
  t=i*1.45 if i<7 else (i-7)*seconds+10.3
  a=data[round(t*44100)*2:round((t+seconds)*44100)*2]
  peak=max(map(abs,a))/32767
  rms=math.sqrt(sum(q*q for q in a)/len(a))/32767
  print(key,"peak %.3f rms %.4f"%(peak,rms))
  assert rms>.00025 and peak>.003
if __name__=='__main__':
 with sync_playwright() as s:
  b=launch(s);p=attach(b);test(p);b.close()
