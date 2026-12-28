from study import *
names="auto peel hammer squeeze stretch palm knife fold whisk rolling comb air inject paint sprinkle sweep view".split()
def run(p,names,dim=288):
 gallery=Image.new('RGB',(dim*4,dim*((len(names)+3)//4)),'#efe6dc')
 errors=[]
 p.on('pageerror',lambda m:errors.append(str(m)))
 p.on('console',lambda m:errors.append(m.text[:350]) if m.type=='error' else None)
 for i,act in enumerate(names):
  id={'auto':'duck','peel':'matcha','hammer':'berry','squeeze':'taro','stretch':'honey','palm':'potter','knife':'cake','fold':'cloud','whisk':'neon','rolling':'butter','comb':'mint','air':'ocean','inject':'cake','paint':'potter','sprinkle':'honey','sweep':'potter','view':'sakura'}.get(act,'duck')
  stage(p,id,dim)
  p.wait_for_timeout(24)
  data=p.evaluate("""act=>{
   const e=lab.stage,t=e.toy;const dim=window.widthForTest
   e.size(dim,dim);t.select(act);e.paused=true;e.hint=()=>{}
   const real=t.look.update.bind(t.look);t.look.update=()=>{}
   const update=t.body.update.bind(t.body);t.body.update=()=>{}
   const path={knife:[-.93,.23,1.15,-.32],fold:[-.58,-.11,.741,.2],rolling:[0,-.65,0,.634],whisk:[-.08,-.05,.26,.16],stretch:[-.32,.04,-1.207,.211],peel:[-.127,.28,-.948,.49],comb:[-.32,.69,.28,-.52],sweep:[-.95,.04,.531,.02],paint:[-.32,.52,.63,-.41],view:[0,0,.372,.639]}[act]||[.103,-.14,.206,-.04]
   let [x,y,u,v]=path
   const ptr={id:4,x,y,px:x,py:y,ox:x,oy:y,vx:0,vy:0,pressure:.565}
   e.hands.set(4,ptr);t.down(ptr)
   const start=performance.now()
   const frames=act==='air'?34:20
   for(let k=1;k<=frames;k++){
    const a=k/frames;ptr.px=ptr.x;ptr.py=ptr.y;ptr.x=x+(u-x)*a;ptr.y=y+(v-y)*a
    ptr.vx=(ptr.x-ptr.px)*30;ptr.vy=(ptr.y-ptr.py)*30
    t.move(ptr);t.tick(1/30)
    const invalid=t.batch.p.subarray(0,t.batch.n*20).findIndex(x=>!Number.isFinite(x))
    if(invalid!==-1)return [act,k,false,invalid,[...t.batch.p.slice(invalid-invalid%20,invalid-invalid%20+20)],Array.from(t.batch.contacts.slice(0,20)),t.batch.metrics.slice(0,10).toString(),wheret()]
    function wheret(){return [ptr.work.start.toArray(),ptr.work.point.toArray(),ptr.work.v.toArray(),e.prefs.softness]}
   }
   t.body.update=update;t.look.update=real
   const ok=t.batch.p.subarray(0,t.batch.n*20).every(Number.isFinite)
   return [act,t.shell?.broken||0,ok,t.batch.n,t.filling.items.length,Math.round((performance.now()-start)/frames)]
  }""",act)
  print(data,flush=True)
  assert data[2]
  gallery.paste(get(p),(dim*(i%4),dim*(i//4)))
  result=p.evaluate("""()=>{let e=lab.stage,t=e.toy,hand=e.hands.get(4);e.hands.clear();t.up(hand)
  const count=t.batch.n,mark=t.history.past.length
  t.history.visit();const undo=t.batch.n;t.history.visit(false)
  t.tick(1/60)
  return [count,mark,undo,t.batch.n]}""")
  assert result[0]==result[3] and result[1]==(0 if act=='view' else 1)
  if i%4==3:gallery.save(VOID/'actions.jpg',quality=94)
 gallery.save(VOID/'actions.jpg',quality=94)
 print('errors',errors[:3]);assert not errors
if __name__=='__main__':
 with sync_playwright() as s:
    b=launch(s);p=attach(b,1000,760)
    run(p,sys.argv[1:] or names)
    b.close()
