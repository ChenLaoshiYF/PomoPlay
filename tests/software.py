from view import *
with sync_playwright() as s:
 b=s.chromium.launch(executable_path=next((Path.home()/'AppData/Local/ms-playwright').glob('chromium_headless_shell-*/*/chrome-headless-shell.exe'),None),args=['--disable-webgl'])
 p=attach(b,1000,720)
 assert p.evaluate("!lab.stage.renderer")
 p.click('#toyTab');p.locator('[data-toy=cat]').click()
 p.wait_for_timeout(320);p.screenshot(path=VOID/'software.png')
 result=p.evaluate("""()=>{
 const e=lab.stage;let n=0;const bad=[]
 e.paused=true
 for(const t of lab.toys){
  lab.open(t);e.size(230,230)
  if(e.toy.paint)continue
  e.render(.02);n++
  if(e.c.getImageData(0,0,230,230).data.every(x=>x===0))bad.push(t.id)
 }
 return {n,bad}
 }""")
 print(result)
 assert not result["bad"]
 assert p.evaluate("""async()=>{
   const l=lab,e=l.stage
   await l.bench.open("duck")
   e.paused=true;e.size(310,310)
   const t=e.toy
   const h={id:21,x:0,y:0,px:0,py:0,ox:0,oy:0,vx:0,vy:0,pressure:.55,start:performance.now(),time:performance.now()}
   if(!t.studio)return false
   e.hands.set(21,h);t.down(h)
   for(let j=0;j<33;j++)t.tick(.036)
   e.render(.03);e.hands.delete(21);t.up(h,false)
   return t.shell.broken>0&&e.c.getImageData(0,0,310,310).data.some(x=>x)
 }""")
 p.evaluate('lab.stage.paused=false;lab.stage.resize();lab.stage.draw(1)')
 p.wait_for_timeout(980)
 visible=p.evaluate("""()=>{const a=lab.stage.c,b=a.canvas;
 const d=a.getImageData(0,0,b.width,b.height).data;let n=0
 for(let i=3;i<d.length;i+=4)if(d[i])n++
 return [b.width,b.height,n/(b.width*b.height)]}""")
 print("Studio visible pixels",visible)
 assert visible[2]>.04
 p.screenshot(path=VOID/'software-studio.png')
 print("CPU workshop and shell OK")
 b.close()
