from view import launch,attach,sync_playwright,VOID
import os,json,base64
with sync_playwright() as s:
 b=launch(s)
 p=attach(b,1160,830,False)
 p.set_default_timeout(8300)
 errors=[]
 p.on('console',lambda m:errors.append(m.text[:500]) if m.type=='error' else None)
 p.on('pageerror',lambda e:errors.append(str(e)))
 os.makedirs(VOID/'travel',exist_ok=True)
 def act(k):p.locator('[data-do="'+k+'"]:visible').first.click()
 def shot(k):
    p.wait_for_timeout(310);p.screenshot(path=VOID/'travel'/('shot-'+k+'.png'))
 def choose(k):
    p.click('#settings');p.click('#figureSettings')
    if k=='alps':shot('gallery')
    act('figure:'+k)
    assert p.evaluate('lab.book.db.settings.figure')==k
 try:
    p.click('#play')
    for k in ['alps','ocean','train','glass','clock']:
       choose(k)
       assert p.evaluate('lab.timer.running')
       p.evaluate('lab.timer.s.until=Date.now()+lab.timer.length*.693;lab.refresh(true)')
       p.wait_for_timeout(480)
       p.evaluate("document.getElementById('planAlert').hidden=true")
       p.locator('#scene').screenshot(path=VOID/'travel'/(k+'.png'),timeout=21000)
       print(k,p.evaluate('''() =>{let e=lab.stage;return [e.frames,e.toy.fraction,e.renderer?.info.render.calls,e.renderer?.info.memory, e.renderer?.getContext().getError()]}'''),flush=True)
       if os.getenv('POMO_FIGURE_THUMBS'):
          data=p.evaluate("""() => {
            const s=lab.stage
            const w=s.gpu.width,h=s.gpu.height,a=Math.min(w,h)
            const c=document.createElement('canvas')
            c.width=c.height=216
            s.render(1/60)
            c.getContext('2d').drawImage(s.gpu,(w-a)/2,(h-a)/2,a,a,0,0,216,216)
            return c.toDataURL('image/webp',.96)
          }""")
          assert data.startswith('data:image/webp')
          (VOID/'travel'/('model-'+k+'.webp')).write_bytes(base64.b64decode(data.split(',')[1]))
       if k!='clock':
          assert .299<p.evaluate('lab.stage.toy.fraction')<.335
          p.click('#play')
          a=p.evaluate('lab.timer.remaining')
          area=p.locator('#viewport').bounding_box()
          x=area['x']+area['width']/2;y=area['y']+area['height']/2
          p.mouse.move(x,y);p.mouse.down();p.mouse.move(x+76,y+13,steps=5);p.mouse.up();p.wait_for_timeout(270)
          assert a==p.evaluate('lab.timer.remaining')
          p.mouse.click(x,y);p.click('#play')
       if k=='ocean':
          p.click('#deskEntry')
          p.wait_for_selector('#foldToggle')
          assert p.evaluate('lab.desk.stage.toy.design')=='ocean'
          shot('fold')
          p.click('#foldBack')
          p.click('#toyTab');p.click('#clockTab')
          assert p.evaluate('lab.stage.toy.design')=='ocean'
          p.reload();p.wait_for_selector('#play')
          assert p.evaluate('lab.stage.toy.design')=='ocean'
    assert not errors,errors
    print('All 5 physical time displays, gestures, persistence, toy and fold continuity OK')
 except BaseException:
    print(errors);shot('failed');raise
 finally:b.close()
