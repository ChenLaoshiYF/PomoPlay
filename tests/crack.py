from study import *
with sync_playwright() as s:
 b=launch(s);p=attach(b,1120,760)
 id=sys.argv[1] if len(sys.argv)>1 else 'duck'
 dim=410
 print(stage(p,id,dim))
 p.wait_for_timeout(120)
 gallery=Image.new('RGB',(dim*3,dim*2))
 for i,(f,n) in enumerate([(0,0),(.71,5),(1.25,11),(2.54,24),(1.24,29),(1.0,60)]):
  print(i,p.evaluate("""([f,n])=>{
    const {stage:e}=lab,t=e.toy,b=t.batch,s=t.shell,hand=s.info.center.clone().set(.133,-.26,s.info.center.z*1.93-.045)
    if(f)s.strike(hand,.447,f,'poke')
    for(let k=0;k<n;k++){
      s.tick(1/90)
      b.contacts.fill(0);s.force(0,1/90)
      b.step();s.runoff(1/90)
    }
    let top=0,x=0,open=0,core=0
    for(let i=0;i<b.n;i++){
      const j=i*20
      if(b.p[j+12]>.6){
        top=Math.max(top,b.p[j+2]);core++
        if(b.p[j+2]>s.info.center.z*1.8)open++
      }
    }
    return [s.cells.length,s.broken,s.openings.length,top,open,core]
  }""",[f,n]),flush=True)
  gallery.paste(get(p),(i%3*dim,i//3*dim))
 gallery.save(VOID/('crack-'+id+'.jpg'),quality=96)
 b.close()
