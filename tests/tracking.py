"""Coalesced full-screen resizes and the centre of a moving fingertip."""
from view import *
import statistics

with sync_playwright() as session:
 b=launch(session)
 p=attach(b,1360,850,True)
 errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 results=p.evaluate("""()=>{
   const {stage:e,world:{land}}=lab, output={}
   e.paused=true
   // Enter and leave immersive mode in one frame. ResizeObserver can see
   // identical sizes at the two ends even though the photo was relaid out.
   const cover=[]
   for(const id of ['cat','pudding','press','cat']){
    lab.open(lab.toys.find(t=>t.id===id))
    lab.focus(true)
    const [top,bottom]=land.photo.children
    const scene=land.scene.getBoundingClientRect()
    const sky=top.firstElementChild.getBoundingClientRect()
    const table=bottom.firstElementChild.getBoundingClientRect()
    cover.push([sky.right-scene.right,scene.left-sky.left,top.getBoundingClientRect().bottom-bottom.getBoundingClientRect().top,table.right-scene.right])
   }
   lab.focus(false)
   for(const id of ['cat','pudding','toast','slime','paw']){
    lab.open(lab.toys.find(t=>t.id===id))
    const t=e.toy,h={id:1,x:-.216,y:.106,ox:-.216,oy:.106,px:-.216,py:.106,vx:0,vy:0,pressure:.55,contactWidth:1,pen:false}
    const ps=[]
    e.root.traverse(m=>{
     const g=m.geometry?.attributes
     if(g?.pinch && g.position.count>150)ps.push(g)
    })
    e.hands.set(h.id,h);t.down(h)
    if(!h.touch)throw Error('missed '+id)
    const samples=[]
    for(let k=0;k<52;k++){
     h.px=h.x;h.py=h.y
     h.x=-.216+.39*Math.sin(k/60*2.8);h.y=.006+.1*Math.cos(k/60*4.48)
     h.vx=(h.x-h.px)*60;h.vy=(h.y-h.py)*60
     t.move(h);t.tick(1/60)
     // Sample the strongest visible depression relative to the rest mesh.
     if(k<9 || k%2)continue
     let best=-1,x=0,y=0
     for(const {rest:r,position:p} of ps)for(let j=0;j<p.count;j++){
       if(r.getZ(j)<.19)continue
       const d=r.getZ(j)-p.getZ(j)
       if(d>best){best=d;x=p.getX(j);y=p.getY(j)}
     }
     samples.push([Math.hypot(x-h.x,y-h.y),best,x-h.x,y-h.y])
    }
    output[id]=samples
    e.hands.clear();t.up(h,false)
   }
   return {cover,output}
 }""")
 print('seam and edge margins',results['cover'])
 for key,samples in results['output'].items():
  offsets=[s[0] for s in samples]
  # Distance in world units, measured before rescaling to the display.
  assert len(samples)==21 and max(offsets)<.11 and min(s[1] for s in samples)>.12, (key,offsets)
  print(key,'median',round(statistics.median(offsets),4),'max',round(max(offsets),4),'minimum depth',round(min(s[1] for s in samples),4))
 (VOID/'tracking.json').write_text(json.dumps(results,indent=1))
 b.close()
 assert not errors,errors
 assert all(min(a)>=-1 for a in results['cover'])
