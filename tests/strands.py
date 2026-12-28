from study import *
def pull(p,key,dim=398):
  stage(p,key,dim)
  error=[]
  p.on("pageerror",lambda err:error.append(str(err)))
  p.evaluate("""()=>{
    const e=lab.stage,t=e.toy;e.size(window.widthForTest,window.widthForTest)
    e.render(1/90);t.select('stretch')
    t.spin.scale.setScalar(.735);t.hinge.rotation.x=-.848;e.render(1/90)
    let x=-.055,y=.057
    let o={id:4,x,y,px:x,py:y,ox:x,oy:y,vx:0,vy:0,pressure:.67}
    e.hands.set(4,o);t.down(o)
    window.pull=n=>{
     const real=t.look.update.bind(t.look);t.look.update=()=>{}
     const update=t.body.update.bind(t.body);t.body.update=()=>{}
     const active=t.threads.update.bind(t.threads);t.threads.update=()=>{}
     for(let k=0;k<n;k++){
      if(o.work){
       let r=Math.min(1,o.work.age/1.18)
       o.px=o.x;o.py=o.y
       o.x=x-1.398*r;o.y=y+r*.492;o.vx=(o.x-o.px)*45;o.vy=(o.y-o.py)*45
       t.move(o)
      }
      t.tick(1/45)
     }
     t.body.update=update;t.look.update=real;t.threads.update=active
     e.render(1/90)
     let b=t.batch
     let report=[o.work?.point.toArray().map(w=>+w.toFixed(2)),t.threads.visible,+b.metrics[9].toFixed(2),b.metrics[10],+t.longest.toFixed(2)]
     if(b.p.subarray(0,b.n*20).some(w=>!Number.isFinite(w)))throw Error("invalid point")
     return report
    }
  }""")
  out=Image.new('RGB',(dim*3,dim*2))
  for i,n in enumerate([3,12,14,17,9,27]):
    if i==5:p.evaluate("()=>{let e=lab.stage,t=e.toy,p=e.hands.get(4);e.hands.clear();t.up(p)}")
    print(key,i,p.evaluate('n=>pull(n)',n),flush=True);out.paste(get(p),(i%3*dim,i//3*dim))
  out.save(VOID/f'pull-{key}.jpg',quality=94)
  assert not error
if __name__=='__main__':
 with sync_playwright() as s:
  b=launch(s);p=attach(b,1090,771)
  for k in sys.argv[1:] or ['honey','unicorn','cloud']:pull(p,k)
  b.close()
