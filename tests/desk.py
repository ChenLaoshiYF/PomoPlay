from view import *
def check(p):
 errs=[]
 p.on('pageerror',lambda m:errs.append(str(m)))
 p.set_default_timeout(15500)
 def snap(name):
  p.wait_for_timeout(230);p.screenshot(path=VOID/('wb-'+name+'.png'))
 def click(loc):p.locator(loc).first.click()
 snap('home')
 click('#play');click('#toyTab');click('#openDesk')
 assert p.evaluate('lab.stage.toy.studio===true')
 print(p.evaluate('[lab.stage.toy.c.id,lab.stage.toy.batch.n,lab.timer.running,lab.stage.toy.shell.cells.length]'),flush=True);snap('main')
 v=p.locator('#viewport').bounding_box()
 x=v['x']+.5*v['width'];y=v['y']+.49*v['height']
 p.mouse.move(x,y);p.mouse.down();p.wait_for_timeout(1240);p.mouse.up();p.wait_for_timeout(320)
 print('broken',p.evaluate('lab.stage.toy.shell.broken'),flush=True)
 snap('crack');click('#wUndo');print('undo',p.evaluate('lab.stage.toy.shell.broken'),flush=True)
 click('#wRedo');click('[data-tab="1"]');snap('tune')
 click('[data-tab="2"]');snap('stuff')
 click('#shakeIn');click('#stash');click('#saveWork');p.wait_for_timeout(440);snap('save')
 print('saved',p.locator('.eraseWork').count(),flush=True)
 click('[data-tab="3"]');snap('light')
 click('#home');click('#toyTab');click('#openDesk');print('resume',p.evaluate('lab.stage.toy.shell.broken'),flush=True)
 p.set_viewport_size({'width':393,'height':852})
 snap('phone')
 click('#panelMobile');snap('drawer')
 click('[data-tab="1"]');snap('tunephone')
 click('#foldPanel');click('#home');snap('phonehome')
 print('JS',errs,flush=True)
 assert not errs and p.evaluate('lab.timer.running')
if __name__=='__main__':
 with sync_playwright() as s:
  b=s.chromium.launch(channel='msedge',headless=True,args=['--enable-gpu','--enable-webgl']) if 'edge' in sys.argv else launch(s);p=attach(b,1380,891,True);check(p);b.close()
