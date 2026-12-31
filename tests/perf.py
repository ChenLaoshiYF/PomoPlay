from view import *
def run(b):
 p=attach(b,1276,808,True)
 p.set_default_timeout(60000)
 print('renderer',p.evaluate("""()=>{const g=lab.stage.renderer.getContext(),d=g.getExtension("WEBGL_debug_renderer_info");return d?g.getParameter(d.UNMASKED_RENDERER_WEBGL):'n/a'}"""),flush=True)
 p.click('#toyTab');p.locator('#openDesk').click()
 p.evaluate("""()=>{const e=lab.stage,t=e.toy;
 window.rec=[];const old=t.tick.bind(t)
 t.tick=dt=>{
  const s=performance.now();old(dt);const f=e.hands.values().next().value;
  rec.push([Math.round(s),Math.round(performance.now()-s),t.shell.broken,f?.work?.age?.toFixed(3),e.canvas.width,e.canvas.height])
 };}""")
 v=p.locator('#viewport').bounding_box()
 x=v['x']+.5*v['width'];y=v['y']+.49*v['height']
 p.mouse.move(x,y);p.mouse.down();p.wait_for_timeout(1250)
 print(p.evaluate('()=>[rec.length,rec.slice(-5)]'),flush=True)
 p.mouse.up()
 p.wait_for_timeout(780)
 print(p.evaluate('()=>[rec.length,rec.slice(-3)]'),flush=True)
 p.screenshot(path=VOID/('perf-'+(sys.argv[1] if len(sys.argv)>1 else 'edge')+'.png'))
 b.close()
with sync_playwright() as s:
 if len(sys.argv)>1:b=launch(s)
 else:b=s.chromium.launch(channel="msedge",headless=True,args=['--enable-gpu','--enable-webgl','--disable-dev-shm-usage'])
 run(b)
