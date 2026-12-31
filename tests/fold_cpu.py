"""Exercise the two projections and the fallback materials without WebGL."""
from view import sync_playwright,VOID,attach
import json
with sync_playwright() as session:
 b=session.chromium.launch(channel='msedge',headless=True,args=['--disable-webgl','--disable-gpu'])
 p=attach(b,391,795,True)
 p.set_default_timeout(18000)
 err=[]
 p.on('pageerror',lambda e:err.append(str(e)))
 try:
    assert p.evaluate('!lab.stage.renderer')
    p.click('#deskEntry')
    p.wait_for_selector('#foldViewport')
    assert not p.evaluate('!!lab.desk.stage.renderer')
    data=p.evaluate("""()=>{
      const stage=lab.desk.stage
      if(stage.toy.paint)throw Error('Flat canvas used for a 3D fold projection')
      stage.paused=true
      const capture=()=>{
       stage.resize();stage.render(.016)
       const {width:w,height:h}=stage.canvas
       const bytes=stage.c.getImageData(0,0,w,h).data
       const a=[0,0,0,0,0]
       const axis=stage.fold.axis
       for(let y=0;y<h;y++)for(let x=0;x<w;x++){
         const i=(x+y*w)*4
         if(bytes[i+3]<60)continue
         const d=(axis==='x'?x-w/2:y-h/2)
         a[d>0?0:1]++
         if(Math.abs(d)<2)a[d>0?2:3]++
         a[4]+=x*bytes[i+3]+y*bytes[i+1]
       }
       return a
      }
      return ['x','y'].flatMap(axis=>[74,94,134].map(angle=>{
         Object.assign(stage.fold,{axis,angle,x:.31,y:.3})
         return [axis,angle,...capture()]
      }))
    }""")
    print('Visible, seam pixels and position sums',data,flush=True)
    for row in data:
       assert min(row[2:4])>1000 and min(row[4:6])>34,row
    assert len(set(row[-1] for row in data))==6
    p.evaluate("()=>{const s=lab.desk.stage;Object.assign(s.fold,{angle:90,x:0,y:0});s.resize();s.render(.016)}")
    p.screenshot(path=VOID/'fold-software.png')
    p.click('#foldBack')
    for id in ['alps','train','ocean','glass']:
        p.evaluate("""id=>{lab.planner.action('figure',id);lab.stage.paused=true;lab.timer.s.left=lab.timer.length*.62;lab.stage.render(.02)}""",id)
        p.locator('#scene').screenshot(path=VOID/('cpu-'+id+'.png'))
        print(id,p.evaluate("""()=>{const {width:w,height:h}=lab.stage.cpu;return [w,h,lab.stage.toy.fraction]}"""),flush=True)
    assert not err,err
 finally:b.close()
