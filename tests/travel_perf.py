"""Compare rendered frames, not display refresh rate, in an isolated Edge instance."""
from view import launch,attach,sync_playwright,VOID
import json
with sync_playwright() as s:
 b=launch(s);p=attach(b,1276,808,True)
 p.set_default_timeout(16000)
 p.click('#play')
 renderer=p.evaluate("""()=>{const g=lab.stage.renderer.getContext(),d=g.getExtension('WEBGL_debug_renderer_info');return d?g.getParameter(d.UNMASKED_RENDERER_WEBGL):'unknown'}""")
 print(renderer,flush=True)
 results=[]
 try:
    for name in ['alps','ocean','train','glass']:
       p.evaluate('n=>{lab.planner.action("figure",n)}',name)
       p.wait_for_timeout(870)
       for q in [0,1]:
          r=p.evaluate("""async quality=>{
            const e=lab.stage
            lab.prefs.quality=quality;e.resize();e.draw(.4)
            await new Promise(r=>setTimeout(r,600))
            const start=performance.now(),before=e.frames,a=lab.timer.remaining
            const f=e.toy.fraction,elapsed=lab.timer.length
            let maxGap=0,last=start
            await new Promise(resolve=>{
             function frame(now){
              maxGap=Math.max(maxGap,now-last);last=now
              if(now-start>2400)resolve()
              else requestAnimationFrame(frame)
             }
             requestAnimationFrame(frame)
            })
            const dt=performance.now()-start,delta=a-lab.timer.remaining
            return {quality,id:e.toy.design,calls:e.renderer.info.render.calls,frames:e.frames-before,
               elapsed:Math.round(dt),timer:delta,drift:Math.round(Math.abs(delta-(e.toy.fraction-f)*elapsed)),gap:Math.round(maxGap),fps:+((e.frames-before)*1000/dt).toFixed(1)}
          }""",q)
          print(r,flush=True);results.append(r)
          assert r['frames']>=4 and abs(r['timer']-r['elapsed'])<60
          assert r['fps']<=([32.5,22.5][q])
    p.click('#play');p.wait_for_timeout(1350)
    stable=p.evaluate('lab.stage.frames');p.wait_for_timeout(900)
    after=p.evaluate('lab.stage.frames')
    assert after-stable<=1,(stable,after)
    print('Stable pause, frames',stable,after)
 finally:
    (VOID/'travel-perf.json').write_text(json.dumps(dict(renderer=renderer,measurements=results),indent=2),'utf8')
    b.close()
