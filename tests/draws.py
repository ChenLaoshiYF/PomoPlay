"""No empty surface or decoration draw calls while switching crusts."""
from view import *

with sync_playwright() as s:
 b=launch(s)
 p=attach(b,1040,744)
 report=p.evaluate("""()=>{
   const e=lab.stage, gl=e.renderer.getContext()
   const all={}
   let stats
   for(const name of ['drawArrays','drawElements','drawArraysInstanced','drawElementsInstanced']){
     const original=gl[name]?.bind(gl)
     if(!original)continue
     gl[name]=(...args)=>{
       stats.calls++
       const n=args[name.includes('Arrays')?2:1]
       if(!n||(name.includes('Instanced')&&!args[args.length-1]))stats.empty++
       return original(...args)
     }
   }
   e.paused=true
   lab.prefs.quality=1
   for(const id of ['duck','matcha','honey','starwax','frost','neon']){
     const q=all[id]={calls:0,empty:0}
     stats=q
     lab.bench.open(id);e.size(312,312);e.paused=true
     for(let i=0;i<3;i++)e.render(.03)
     const t=e.toy
     t.filling.clear()
     e.render(.03)
     const h={id:311,x:0,y:0,ox:0,oy:0,px:0,py:0,vx:0,vy:0,pressure:.55,pen:false}
     e.hands.set(311,h)
     t.down(h)
     for(let i=0;i<36;i++){
       if(i%6===0)e.render(.033)
       else t.tick(.033)
     }
     e.hands.clear()
     t.up(h,false)
     e.render(.03)
     if(t.shell)q.broken=t.shell.broken
   }
   return all
 }""")
 print(json.dumps(report))
 b.close()
 assert all(v['calls'] and not v['empty'] for v in report.values())
 assert report['duck']['broken']>0
